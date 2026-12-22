// Runs with: npx tsx --test packages/shared/src/utils/repeatLegacy.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { nextLegacyRepeatDate, pinRuleToDueDate, repeatFieldsForDate, previewDates } from "./repeat";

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

test("a monthly task created on the 29th, 30th or 31st remembers the day", () => {
  const f = repeatFieldsForDate("monthly", null, "2027-01-31");
  assert.equal(f.repeat, "none");
  assert.deepEqual(f.repeatRule, { freq: "monthly", interval: 1, byMonthDay: 31 });
  // and with that rule the series stays on the 31st, taking the short month's last day where it must
  assert.deepEqual(previewDates(f.repeatRule!, "2027-01-31", 4), ["2027-02-28", "2027-03-31", "2027-04-30", "2027-05-31"]);
  assert.deepEqual(previewDates(repeatFieldsForDate("monthly", null, "2028-01-29").repeatRule!, "2028-01-29", 2), ["2028-02-29", "2028-03-29"]);
});

test("a monthly task created on the 28th or earlier stays a plain monthly, so older clients still repeat it", () => {
  assert.deepEqual(repeatFieldsForDate("monthly", null, "2027-01-15"), { repeat: "monthly" });
  assert.deepEqual(repeatFieldsForDate("monthly", null, "2027-01-28"), { repeat: "monthly" });
});

test("a day the user already chose is left alone", () => {
  assert.deepEqual(pinRuleToDueDate({ freq: "monthly", interval: 1, byMonthDay: -1 }, "2027-01-31").byMonthDay, -1);
  assert.deepEqual(pinRuleToDueDate({ freq: "monthly", interval: 1, byNthWeekday: { n: 2, weekday: 2 } }, "2027-01-31").byNthWeekday, { n: 2, weekday: 2 });
  assert.deepEqual(pinRuleToDueDate({ freq: "weekly", interval: 1 }, "2027-01-31"), { freq: "weekly", interval: 1 });
});

test("no due date, or a broken one, leaves the rule as it was", () => {
  assert.deepEqual(repeatFieldsForDate("monthly", null, undefined), { repeat: "monthly" });
  assert.deepEqual(repeatFieldsForDate("monthly", null, "2027-02-31"), { repeat: "monthly" });
  assert.deepEqual(repeatFieldsForDate("none", null, "2027-01-31"), { repeat: "none" });
});
