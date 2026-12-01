import test from "node:test";
import assert from "node:assert/strict";
import { parseQuickAdd } from "../../packages/shared/src/utils/quickAdd.ts";

const NOW = "2026-11-29"; // a Sunday
const p = (s: string, o: any = {}) => parseQuickAdd(s, { now: NOW, ...o });

test("no phrases: title untouched, nothing set", () => {
  for (const s of ["Buy milk", "اشتري لبن", "Call Mom about the trip to Rome", "Read chapter 5", "  spaced   out  "]) {
    const r = p(s);
    assert.equal(r.title, s.trim().replace(/\s+/g, " "), s);
    assert.equal(r.dueDate, undefined, s);
    assert.equal(r.dueTime, undefined, s);
    assert.equal(r.repeatRule, undefined, s);
    assert.deepEqual(r.matches, [], s);
  }
  assert.equal(p("").title, "");
  assert.equal(p(null as any).title, "");
});

test("english relative dates", () => {
  assert.deepEqual([p("Pay rent today").dueDate, p("Pay rent today").title], ["2026-11-29", "Pay rent"]);
  assert.equal(p("Pay rent tomorrow").dueDate, "2026-11-30");
  assert.equal(p("Pay rent tmrw").dueDate, "2026-11-30");
  assert.equal(p("Pay rent day after tomorrow").dueDate, "2026-12-01");
  assert.equal(p("Pay rent the day after tomorrow").title, "Pay rent");
  assert.equal(p("Pay rent in 3 days").dueDate, "2026-12-02");
  assert.equal(p("Pay rent in 2 weeks").dueDate, "2026-12-13");
  assert.equal(p("Pay rent in 2 months").dueDate, "2027-01-29");
  assert.equal(p("Pay rent next week").dueDate, "2026-12-06");
  assert.equal(p("Pay rent next month").dueDate, "2026-12-29");
});

test("english weekdays: bare, on, next, this; short forms need a cue", () => {
  assert.equal(p("Gym sunday").dueDate, "2026-11-29"); // today is Sunday: bare means today
  assert.equal(p("Gym next sunday").dueDate, "2026-12-06");
  assert.equal(p("Gym monday").dueDate, "2026-11-30");
  assert.equal(p("Gym on friday").dueDate, "2026-12-04");
  assert.equal(p("Gym on friday").title, "Gym");
  assert.equal(p("Gym this saturday").dueDate, "2026-12-05");
  assert.equal(p("Gym on fri").dueDate, "2026-12-04");
  assert.equal(p("I sat down and read").dueDate, undefined);
  assert.equal(p("Fix the mon report").dueDate, undefined);
  assert.equal(p("Wed meeting notes").dueDate, undefined);
});

test("english absolute dates", () => {
  assert.equal(p("Visa dec 5").dueDate, "2026-12-05");
  assert.equal(p("Visa December 5th").dueDate, "2026-12-05");
  assert.equal(p("Visa 5 december").dueDate, "2026-12-05");
  assert.equal(p("Visa 5th of dec").dueDate, "2026-12-05");
  assert.equal(p("Visa jan 3").dueDate, "2027-01-03"); // already past this year: next year
  assert.equal(p("Visa nov 29").dueDate, "2026-11-29"); // today counts
  assert.equal(p("Visa nov 28").dueDate, "2027-11-28");
  assert.equal(p("Visa dec 5 2028").dueDate, "2028-12-05");
  assert.equal(p("Visa 2026-12-24").dueDate, "2026-12-24");
  assert.equal(p("Visa feb 30").dueDate, undefined); // impossible date is not a date
  assert.equal(p("Visa 2026-02-30").dueDate, undefined);
  assert.equal(p("Visa may").dueDate, undefined);
  assert.equal(p("Visa dec 5").title, "Visa");
});

test("slash dates are day first by default; the order can be flipped or switched off", () => {
  assert.equal(p("Visa 5/12").dueDate, "2026-12-05");
  assert.equal(p("Visa 5/12", { dateOrder: "none" }).dueDate, undefined);
  assert.equal(p("Visa 5/12", { dateOrder: "dmy" }).dueDate, "2026-12-05");
  assert.equal(p("Visa 5/12", { dateOrder: "mdy" }).dueDate, "2027-05-12");
  assert.equal(p("Visa 25/12/2027", { dateOrder: "dmy" }).dueDate, "2027-12-25");
  assert.equal(p("Visa 13/13", { dateOrder: "dmy" }).dueDate, undefined);
});

