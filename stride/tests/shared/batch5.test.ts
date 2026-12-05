// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 5: statistics screen view models. Pure logic, REAL in Node. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as P from "../../packages/shared/src/utils/statsPanels";

const fns = { dayOf: (ms) => new Date(ms).toISOString().slice(0, 10), minuteOf: (ms) => { const d = new Date(ms); return d.getUTCHours() * 60 + d.getUTCMinutes(); } };
const at = (d, h = 12, m = 0) => Date.parse(`${d}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00Z`);
const TODAY = "2026-12-03"; // Thursday

test("habitDaysToByHabit flips day->id into id->day and ignores junk", () => {
  const out = P.habitDaysToByHabit({ "2026-12-01": { a: true, b: 2 }, "2026-12-02": { a: true }, bad: null });
  assert.deepEqual(out, { a: { "2026-12-01": true, "2026-12-02": true }, b: { "2026-12-01": 2 } });
  assert.deepEqual(P.habitDaysToByHabit(undefined), {});
});

test("rangeBounds: week starts Saturday by default, setting changes it, bad value falls back", () => {
  assert.deepEqual(P.rangeBounds("week", TODAY), { from: "2026-11-28", to: "2026-12-04" });
  assert.deepEqual(P.rangeBounds("week", TODAY, 1), { from: "2026-11-30", to: "2026-12-06" });
  assert.deepEqual(P.rangeBounds("week", TODAY, 99), { from: "2026-11-28", to: "2026-12-04" });
  assert.deepEqual(P.rangeBounds("days30", TODAY), { from: "2026-11-04", to: TODAY });
  assert.deepEqual(P.rangeBounds("year", TODAY), { from: "2026-01-01", to: TODAY });
  assert.deepEqual(P.rangeBounds("custom", TODAY, 6, { from: "2026-12-02", to: "2026-11-30" }), { from: "2026-11-30", to: "2026-12-02" });
  assert.deepEqual(P.rangeBounds("custom", TODAY), { from: "2026-11-28", to: "2026-12-04" }); // no custom range given: this week
});

const tasks = [
  { done: true, completedOn: "2026-12-01", createdAt: at("2026-11-30") },
  { done: true, completedOn: "2026-12-01", createdAt: at("2026-12-01") },
  { done: true, completedOn: "2026-12-02" },
  { done: true, completedOn: "2026-11-24" }, // previous week
  { done: false, createdAt: at("2026-12-03") },
];
const records = [
  { startedAt: at("2026-12-01", 9), durationSec: 1500 },
  { startedAt: at("2026-12-02", 15), durationSec: 3000 },
  { startedAt: at("2026-11-25", 10), durationSec: 600 },
];
const habitDays = { "2026-12-01": { h1: true, h2: true }, "2026-12-02": { h1: true } };

test("buildStatsPanel week: Saturday first, 7 bars, numbers and best day", () => {
  const p = P.buildStatsPanel({ tasks, records, habitDays, today: TODAY, range: "week", dayOfMs: fns.dayOf });
  assert.equal(p.bars.length, 7);
  assert.equal(p.bars[0].key, "2026-11-28");
  assert.equal(p.bars[0].weekday, 6); // Saturday leads
  assert.equal(p.bars[6].weekday, 5); // Friday last
  assert.equal(p.completed, 3);
  assert.equal(p.created, 3);
  assert.equal(p.focusSec, 4500);
  assert.equal(p.habitLogs, 3);
  assert.equal(p.bestDay, "2026-12-01");
  assert.equal(p.bestDayCount, 2);
  assert.equal(p.bars.filter((b) => b.best).length, 1);
  assert.equal(p.bars.find((b) => b.best).key, "2026-12-01");
  assert.equal(p.completedDelta.abs, 2); // 3 now vs 1 before
  assert.equal(p.completedDelta.pct, 200);
  assert.equal(p.focusDelta.pct, 650);
  assert.equal(p.barUnit, "day");
  assert.equal(p.empty, false);
});

test("buildStatsPanel week with Monday start", () => {
  const p = P.buildStatsPanel({ tasks, records, habitDays, today: TODAY, range: "week", weekStart: 1, dayOfMs: fns.dayOf });
  assert.equal(p.bars[0].key, "2026-11-30");
  assert.equal(p.bars[0].weekday, 1);
});

test("buildStatsPanel year groups by month; empty data is flagged and safe", () => {
  const y = P.buildStatsPanel({ tasks, records, habitDays, today: TODAY, range: "year", dayOfMs: fns.dayOf });
  assert.equal(y.barUnit, "month");
  assert.equal(y.bars.length, 12);
  assert.equal(y.bars[0].key, "2026-01");
  assert.equal(y.bars[11].completed, 3);
  assert.equal(y.bars[10].completed, 1);
  const e = P.buildStatsPanel({ tasks: [], records: [], habitDays: {}, today: TODAY, range: "days30", dayOfMs: fns.dayOf });
  assert.equal(e.empty, true);
  assert.equal(e.bestDay, null);
  assert.equal(e.bars.length, 30);
  assert.equal(e.completedDelta.pct, null);
  const bad = P.buildStatsPanel({ tasks: null, records: null, habitDays: null, today: TODAY, range: "week", dayOfMs: fns.dayOf });
  assert.equal(bad.empty, true);
});

test("buildFocusPanel: trend, peak hour, yesterday timeline, year grid, Saturday lead blanks", () => {
  const recs = [
    { startedAt: at("2026-12-02", 10, 0), durationSec: 3600 },
    { startedAt: at("2026-12-02", 10, 30), durationSec: 1800 },
    { startedAt: at("2026-12-03", 14, 0), durationSec: 1200 },
    { startedAt: at("2026-11-23", 9, 0), durationSec: 900 },
    { startedAt: at("2026-12-01", 9, 0), durationSec: 0 },
    { startedAt: NaN, durationSec: 100 },
  ];
  const f = P.buildFocusPanel({ records: recs, today: TODAY, unit: "week", fns });
  assert.equal(f.trend.length, 8);
  assert.equal(f.trend[7].from, "2026-11-28");
  assert.equal(f.trend[7].sec, 3600 + 1800 + 1200);
  assert.equal(f.trend[6].sec, 900);
  assert.equal(f.trendMaxSec, 6600);
  assert.equal(f.peakHour, 10);
  assert.equal(f.yesterday, "2026-12-02");
  assert.equal(f.timeline.length, 2);
  assert.equal(f.grid.length, 365);
  assert.equal(f.year, 2026);
  assert.equal(f.gridLeadBlanks, 5); // Jan 1 2026 is a Thursday: five blank columns (Sat..Wed) come first
  assert.equal(P.buildFocusPanel({ records: recs, today: TODAY, unit: "week", weekStart: 0, fns }).gridLeadBlanks, 4);
  assert.equal(f.empty, false);
  const m = P.buildFocusPanel({ records: recs, today: TODAY, unit: "month", fns });
  assert.equal(m.trend.length, 6);
  assert.equal(m.trend[5].from, "2026-12-01");
  const e = P.buildFocusPanel({ records: [], today: TODAY, unit: "year", fns });
  assert.equal(e.empty, true);
  assert.equal(e.peakHour, null);
  assert.equal(e.timeline.length, 0);
});

test("localDayFns uses local fields", () => {
  const ms = new Date(2026, 11, 3, 23, 30).getTime();
  assert.equal(P.localDayFns.dayOf(ms), "2026-12-03");
  assert.equal(P.localDayFns.minuteOf(ms), 23 * 60 + 30);
});
