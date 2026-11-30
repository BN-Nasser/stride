import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../../packages/shared/src/utils/board.ts";

const T = (id: string, o: any = {}): B.BoardTask => ({ id, title: id, ...o });
const cfg0 = B.defaultBoardConfig();
const ids = (g: { tasks: B.BoardTask[] }) => g.tasks.map(t => t.id);
const col = (tasks: B.BoardTask[], cfg: B.BoardConfig, id: string) => ids(B.groupByColumn(tasks, cfg).find(g => g.column.id === id)!);

test("legacy tasks map by status/done exactly once; in_progress is not duplicated in To Do", () => {
  const tasks = [T("a"), T("b", { status: "in_progress" }), T("c", { done: true }), T("d", { status: "wontdo" }), T("e", { status: "trash" }), T("f", { status: "done" })];
  const g = B.groupByColumn(tasks, cfg0);
  assert.deepEqual(g.map(ids), [["a"], ["b"], ["c", "f"], ["d"]]);
  const all = g.flatMap(ids); assert.equal(new Set(all).size, all.length);
});

test("normalizeBoardConfig repairs junk and restores built-ins", () => {
  assert.deepEqual(B.normalizeBoardConfig(null), cfg0);
  assert.deepEqual(B.normalizeBoardConfig("x"), cfg0);
  const n = B.normalizeBoardConfig({ columns: [{ id: "c1", title: " Review " }, { id: "c1", title: "dup" }, { id: "", title: "x" }, 5, { id: "c2" }, { id: "done", title: "Finished" }] });
  assert.deepEqual(n.columns.map(c => c.id), ["c1", "done", "todo", "in_progress", "wontdo"]);
  assert.equal(n.columns[0].title, "Review"); assert.equal(n.columns[0].kind, "custom");
  assert.equal(n.columns[1].title, "Finished"); assert.equal(n.columns[1].status, "done");
  assert.deepEqual(n.columns.map(c => c.order), [0, 1, 2, 3, 4]);
  assert.deepEqual(B.normalizeBoardConfig(n), n); // idempotent
});

test("add / rename / reorder / delete columns", () => {
  let c = B.addColumn(cfg0, "Review");
  assert.deepEqual(c.columns.map(x => x.id), ["todo", "in_progress", "c_review", "done", "wontdo"]);
  c = B.addColumn(c, "Review");
  assert.ok(c.columns.some(x => x.id === "c_review_2"));
  assert.equal(B.addColumn(c, "   "), c);
  c = B.renameColumn(c, "c_review", "QA", "جودة");
  assert.equal(c.columns.find(x => x.id === "c_review")!.title, "QA");
  assert.equal(B.renameColumn(c, "nope", "x"), c);
  c = B.reorderColumns(c, "c_review", 0);
  assert.equal(c.columns[0].id, "c_review");
  assert.deepEqual(c.columns.map(x => x.order), c.columns.map((_, i) => i));
  assert.equal(B.reorderColumns(c, "nope", 0), c);
  // built-ins cannot be deleted
  const r = B.deleteColumn(c, [], "done"); assert.equal(r.config, c);
});

test("deleting a custom column returns its cards to To Do and leaves status alone", () => {
  let c = B.addColumn(cfg0, "Review");
  let tasks = [T("a", { columnId: "c_review", status: "open" }), T("b", { columnId: "c_review" }), T("z")];
  assert.deepEqual(col(tasks, c, "c_review"), ["a", "b"]);
  const r = B.deleteColumn(c, tasks, "c_review");
  assert.deepEqual(r.changedIds, ["a", "b"]);
  assert.ok(!("columnId" in r.tasks[0]));
  assert.deepEqual(col(r.tasks, r.config, "todo"), ["a", "b", "z"]);
  assert.equal(tasks[0].columnId, "c_review"); // input not mutated
});

test("stale columnId (column removed elsewhere) resolves to To Do; columnId on a done task resolves to Done", () => {
  assert.equal(B.resolveColumnId(T("a", { columnId: "gone" }), cfg0), "todo");
  const c = B.addColumn(cfg0, "R");
  assert.equal(B.resolveColumnId(T("a", { columnId: "c_r", done: true }), c), "done");
  assert.equal(B.resolveColumnId(T("a", { columnId: "todo" }), c), "todo");
});

test("moveCard to a custom column sets status open + columnId and orders by position", () => {
  const c = B.addColumn(cfg0, "Review");
  let tasks = [T("a"), T("b"), T("c", { status: "in_progress" })];
  let r = B.moveCard(tasks, c, "a", "c_review", 0, 1000); assert.ok(r.ok);
  r = B.moveCard(r.tasks, c, "b", "c_review", 0, 1000);
  assert.deepEqual(col(r.tasks, c, "c_review"), ["b", "a"]);
  r = B.moveCard(r.tasks, c, "c", "c_review", 1, 1000);
  assert.deepEqual(col(r.tasks, c, "c_review"), ["b", "c", "a"]);
  const cc = r.tasks.find(t => t.id === "c")!; assert.equal(cc.status, "open"); assert.equal(cc.columnId, "c_review"); assert.equal(cc.done, false);
});

