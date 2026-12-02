// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import { clampTargetDays, habitWeekProgress } from "./habitWeek";

// Week-progress math: Saturday week start, fully-done days only, days-per-week clamp.
// Synthetic data only. Saturday 2026-11-28 .. Friday 2026-12-04; today Wednesday 2026-12-02.
const TODAY = "2026-12-02";
const SAT = "2026-11-28";
const FRI_BEFORE = "2026-11-27";

test("counts only fully done days this week (measured target rule)", () => {
  const habits = { [SAT]: { h: 8 }, "2026-11-29": { h: 3 }, [TODAY]: { h: 10 } };
  assert.deepEqual(habitWeekProgress(habits, "h", TODAY, { target: 8, targetDays: 5 }), { done: 2, target: 5 });
});

test("week starts on Saturday: Friday before the start does not count", () => {
  const habits = { [FRI_BEFORE]: { h: true }, [SAT]: { h: true } };
  assert.equal(habitWeekProgress(habits, "h", TODAY).done, 1);
});

test("legacy boolean days and empty maps", () => {
  assert.deepEqual(habitWeekProgress({}, "h", TODAY), { done: 0, target: 7 });
  assert.equal(habitWeekProgress({ [TODAY]: { h: true } }, "h", TODAY).done, 1);
});

test("days-per-week goal clamped like the desktop writer", () => {
  for (const [input, expected] of [[undefined, 7], [null, 7], ["", 7], ["abc", 7], [0, 7], [3, 3], ["5", 5], [9, 7], [-2, 1]]) {
    assert.equal(clampTargetDays(input), expected, String(input));
  }
});