test("english times", () => {
  const t = (s: string) => p(s).dueTime;
  assert.equal(t("Call at 5pm"), "17:00");
  assert.equal(t("Call at 5:30 pm"), "17:30");
  assert.equal(t("Call 5:30pm"), "17:30");
  assert.equal(t("Call at 9am"), "09:00");
  assert.equal(t("Call 12am"), "00:00");
  assert.equal(t("Call 12pm"), "12:00");
  assert.equal(t("Call 17:45"), "17:45");
  assert.equal(t("Call at 08:05"), "08:05");
  assert.equal(t("Call at 17"), "17:00");
  assert.equal(t("Call noon"), "12:00");
  assert.equal(t("Call at 5"), undefined); // ambiguous, not parsed
  assert.equal(t("Call 13pm"), undefined);
  assert.equal(t("Call 25:00"), undefined);
  assert.equal(t("Call 7:75"), undefined);
  assert.equal(p("Call at 5pm").title, "Call");
  assert.equal(p("Read 5 pages").dueTime, undefined);
});

test("date and time together, any order", () => {
  for (const s of ["Call mom tomorrow at 5pm", "Call mom at 5pm tomorrow", "tomorrow 5pm Call mom"]) {
    const r = p(s);
    assert.equal(r.dueDate, "2026-11-30", s);
    assert.equal(r.dueTime, "17:00", s);
    assert.equal(r.title, "Call mom", s);
  }
});

test("english repeats", () => {
  const rr = (s: string) => p(s).repeatRule;
  assert.deepEqual(rr("Water plants every day"), { freq: "daily", interval: 1 });
  assert.deepEqual(rr("Water plants daily"), { freq: "daily", interval: 1 });
  assert.deepEqual(rr("Water plants every 2 days"), { freq: "daily", interval: 2 });
  assert.deepEqual(rr("Review every week"), { freq: "weekly", interval: 1 });
  assert.deepEqual(rr("Review every 3 weeks"), { freq: "weekly", interval: 3 });
  assert.deepEqual(rr("Rent every month"), { freq: "monthly", interval: 1 });
  assert.deepEqual(rr("Rent every year"), { freq: "yearly", interval: 1 });
  assert.deepEqual(rr("Standup every weekday"), { freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] });
  assert.deepEqual(rr("Gym every monday"), { freq: "weekly", interval: 1, byWeekday: [1] });
  assert.deepEqual(rr("Gym every mon wed fri"), { freq: "weekly", interval: 1, byWeekday: [1, 3, 5] });
  assert.deepEqual(rr("Gym every monday, wednesday and friday"), { freq: "weekly", interval: 1, byWeekday: [1, 3, 5] });
  assert.deepEqual(rr("Gym every 2 weeks on tuesday"), { freq: "weekly", interval: 2, byWeekday: [2] });
  assert.deepEqual(rr("Rent every 15th"), { freq: "monthly", interval: 1, byMonthDay: 15 });
  assert.deepEqual(rr("Rent monthly on the 1st"), { freq: "monthly", interval: 1, byMonthDay: 1 });
  assert.deepEqual(rr("Close books every last day of the month"), { freq: "monthly", interval: 1, byMonthDay: -1 });
  assert.deepEqual(rr("Water plants every 3 days after completion"), { freq: "daily", interval: 3, mode: "completion" });
  assert.deepEqual(rr("Water plants every week after I finish"), { freq: "weekly", interval: 1, mode: "completion" });
  assert.equal(p("Water plants every day").title, "Water plants");
  assert.equal(p("Gym every mon wed fri").title, "Gym");
  assert.equal(rr("Every now and then I think"), undefined);
});

test("a weekly repeat with no date starts on the next matching day (today counts)", () => {
  assert.equal(p("Gym every monday").dueDate, "2026-11-30");
  assert.equal(p("Church every sunday").dueDate, "2026-11-29");
  assert.equal(p("Standup every weekday").dueDate, "2026-11-30");
  assert.equal(p("Gym every monday starting dec 14").dueDate, "2026-12-14"); // explicit date wins
  assert.equal(p("Water plants every day").dueDate, undefined); // no date given: not invented
});

