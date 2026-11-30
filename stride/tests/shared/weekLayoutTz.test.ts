// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Run under several time zones: TZ=America/Los_Angeles, Africa/Cairo, Pacific/Auckland (and UTC). Results must not depend on TZ.
import test from "node:test";
import assert from "node:assert/strict";
import { weekStartKey, visibleDays, stepAnchor } from "../../packages/shared/src/utils/weekLayout";
import { addDaysKey, toDayKey } from "../../packages/shared/src/utils/dayKeys";

// Independent oracle: weekday by pure UTC arithmetic from the key's numbers.
const dow = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)).getUTCDay(); };
test("weekStartKey is correct for every weekStart over 2400 days (TZ independent)", () => {
  let n = 0;
  for (let i = 0; i < 400; i++) { const key = addDaysKey("2026-01-01", i); for (let ws = 0; ws < 7; ws++) { const s = weekStartKey(key, ws); assert.equal(dow(s), ws, `${key} ws=${ws} -> ${s}`); const back = (Date.parse(key) - Date.parse(s)) / 86400000; assert.ok(back >= 0 && back < 7, `${key} ${s}`); n++; } }
  assert.equal(n, 2800);
});
test("known dates: default Saturday, invalid weekStart normalises to Saturday", () => {
  assert.equal(weekStartKey("2026-11-30"), "2026-11-28"); assert.equal(weekStartKey("2026-11-28"), "2026-11-28"); assert.equal(weekStartKey("2026-11-27"), "2026-11-21");
  assert.equal(weekStartKey("2026-11-30", 0), "2026-11-29"); assert.equal(weekStartKey("2026-11-30", 1), "2026-11-30");
  for (const bad of [undefined, NaN, 7, -1, "1", null]) assert.equal(weekStartKey("2026-11-30", bad), "2026-11-28");
  assert.equal(weekStartKey("2027-01-01"), "2026-12-26"); assert.equal(weekStartKey("2026-03-08"), "2026-03-07"); // US DST day
});
test("visibleDays: week, month grid and stepAnchor do not depend on TZ", () => {
  assert.deepEqual(visibleDays("week", "2026-11-30"), ["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
  const m = visibleDays("month", "2026-11-15"); assert.equal(m[0], "2026-10-31"); assert.equal(m.length % 7, 0); assert.equal(m.length, 35); assert.equal(m.at(-1), "2026-12-04");
  const dec = visibleDays("month", "2026-12-10"); assert.equal(dec[0], "2026-11-28"); assert.equal(dec.at(-1), "2027-01-01"); assert.equal(dec.length, 35);
  const feb = visibleDays("month", "2026-02-10", 1); assert.equal(feb[0], "2026-01-26"); assert.equal(feb.length, 35);
  for (let i = 0; i < 24; i++) { const a = `${2026 + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}-15`; assert.equal(visibleDays("month", a).filter((k) => k.slice(0, 7) === a.slice(0, 7)).length, new Date(Date.UTC(+a.slice(0, 4), +a.slice(5, 7), 0)).getUTCDate(), a); assert.equal(dow(visibleDays("month", a)[0]), 6); }
  assert.equal(stepAnchor("month", "2026-01-31", 1), "2026-02-01"); assert.equal(stepAnchor("month", "2026-01-15", -1), "2025-12-01"); assert.equal(stepAnchor("month", "2026-12-31", 1), "2027-01-01");
  assert.equal(stepAnchor("week", "2026-11-30", 1), "2026-12-07"); assert.equal(stepAnchor("day", "2026-03-01", -1), "2026-02-28");
});
