// Plain-node regression tests for the web calendar model.
// Run: node --experimental-strip-types calendarModel.test.mjs
import assert from "node:assert/strict";
import {
  dayKey,
  monthPrefix,
  shiftMonth,
  buildMonthCells,
  buildEventMap,
  eventsFor,
  dayCount,
  monthStats,
  dueMinutes,
  formatDueTime,
  sortDue,
  habitsDoneOn,
  monthHabitDone,
  priorityTone,
} from "./calendarModel.ts";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("PASS " + name);
}

test("dayKey and monthPrefix are zero padded, month is zero based", () => {
  assert.equal(dayKey(2026, 10, 5), "2026-11-05");
  assert.equal(dayKey(2026, 0, 31), "2026-01-31");
  assert.equal(monthPrefix(2026, 8), "2026-09");
});

test("shiftMonth crosses year boundaries both ways and never overflows the day", () => {
  assert.deepEqual(shiftMonth(2026, 11, 1), { year: 2027, month0: 0 });
  assert.deepEqual(shiftMonth(2026, 0, -1), { year: 2025, month0: 11 });
  assert.deepEqual(shiftMonth(2026, 0, 13), { year: 2027, month0: 1 });
  assert.deepEqual(shiftMonth(2026, 2, 0), { year: 2026, month0: 2 });
});

test("November 2026 starts on a Sunday: no leading blanks, 30 days, 12 trailing blanks", () => {
  const cells = buildMonthCells(2026, 10);
  assert.equal(cells.length, 42);
  assert.equal(cells[0].key, "2026-11-01");
  assert.equal(cells.filter((c) => c.key).length, 30);
  assert.equal(cells[29].key, "2026-11-30");
  assert.equal(cells[30].key, null);
});

test("December 2026 starts on a Tuesday: two leading blanks showing Nov 29 and 30", () => {
  const cells = buildMonthCells(2026, 11);
  assert.equal(cells.length, 42);
  assert.deepEqual(cells.slice(0, 2).map((c) => [c.day, c.key]), [[29, null], [30, null]]);
  assert.equal(cells[2].key, "2026-12-01");
  assert.equal(cells.filter((c) => c.key).length, 31);
});

test("February 2028 (leap year) has 29 dated cells", () => {
  assert.equal(buildMonthCells(2028, 1).filter((c) => c.key).length, 29);
  assert.equal(buildMonthCells(2027, 1).filter((c) => c.key).length, 28);
});

test("dueMinutes reads 24h, HH:MM:SS and 12h shapes, rejects the rest", () => {
  assert.equal(dueMinutes("14:05"), 845);
  assert.equal(dueMinutes("2:05 PM"), 845);
  assert.equal(dueMinutes("08:30:15"), 510);
  assert.equal(dueMinutes("12:00 AM"), 0);
  assert.equal(dueMinutes("12:30 PM"), 750);
  assert.equal(dueMinutes("24:00"), null);
  assert.equal(dueMinutes("13:00 PM"), null);
  assert.equal(dueMinutes("9:75"), null);
  assert.equal(dueMinutes("soon"), null);
  assert.equal(dueMinutes(""), null);
  assert.equal(dueMinutes(undefined), null);
  assert.equal(dueMinutes(1430), null);
});

test("formatDueTime shows 12h AM/PM and omits invalid values", () => {
  assert.equal(formatDueTime("00:00"), "12:00 AM");
  assert.equal(formatDueTime("12:00"), "12:00 PM");
  assert.equal(formatDueTime("23:59"), "11:59 PM");
  assert.equal(formatDueTime("09:05"), "9:05 AM");
  assert.equal(formatDueTime("bad"), null);
});

const T = (id, o = {}) => ({ id, title: id, done: false, ...o });

test("event map: due on dueDate, completed on another day, same-day completion not duplicated", () => {
  const tasks = [
    T("a", { dueDate: "2026-11-10" }),
    T("b", { dueDate: "2026-11-10", done: true, completedOn: "2026-11-12" }),
    T("c", { dueDate: "2026-11-10", done: true, completedOn: "2026-11-10" }),
    T("d", { done: false, completedOn: "2026-11-15" }),
    T("e"),
  ];
  const map = buildEventMap(tasks);
  assert.deepEqual(eventsFor(map, "2026-11-10").due.map((t) => t.id), ["a", "b", "c"]);
  assert.deepEqual(eventsFor(map, "2026-11-10").completed, []);
  assert.deepEqual(eventsFor(map, "2026-11-12").completed.map((t) => t.id), ["b"]);
  assert.equal(dayCount(eventsFor(map, "2026-11-10")), 3);
  assert.equal(dayCount(eventsFor(map, "2026-11-15")), 0);
  assert.equal(dayCount(eventsFor(map, "2026-11-20")), 0);
});

test("monthStats counts due items and done items (done due + completed elsewhere)", () => {
  const tasks = [
    T("a", { dueDate: "2026-11-10" }),
    T("b", { dueDate: "2026-11-10", done: true, completedOn: "2026-11-12" }),
    T("c", { dueDate: "2026-11-10", done: true, completedOn: "2026-11-10" }),
    T("x", { dueDate: "2026-12-01", done: true, completedOn: "2026-12-01" }),
  ];
  const map = buildEventMap(tasks);
  assert.deepEqual(monthStats(map, 2026, 10), { items: 3, done: 3 });
  assert.deepEqual(monthStats(map, 2026, 11), { items: 1, done: 1 });
  assert.deepEqual(monthStats(map, 2026, 9), { items: 0, done: 0 });
});

test("sortDue: valid times first by minutes, then no/invalid time by title", () => {
  const list = [
    T("zeta", { dueTime: "bad" }),
    T("late", { dueTime: "18:00" }),
    T("alpha"),
    T("early", { dueTime: "7:30 AM" }),
    T("same-b", { dueTime: "09:00" }),
    T("same-a", { dueTime: "09:00" }),
  ];
  assert.deepEqual(sortDue(list).map((t) => t.id), ["early", "same-a", "same-b", "late", "alpha", "zeta"]);
  assert.equal(list[0].id, "zeta", "input is not mutated");
});

test("priorityTone: high red, medium amber, everything else normal (desktop parity)", () => {
  assert.equal(priorityTone("high"), "high");
  assert.equal(priorityTone("medium"), "medium");
  assert.equal(priorityTone("low"), "normal");
  assert.equal(priorityTone("urgent"), "normal");
  assert.equal(priorityTone(undefined), "normal");
});

test("habits: listed in definition order, monthly total is one per habit per day", () => {
  const defs = [{ id: "h1" }, { id: "h2" }, { id: "h3" }];
  const done = new Set(["h1|2026-11-01", "h2|2026-11-01", "h1|2026-11-02", "h3|2026-12-01", "gone|2026-11-01"]);
  const doneAt = (id, key) => done.has(id + "|" + key);
  assert.deepEqual(habitsDoneOn(defs, doneAt, "2026-11-01").map((h) => h.id), ["h1", "h2"]);
  assert.equal(monthHabitDone(defs, doneAt, 2026, 10), 3);
  assert.equal(monthHabitDone(defs, doneAt, 2026, 11), 1);
});

console.log(passed + " tests passed");
