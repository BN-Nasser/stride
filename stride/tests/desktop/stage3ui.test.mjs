// Stage 3 UI (synthetic): 12/24h time display, device-local Hijri settings,
// Egypt holidays, and the read-only Google Calendar ICS link, all against a
// fake localStorage and injected fetchers. No real URL is ever fetched.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage3ui.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

function fakeLocalStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    keys: () => [...m.keys()],
  };
}

const store = fakeLocalStorage();
globalThis.localStorage = store;
globalThis.window = { localStorage: store, addEventListener() {}, dispatchEvent() {} };

const { timePref, timeLang, fmtClock, fmtStoredTime, fmtDateTime } = await import("../../apps/desktop/src/utils/timeDisplay.js");
const { readHijriSettings, setHijriSettings, HIJRI_SETTINGS_KEY } = await import("../../apps/desktop/src/hooks/hijriSettings.js");
const {
  normalizeIcsUrl, readGcalUrl, gcalEvents, gcalStatus,
  saveGcalLink, refreshGcal, clearGcalLink, GCAL_ICS_URL_KEY,
} = await import("../../apps/desktop/src/hooks/gcalLink.js");
const { hijriDate, hijriNote, holidaysOn, holidayLabel, normalizeHijriAdjust } = await import("@stride/shared");

const FAKE_URL = "webcal://example.invalid/private/basic.ics";
const SAMPLE_ICS = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "UID:synthetic-1@test",
  "DTSTART:20300115T100000Z",
  "DTEND:20300115T110000Z",
  "SUMMARY:Synthetic standup",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:synthetic-2@test",
  "DTSTART;VALUE=DATE:20300116",
  "SUMMARY:Synthetic all-day",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");
const okFetcher = async () => ({ ok: true, text: async () => SAMPLE_ICS });
const failFetcher = async () => ({ ok: false });

// ── 12/24h display ──

test("timePref follows the synced settings.timeFormat, defaulting to 24h", () => {
  assert.equal(timePref({}), "24h");
  assert.equal(timePref({ timeFormat: "12h" }), "12h");
  assert.equal(timePref({ timeFormat: "24h" }), "24h");
  assert.equal(timePref({ timeFormat: "weird" }), "24h");
});

test("fmtStoredTime and fmtClock honor the 12/24h preference", () => {
  const s12 = { timeFormat: "12h" }, s24 = { timeFormat: "24h" };
  assert.equal(fmtStoredTime("17:30", s12), "5:30 PM");
  assert.equal(fmtStoredTime("17:30", s24), "17:30");
  assert.equal(fmtStoredTime("0:05", s12), "12:05 AM");
  assert.equal(fmtClock(0, s12), "12:00 AM");
  assert.equal(fmtClock(13 * 60 + 15, s24), "13:15");
  assert.equal(fmtStoredTime("not-a-time", s24), "not-a-time");
});

test("fmtDateTime uses the pref and language", () => {
  const d = new Date(2030, 0, 15, 17, 30);
  assert.ok(fmtDateTime(d, { timeFormat: "12h", lang: "en" }).includes("5:30 PM"));
  assert.ok(fmtDateTime(d, { timeFormat: "24h", lang: "en" }).includes("17:30"));
  assert.equal(timeLang({ lang: "ar" }), "ar");
  assert.equal(timeLang({}), "en");
});

// ── Hijri (device-local only) ──

test("hijri settings default off and persist device-local, never into synced settings", () => {
  store.clear();
  assert.deepEqual(readHijriSettings(), { enabled: false, adjust: 0 });
  setHijriSettings({ enabled: true, adjust: -1 });
  assert.deepEqual(readHijriSettings(), { enabled: true, adjust: -1 });
  assert.equal(store.getItem("stride_settings"), null, "no synced settings write");
  assert.deepEqual(store.keys(), [HIJRI_SETTINGS_KEY]);
});

test("hijri settings snap an invalid adjust to 0 and tolerate corrupt storage", () => {
  setHijriSettings({ enabled: true, adjust: 99 });
  assert.equal(readHijriSettings().adjust, 0);
  store.setItem(HIJRI_SETTINGS_KEY, "{broken");
  assert.deepEqual(readHijriSettings(), { enabled: false, adjust: 0 });
});