test("repeat phrase is not read as a date, and a date next to a repeat still works", () => {
  const r = p("Report every friday at 4pm");
  assert.deepEqual(r.repeatRule, { freq: "weekly", interval: 1, byWeekday: [5] });
  assert.equal(r.dueTime, "16:00");
  assert.equal(r.dueDate, "2026-12-04");
  assert.equal(r.title, "Report");
  const r2 = p("Pay rent dec 1 every month");
  assert.equal(r2.dueDate, "2026-12-01");
  assert.deepEqual(r2.repeatRule, { freq: "monthly", interval: 1 });
  assert.equal(r2.title, "Pay rent");
});

test("priority and tags", () => {
  const r = p("Finish deck !high #work #q4-plan tomorrow");
  assert.equal(r.priority, "high");
  assert.deepEqual(r.tags, ["work", "q4-plan"]);
  assert.equal(r.dueDate, "2026-11-30");
  assert.equal(r.title, "Finish deck");
  assert.equal(p("Wow!high").priority, undefined);
  assert.equal(p("a #").tags.length, 0);
  assert.deepEqual(p("x #work #work").tags, ["work"]);
  assert.equal(p("Fix C#").tags.length, 0);
  assert.equal(p("urgent !urgent").priority, "urgent");
  assert.equal(p("!medium thing").priority, "medium");
  assert.equal(p("!low thing").priority, "low");
  assert.equal(p("!unknown thing").priority, undefined);
});

test("numeric priority !1 !2 !3 alongside word forms", () => {
  assert.equal(p("Finish deck !1").priority, "high");
  assert.equal(p("Finish deck !2").priority, "medium");
  assert.equal(p("Finish deck !3").priority, "low");
  assert.equal(p("Finish deck !1").title, "Finish deck");
  assert.equal(p("Finish deck !high").priority, "high");
  assert.equal(p("Finish deck !medium").priority, "medium");
  assert.equal(p("Finish deck !med").priority, "medium");
  assert.equal(p("Finish deck !low").priority, "low");
  // not inside a longer token, not a multi-digit number
  assert.equal(p("Wow!1").priority, undefined);
  assert.equal(p("Room !12").priority, undefined);
  assert.equal(p("!0 thing").priority, undefined);
  // Arabic input unaffected; numeric form works in an Arabic query
  const r = p("اشتري لبن !1 غدًا");
  assert.equal(r.priority, "high");
  assert.equal(r.dueDate, "2026-11-30");
  assert.equal(r.title, "اشتري لبن");
  assert.equal(p("مهمة !منخفض #عمل").priority, "low");
  // same weight, longer span wins the tie: the word form beats !N, loser stays in the title
  const q = p("Do it !1 !low");
  assert.equal(q.priority, "low");
  assert.equal(q.title, "Do it !1");
});

test("cancelling a recognised phrase leaves it in the title", () => {
  const r = p("Call mom tomorrow at 5pm", { disable: ["date"] });
  assert.equal(r.dueDate, undefined);
  assert.equal(r.dueTime, "17:00");
  assert.equal(r.title, "Call mom tomorrow");
  assert.equal(p("Gym every monday", { disable: ["repeat"] }).repeatRule, undefined);
  assert.equal(p("Gym every monday", { disable: ["repeat"] }).dueDate, "2026-11-30"); // the weekday is then read as a date
  assert.equal(p("Finish deck !high #work", { disable: ["priority", "tag"] }).title, "Finish deck !high #work");
});

test("match spans point into the original text", () => {
  const s = "Call mom tomorrow at 5pm";
  const r = p(s);
  for (const m of r.matches) assert.equal(s.slice(m.start, m.end), m.text);
  assert.deepEqual(r.matches.map((m) => m.kind).sort(), ["date", "time"]);
  const ar = "اشتري لبن بكرة الساعة ٥ مساءً";
  const ra = p(ar);
  for (const m of ra.matches) assert.equal(ar.slice(m.start, m.end), m.text);
});

