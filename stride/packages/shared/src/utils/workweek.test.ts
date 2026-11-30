// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_WEEKEND, isWeekendDay, workDays, nextWorkdayKey, weekendOrDefault } from "./workweek";
test("default weekend is Friday only", () => {
  assert.deepEqual([...DEFAULT_WEEKEND], [5]);
  assert.equal(isWeekendDay(5), true);
  for (const d of [6, 0, 1, 2, 3, 4]) assert.equal(isWeekendDay(d), false);
});
test("work week is Saturday to Thursday", () => assert.deepEqual(workDays(), [6, 0, 1, 2, 3, 4]));
test("bad settings fall back to Friday", () => {
  for (const v of [undefined, null, "5", [], [9], [0,1,2,3,4,5,6], [1.5]]) assert.deepEqual(weekendOrDefault(v), [5]);
  assert.deepEqual(weekendOrDefault([6, 5, 5]), [5, 6]);
});
test("next work day skips Friday", () => {
  assert.equal(nextWorkdayKey("2026-11-26"), "2026-11-28"); // Thu -> Sat
  assert.equal(nextWorkdayKey("2026-11-27"), "2026-11-28"); // Fri -> Sat
  assert.equal(nextWorkdayKey("2026-11-28"), "2026-11-29"); // Sat -> Sun
  assert.equal(nextWorkdayKey("2026-11-26", [5, 6]), "2026-11-29"); // custom Fri+Sat
});
