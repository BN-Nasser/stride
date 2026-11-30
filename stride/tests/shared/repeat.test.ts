import test from "node:test";
import assert from "node:assert/strict";
import { addDays, addMonthsClamped, weekdayOf, normalizeRule, legacyToRule, ruleToLegacy, toTaskRepeatFields, readTaskRepeat, nextDateAfter, advanceOnComplete, previewDates, describeRule, isDateKey } from "../../packages/shared/src/utils/repeat.ts";

// Reference copy of the existing legacy rule (apps/desktop/src/utils/taskBoardHelpers.js nextDateFromRepeat) for parity checks.
function legacyNext(dateStr: string, rule: string): string {
  const d = new Date(dateStr + "T00:00:00");
  if (rule === "daily") d.setDate(d.getDate() + 1);
  if (rule === "weekdays") { d.setDate(d.getDate() + 1); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); }
  if (rule === "weekly") d.setDate(d.getDate() + 7);
  if (rule === "monthly") d.setMonth(d.getMonth() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

test("date helpers", () => {
  assert.equal(weekdayOf("2026-11-29"), 0); // Sunday
  assert.equal(weekdayOf("2026-12-01"), 2);
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2024-02-28", 1), "2024-02-29");
  assert.equal(addMonthsClamped("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonthsClamped("2024-01-31", 1), "2024-02-29");
  assert.equal(addMonthsClamped("2026-11-30", 3), "2027-02-28");
  assert.equal(addMonthsClamped("2026-01-15", -2), "2025-11-15");
  assert.ok(isDateKey("2024-02-29") && !isDateKey("2026-02-29") && !isDateKey("2026-13-01") && !isDateKey("x") && !isDateKey(null));
});

test("legacy parity: daily, weekdays, weekly match the existing function over two years", () => {
  let d = "2025-01-01";
  for (let i = 0; i < 800; i++, d = addDays(d, 1)) {
    for (const legacy of ["daily", "weekdays", "weekly"]) {
      assert.equal(nextDateAfter(legacyToRule(legacy)!, d), legacyNext(d, legacy), `${legacy} from ${d}`);
    }
  }
});

test("legacy monthly differs only at month ends (clamps instead of spilling into the next month)", () => {
  let diff = 0;
  let d = "2025-01-01";
  for (let i = 0; i < 800; i++, d = addDays(d, 1)) {
    const a = nextDateAfter(legacyToRule("monthly")!, d), b = legacyNext(d, "monthly");
    if (a !== b) {
      diff++;
      assert.ok(Number(d.slice(8)) >= 29, `only day 29-31 may differ: ${d}`);
      assert.ok(a! < b, "clamped date is earlier than the old overflow date");
    }
  }
  assert.ok(diff > 0);
  assert.equal(nextDateAfter(legacyToRule("monthly")!, "2026-01-31"), "2026-02-28");
  assert.equal(legacyNext("2026-01-31", "monthly"), "2026-03-03");
});

test("legacy round trip and storage shape", () => {
  for (const l of ["daily", "weekdays", "weekly", "monthly"]) {
    assert.equal(ruleToLegacy(legacyToRule(l)!), l);
    assert.deepEqual(toTaskRepeatFields(legacyToRule(l)), { repeat: l }); // old shape unchanged, no new field
    assert.deepEqual(readTaskRepeat({ repeat: l }), legacyToRule(l));
  }
  assert.equal(legacyToRule("none"), null);
  assert.equal(legacyToRule("every_2_days"), null);
  assert.equal(legacyToRule(undefined), null);
  assert.deepEqual(toTaskRepeatFields(null), { repeat: "none" });
  const custom = { freq: "daily" as const, interval: 2 };
  assert.deepEqual(toTaskRepeatFields(custom), { repeat: "none", repeatRule: custom });
  assert.deepEqual(readTaskRepeat({ repeat: "none", repeatRule: custom }), custom);
  assert.deepEqual(readTaskRepeat({ repeat: "daily", repeatRule: { freq: "bogus" } }), legacyToRule("daily"));
  assert.equal(readTaskRepeat(null), null);
  // completion mode, until, remaining and non-trivial rules are never expressed as legacy
  assert.equal(ruleToLegacy({ freq: "daily", interval: 1, mode: "completion" }), null);
  assert.equal(ruleToLegacy({ freq: "daily", interval: 1, until: "2027-01-01" }), null);
  assert.equal(ruleToLegacy({ freq: "weekly", interval: 1, byWeekday: [1, 3] }), null);
  assert.equal(ruleToLegacy({ freq: "monthly", interval: 1, byMonthDay: 15 }), null);
});

test("normalizeRule rejects junk and cleans input", () => {
  assert.equal(normalizeRule(null), null);
  assert.equal(normalizeRule("daily"), null);
  assert.equal(normalizeRule({ freq: "hourly", interval: 1 }), null);
  assert.equal(normalizeRule({ freq: "daily", interval: 5000 }), null);
  assert.deepEqual(normalizeRule({ freq: "daily", interval: 0 }), { freq: "daily", interval: 1 });
  assert.deepEqual(normalizeRule({ freq: "daily", interval: 2.5 }), { freq: "daily", interval: 1 });
  assert.deepEqual(normalizeRule({ freq: "weekly", interval: 1, byWeekday: [5, 1, 1, 9, -1, "x"] }), { freq: "weekly", interval: 1, byWeekday: [1, 5] });
  assert.deepEqual(normalizeRule({ freq: "daily", interval: 1, byWeekday: [1] }), { freq: "daily", interval: 1 }); // weekday only for weekly
  assert.deepEqual(normalizeRule({ freq: "monthly", interval: 1, byMonthDay: 32 }), { freq: "monthly", interval: 1 });
  assert.deepEqual(normalizeRule({ freq: "monthly", interval: 1, byMonthDay: -1 }), { freq: "monthly", interval: 1, byMonthDay: -1 });
  assert.deepEqual(normalizeRule({ freq: "daily", interval: 1, until: "2026-02-30" }), { freq: "daily", interval: 1 });
  assert.deepEqual(normalizeRule({ freq: "daily", interval: 1, remaining: -1 }), { freq: "daily", interval: 1 });
});

test("custom intervals", () => {
  assert.equal(nextDateAfter({ freq: "daily", interval: 3 }, "2026-12-30"), "2027-01-02");
  assert.equal(nextDateAfter({ freq: "weekly", interval: 2 }, "2026-11-29"), "2026-12-13");
  assert.equal(nextDateAfter({ freq: "monthly", interval: 3 }, "2026-11-30"), "2027-02-28");
  assert.equal(nextDateAfter({ freq: "yearly", interval: 1 }, "2024-02-29"), "2025-02-28");
  assert.equal(nextDateAfter({ freq: "yearly", interval: 4 }, "2024-02-29"), "2028-02-29");
  assert.equal(nextDateAfter({ freq: "daily", interval: 1 }, "not-a-date"), null);
  assert.equal(nextDateAfter({ freq: "nope" } as any, "2026-01-01"), null);
});

test("weekly on specific weekdays, with week alignment (week starts Monday)", () => {
  const mwf = { freq: "weekly" as const, interval: 1, byWeekday: [1, 3, 5] as any };
  assert.equal(nextDateAfter(mwf, "2026-11-30"), "2026-12-02"); // Mon -> Wed
  assert.equal(nextDateAfter(mwf, "2026-12-02"), "2026-12-04"); // Wed -> Fri
  assert.equal(nextDateAfter(mwf, "2026-12-04"), "2026-12-07"); // Fri -> Mon
  assert.equal(nextDateAfter(mwf, "2026-11-29"), "2026-11-30"); // Sun -> Mon
  // every 2 weeks on Tue and Thu: Tue 1 Dec -> Thu 3 Dec -> Tue 15 Dec (skips the week of 7 Dec)
  const biw = { freq: "weekly" as const, interval: 2, byWeekday: [2, 4] as any };
  assert.deepEqual(previewDates(biw, "2026-12-01", 4), ["2026-12-03", "2026-12-15", "2026-12-17", "2026-12-29"]);
  // week start Sunday changes alignment for a Sunday base
  const sunMon = { freq: "weekly" as const, interval: 2, byWeekday: [0, 1] as any };
  assert.equal(nextDateAfter(sunMon, "2026-11-29", { weekStart: 0 }), "2026-11-30"); // same Sunday-start week
  assert.equal(nextDateAfter(sunMon, "2026-11-30", { weekStart: 0 }), "2026-12-13"); // 2 weeks later, Sunday
  assert.equal(nextDateAfter(sunMon, "2026-11-29", { weekStart: 1 }), "2026-12-07"); // Sunday is the last day of its Monday-start week; the next week is block 1 (skipped by interval 2), so block 2 = 7 Dec
});

test("monthly by day, last day, nth weekday", () => {
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byMonthDay: 15 }, "2026-11-10"), "2026-11-15");
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byMonthDay: 15 }, "2026-11-15"), "2026-12-15");
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byMonthDay: 31 }, "2026-01-31"), "2026-02-28");
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byMonthDay: 31 }, "2026-02-28"), "2026-03-31");
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byMonthDay: -1 }, "2026-02-10"), "2026-02-28");
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byMonthDay: -1 }, "2026-02-28"), "2026-03-31");
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byNthWeekday: { n: 2, weekday: 2 } }, "2026-12-01"), "2026-12-08"); // 2nd Tuesday
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byNthWeekday: { n: 2, weekday: 2 } }, "2026-12-08"), "2027-01-12");
  assert.equal(nextDateAfter({ freq: "monthly", interval: 1, byNthWeekday: { n: -1, weekday: 5 } }, "2026-12-01"), "2026-12-25"); // last Friday
  assert.equal(nextDateAfter({ freq: "monthly", interval: 2, byNthWeekday: { n: 1, weekday: 1 } }, "2026-12-07"), "2027-02-01");
});