test("moveCard to Done sets completion once; leaving Done clears it and reopens", () => {
  const c = cfg0;
  let r = B.moveCard([T("a", { priority: "high" })], c, "a", "done", 0, 5000, undefined, "2026-11-29");
  let a = r.tasks[0]; assert.deepEqual([a.status, a.done, a.completedAt, a.completedOn], ["done", true, 5000, "2026-11-29"]);
  r = B.moveCard(r.tasks, c, "a", "done", 0, 9999, undefined, "2026-12-01"); // drop inside Done again keeps first completion
  a = r.tasks[0]; assert.deepEqual([a.completedAt, a.completedOn], [5000, "2026-11-29"]);
  r = B.moveCard(r.tasks, c, "a", "todo", 0, 6000);
  a = r.tasks[0]; assert.deepEqual([a.status, a.done, a.completedAt, a.completedOn, a.columnId], ["open", false, null, null, undefined]);
  assert.equal(a.priority, "high");
});

test("moveCard to Won't Do / In Progress; trash and unknown targets are refused", () => {
  let r = B.moveCard([T("a", { done: true, status: "done", completedAt: 1, completedOn: "x" })], cfg0, "a", "wontdo", 0, 1);
  assert.deepEqual([r.tasks[0].status, r.tasks[0].done, r.tasks[0].completedAt], ["wontdo", false, null]);
  r = B.moveCard(r.tasks, cfg0, "a", "in_progress", 0, 1); assert.equal(r.tasks[0].status, "in_progress");
  const same = [T("a")];
  assert.equal(B.moveCard(same, cfg0, "a", "nope", 0, 1).ok, false);
  assert.equal(B.moveCard(same, cfg0, "zz", "todo", 0, 1).ok, false);
  assert.equal(B.moveCard(same, cfg0, "a", "nope", 0, 1).tasks, same);
});

test("reorder inside a column: only that column's cards change; index clamps", () => {
  const tasks = [T("a"), T("b"), T("c"), T("x", { status: "in_progress" })];
  let r = B.moveCard(tasks, cfg0, "c", "todo", 0, 1);
  assert.deepEqual(col(r.tasks, cfg0, "todo"), ["c", "a", "b"]);
  assert.ok(!r.changedIds.includes("x"));
  r = B.moveCard(r.tasks, cfg0, "c", "todo", 99, 1);
  assert.deepEqual(col(r.tasks, cfg0, "todo"), ["a", "b", "c"]);
  r = B.moveCard(r.tasks, cfg0, "a", "todo", -5, 1);
  assert.deepEqual(col(r.tasks, cfg0, "todo"), ["a", "b", "c"]);
  r = B.moveCard(r.tasks, cfg0, "a", "todo", NaN as any, 1);
  assert.ok(r.ok);
});

test("a no-op drop changes nothing (no spurious writes once orders exist)", () => {
  let r = B.moveCard([T("a"), T("b")], cfg0, "b", "todo", 0, 1);
  const r2 = B.moveCard(r.tasks, cfg0, "b", "todo", 0, 1);
  assert.deepEqual(r2.changedIds, []);
});

test("filtered view: index counts visible cards, hidden cards keep relative order after them", () => {
  const all = [T("a"), T("h1", { boardOrder: 500 }), T("b"), T("c")];
  const visible = all.filter(t => t.id !== "h1");
  const r = B.moveCard(all, cfg0, "c", "todo", 1, 1, visible);
  const order = col(r.tasks, cfg0, "todo");
  assert.deepEqual(order.filter(x => x !== "h1"), ["a", "c", "b"]);
  assert.equal(r.tasks.find(t => t.id === "h1")!.status, undefined);
});

test("cards with boardOrder sort before unordered ones; ties keep incoming order", () => {
  const g = col([T("a"), T("b", { boardOrder: 2000 }), T("c", { boardOrder: 1000 }), T("d")], cfg0, "todo");
  assert.deepEqual(g, ["c", "b", "a", "d"]);
});

test("nudgeCard moves one slot and stops at the ends", () => {
  const tasks = B.moveCard(B.moveCard([T("a"), T("b"), T("c")], cfg0, "a", "todo", 0, 1).tasks, cfg0, "b", "todo", 1, 1).tasks;
  const start = col(tasks, cfg0, "todo");
  const down = B.nudgeCard(tasks, cfg0, start[0], 1, 1);
  assert.equal(col(down.tasks, cfg0, "todo")[1], start[0]);
  const top = B.nudgeCard(tasks, cfg0, start[0], -1, 1);
  assert.deepEqual(top.changedIds, []);
  assert.equal(B.nudgeCard(tasks, cfg0, "nope", 1, 1).ok, false);
});

