// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 7: statistics summary bar and weekly habit strip. Pure logic, REAL in Node. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../../packages/shared/src/utils/statsSummary";

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const at = (d, h = 12) => Date.parse(`${d}T${String(h).padStart(2, "0")}:00:00Z`);
const TODAY = "2026-12-03"; // Thursday

test("statsSummaryCounts counts tasks, completed, lists and distinct active days", () => {
  const tasks = [
    { done: true, completedOn: "2026-12-01", folderId: "a" },
    { done: true, completedAt: at("2026-12-02"), listId: "b" },
    { done: false, folderId: "a" },
    { done: false },
  ];
  const records = [{ startedAt: at("2026-12-02", 9) }, { startedAt: at("2026-12-03", 9) }];
  const habits = { "2026-11-30": { h1: true, h2: false }, "2026-12-01": { h1: 0 }, "2026-12-03": { h2: 2 } };
  const c = S.statsSummaryCounts(tasks, records, habits, dayOf);
  assert.deepEqual(c, { tasks: 4, completed: 2, lists: 2, activeDays: 4 }); // 11-30, 12-01, 12-02, 12-03
});

test("statsSummaryCounts survives empty and junk input", () => {
  assert.deepEqual(S.statsSummaryCounts(undefined, null, undefined, dayOf), { tasks: 0, completed: 0, lists: 0, activeDays: 0 });
  const c = S.statsSummaryCounts([null, 5, { done: true }], [null, { startedAt: NaN }], { x: null, y: "bad" }, dayOf);
  assert.equal(c.completed, 1);
  assert.equal(c.activeDays, 0);
});

test("weeklyHabitStrip: Saturday-first week holding today, states per day", () => {
  const habits = { "2026-11-28": { a: true, b: true }, "2026-11-29": { a: true }, "2026-12-03": { a: 1, b: 3 } };
  const w = S.weeklyHabitStrip(["a", "b"], habits, TODAY);
  assert.deepEqual(w.map((d) => d.day), ["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
  assert.deepEqual(w.map((d) => d.weekday), [6, 0, 1, 2, 3, 4, 5]);
  assert.deepEqual(w.map((d) => d.state), ["all", "some", "none", "none", "none", "all", "future"]);
  assert.equal(w[5].isToday, true);
  assert.equal(w.filter((d) => d.isToday).length, 1);
});

test("weeklyHabitStrip: week start setting, bad value falls back to Saturday, today on the first day", () => {
  assert.equal(S.weeklyHabitStrip(["a"], {}, TODAY, 1)[0].day, "2026-11-30");
  assert.equal(S.weeklyHabitStrip(["a"], {}, TODAY, 99)[0].day, "2026-11-28");
  const sat = S.weeklyHabitStrip(["a"], {}, "2026-11-28");
  assert.equal(sat[0].day, "2026-11-28");
  assert.equal(sat[0].isToday, true);
  assert.equal(sat[1].state, "future");
});

test("weeklyHabitStrip: ids not in the list are ignored, no habits means no 'all'", () => {
  const w = S.weeklyHabitStrip(["a"], { "2026-12-01": { zzz: true } }, TODAY);
  assert.equal(w[3].state, "none");
  const e = S.weeklyHabitStrip([], { "2026-12-01": { a: true } }, TODAY);
  assert.ok(e.every((d) => d.state !== "all" && d.total === 0));
});
