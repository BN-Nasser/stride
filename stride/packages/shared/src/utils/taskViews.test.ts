// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import * as V from "./taskViews";
import * as C from "./calendarSpans";

const env = { today: "2026-11-30", nowMs: new Date("2026-11-30T10:00:00").getTime() };
const T = (id, o = {}) => ({ id, title: id, priority: "medium", tags: [], ...o });
const tasks = [
  T("a", { dueDate: "2026-11-30", createdAt: 3, tags: ["x"] }), T("b", { dueDate: "2026-12-02", priority: "high", createdAt: 5 }),
  T("c", { dueDate: "2026-11-20", done: true, createdAt: 1 }), T("d", { status: "in_progress", dueDate: "2026-11-30", createdAt: 4, pinned: true }),
  T("e", { status: "wontdo", createdAt: 2 }), T("f", { status: "trash", createdAt: 6 }), T("g", { repeat: "daily", createdAt: 7 }),
];

test("status helpers match desktop", () => {
  assert.equal(V.getTaskStatus(T("x")), "open"); assert.equal(V.getTaskStatus(T("x", { done: true })), "done"); assert.equal(V.getTaskStatus(T("x", { done: true, status: "wontdo" })), "wontdo");
  assert.equal(V.getTaskStatus(null), "open"); assert.ok(V.isTaskOpen(T("x"))); assert.ok(!V.isTaskOpen(T("x", { status: "in_progress" })));
});
test("filters and sort: pinned first, newest first, due_asc, priority, order only for created_desc", () => {
  const ids = (o) => V.filterAndSortTasks(tasks, o, env).map((t) => t.id).join("");
  assert.equal(ids({}), "dgfbaec");
  assert.equal(ids({ statusFilter: "open" }), "gba");
  assert.equal(ids({ statusFilter: "done" }), "c"); assert.equal(ids({ statusFilter: "wontdo" }), "e"); assert.equal(ids({ statusFilter: "trash" }), "f");
  assert.equal(ids({ smartFilter: "high" }), "b"); assert.equal(ids({ smartFilter: "no_date" }), "gfe");
  assert.equal(ids({ smartFilter: "repeating" }), "g"); assert.equal(ids({ smartFilter: "pinned" }), "d"); assert.equal(ids({ smartFilter: "tag", tagValue: "x" }), "a");
  assert.equal(ids({ smartFilter: "next7" }), "dba"); 
  assert.equal(ids({ dueFilter: "today" }), "da"); assert.equal(ids({ dueFilter: "upcoming" }), "b");
  assert.equal(ids({ dueFilter: "overdue" }), "gfec"); // no-date tasks count as overdue (desktop parity); a (due today) does not
  assert.equal(ids({ sortBy: "due_asc" }).charAt(0), "d"); assert.equal(ids({ sortBy: "title_asc" }), "dabcefg");
  assert.equal(ids({ sortBy: "priority_desc" }).slice(0, 2), "db");
  assert.equal(ids({ search: "A" }), "a"); assert.equal(ids({ folderScope: new Set(["nope"]) }), "");
  const ord = [T("p", { order: 2 }), T("q", { order: 1 }), T("r", { createdAt: 9 })];
  assert.equal(V.filterAndSortTasks(ord, {}, env).map((t) => t.id).join(""), "qpr");
  assert.equal(V.filterAndSortTasks(ord, { sortBy: "title_asc" }, env).map((t) => t.id).join(""), "pqr");
  assert.deepEqual(V.filterAndSortTasks(null, {}, env), []);
});
test("daily_focus: open and (daily/weekdays repeat or due today)", () => {
  const r = V.filterAndSortTasks(tasks, { smartFilter: "daily_focus" }, env).map((t) => t.id).join("");
  assert.equal(r, "ga");  // d is in_progress (not "open"), c done, others not today/daily
});
test("due soon uses the 24h window from now", () => {
  assert.ok(V.isDueSoon(T("x", { dueDate: "2026-11-30", dueTime: "12:00" }), env)); assert.ok(!V.isDueSoon(T("x", { dueDate: "2026-12-02", dueTime: "12:00" }), env));
  assert.ok(!V.isDueSoon(T("x", { dueDate: "2026-11-30", dueTime: "09:00" }), env)); assert.ok(!V.isDueSoon(T("x", { dueDate: "2026-11-30", dueTime: "12:00", done: true }), env));
});
test("kanban columns: desktop shape (todo includes in_progress), titles, move patches", () => {
  const f = V.filterAndSortTasks(tasks, {}, env), cols = V.kanbanColumns(f);
  assert.deepEqual(cols.map((c) => c.id), V.KANBAN_COLUMN_IDS);
  assert.equal(cols[0].tasks.map((t) => t.id).join(""), "dgba"); assert.equal(cols[1].tasks.map((t) => t.id).join(""), "d"); assert.equal(cols[2].tasks.map((t) => t.id).join(""), "c"); assert.equal(cols[3].tasks.map((t) => t.id).join(""), "e");
  assert.equal(V.kanbanColumns(f, "ar")[2].title, "منجز"); assert.equal(V.kanbanColumns(f)[3].title, "Won't Do");
  assert.deepEqual(V.kanbanMovePatch("done", env), { status: "done", done: true, completedOn: "2026-11-30", completedAt: env.nowMs });
  assert.equal(V.kanbanMovePatch("todo", env).status, "open"); assert.equal(V.kanbanMovePatch("wontdo", env).done, false); assert.equal(V.kanbanMovePatch("zzz", env), null);
  assert.equal(V.primaryColumn(T("x", { status: "in_progress" })), "in_progress"); assert.equal(V.primaryColumn(T("x", { done: true })), "done"); assert.equal(V.primaryColumn(T("x")), "todo");
  assert.equal(V.getTaskStatus({ ...T("x"), ...V.kanbanMovePatch("done", env) }), "done"); assert.equal(V.getTaskStatus({ ...T("x", { done: true }), ...V.kanbanMovePatch("todo", env) }), "open");
});
test("timeline items, scale and bars", () => {
  const items = V.timelineItems([T("a", { startDate: "2026-11-28", dueDate: "2026-11-30" }), T("b", { dueDate: "2026-12-02", dueTime: "10:00" }), T("c")], env.today);
  assert.equal(items[0].startTs, new Date("2026-11-28T00:00:00").getTime()); assert.equal(items[0].endTs, new Date("2026-11-30T23:59:00").getTime());
  assert.equal(items[1].endTs - items[1].startTs, 30 * 60000); // start = due date 10:00, end = same: bumped to 30 minutes
  const sc = V.timelineScale(items, env.nowMs); assert.equal(sc.min, items[0].startTs); assert.ok(sc.range > 0);
  const bar = V.timelineBar(items[0], sc); assert.equal(bar.leftPct, 0); assert.ok(bar.widthPct >= 4 && bar.widthPct <= 100);
  for (const i of items) { const b = V.timelineBar(i, sc); assert.ok(b.leftPct >= 0 && b.leftPct + b.widthPct <= 100.001); }
  assert.deepEqual(V.timelineScale([], 1000), { min: 1000, max: 1000 + 86400000, range: 86400000 });
  assert.equal(V.spanDays(T("x", { startDate: "2026-11-28", dueDate: "2026-11-30" })), 3); assert.equal(V.spanDays(T("x")), 1); assert.equal(V.spanDays(T("x", { startDate: "2026-12-05", dueDate: "2026-12-01" })), 1);
});
test("group by due keeps first-seen order and a no-date label", () => {
  const g = V.groupByDue(V.filterAndSortTasks(tasks, { sortBy: "due_asc" }, env), "No date");
  assert.deepEqual(g.map((x) => x.key), ["2026-11-30", "No date", "2026-11-20", "2026-12-02"]);
  assert.deepEqual(g[0].tasks.map((t) => t.id), ["d", "a"]); assert.deepEqual(g[1].tasks.map((t) => t.id), ["g", "f", "e"].sort((x, y) => V.filterAndSortTasks(tasks, { sortBy: "due_asc" }, env).findIndex((t) => t.id === x) - V.filterAndSortTasks(tasks, { sortBy: "due_asc" }, env).findIndex((t) => t.id === y)));
});

