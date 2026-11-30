// ICS fetch validator + limits. Plain Node with a STUB transport: no network, no real calendar URL (synthetic ids only).
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { fetchIcs, validateIcsUrl } = require("../../apps/desktop/electron/icsFetch.cjs");

const GOOD = "https://calendar.google.com/calendar/ical/synthetic-id%40example.test/private-0000synthetic/basic.ics";
const ICS = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n";
const stub = (...steps) => { const seen = []; const fn = async (u, o) => { seen.push(u.toString()); const s = steps.shift(); if (typeof s === "function") return s(u, o); return s; }; fn.seen = seen; return fn; };
const ok = (body = ICS) => ({ status: 200, location: "", body: Buffer.from(body) });

test("validator allows only https calendar.google.com /calendar/ical/", () => {
  assert.equal(validateIcsUrl(GOOD), true);
  assert.equal(validateIcsUrl(GOOD.replace("calendar.google.com", "calendar.google.com:443")), true);
  for (const bad of [
    "http://calendar.google.com/calendar/ical/x/basic.ics", "webcal://calendar.google.com/calendar/ical/x/basic.ics", "file:///etc/passwd", "ftp://calendar.google.com/calendar/ical/x",
    "https://evil.example/calendar/ical/x/basic.ics", "https://calendar.google.com.evil.example/calendar/ical/x", "https://evilcalendar.google.com/calendar/ical/x",
    "https://calendar.google.com@evil.example/calendar/ical/x", "https://user:pw@calendar.google.com/calendar/ical/x",
    "https://127.0.0.1/calendar/ical/x", "https://localhost/calendar/ical/x", "https://10.0.0.5/calendar/ical/x", "https://[::1]/calendar/ical/x", "https://169.254.169.254/calendar/ical/x",
    "https://calendar.google.com:8443/calendar/ical/x", "https://calendar.google.com/other/path", "https://calendar.google.com/", "https://www.google.com/calendar/ical/x", "",
    "not a url", null, undefined, 5, {}, "https://calendar.google.com/calendar/ical/" + "a".repeat(3000),
  ]) assert.equal(validateIcsUrl(bad), false, String(bad).slice(0, 60));
});
test("invalid URL never reaches the transport", async () => {
  const req = stub(ok()); const r = await fetchIcs("https://evil.example/calendar/ical/x", { request: req });
  assert.deepEqual(r, { ok: false, reason: "bad-url" }); assert.equal(req.seen.length, 0);
});
test("success returns text; request is GET-shaped (transport sees only the URL)", async () => {
  const req = stub(ok()); const r = await fetchIcs(GOOD, { request: req });
  assert.equal(r.ok, true); assert.equal(r.status, 200); assert.ok(r.text.startsWith("BEGIN:VCALENDAR")); assert.equal(req.seen[0], GOOD);
});
test("redirects: same host ok up to 2, third refused, other host or http refused", async () => {
  const redir = (loc) => ({ status: 302, location: loc, body: Buffer.alloc(0) });
  const same = "https://calendar.google.com/calendar/ical/moved/basic.ics";
  assert.equal((await fetchIcs(GOOD, { request: stub(redir(same), redir("/calendar/ical/again/basic.ics"), ok()) })).ok, true);
  assert.equal((await fetchIcs(GOOD, { request: stub(redir(same), redir(same), redir(same), ok()) })).reason, "too-many-redirects");
  for (const loc of ["https://evil.example/x", "http://calendar.google.com/calendar/ical/x", "https://127.0.0.1/", "https://calendar.google.com@evil.example/", "file:///etc/passwd", ""])
    assert.equal((await fetchIcs(GOOD, { request: stub(redir(loc), ok()) })).reason, "redirect-blocked", loc);
});
test("non-200, non-ICS, oversize and timeout map to fixed codes", async () => {
  assert.deepEqual(await fetchIcs(GOOD, { request: stub({ status: 404, location: "", body: Buffer.alloc(0) }) }), { ok: false, reason: "http-status", status: 404 });
  assert.equal((await fetchIcs(GOOD, { request: stub(ok("<html>hi</html>")) })).reason, "not-ics");
  assert.equal((await fetchIcs(GOOD, { request: stub(ok(ICS + "x".repeat(2000))), maxBytes: 1000 })).reason, "too-large");
  assert.equal((await fetchIcs(GOOD, { request: stub(async () => { throw "too-large"; }) })).reason, "too-large");
  assert.equal((await fetchIcs(GOOD, { request: stub(() => new Promise(() => {})), timeoutMs: 30 })).reason, "timeout");
  assert.equal((await fetchIcs(GOOD, { request: stub(async () => { throw new Error("connect ECONNREFUSED " + GOOD); }) })).reason, "network");
});
test("the URL never appears in any returned value", async () => {
  const outs = [await fetchIcs(GOOD, { request: stub(async () => { throw new Error(GOOD); }) }), await fetchIcs(GOOD, { request: stub({ status: 500, location: "", body: Buffer.alloc(0) }) }),
    await fetchIcs(GOOD, { request: stub({ status: 302, location: "https://evil.example/?u=" + GOOD, body: Buffer.alloc(0) }) }), await fetchIcs("https://evil.example/" + GOOD)];
  for (const o of outs) { const s = JSON.stringify(o); assert.equal(s.includes("private-0000synthetic"), false); assert.equal(s.includes("evil.example"), false); }
});