test("completion mode uses the completion day, due mode uses the due date", () => {
  const due = { freq: "daily" as const, interval: 3 };
  const comp = { freq: "daily" as const, interval: 3, mode: "completion" as const };
  assert.equal(advanceOnComplete(due, "2026-11-20", "2026-11-29")!.dueDate, "2026-11-23"); // overdue: no catch-up (existing behaviour)
  assert.equal(advanceOnComplete(comp, "2026-11-20", "2026-11-29")!.dueDate, "2026-12-02");
  assert.equal(advanceOnComplete(due, undefined, "2026-11-29")!.dueDate, "2026-12-02"); // no due date: from completion
  const monComp = { freq: "weekly" as const, interval: 1, byWeekday: [1] as any, mode: "completion" as const };
  assert.equal(advanceOnComplete(monComp, "2026-11-02", "2026-11-29")!.dueDate, "2026-11-30");
  assert.equal(advanceOnComplete({ freq: "monthly", interval: 1, mode: "completion" }, "2026-01-01", "2026-01-31")!.dueDate, "2026-02-28");
});

test("until and remaining end the series", () => {
  const r = { freq: "daily" as const, interval: 1, until: "2026-12-02" };
  assert.equal(advanceOnComplete(r, "2026-12-01", "2026-12-01")!.dueDate, "2026-12-02");
  assert.equal(advanceOnComplete(r, "2026-12-02", "2026-12-02"), null);
  const c = { freq: "daily" as const, interval: 1, remaining: 2 };
  const a1 = advanceOnComplete(c, "2026-12-01", "2026-12-01")!;
  assert.equal(a1.rule.remaining, 1);
  const a2 = advanceOnComplete(a1.rule, a1.dueDate, a1.dueDate)!;
  assert.equal(a2.rule.remaining, 0);
  assert.equal(advanceOnComplete(a2.rule, a2.dueDate, a2.dueDate), null);
  assert.deepEqual(previewDates(c, "2026-12-01", 10), ["2026-12-02", "2026-12-03"]);
  assert.equal(advanceOnComplete({ freq: "daily", interval: 1 }, "2026-12-01", "bad"), null);
  assert.equal(advanceOnComplete(null as any, "2026-12-01", "2026-12-01"), null);
});