test("extra fields survive moves; input is never mutated", () => {
  const t = [T("a", { tags: ["x"], subtasks: [{ id: "s" }], repeat: "daily", repeatRule: { freq: "daily" } })];
  const snap = JSON.stringify(t);
  const r = B.moveCard(t, cfg0, "a", "in_progress", 0, 1);
  assert.deepEqual((r.tasks[0] as any).tags, ["x"]); assert.equal((r.tasks[0] as any).repeat, "daily");
  assert.equal(JSON.stringify(t), snap);
});

// ---- timeline ----
test("zoomWindow day/week/month incl. leap Feb and week start", () => {
  assert.deepEqual(B.zoomWindow("day", "2026-11-29"), { zoom: "day", startKey: "2026-11-29", endKey: "2026-11-29", days: 1 });
  const w = B.zoomWindow("week", "2026-11-29", 0); assert.deepEqual([w.startKey, w.endKey], ["2026-11-29", "2026-12-05"]); // 29 Nov 2026 is a Sunday
  const w2 = B.zoomWindow("week", "2026-11-29", 6); assert.deepEqual([w2.startKey, w2.endKey], ["2026-11-28", "2026-12-04"]);
  const w3 = B.zoomWindow("week", "2026-12-02", 1); assert.deepEqual([w3.startKey, w3.endKey], ["2026-11-30", "2026-12-06"]);
  assert.equal(B.zoomWindow("month", "2028-02-10").days, 29); assert.equal(B.zoomWindow("month", "2027-02-10").days, 28);
  assert.deepEqual([B.zoomWindow("month", "2026-12-31").startKey, B.zoomWindow("month", "2026-12-31").endKey], ["2026-12-01", "2026-12-31"]);
  assert.throws(() => B.zoomWindow("week", "nope"));
});

test("splitScheduled", () => {
  const { scheduled, unscheduled } = B.splitScheduled([T("a", { dueDate: "2026-11-29" }), T("b", { startDate: "2026-11-29" }), T("c"), T("d", { dueDate: "junk" }), T("e", { dueDate: "2026-11-29", done: true }), T("f", { status: "trash" })]);
  assert.deepEqual(scheduled.map(t => t.id), ["a", "b"]); assert.deepEqual(unscheduled.map(t => t.id), ["c", "d"]);
});

test("barSpan / barRect clip to the window", () => {
  const v = B.zoomWindow("week", "2026-11-29", 0);
  assert.deepEqual(B.barSpan(T("a", { dueDate: "2026-12-01" })), { start: "2026-12-01", end: "2026-12-01" });
  assert.deepEqual(B.barSpan(T("a", { startDate: "2026-12-03", dueDate: "2026-12-01" })), { start: "2026-12-01", end: "2026-12-03" });
  assert.equal(B.barSpan(T("a")), null);
  assert.deepEqual(B.barRect(T("a", { startDate: "2026-12-01", dueDate: "2026-12-02" }), v), { left: 2 / 7, width: 2 / 7, clippedStart: false, clippedEnd: false });
  const r = B.barRect(T("a", { startDate: "2026-11-20", dueDate: "2026-12-30" }), v)!; assert.deepEqual([r.left, r.width, r.clippedStart, r.clippedEnd], [0, 1, true, true]);
  assert.equal(B.barRect(T("a", { dueDate: "2026-12-06" }), v), null);
  assert.equal(B.barRect(T("a", { dueDate: "2026-11-28" }), v), null);
});

test("pxToDayOffset snaps and mirrors for RTL", () => {
  const v = B.zoomWindow("week", "2026-11-29", 0);
  assert.equal(B.pxToDayOffset(0, 700, v), 0); assert.equal(B.pxToDayOffset(99, 700, v), 0); assert.equal(B.pxToDayOffset(100, 700, v), 1);
  assert.equal(B.pxToDayOffset(700, 700, v), 6); assert.equal(B.pxToDayOffset(-50, 700, v), 0); assert.equal(B.pxToDayOffset(9999, 700, v), 6);
  assert.equal(B.pxToDayOffset(0, 700, v, true), 6); assert.equal(B.pxToDayOffset(700, 700, v, true), 0);
  assert.equal(B.pxToDayOffset(10, 0, v), 0);
});

