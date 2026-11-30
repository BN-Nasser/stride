// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import { monthTable, yearHeat, habitStreaks, recentRate, weeklyTotals, dayRecord } from "../../packages/shared/src/utils/habitReview.ts";
import { nextCountdownOccurrence, dayCount, turningAge, shouldShowInToday, sortCountdowns } from "../../packages/shared/src/utils/countdown.ts";
import { suggestedTasks } from "../../packages/shared/src/utils/suggested.ts";
import { DEFAULT_MATRIX_VIEW, quadrantOf, buildMatrix, patchToReach, matchesMatrixRule } from "../../packages/shared/src/utils/matrix.ts";
import { sortTasks, groupByCreated } from "../../packages/shared/src/utils/taskOrder.ts";
import { normalizeCalendarOptions, DEFAULT_CALENDAR_OPTIONS, zoomHourHeight, visibleItems } from "../../packages/shared/src/utils/calendarOptions.ts";

const days = { w: { "2026-11-27": true, "2026-11-28": true, "2026-11-29": true, "2026-11-20": true }, r: { "2026-11-29": true } };

test("habit review: month table, heat, streaks, rates", () => {
  const t = monthTable(days, ["w", "r"], 2026, 11);
  assert.equal(t[0].cells.length, 30);
  assert.equal(t[0].done, 4);
  assert.equal(t[1].cells[28], true);
  assert.equal(monthTable(days, ["w"], 2024, 2)[0].cells.length, 29);
  const h = yearHeat(days, ["w", "r"], 2026);
  assert.equal(h.cells.length, 365);
  assert.equal(h.max, 2);
  assert.deepEqual(habitStreaks(days, "w", "2026-11-29"), { current: 3, best: 3 });
  assert.deepEqual(habitStreaks(days, "w", "2026-11-30"), { current: 3, best: 3 }); // today not done yet keeps the run
  assert.deepEqual(habitStreaks(days, "w", "2026-12-02"), { current: 0, best: 3 });
  assert.deepEqual(recentRate(days, ["w", "r"], "2026-11-29", 7), { done: 4, possible: 14, rate: 4 / 14 });
  assert.deepEqual(recentRate(days, [], "2026-11-29", 7), { done: 0, possible: 0, rate: 0 });
  const wk = weeklyTotals(days, ["w", "r"], "2026-11-29", 2, 6); // Saturday start
  assert.equal(wk[1].start, "2026-11-28");
  assert.equal(wk[1].done, 3); // 28 w, 29 w, 29 r
  assert.equal(wk[0].start, "2026-11-21");
  assert.deepEqual(dayRecord(days, ["w", "r"], "2026-11-29"), ["w", "r"]);
});

const cd = (o: any) => ({ id: "c", title: "x", date: "2026-12-10", type: "countdown", repeat: "none", ...o });
test("countdown: days, repeat, clamp, age", () => {
  assert.equal(dayCount(cd({}), "2026-11-29"), 11);
  assert.equal(dayCount(cd({}), "2026-12-10"), 0);
  assert.equal(dayCount(cd({}), "2026-12-12"), -2);
  assert.equal(dayCount(cd({ includeStartDay: true }), "2026-11-29"), 12);
  assert.equal(dayCount(cd({ countUp: true, date: "2026-11-01" }), "2026-11-29"), 28);
  assert.equal(nextCountdownOccurrence(cd({ repeat: "yearly", date: "2000-03-05" }), "2026-11-29"), "2027-03-05");
  assert.equal(nextCountdownOccurrence(cd({ repeat: "yearly", date: "2000-03-05" }), "2026-03-05"), "2026-03-05");
  assert.equal(nextCountdownOccurrence(cd({ repeat: "yearly", date: "2000-02-29" }), "2026-11-29"), "2027-02-28");
  assert.equal(nextCountdownOccurrence(cd({ repeat: "yearly", date: "2000-02-29" }), "2027-11-29"), "2028-02-29");
  assert.equal(nextCountdownOccurrence(cd({ repeat: "monthly", date: "2026-01-31" }), "2026-02-10"), "2026-02-28");
  assert.equal(nextCountdownOccurrence(cd({ repeat: "monthly", date: "2026-01-15" }), "2026-12-20"), "2027-01-15");
  assert.equal(turningAge(cd({ type: "birthday", repeat: "yearly", date: "2001-08-29" }), "2026-11-29"), 26);
  assert.equal(turningAge(cd({}), "2026-11-29"), null);
  assert.throws(() => nextCountdownOccurrence(cd({ date: "2026-02-30" }), "2026-11-29"));
});
test("countdown: show in today and sorting", () => {
  assert.equal(shouldShowInToday(cd({ showInToday: "3" }), "2026-12-07"), true);
  assert.equal(shouldShowInToday(cd({ showInToday: "3" }), "2026-12-06"), false);
  assert.equal(shouldShowInToday(cd({ showInToday: "dayof" }), "2026-12-10"), true);
  assert.equal(shouldShowInToday(cd({ showInToday: "always", archived: true }), "2026-12-10"), false);
  assert.equal(shouldShowInToday(cd({}), "2026-12-10"), false);
  const list: any[] = [cd({ id: "a", date: "2026-12-20" }), cd({ id: "b", date: "2026-12-01" }), cd({ id: "p", date: "2027-05-01", pinned: true }), cd({ id: "o", date: "2026-10-01" }), cd({ id: "z", date: "2026-12-05", archived: true })];
  assert.deepEqual(sortCountdowns(list, "2026-11-29").map((c) => c.id), ["p", "b", "a", "o", "z"]);
});

