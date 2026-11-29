import test from "node:test";
import assert from "node:assert/strict";
import { parseQuickAdd } from "../../packages/shared/src/utils/quickAdd.ts";
import { advanceOnComplete, nextDateAfter, previewDates, normalizeRule, toTaskRepeatFields, readTaskRepeat, isDateKey, weekdayOf, addDays } from "../../packages/shared/src/utils/repeat.ts";

// Small deterministic PRNG so failures reproduce.
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32); }

const WORDS = ["Call", "mom", "tomorrow", "today", "at", "5pm", "17:30", "every", "day", "week", "month", "monday", "mon", "wed", "and", "on", "next", "in", "3", "days", "dec", "5th", "of", "!high", "#tag", "بكرة", "اليوم", "الساعة", "٥", "مساء", "م", "كل", "يوم", "أسبوعين", "السبت", "يناير", "بعد", "ايام", "2026-12-24", "after", "completion", "noon", "weekday", "15th", "last", "نص", "x", ",", ".", "😀", "\n", "  "];

test("fuzz: parser invariants over 4000 random lines", () => {
  const r = rng(12345);
  for (let i = 0; i < 4000; i++) {
    const n = 1 + Math.floor(r() * 12);
    const s = Array.from({ length: n }, () => WORDS[Math.floor(r() * WORDS.length)]).join(r() < 0.8 ? " " : "");
    const res = parseQuickAdd(s, { now: "2026-11-29", dateOrder: (["dmy", "mdy", "none", undefined] as const)[Math.floor(r() * 4)] });
    if (res.dueDate) assert.ok(isDateKey(res.dueDate), `${s} -> ${res.dueDate}`);
    if (res.dueTime) assert.match(res.dueTime, /^([01]\d|2[0-3]):[0-5]\d$/, s);
    let last = -1;
    for (const m of res.matches) {
      assert.ok(m.start >= last && m.end > m.start && m.end <= s.length, `span order ${s}`);
      assert.equal(s.slice(m.start, m.end), m.text);
      last = m.end;
    }
    const kinds = res.matches.map((m) => m.kind).filter((k) => k !== "tag");
    assert.equal(new Set(kinds).size, kinds.length, `one match per kind: ${s}`);
    if (res.repeatRule) assert.deepEqual(normalizeRule(res.repeatRule), res.repeatRule, s);
    // nothing recognised: title is the tidied input
    if (res.matches.length === 0) assert.equal(res.title, s.replace(/\s+/g, " ").replace(/\s+([,.;:?،])/g, "$1").replace(/[\s,;،-]+$/u, "").replace(/^[\s,;،-]+/u, "").trim() || s.trim());
    // disabling every kind parses nothing
    const none = parseQuickAdd(s, { now: "2026-11-29", disable: ["date", "time", "repeat", "priority", "tag"] });
    assert.equal(none.matches.length, 0);
    assert.equal(none.dueDate, undefined);
  }
});

test("fuzz: repeat invariants over random rules", () => {
  const r = rng(777);
  for (let i = 0; i < 3000; i++) {
    const freq = (["daily", "weekly", "monthly", "yearly"] as const)[Math.floor(r() * 4)];
    const rule: any = { freq, interval: 1 + Math.floor(r() * 5) };
    if (freq === "weekly" && r() < 0.6) rule.byWeekday = Array.from({ length: 1 + Math.floor(r() * 4) }, () => Math.floor(r() * 7));
    if (freq === "monthly" && r() < 0.5) rule.byMonthDay = r() < 0.2 ? -1 : 1 + Math.floor(r() * 31);
    if (freq === "monthly" && r() < 0.2) { delete rule.byMonthDay; rule.byNthWeekday = { n: r() < 0.3 ? -1 : 1 + Math.floor(r() * 4), weekday: Math.floor(r() * 7) }; }
    const nr = normalizeRule(rule)!;
    assert.ok(nr, JSON.stringify(rule));
    let base = addDays("2026-01-01", Math.floor(r() * 1500));
    let prev = base;
    for (let k = 0; k < 12; k++) {
      const nxt = nextDateAfter(nr, base);
      assert.ok(nxt && isDateKey(nxt), `${JSON.stringify(nr)} from ${base}`);
      assert.ok(nxt! > base, `strictly increasing ${JSON.stringify(nr)} ${base} -> ${nxt}`);
      if (nr.freq === "weekly" && nr.byWeekday) assert.ok(nr.byWeekday.includes(weekdayOf(nxt!)), "weekday in set");
      if (nr.freq === "monthly" && nr.byNthWeekday) assert.equal(weekdayOf(nxt!), nr.byNthWeekday.weekday);
      prev = base; base = nxt!;
    }
    // storage round trip keeps the rule
    const f = toTaskRepeatFields(nr);
    assert.deepEqual(readTaskRepeat(f), nr);
    assert.ok(typeof f.repeat === "string");
    // previews agree with repeated advance
    const pv = previewDates(nr, "2026-12-01", 5);
    let cur = "2026-12-01", rr: any = nr;
    for (const d of pv) { const a = advanceOnComplete(rr, cur, cur)!; assert.equal(a.dueDate, d); cur = a.dueDate; rr = a.rule; }
  }
});

test("end to end: parse, store, complete, repeat", () => {
  const parsed = parseQuickAdd("Gym every mon wed fri at 7am", { now: "2026-11-29" });
  assert.deepEqual(parsed.repeatRule, { freq: "weekly", interval: 1, byWeekday: [1, 3, 5] });
  assert.equal(parsed.dueDate, "2026-11-30");
  assert.equal(parsed.dueTime, "07:00");
  const fields = toTaskRepeatFields(parsed.repeatRule!);
  assert.deepEqual(fields, { repeat: "none", repeatRule: { freq: "weekly", interval: 1, byWeekday: [1, 3, 5] } });
  const adv = advanceOnComplete(readTaskRepeat(fields)!, parsed.dueDate, "2026-11-30")!;
  assert.equal(adv.dueDate, "2026-12-02");
  const weekdays = parseQuickAdd("Standup every weekday", { now: "2026-11-29" });
  assert.deepEqual(toTaskRepeatFields(weekdays.repeatRule!), { repeat: "weekdays" }); // legacy shape stays legacy
  const daily = parseQuickAdd("Water plants every day tomorrow", { now: "2026-11-29" });
  assert.deepEqual(toTaskRepeatFields(daily.repeatRule!), { repeat: "daily" });
});
