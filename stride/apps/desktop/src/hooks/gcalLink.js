// Stage 3: Google Calendar READ-ONLY secret ICS link, desktop only. The URL is
// DEVICE-LOCAL (stride_gcal_ics_url_v1): never in settings/sync/extras/selective
// sync/backups/logs, never written back to Google. Events are parsed with the
// shared parseIcs and kept in memory only. Tests never fetch a real URL.
import { useSyncExternalStore } from "react";
import { parseIcs } from "@stride/shared";

export const GCAL_ICS_URL_KEY = "stride_gcal_ics_url_v1";

// Accept only a plain https ICS/webcal URL; anything else is rejected (never stored).
export function normalizeIcsUrl(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s || s.length > 2048) return null;
  const m = /^(https:\/\/|webcal:\/\/)(\S+)$/i.exec(s);
  if (!m) return null;
  return "https://" + m[2];
}

let events = [];
let status = "idle"; // idle | loading | ok | error
let lastReason = ""; // fixed reason codes only; the URL is never stored here
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());

function readUrl() { try { return window.localStorage.getItem(GCAL_ICS_URL_KEY) || ""; } catch { return ""; } }
export function readGcalUrl() { return readUrl(); }
export function gcalEvents() { return events; }
export function gcalStatus() { return status; }
export function gcalReason() { return lastReason; }

export function clearGcalLink() {
  try { window.localStorage.removeItem(GCAL_ICS_URL_KEY); } catch { /* ignore */ }
  events = []; status = "idle"; lastReason = ""; emit();
}

export async function saveGcalLink(rawUrl, fetcher) {
  const url = normalizeIcsUrl(rawUrl);
  if (!url) { status = "error"; emit(); return { ok: false, reason: "invalid-url" }; }
  try { window.localStorage.setItem(GCAL_ICS_URL_KEY, url); } catch { /* session only */ }
  return refreshGcal(fetcher);
}

// fetcher is injectable so tests pass a synthetic ICS source and no real URL is
// ever fetched there; the app passes window.fetch.
// Prefer the desktop bridge (calendar:fetchIcs) when present; fall back to the
// renderer fetch. The bridge replies {ok, status, text} with fixed reason codes.
function defaultFetcher() {
  if (typeof window !== "undefined" && window.strideDesktop && typeof window.strideDesktop.fetchIcs === "function") {
    return async (url) => {
      const r = await window.strideDesktop.fetchIcs(url);
      if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || "network", status: r && r.status };
      return { ok: true, text: async () => r.text };
    };
  }
  return typeof window !== "undefined" && window.fetch ? window.fetch.bind(window) : null;
}

export async function refreshGcal(fetcher) {
  const url = readUrl();
  if (!url) { events = []; status = "idle"; lastReason = ""; emit(); return { ok: false, reason: "empty" }; }
  const f = fetcher || defaultFetcher();
  if (!f) { status = "error"; lastReason = "no-fetch"; emit(); return { ok: false, reason: "no-fetch" }; }
  status = "loading"; lastReason = ""; emit();
  try {
    const res = await f(url);
    if (!res || !res.ok) {
      events = []; status = "error";
      // A revoked secret URL comes back as http-status 404: the UI may word it "link no longer valid".
      lastReason = res && res.reason === "http-status" && res.status === 404 ? "link-invalid" : "fetch-failed";
      emit();
      return { ok: false, reason: lastReason };
    }
    const text = await res.text();
    events = parseIcs(text);
    status = "ok"; lastReason = ""; emit();
    return { ok: true, count: events.length };
  } catch {
    events = []; status = "error"; lastReason = "fetch-failed"; emit();
    return { ok: false, reason: "fetch-failed" };
  }
}

function subscribe(cb) {
  listeners.add(cb);
  const onStorage = (e) => { if (!e || e.key === null || e.key === GCAL_ICS_URL_KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
let cachedSnapshot = { url: readUrl(), events, status, reason: lastReason };
function snapshot() {
  const url = readUrl();
  if (url !== cachedSnapshot.url || events !== cachedSnapshot.events || status !== cachedSnapshot.status || lastReason !== cachedSnapshot.reason) {
    cachedSnapshot = { url, events, status, reason: lastReason };
  }
  return cachedSnapshot;
}
export function useGcalLink() {
  return useSyncExternalStore(subscribe, snapshot, () => cachedSnapshot);
}
