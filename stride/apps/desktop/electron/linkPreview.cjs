"use strict";
// Read-only link preview fetch for the Reading tab (channel reading:fetchPreview).
// Fetches the page head so the renderer can read OpenGraph title/description/image,
// with oEmbed fallbacks for providers whose pages block scrapers (YouTube, X, ...).
// Safety: http/https only, no credentials, no private/loopback/link-local hosts,
// redirects re-validated (max 3), 512 KB cap, 8 s timeout, no cookies/auth.
// The transport is injected so the validator runs under plain Node tests.
const https = require("node:https");
const http = require("node:http");
const dns = require("node:dns");

const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 8000;
const MAX_REDIRECTS = 3;
const MAX_URL_LEN = 2048;
const UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 Stride";

function isPrivateIp(ip) {
  if (!ip) return true;
  const s = String(ip).toLowerCase();
  if (s === "::1" || s.startsWith("fe80:") || s.startsWith("fc") || s.startsWith("fd")) return true;
  const m = s.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return s.includes(":") ? false : true;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || a >= 224;
}

function parseAllowed(raw) {
  if (typeof raw !== "string" || !raw || raw.length > MAX_URL_LEN) return null;
  let u;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password) return null;
  const host = u.hostname.toLowerCase();
  if (!host || host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":")) return isPrivateIp(host) ? null : u;
  return u;
}

async function hostIsPublic(hostname) {
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname) || hostname.includes(":")) return !isPrivateIp(hostname);
  try {
    const records = await dns.promises.lookup(hostname, { all: true });
    return records.length > 0 && records.every((r) => !isPrivateIp(r.address));
  } catch { return false; }
}

function defaultRequest(u, { maxBytes, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const lib = u.protocol === "https:" ? https : http;
    const req = lib.request({
      method: "GET", protocol: u.protocol, hostname: u.hostname,
      port: u.port ? Number(u.port) : (u.protocol === "https:" ? 443 : 80),
      path: u.pathname + u.search,
      headers: { Accept: "text/html,application/json;q=0.9,*/*;q=0.5", "User-Agent": UA, "Accept-Encoding": "identity", "Accept-Language": "en,ar;q=0.8" },
      agent: false, timeout: timeoutMs,
    }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400) { res.resume(); resolve({ status, location: typeof res.headers.location === "string" ? res.headers.location : "", body: Buffer.alloc(0), contentType: "" }); return; }
      const chunks = []; let size = 0;
      res.on("data", (c) => { size += c.length; if (size > maxBytes) { req.destroy(); resolve({ status, location: "", body: Buffer.concat(chunks), contentType: String(res.headers["content-type"] || ""), truncated: true }); } else chunks.push(c); });
      res.on("end", () => resolve({ status, location: "", body: Buffer.concat(chunks), contentType: String(res.headers["content-type"] || "") }));
      res.on("error", () => reject("network"));
    });
    req.on("timeout", () => { req.destroy(); reject("timeout"); });
    req.on("error", () => reject("network"));
    req.end();
  });
}

async function fetchText(raw, { request = defaultRequest, maxBytes = MAX_BYTES, timeoutMs = TIMEOUT_MS, checkHost = hostIsPublic } = {}) {
  let u = parseAllowed(raw);
  if (!u) return { ok: false, reason: "bad-url" };
  let timer; const deadline = new Promise((_, rej) => { timer = setTimeout(() => rej("timeout"), timeoutMs); });
  try {
    for (let hops = 0; ; hops++) {
      if (!(await checkHost(u.hostname))) return { ok: false, reason: "blocked-host" };
      const r = await Promise.race([request(u, { maxBytes, timeoutMs }), deadline]);
      if (r.status >= 300 && r.status < 400) {
        if (hops >= MAX_REDIRECTS) return { ok: false, reason: "too-many-redirects" };
        let next = null; try { next = r.location ? parseAllowed(new URL(r.location, u).toString()) : null; } catch { next = null; }
        if (!next) return { ok: false, reason: "redirect-blocked" };
        u = next; continue;
      }
      if (r.status !== 200) return { ok: false, reason: "http-status", status: r.status, finalUrl: u.toString() };
      return { ok: true, status: 200, text: r.body.toString("utf8"), finalUrl: u.toString(), contentType: r.contentType || "" };
    }
  } catch (e) {
    return { ok: false, reason: e === "timeout" ? "timeout" : "network" };
  } finally { clearTimeout(timer); }
}

// Providers with a public oEmbed endpoint; used when the page itself gives no usable preview.
const OEMBED = [
  { hosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be", "music.youtube.com"], endpoint: "https://www.youtube.com/oembed?format=json&url=" },
  { hosts: ["x.com", "www.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com"], endpoint: "https://publish.twitter.com/oembed?omit_script=1&url=" },
  { hosts: ["vimeo.com", "www.vimeo.com"], endpoint: "https://vimeo.com/api/oembed.json?url=" },
  { hosts: ["open.spotify.com"], endpoint: "https://open.spotify.com/oembed?url=" },
  { hosts: ["soundcloud.com", "www.soundcloud.com"], endpoint: "https://soundcloud.com/oembed?format=json&url=" },
];

function oembedEndpointFor(raw) {
  const u = parseAllowed(raw);
  if (!u) return null;
  const hit = OEMBED.find((p) => p.hosts.includes(u.hostname.toLowerCase()));
  return hit ? hit.endpoint + encodeURIComponent(u.toString()) : null;
}

/** Page HTML first; if that fails and the provider has oEmbed, return the oEmbed JSON instead. */
async function fetchPreview(raw, opts = {}) {
  const page = await fetchText(raw, opts);
  const endpoint = oembedEndpointFor(raw);
  if (page.ok && !endpoint) return { ...page, kind: "html" };
  if (endpoint) {
    const oe = await fetchText(endpoint, opts);
    if (oe.ok) return { ...oe, kind: "oembed", finalUrl: parseAllowed(raw).toString() };
    if (page.ok) return { ...page, kind: "html" };
    return oe;
  }
  return page;
}

module.exports = { fetchPreview, fetchText, parseAllowed, isPrivateIp, oembedEndpointFor, MAX_BYTES, TIMEOUT_MS };