test("suggested tasks: four groups, read only", () => {
  const dayOfMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const at = (d: string) => Date.parse(d + "T10:00:00Z");
  const tasks = [
    { id: "n1", title: "new", done: false, createdAt: at("2026-11-28") },
    { id: "n2", title: "old nodate", done: false, createdAt: at("2026-11-01") },
    { id: "p1", title: "pp", done: false, dueDate: "2026-12-01", createdAt: at("2026-10-01") },
    { id: "lo", title: "late", done: false, dueDate: "2026-11-01" },
    { id: "up", title: "soon", done: false, dueDate: "2026-12-01" },
    { id: "dn", title: "done", done: true, dueDate: "2026-11-01" },
  ];
  const copy = JSON.stringify(tasks);
  const r = suggestedTasks(tasks, "2026-11-29", { dayOfMs, dueChanges: { p1: 4, up: 1 } });
  assert.deepEqual(r.recentlyAdded.map((t) => t.id), ["n1"]);
  assert.deepEqual(r.postponed.map((t) => t.id), ["p1"]);
  assert.deepEqual(r.longOverdue.map((t) => t.id), ["lo"]);
  assert.deepEqual(r.upcoming.map((t) => t.id), ["p1", "up"]);
  assert.equal(JSON.stringify(tasks), copy);
  assert.equal(suggestedTasks(tasks, "2026-11-29", { dayOfMs, longOverdueDays: 30, dueChanges: {} }).longOverdue.length, 0);
});

test("matrix: quadrants, custom view, patches", () => {
  const today = "2026-11-29";
  const tk = (o: any) => ({ id: "t", done: false, ...o });
  assert.equal(quadrantOf(DEFAULT_MATRIX_VIEW, tk({ priority: "high", dueDate: "2026-11-30" }), today), 1);
  assert.equal(quadrantOf(DEFAULT_MATRIX_VIEW, tk({ priority: "high", dueDate: "2026-12-30" }), today), 2);
  assert.equal(quadrantOf(DEFAULT_MATRIX_VIEW, tk({ priority: "low", dueDate: "2026-11-20" }), today), 3); // overdue counts as urgent
  assert.equal(quadrantOf(DEFAULT_MATRIX_VIEW, tk({ priority: "low" }), today), 4);
  const m = buildMatrix(DEFAULT_MATRIX_VIEW, [tk({ id: "a", priority: "urgent", dueDate: today }), tk({ id: "b", done: true, priority: "urgent" }), tk({ id: "c" })], today);
  assert.deepEqual(m, { 1: ["a"], 2: [], 3: [], 4: ["c"] });
  const tagView = { id: "v", name: "v", important: { kind: "tag" as const, tag: "work" }, urgent: { kind: "any" as const, rules: [{ kind: "dueWithinDays" as const, days: 0 }, { kind: "priority" as const, atLeast: "urgent" as const }] } };
  assert.equal(matchesMatrixRule(tagView.important, tk({ tags: ["#work"] }), today), true);
  assert.equal(quadrantOf(tagView, tk({ tags: ["work"], priority: "urgent" }), today), 1);
  // patches
  const p = patchToReach(DEFAULT_MATRIX_VIEW, tk({ priority: "low" }), 1, today)!;
  assert.equal(p.priority, "high");
  assert.equal(p.dueDate, "2026-12-01");
  const q = patchToReach(DEFAULT_MATRIX_VIEW, tk({ priority: "high", dueDate: "2026-11-30" }), 4, today)!;
  assert.equal(q.priority, "medium");
  assert.equal(q.dueDate, "2026-12-02");
  assert.equal(patchToReach(tagView, tk({}), 1, today), null); // any-rule cannot be edited automatically
  const t2 = tk({ tags: ["x", "work"] });
  assert.deepEqual(patchToReach({ ...tagView, urgent: { kind: "priority", atLeast: "urgent" } }, t2, 4, today)!.tags, ["x"]);
});

