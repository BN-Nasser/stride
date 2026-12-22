// Runs with: npx tsx --test packages/shared/src/utils/repeatLegacy.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { nextLegacyRepeatDate } from "./repeat";

test("monthly from the 31st lands on the short month's last day instead of sliding into March", () => {
  assert.equal(nextLegacyRepeatDate("2027-01-31", "monthly"), "2027-02-28");
  assert.equal(nextLegacyRepeatDate("2028-01-31", "monthly"), "2028-02-29"); // leap year
  assert.equal(nextLegacyRepeatDate("2027-03-31", "monthly"), "2027-04-30");
});

test("monthly keeps the day when the next month has it", () => {
  assert.equal(nextLegacyRepeatDate("2027-02-28", "monthly"), "2027-03-28");
  assert.equal(nextLegacyRepeatDate("2027-01-15", "monthly"), "2027-02-15");
});

test("daily and weekly move by whole days and never touch the clock", () => {
  assert.equal(nextLegacyRepeatDate("2027-12-31", "daily"), "2028-01-01");
  assert.equal(nextLegacyRepeatDate("2027-12-28", "weekly"), "2028-01-04");
});

test("weekdays skips Friday, because the work week runs Saturday to Thursday", () => {
  assert.equal(nextLegacyRepeatDate("2026-12-24", "weekdays"), "2026-12-26"); // Thursday to Saturday
  assert.equal(nextLegacyRepeatDate("2026-12-25", "weekdays"), "2026-12-26"); // Friday to Saturday
});

test("none and junk leave the date alone", () => {
  assert.equal(nextLegacyRepeatDate("2027-01-31", "none"), "2027-01-31");
  assert.equal(nextLegacyRepeatDate("2027-01-31", undefined), "2027-01-31");
  assert.equal(nextLegacyRepeatDate("not-a-date", "monthly"), "not-a-date");
});
