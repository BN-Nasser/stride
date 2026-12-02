import test from "node:test";
import assert from "node:assert/strict";
import { buildTargetDaysPatch } from "./habitEditor";

// The web habit editor writes only targetDays (days-per-week stepper), clamped 1-7.

test("patch carries only a clamped targetDays", () => {
  assert.deepEqual(buildTargetDaysPatch(4), { targetDays: 4 });
  assert.deepEqual(Object.keys(buildTargetDaysPatch(4)), ["targetDays"]);
});

test("clamped 1-7, invalid input falls back to 7 (daily)", () => {
  for (const [input, expected] of [[1, 1], [7, 7], [0, 7], [9, 7], ["3", 3], [undefined, 7]]) {
    assert.deepEqual(buildTargetDaysPatch(input), { targetDays: expected }, String(input));
  }
});