test("arabic relative dates (including Egyptian wording)", () => {
  assert.deepEqual([p("اشتري لبن اليوم").dueDate, p("اشتري لبن اليوم").title], ["2026-11-29", "اشتري لبن"]);
  assert.equal(p("اشتري لبن بكرة").dueDate, "2026-11-30");
  assert.equal(p("اشتري لبن بكرا").dueDate, "2026-11-30");
  assert.equal(p("اشتري لبن غداً").dueDate, "2026-11-30");
  assert.equal(p("اشتري لبن غدا").dueDate, "2026-11-30");
  assert.equal(p("اشتري لبن بعد بكرة").dueDate, "2026-12-01");
  assert.equal(p("اشتري لبن بعد غد").dueDate, "2026-12-01");
  assert.equal(p("اشتري لبن بعد 3 أيام").dueDate, "2026-12-02");
  assert.equal(p("اشتري لبن بعد ٣ ايام").dueDate, "2026-12-02");
  assert.equal(p("اشتري لبن بعد يومين").dueDate, "2026-12-01");
  assert.equal(p("اشتري لبن بعد أسبوعين").dueDate, "2026-12-13");
  assert.equal(p("اشتري لبن بعد شهر").dueDate, undefined); // bare "بعد شهر" is not handled; see limitations
  assert.equal(p("اشتري لبن الأسبوع الجاي").dueDate, "2026-12-06");
  assert.equal(p("اشتري لبن الشهر القادم").dueDate, "2026-12-29");
});

test("arabic weekdays", () => {
  assert.equal(p("مذاكرة يوم الجمعة").dueDate, "2026-12-04");
  assert.equal(p("مذاكرة يوم الجمعة").title, "مذاكرة");
  assert.equal(p("مذاكرة الجمعة").dueDate, "2026-12-04");
  assert.equal(p("مذاكرة السبت").dueDate, "2026-12-05");
  assert.equal(p("مذاكرة الأحد").dueDate, "2026-11-29"); // today is Sunday
  assert.equal(p("مذاكرة الأحد الجاي").dueDate, "2026-12-06");
  assert.equal(p("مذاكرة الإثنين").dueDate, "2026-11-30");
  assert.equal(p("مذاكرة الاتنين").dueDate, "2026-11-30");
  assert.equal(p("مذاكرة الثلاثاء").dueDate, "2026-12-01");
  assert.equal(p("مذاكرة الاربعاء").dueDate, "2026-12-02");
  assert.equal(p("مذاكرة الخميس").dueDate, "2026-12-03");
  assert.equal(p("قابلت احد الاصدقاء").dueDate, undefined); // "احد" = someone, not Sunday
  assert.equal(p("حجزت سبت").dueDate, undefined); // bare short form needs "يوم" or "ال"
});

test("arabic absolute dates and months", () => {
  assert.equal(p("سفر 5 ديسمبر").dueDate, "2026-12-05");
  assert.equal(p("سفر ٥ ديسمبر").dueDate, "2026-12-05");
  assert.equal(p("سفر 5 كانون الاول").dueDate, "2026-12-05");
  assert.equal(p("سفر يناير 3").dueDate, "2027-01-03");
  assert.equal(p("سفر 3 يناير 2028").dueDate, "2028-01-03");
  assert.equal(p("سفر 5 ديسمبر").title, "سفر");
  assert.equal(p("بيت ابي").dueDate, undefined); // "اب" is not treated as the month August
});

test("arabic times", () => {
  const t = (s: string) => p(s).dueTime;
  assert.equal(t("اتصل بماما الساعة 5 مساء"), "17:00");
  assert.equal(t("اتصل بماما الساعة ٥ مساءً"), "17:00");
  assert.equal(t("اتصل بماما الساعة 5 م"), "17:00");
  assert.equal(t("اتصل بماما الساعة 9 ص"), "09:00");
  assert.equal(t("اتصل بماما الساعة 9 الصبح"), "09:00");
  assert.equal(t("اتصل بماما 5 العصر"), "17:00");
  assert.equal(t("اتصل بماما الساعة 12 ظهرا"), "12:00");
  assert.equal(t("اتصل بماما الساعة 10 بالليل"), "22:00");
  assert.equal(t("اتصل بماما الساعة ٠٨:٣٠"), "08:30");
  assert.equal(t("اتصل بماما الساعة 17:45"), "17:45");
  assert.equal(t("اتصل بماما الساعة 5"), undefined);
  assert.equal(p("اتصل بماما بكرة الساعة ٥ مساءً").title, "اتصل بماما");
  assert.equal(p("اتصل بماما بكرة الساعة ٥ مساءً").dueDate, "2026-11-30");
});

