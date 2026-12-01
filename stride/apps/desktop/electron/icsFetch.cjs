"use strict";
// Read-only Google Calendar ICS fetch for the main window (channel calendar:fetchIcs). Purpose-built, NOT a general fetch:
//  - https only, host exactly calendar.google.com (no IPs, no localhost, no other hosts, no custom port, no credentials in the URL),
//    path must start with /calendar/ical/
//  - GET only, no cookies, no auth headers, no request body
//  - redirects only to the same host over https, at most 2
//  - 5 MB cap, 15 s timeout
//  - the URL is a secret: it is never logged and never appears in a returned reason (reasons are fixed codes)
// The transport is injected (request) so the validator and limits run under plain Node tests with a stub and no network.
const https = require("node:https");

const HOST = "calendar.google.com";
const PATH_PREFIX = "/calendar/ical/";
const MAX_BYTES = 5 * 1024 * 1024;
const TIMEOUT_MS = 15000;
const MAX_REDIRECTS = 2;
const MAX_URL_LEN = 2048;

/** Returns a URL object or null. strictPath: also require the /calendar/ical/ prefix (first request only). */
function parseAllowed(raw, strictPath) {
  if (typeof raw !== "string" || !raw || raw.length > MAX_URL_LEN) return null;
  let u;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (u.protocol !== "https:" || u.hostname !== HOST) return null;
  if (u.port && u.port !== "443") return null;
  if (u.username || u.password) return null;
  if (strictPath && !u.pathname.startsWith(PATH_PREFIX)) return null;
  return u;
}
const validateIcsUrl = (raw) => !!parseAllowed(raw, true);

/** Default transport: one https GET, no redirects followed here. Resolves {status, location, body(Buffer)} or rejects with a code string. */
function defaultRequest(u, { maxBytes, timeoutMs }) {
  return new Promise((resolve, reject) => {
    const req = https.request({ method: "GET", protocol: u.protocol, hostname: u.hostname, port: 443, path: u.pathname + u.search,
      headers: { Accept: "text/calendar, text/plain;q=0.8", "User-Agent": "Stride", "Accept-Encoding": "identity" }, agent: false, timeout: timeoutMs }, (res) => {
      const status = res.statusCode || 0;
      if (status >= 300 && status < 400) { res.resume(); resolve({ status, location: typeof res.headers.location === "string" ? res.headers.location : "", body: Buffer.alloc(0) }); return; }
      const chunks = []; let size = 0;
      res.on("data", (c) => { size += c.length; if (size > maxBytes) { req.destroy(); reject("too-large"); } else chunks.push(c); });
      res.on("end", () => resolve({ status, location: "", body: Buffer.concat(chunks) }));
      res.on("error", () => reject("network"));
    });
    req.on("timeout", () => { req.destroy(); reject("timeout"); });
    req.on("error", () => reject("network"));
    req.end();
  });
}

/** @returns {Promise<{ok:true,status:number,text:string}|{ok:false,reason:string,status?:number}>} Reasons are fixed codes, never the URL. */
async function fetchIcs(raw, { request = defaultRequest, maxBytes = MAX_BYTES, timeoutMs = TIMEOUT_MS } = {}) {
  let u = parseAllowed(raw, true);
  if (!u) return { ok: false, reason: "bad-url" };
  let timer; const deadline = new Promise((_, rej) => { timer = setTimeout(() => rej("timeout"), timeoutMs); });
  try {
    for (let hops = 0; ; hops++) {
      const r = await Promise.race([request(u, { maxBytes, timeoutMs }), deadline]);
      if (r.status >= 300 && r.status < 400) {
        if (hops >= MAX_REDIRECTS) return { ok: false, reason: "too-many-redirects" };
        let next = null; try { next = r.location ? parseAllowed(new URL(r.location, u).toString(), false) : null; } catch { next = null; }
        if (!next) return { ok: false, reason: "redirect-blocked" };
        u = next; continue;
      }
      if (r.status !== 200) return { ok: false, reason: "http-status", status: r.status };
      if (r.body.length > maxBytes) return { ok: false, reason: "too-large" };
      const text = r.body.toString("utf8");
      if (!/^\s*BEGIN:VCALENDAR/i.test(text)) return { ok: false, reason: "not-ics" };
      return { ok: true, status: 200, text };
    }
  } catch (e) {
    return { ok: false, reason: e === "too-large" || e === "timeout" ? e : "network" };
  } finally { clearTimeout(timer); }
}

module.exports = { fetchIcs, validateIcsUrl, HOST, PATH_PREFIX, MAX_BYTES, TIMEOUT_MS, MAX_REDIRECTS };