test("hijriDate returns a calculated display label and the note mentions calculation", () => {
  const h = hijriDate(new Date(2030, 0, 15), 0, "en");
  assert.ok(h && typeof h.label === "string" && h.label.length > 0);
  assert.equal(h.calculated, true);
  assert.ok(/calculat/i.test(hijriNote("en")) || hijriNote("ar").includes("حساب"));
  assert.equal(normalizeHijriAdjust(99), 0);
  assert.equal(normalizeHijriAdjust(1), 1);
  assert.equal(normalizeHijriAdjust(-1), -1);
});

// ── Holidays (Egypt, expected labels preserved) ──

test("holidaysOn finds Egyptian public holidays and labels keep the (expected) marker", () => {
  const jan25 = holidaysOn(new Date(2030, 0, 25), 0);
  assert.ok(jan25.length >= 1, "Jan 25 is an Egyptian holiday");
  const lab = holidayLabel(jan25[0], "en");
  assert.ok(lab.length > 0);
  const movable = holidaysOn(new Date(2030, 0, 15), 0);
  for (const h of movable) if (h.expected) assert.ok(holidayLabel(h, "en").includes("(expected)"));
});

// ── Google Calendar read-only link ──

test("normalizeIcsUrl accepts https/webcal, rewrites webcal to https, rejects the rest", () => {
  assert.equal(normalizeIcsUrl("webcal://example.invalid/a.ics"), "https://example.invalid/a.ics");
  assert.equal(normalizeIcsUrl(" https://example.invalid/a.ics "), "https://example.invalid/a.ics");
  assert.equal(normalizeIcsUrl("http://example.invalid/a.ics"), null);
  assert.equal(normalizeIcsUrl("ftp://example.invalid/a.ics"), null);
  assert.equal(normalizeIcsUrl(""), null);
  assert.equal(normalizeIcsUrl(42), null);
});

test("saveGcalLink stores the secret device-local and parses synthetic events in memory", async () => {
  store.clear();
  clearGcalLink();
  const r = await saveGcalLink(FAKE_URL, okFetcher);
  assert.equal(r.ok, true);
  assert.equal(r.count, 2);
  assert.equal(store.getItem(GCAL_ICS_URL_KEY), "https://example.invalid/private/basic.ics");
  assert.equal(store.getItem("stride_settings"), null, "secret never enters synced settings");
  assert.deepEqual(store.keys(), [GCAL_ICS_URL_KEY]);
  assert.equal(gcalEvents().length, 2);
  assert.equal(gcalEvents()[0].summary, "Synthetic standup");
  assert.equal(gcalStatus(), "ok");
});

test("a failed fetch reports a generic error that never echoes the URL", async () => {
  store.clear();
  clearGcalLink();
  const r = await saveGcalLink(FAKE_URL, failFetcher);
  assert.equal(r.ok, false);
  assert.equal(r.reason, "fetch-failed");
  assert.equal(gcalStatus(), "error");
  assert.equal(gcalEvents().length, 0);
  assert.ok(!String(r.reason).includes("example.invalid"), "no URL in error reason");
  assert.equal(readGcalUrl(), "https://example.invalid/private/basic.ics", "URL kept for retry, device-local only");
});

test("the desktop bridge (strideDesktop.fetchIcs) is preferred over window.fetch", async () => {
  store.clear();
  clearGcalLink();
  let called = 0;
  globalThis.window.strideDesktop = { fetchIcs: async () => { called++; return { ok: true, status: 200, text: SAMPLE_ICS }; } };
  const r = await saveGcalLink(FAKE_URL);
  assert.equal(r.ok, true);
  assert.equal(called, 1, "bridge used, not window.fetch");
  assert.equal(gcalEvents().length, 2);
  delete globalThis.window.strideDesktop;
});

test("a revoked secret URL (http-status 404) maps to link-invalid and never echoes the URL", async () => {
  store.clear();
  clearGcalLink();
  globalThis.window.strideDesktop = { fetchIcs: async () => ({ ok: false, reason: "http-status", status: 404 }) };
  const r = await saveGcalLink(FAKE_URL);
  assert.equal(r.ok, false);
  assert.equal(r.reason, "link-invalid");
  assert.ok(!String(r.reason).includes("example.invalid"));
  delete globalThis.window.strideDesktop;
});

test("clearGcalLink wipes the secret and events; refresh without a URL is a no-op", async () => {
  await saveGcalLink(FAKE_URL, okFetcher);
  clearGcalLink();
  assert.equal(readGcalUrl(), "");
  assert.equal(gcalEvents().length, 0);
  const r = await refreshGcal(failFetcher);
  assert.equal(r.ok, false);
  assert.equal(r.reason, "empty");
});