test("calendar: week start Saturday, weekend Friday only, 2026 anchors", () => {
  assert.equal(C.dayOfWeek("2026-11-30"), 1); assert.equal(C.startOfWeek("2026-11-30", 6), "2026-11-28"); assert.equal(C.startOfWeek("2026-11-28", 6), "2026-11-28"); assert.equal(C.startOfWeek("2026-11-27", 6), "2026-11-21");
  assert.equal(C.startOfWeek("2026-11-30", 0), "2026-11-29"); assert.equal(C.startOfWeek("2026-11-30", 1), "2026-11-30"); assert.equal(C.startOfWeek("2026-11-30", "bad"), "2026-11-28");
  const w = C.calendarDays("week", "2026-11-30"); assert.equal(w.length, 7); assert.equal(w[0].iso, "2026-11-28"); assert.equal(w[6].iso, "2026-12-04");
  assert.deepEqual(w.filter((d) => d.isWeekend).map((d) => d.iso), ["2026-12-04"]); // Friday only
  assert.deepEqual(C.calendarDays("week", "2026-11-30", { weekend: [5, 6] }).filter((d) => d.isWeekend).map((d) => d.iso), ["2026-11-28", "2026-12-04"]);
  assert.deepEqual(C.normalizeWeekend(undefined), [5]); assert.deepEqual(C.normalizeWeekend([]), [5]); assert.deepEqual(C.normalizeWeekend([9, 5, 5, 4]), [4, 5]);
  assert.deepEqual(C.weekdayLabels(6), ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"]); assert.deepEqual(C.weekdayLabels(0, "ar").slice(0, 2), ["أحد", "اثنين"]);
});
test("calendar span modes", () => {
  assert.equal(C.calendarDays("day", "2026-11-30").length, 1); assert.equal(C.calendarDays("agenda", "2026-11-30").length, 1);
  assert.deepEqual(C.calendarDays("multi-day", "2026-11-30", { span: 3 }).map((d) => d.iso), ["2026-11-30", "2026-12-01", "2026-12-02"]);
  assert.equal(C.calendarDays("multi-day", "2026-11-30").length, 3); assert.equal(C.calendarDays("multi-day", "2026-11-30", { span: 99 }).length, 14); assert.equal(C.calendarDays("multi-day", "2026-11-30", { span: 0 }).length, 3);
  const mw = C.calendarDays("multi-week", "2026-11-30", { span: 2 }); assert.equal(mw.length, 14); assert.equal(mw[0].iso, "2026-11-28"); assert.equal(C.calendarDays("multi-week", "2026-11-30").length, 14); assert.equal(C.calendarDays("multi-week", "2026-11-30", { span: 50 }).length, 42);
  assert.equal(C.calendarDays("month", "2026-02-10").length, 28); assert.equal(C.calendarDays("week", "nope").length, 0); assert.equal(C.normalizeCalendarMode("zzz"), "month");
  assert.equal(C.dayLabel(C.calendarDays("week", "2026-11-30")[0]), "Sat 28");
});
test("month grid starts on the week start", () => {
  const nov = C.monthCells(2026, 10, 6); assert.equal(nov.length % 7, 0); assert.equal(nov.indexOf("2026-11-01"), 1); assert.equal(nov.filter(Boolean).length, 30);
  assert.equal(C.monthCells(2026, 10, 0).indexOf("2026-11-01"), 0); assert.equal(C.monthCells(2026, 11, 6).indexOf("2026-12-01"), 3);
  assert.equal(C.monthRows(2026, 10, 6)[0][1], "2026-11-01"); assert.equal(C.monthCells(2026, 1, 6).filter(Boolean).length, 28);
  assert.deepEqual(C.shiftMonth(2026, 11, 1), { year: 2027, month0: 0 }); assert.deepEqual(C.shiftMonth(2026, 0, -1), { year: 2025, month0: 11 });
});
test("stepping: correct per mode, desktop compat reproduces the span-for-all quirk", () => {
  assert.equal(C.stepCalendarAnchor("month", "2026-11-30", 1), "2026-12-01"); assert.equal(C.stepCalendarAnchor("month", "2026-01-15", -1), "2025-12-01");
  assert.equal(C.stepCalendarAnchor("week", "2026-11-30", 1), "2026-12-07"); assert.equal(C.stepCalendarAnchor("day", "2026-11-30", -1), "2026-11-29");
  assert.equal(C.stepCalendarAnchor("multi-day", "2026-11-30", 1, { span: 4 }), "2026-12-04"); assert.equal(C.stepCalendarAnchor("multi-week", "2026-11-30", 1, { span: 2 }), "2026-12-14");
  assert.equal(C.stepCalendarAnchor("week", "2026-11-30", 1, { span: 3, desktopCompat: true }), "2026-12-03");
});
test("visible counts and per-day buckets", () => {
  const ts = [T("a", { dueDate: "2026-11-30" }), T("b", { dueDate: "2026-12-01", done: true }), T("c", { dueDate: "2026-12-20" }), T("d", { dueDate: "2026-11-29", status: "wontdo" }), T("e")];
  assert.deepEqual(C.visibleCounts(ts, "week", "2026-11-30"), { open: 1, done: 1 }); assert.deepEqual(C.visibleCounts(ts, "month", "2026-12-05"), { open: 1, done: 1 });
  const days = C.calendarDays("week", "2026-11-30").map((d) => d.iso); const by = C.tasksByDay(ts, days); assert.deepEqual(by["2026-11-30"].map((t) => t.id), ["a"]); assert.equal(by["2026-12-20"], undefined);
  const span = [T("s", { startDate: "2026-11-29", dueDate: "2026-12-01" })]; assert.equal(C.tasksByDay(span, days)["2026-11-29"].length, 0); assert.deepEqual(days.filter((d) => C.tasksByDay(span, days, true)[d].length), ["2026-11-29", "2026-11-30", "2026-12-01"]);
});