test("previewDates is bounded", () => {
  assert.equal(previewDates({ freq: "daily", interval: 1 }, "2026-01-01", 1000).length, 366);
  assert.deepEqual(previewDates({ freq: "daily", interval: 1 }, "2026-01-01", -5), []);
  assert.deepEqual(previewDates({ freq: "daily", interval: 1 }, "bad", 3), []);
});

test("describeRule in English and Arabic", () => {
  assert.equal(describeRule({ freq: "daily", interval: 1 }), "Every day");
  assert.equal(describeRule({ freq: "weekly", interval: 2, byWeekday: [1, 3] }), "Every 2 weeks on Mon, Wed");
  assert.equal(describeRule({ freq: "monthly", interval: 1, byMonthDay: 22 }), "Every month on the 22nd");
  assert.equal(describeRule({ freq: "monthly", interval: 1, byMonthDay: 11 }), "Every month on the 11th");
  assert.equal(describeRule({ freq: "monthly", interval: 1, byNthWeekday: { n: -1, weekday: 5 } }), "Every month on the last Fri");
  assert.equal(describeRule({ freq: "daily", interval: 3, mode: "completion" }), "Every 3 days after completion");
  assert.equal(describeRule({ freq: "daily", interval: 1, until: "2026-12-31" }), "Every day until 2026-12-31");
  assert.equal(describeRule({ freq: "daily", interval: 1 }, "ar"), "كل يوم");
  assert.equal(describeRule({ freq: "daily", interval: 2 }, "ar"), "كل يومين");
  assert.equal(describeRule({ freq: "daily", interval: 5 }, "ar"), "كل 5 أيام");
  assert.equal(describeRule({ freq: "daily", interval: 12 }, "ar"), "كل 12 يومًا");
  assert.equal(describeRule({ freq: "weekly", interval: 1, byWeekday: [6, 2] }, "ar"), "كل أسبوع يوم الثلاثاء والسبت");
  assert.equal(describeRule({ freq: "weekly", interval: 1, mode: "completion" }, "ar"), "كل أسبوع بعد الإنجاز");
  assert.equal(describeRule({ freq: "x" } as any), "");
});