test("task order: sort and group", () => {
  const T = (id: string, o: any = {}) => ({ id, title: id, ...o });
  const ts = [T("b", { createdAt: 2, dueDate: "2026-12-02", priority: "low" }), T("a", { createdAt: 1, priority: "urgent" }), T("c", { createdAt: 3, dueDate: "2026-12-01" })];
  assert.deepEqual(sortTasks(ts, "created", "desc").map((t) => t.id), ["c", "b", "a"]);
  assert.deepEqual(sortTasks(ts, "due", "asc").map((t) => t.id), ["c", "b", "a"]);
  assert.deepEqual(sortTasks(ts, "priority", "desc").map((t) => t.id), ["a", "b", "c"]);
  assert.deepEqual(sortTasks(ts, "modified", "desc", { a: 99 }).map((t) => t.id), ["a", "c", "b"]);
  assert.deepEqual(sortTasks(ts, "title", "asc").map((t) => t.id), ["a", "b", "c"]);
  const dayOfMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const at = (d: string) => Date.parse(d + "T12:00:00Z");
  const g = groupByCreated([T("t", { createdAt: at("2026-11-29") }), T("y", { createdAt: at("2026-11-28") }), T("w", { createdAt: at("2026-11-26") }), T("e", { createdAt: at("2026-11-01") }), T("u")], "2026-11-29", dayOfMs, 6);
  // today is Sunday; week starts Saturday 2026-11-28, so Thursday 26 is earlier
  assert.deepEqual(g.map((x) => [x.bucket, x.items.map((i) => i.id)]), [["today", ["t"]], ["yesterday", ["y"]], ["earlier", ["w", "e"]], ["unknown", ["u"]]]);
  const g2 = groupByCreated([T("w", { createdAt: at("2026-11-26") })], "2026-11-26", dayOfMs, 6);
  assert.equal(g2[0].bucket, "today");
  const g3 = groupByCreated([T("m", { createdAt: at("2026-11-30") })], "2026-12-03", dayOfMs, 6); // Thursday; week began Sat 28th
  assert.equal(g3[0].bucket, "thisWeek");
});

test("calendar options: normalize, zoom, filter", () => {
  assert.deepEqual(normalizeCalendarOptions(undefined), DEFAULT_CALENDAR_OPTIONS);
  const n = normalizeCalendarOptions({ showCompleted: false, style: "weird", hourHeight: 9999, fontScale: "big", junk: 1 });
  assert.equal(n.showCompleted, false);
  assert.equal(n.style, "modern");
  assert.equal(n.hourHeight, 160);
  assert.equal(n.fontScale, 1);
  assert.ok(!("junk" in n));
  assert.equal(zoomHourHeight(56, -1), 60);
  assert.equal(zoomHourHeight(158, -1), 160);
  assert.equal(zoomHourHeight(33, 1), 32);
  const items: any[] = [{ kind: "task", done: true }, { kind: "task" }, { kind: "countdown" }, { kind: "task", isRepeatCycle: true }];
  assert.equal(visibleItems(items, { ...DEFAULT_CALENDAR_OPTIONS, showCompleted: false, showCountdowns: false, showAllRepeatCycles: false }).length, 1);
  assert.equal(visibleItems(items, DEFAULT_CALENDAR_OPTIONS).length, 4);
});

test("week start: habit weekly totals and created-group default to Saturday, bad values too", async () => {
  const { weekStartOrSaturday } = await import("../../packages/shared/src/utils/dayKeys");
  assert.equal(weekStartOrSaturday(undefined), 6);
  assert.equal(weekStartOrSaturday(0), 0);
  assert.equal(weekStartOrSaturday("1"), 6);
  assert.equal(weekStartOrSaturday(8), 6);
  const days = { h1: { "2026-11-28": true, "2026-11-29": true, "2026-11-27": true } } as never;
  const a = weeklyTotals(days, ["h1"], "2026-11-30", 2);
  assert.equal(a[1].start, "2026-11-28");
  assert.equal(a[1].done, 2);
  assert.equal(a[0].done, 1);
  const b = weeklyTotals(days, ["h1"], "2026-11-30", 2, NaN as number);
  assert.deepEqual(b, a);
});