test("shiftTask keeps duration and time of day, crosses month/year/leap boundaries", () => {
  const t = T("a", { startDate: "2028-02-27", dueDate: "2028-03-01", dueTime: "09:30" });
  const s = B.shiftTask(t, 2); assert.deepEqual([s.startDate, s.dueDate, s.dueTime], ["2028-02-29", "2028-03-03", "09:30"]);
  assert.deepEqual([B.shiftTask(t, -30).startDate, B.shiftTask(t, -30).dueDate], ["2028-01-28", "2028-01-31"]);
  const y = B.shiftTask(T("a", { dueDate: "2026-12-31" }), 1); assert.equal(y.dueDate, "2027-01-01"); assert.equal(y.startDate, undefined);
  assert.equal(B.shiftTask(t, 0), t); assert.equal(B.shiftTask(T("a"), 3).dueDate, undefined);
  assert.equal(t.startDate, "2028-02-27");
  assert.equal(B.shiftTask(T("a", { startDate: "2026-11-29" }), 1).startDate, "2026-11-30");
  // DST weeks: pure date-key math, no hour drift
  assert.equal(B.shiftTask(T("a", { dueDate: "2026-03-07" }), 1).dueDate, "2026-03-08");
  assert.equal(B.shiftTask(T("a", { dueDate: "2026-10-31" }), 1).dueDate, "2026-11-01");
});

test("resizeTask: edges cannot cross; due-only left edge adds startDate; one-day collapses to due-only", () => {
  const t = T("a", { startDate: "2026-12-01", dueDate: "2026-12-04" });
  assert.equal(B.resizeTask(t, "end", 2).dueDate, "2026-12-06");
  assert.equal(B.resizeTask(t, "end", -99).dueDate, "2026-12-01"); // clamps to start; collapses
  assert.equal(B.resizeTask(t, "end", -99).startDate, undefined);
  assert.equal(B.resizeTask(t, "start", -2).startDate, "2026-11-29");
  assert.equal(B.resizeTask(t, "start", 99).startDate, undefined);
  assert.equal(B.resizeTask(t, "start", 99).dueDate, "2026-12-04");
  const d = B.resizeTask(T("a", { dueDate: "2026-12-04" }), "start", -3); assert.deepEqual([d.startDate, d.dueDate], ["2026-12-01", "2026-12-04"]);
  assert.equal(B.resizeTask(T("a", { dueDate: "2026-12-04" }), "end", 1).dueDate, "2026-12-05");
  const s = B.resizeTask(T("a", { startDate: "2026-12-01" }), "start", -1); assert.deepEqual([s.startDate, s.dueDate], ["2026-11-30", "2026-12-01"]);
  assert.equal(B.resizeTask(T("a"), "end", 1).dueDate, undefined);
});

test("scheduleOnDay / unschedule", () => {
  const a = B.scheduleOnDay(T("a"), "2026-12-02"); assert.equal(a.dueDate, "2026-12-02"); assert.equal(a.startDate, undefined);
  assert.equal(B.scheduleOnDay(T("a"), "bad").dueDate, undefined);
  const u = B.unschedule(T("a", { startDate: "2026-12-01", dueDate: "2026-12-02", dueTime: "10:00", priority: "high" }));
  assert.deepEqual([u.startDate, u.dueDate, u.dueTime, u.priority], [undefined, undefined, undefined, "high"]);
});

test("property: shift then shift back is identity; resize never inverts the span", () => {
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 3000; i++) {
    const s = `2026-${String(1 + Math.floor(rnd() * 12)).padStart(2, "0")}-${String(1 + Math.floor(rnd() * 28)).padStart(2, "0")}`;
    const e = B.shiftTask(T("a", { dueDate: s }), Math.floor(rnd() * 20)).dueDate!;
    const t = T("a", { startDate: s, dueDate: e });
    const d = Math.floor(rnd() * 200) - 100;
    const back = B.shiftTask(B.shiftTask(t, d), -d);
    assert.deepEqual([back.startDate, back.dueDate], [s, e]);
    const r = B.resizeTask(t, rnd() < 0.5 ? "start" : "end", Math.floor(rnd() * 80) - 40);
    const sp = B.barSpan(r)!; assert.ok(sp.start <= sp.end);
  }
});

test("property: random move sequences keep every task in exactly one column and never lose a task", () => {
  let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let cfg = B.addColumn(B.addColumn(cfg0, "A"), "B");
  let tasks: B.BoardTask[] = Array.from({ length: 12 }, (_, i) => T("t" + i, i % 5 === 0 ? { status: "in_progress" } : i % 7 === 0 ? { done: true } : {}));
  for (let i = 0; i < 1500; i++) {
    const to = cfg.columns[Math.floor(rnd() * cfg.columns.length)].id;
    tasks = B.moveCard(tasks, cfg, "t" + Math.floor(rnd() * 12), to, Math.floor(rnd() * 8), i + 1).tasks;
    const g = B.groupByColumn(tasks, cfg); const all = g.flatMap(ids);
    assert.equal(all.length, 12); assert.equal(new Set(all).size, 12);
  }
});