test("arabic repeats", () => {
  const rr = (s: string) => p(s).repeatRule;
  assert.deepEqual(rr("سقي النباتات كل يوم"), { freq: "daily", interval: 1 });
  assert.deepEqual(rr("سقي النباتات يوميا"), { freq: "daily", interval: 1 });
  assert.deepEqual(rr("سقي النباتات كل يومين"), { freq: "daily", interval: 2 });
  assert.deepEqual(rr("سقي النباتات كل 3 أيام"), { freq: "daily", interval: 3 });
  assert.deepEqual(rr("سقي النباتات كل ٣ ايام"), { freq: "daily", interval: 3 });
  assert.deepEqual(rr("مراجعة كل أسبوع"), { freq: "weekly", interval: 1 });
  assert.deepEqual(rr("مراجعة أسبوعيا"), { freq: "weekly", interval: 1 });
  assert.deepEqual(rr("مراجعة كل أسبوعين"), { freq: "weekly", interval: 2 });
  assert.deepEqual(rr("ايجار كل شهر"), { freq: "monthly", interval: 1 });
  assert.deepEqual(rr("ايجار شهريا"), { freq: "monthly", interval: 1 });
  assert.deepEqual(rr("زكاة كل سنة"), { freq: "yearly", interval: 1 });
  assert.deepEqual(rr("جيم كل سبت"), { freq: "weekly", interval: 1, byWeekday: [6] });
  assert.deepEqual(rr("جيم كل سبت وثلاثاء"), { freq: "weekly", interval: 1, byWeekday: [2, 6] });
  assert.deepEqual(rr("جيم كل اسبوعين يوم السبت"), { freq: "weekly", interval: 2, byWeekday: [6] });
  assert.deepEqual(rr("اجتماع كل ايام العمل"), { freq: "weekly", interval: 1, byWeekday: [0, 1, 2, 3, 4] }); // Egypt: Sunday to Thursday
  assert.deepEqual(p("اجتماع كل ايام العمل", { workWeek: [1, 2, 3, 4, 5] }).repeatRule, { freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] });
  assert.deepEqual(rr("Standup every weekday"), { freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] }); // English stays Monday to Friday
  assert.deepEqual(rr("سقي النباتات كل 3 ايام بعد الانجاز"), { freq: "daily", interval: 3, mode: "completion" });
  assert.equal(p("سقي النباتات كل يوم").title, "سقي النباتات");
  assert.equal(p("جيم كل سبت").title, "جيم");
  assert.equal(p("جيم كل سبت").dueDate, "2026-12-05");
});

test("mixed Arabic and English in one line", () => {
  const r = p("Meeting مع أحمد tomorrow الساعة 3 م #عمل !high");
  assert.equal(r.dueDate, "2026-11-30");
  assert.equal(r.dueTime, "15:00");
  assert.deepEqual(r.tags, ["عمل"]);
  assert.equal(r.priority, "high");
  assert.equal(r.title, "Meeting مع أحمد");
});

test("hostile or odd input never throws and never produces invalid dates", () => {
  const nasty = ["a".repeat(5000), "tomorrow ".repeat(200), "every ".repeat(300), "٠".repeat(1000), "\u0000\u200f\u202e بكرة", "in 99999 days", "in 9999 years", "dec 0", "dec 32", "0/0", "99/99/9999", "every 0 days", "every 99999 days", "#".repeat(500), "!".repeat(500), "😀 tomorrow 😀", "بكرة\n الساعة 5 م\n"];
  for (const s of nasty) {
    const t0 = Date.now();
    const r = p(s, { dateOrder: "dmy" });
    assert.ok(Date.now() - t0 < 500, "slow input: " + s.slice(0, 20));
    if (r.dueDate) assert.match(r.dueDate, /^\d{4}-\d{2}-\d{2}$/);
    if (r.dueTime) assert.match(r.dueTime, /^\d{2}:\d{2}$/);
    for (const m of r.matches) assert.equal(s.slice(m.start, m.end), m.text);
  }
  assert.equal(p("every 0 days").repeatRule, undefined);
  assert.equal(p("in 99999 days").dueDate === undefined || /^\d{4}-/.test(p("in 99999 days").dueDate!), true);
  assert.equal(p("😀 tomorrow 😀").title, "😀 😀");
});

test("only the first date, time, repeat and priority are taken; extras stay in the title", () => {
  const r = p("Trip tomorrow dec 5");
  assert.ok(r.dueDate === "2026-11-30" || r.dueDate === "2026-12-05");
  assert.ok(r.title.length > 4);
  const q = p("Do it !high !low");
  assert.equal(q.priority, "high");
  assert.equal(q.title, "Do it !low");
});
