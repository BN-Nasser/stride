// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import * as A from "./mobileAddBar";
import * as S from "./mobileSelection";

// Stand-in for the real parseQuickAdd (not available here): recognises "tomorrow", "!high", "#tag" and records spans. NOT RUN against the real parser.
const fake = (input, o) => {
  const matches = []; let title = input; const tags = []; let dueDate, priority;
  const grab = (re, kind, fn) => { const m = re.exec(input); if (m && !(o.disable || []).includes(kind)) { matches.push({ kind, start: m.index, end: m.index + m[0].length, text: m[0] }); fn(m); title = title.replace(m[0], ""); } };
  grab(/tomorrow/, "date", () => { dueDate = "2026-12-01"; }); grab(/!high/, "priority", () => { priority = "high"; }); grab(/#\w+/, "tag", (m) => tags.push(m[0].slice(1)));
  return { title: title.replace(/\s+/g, " ").trim(), dueDate, priority, tags, matches, _opts: o };
};
const env = { newId: () => "t1", today: "2026-11-30", nowMs: 1000 };

test("add bar: gated off adds plain text; on parses; empty and phrase-only inputs", () => {
  assert.deepEqual(A.parseAddBar("  ", fake, env.today, { enabled: true }), { title: "", tags: [], matches: [], smart: false, empty: true });
  const off = A.parseAddBar("Call mom tomorrow !high", fake, env.today); assert.equal(off.title, "Call mom tomorrow !high"); assert.equal(off.smart, false); assert.equal(off.matches.length, 0); assert.equal(off.dueDate, undefined);
  const on = A.parseAddBar("Call mom tomorrow !high #family", fake, env.today, { enabled: true });
  assert.equal(on.title, "Call mom"); assert.equal(on.dueDate, "2026-12-01"); assert.equal(on.priority, "high"); assert.deepEqual(on.tags, ["family"]); assert.equal(on.matches.length, 3); assert.ok(on.smart);
  const only = A.parseAddBar("tomorrow", fake, env.today, { enabled: true }); assert.equal(only.title, "tomorrow"); assert.equal(only.smart, false); assert.equal(only.dueDate, undefined);
  const boom = A.parseAddBar("x", () => { throw new Error("no"); }, env.today, { enabled: true }); assert.equal(boom.title, "x");
});
test("add bar: options reach the parser; work week is Saturday to Thursday", () => {
  const seen = []; A.parseAddBar("a", (i, o) => { seen.push(o); return { title: "a", tags: [], matches: [] }; }, env.today, { enabled: true, disabled: ["time"], dateOrder: "mdy" });
  assert.deepEqual(seen[0].workWeek, [6, 0, 1, 2, 3, 4]); assert.ok(!seen[0].workWeek.includes(5)); assert.deepEqual(seen[0].disable, ["time"]); assert.equal(seen[0].dateOrder, "mdy"); assert.equal(seen[0].now, "2026-11-30");
  A.parseAddBar("a", (i, o) => { seen.push(o); return { title: "a", tags: [], matches: [] }; }, env.today, { enabled: true, workWeek: [0, 1] }); assert.deepEqual(seen[1].workWeek, [0, 1]);
});
test("add bar: cancel a chip and the phrase stays in the title; highlight segments", () => {
  const d = A.disableKind([], "date"); assert.deepEqual(A.disableKind(d, "date"), ["date"]); assert.deepEqual(A.enableKind(d, "date"), []);
  const p = A.parseAddBar("Call mom tomorrow", fake, env.today, { enabled: true, disabled: d }); assert.equal(p.title, "Call mom tomorrow"); assert.equal(p.dueDate, undefined);
  const q = A.parseAddBar("Call mom tomorrow !high", fake, env.today, { enabled: true });
  assert.deepEqual(A.highlightSegments("Call mom tomorrow !high", q.matches), [{ text: "Call mom " }, { text: "tomorrow", kind: "date" }, { text: " " }, { text: "!high", kind: "priority" }]);
  assert.deepEqual(A.highlightSegments("abc", [{ kind: "tag", start: 2, end: 99, text: "" }]), [{ text: "abc" }]);
});
test("add bar: task defaults mirror desktop quickAddTask", () => {
  const p = A.parseAddBar("Call mom tomorrow !high #family", fake, env.today, { enabled: true });
  const t = A.buildTaskFromAdd(p, env, { folderId: "f1", priority: "low", taskType: "personal" });
  assert.deepEqual(t, { id: "t1", title: "Call mom", priority: "high", startDate: "2026-12-01", dueDate: "2026-12-01", dueTime: "", repeat: "none", reminder: "none", estimateMin: 25, tags: ["family"], subtasks: [], note: "", location: "", pinned: false, done: false, createdAt: 1000, folderId: "f1", taskType: "personal" });
  const plain = A.buildTaskFromAdd(A.parseAddBar("Buy milk", fake, env.today), env, { dueDate: "2026-12-05", priority: "urgent" }); assert.equal(plain.dueDate, "2026-12-05"); assert.equal(plain.priority, "urgent"); assert.equal(plain.folderId, undefined);
  assert.equal(A.buildTaskFromAdd(A.parseAddBar("", fake, env.today), env), null); assert.equal(A.buildTaskFromAdd(A.parseAddBar("x", fake, env.today), env, { priority: "bogus" }).priority, "medium");
  assert.equal(A.buildTaskFromAdd(A.parseAddBar("x", fake, env.today), env).dueDate, "2026-11-30");
});

test("selection state: enter, toggle, last deselect exits, all/invert/range/prune", () => {
  let s = S.enterSelection("a"); assert.ok(s.active && S.isSelected(s, "a"));
  s = S.toggleSelected(s, "b"); assert.deepEqual(s.ids, ["a", "b"]); s = S.toggleSelected(s, "a"); assert.deepEqual(s.ids, ["b"]); s = S.toggleSelected(s, "b"); assert.deepEqual(s, S.EMPTY_SELECTION);
  assert.equal(S.toggleSelected(S.EMPTY_SELECTION, "z").active, true);
  const vis = ["a", "b", "c", "d", "e"]; s = S.selectAll(vis); assert.equal(S.selectionCount(s), 5); assert.ok(S.allSelected(s, vis)); assert.deepEqual(S.selectAll([]), S.EMPTY_SELECTION);
  s = S.toggleSelected(S.enterSelection("b"), "d"); assert.deepEqual(S.invertSelection(s, vis).ids, ["a", "c", "e"]); assert.deepEqual(S.invertSelection(S.selectAll(vis), vis), S.EMPTY_SELECTION);
  let r = S.selectRange(S.enterSelection("b"), "d", vis); assert.deepEqual(r.ids, ["b", "c", "d"]); r = S.selectRange(S.enterSelection("d"), "b", vis); assert.deepEqual(r.ids.sort(), ["b", "c", "d"]); assert.equal(S.selectRange(S.enterSelection("b"), "zz", vis).ids.length, 1);
  assert.deepEqual(S.pruneSelection(S.selectAll(vis), ["a", "c"]).ids, ["a", "c"]); assert.deepEqual(S.pruneSelection(S.selectAll(vis), []), S.EMPTY_SELECTION); const same = S.selectAll(vis); assert.equal(S.pruneSelection(same, vis), same);
  assert.equal(S.pruneSelection({ active: true, ids: ["a", "b"], anchor: "a" }, ["b"]).anchor, "b");
});
const env2 = { today: "2026-11-30", nowMs: 5000 }; const list = () => [{ id: "a", priority: "low", tags: ["x"], folderId: "f1", pageId: "p1" }, { id: "b", priority: "high", tags: [], done: true, completedOn: "2026-11-01", completedAt: 1 }, { id: "c", priority: "low", tags: ["x", "y"], status: "in_progress" }, { id: "d", status: "trash" }];
test("bulk complete: completes open, toggles back when all done, skips trash, status only if present", () => {
  const l = list(), r = S.bulkComplete(l, ["a", "b", "c", "d"], env2);
  assert.deepEqual(r.changed, ["a", "c"]); assert.equal(r.info, "completed"); const a = r.tasks.find((t) => t.id === "a"), c = r.tasks.find((t) => t.id === "c");
  assert.deepEqual([a.done, a.completedOn, a.completedAt, a.status], [true, "2026-11-30", 5000, undefined]); assert.deepEqual([c.done, c.status], [true, "done"]); assert.equal(r.tasks.find((t) => t.id === "b").completedOn, "2026-11-01");
  assert.deepEqual(r.skipped, ["b", "d"]); assert.equal(r.previous.length, 4); assert.equal(l[0].done, undefined);
  const again = S.bulkComplete(r.tasks, ["a", "c"], env2); assert.equal(again.info, "reopened"); assert.deepEqual(again.tasks.filter((t) => ["a", "c"].includes(t.id)).map((t) => [t.done, t.completedOn, t.status]), [[false, null, undefined], [false, null, "open"]]);
});
test("bulk delete and trash", () => {
  const r = S.bulkDelete(list(), ["a", "zz"]); assert.deepEqual(r.tasks.map((t) => t.id), ["b", "c", "d"]); assert.deepEqual(r.changed, ["a"]); assert.deepEqual(r.skipped, ["zz"]); assert.equal(r.previous.length, 4);
  const t = S.bulkTrash(list(), ["a", "b", "d"]); assert.deepEqual(t.changed, ["a", "b"]); const b = t.tasks.find((x) => x.id === "b"); assert.deepEqual([b.status, b.done, b.completedOn], ["trash", false, null]);
});
test("bulk priority, move, tags", () => {
  const p = S.bulkSetPriority(list(), ["a", "b"], "high"); assert.deepEqual(p.changed, ["a"]); assert.equal(p.tasks[0].priority, "high"); assert.equal(S.bulkSetPriority(list(), ["a"], "bogus").info, "invalid"); assert.equal(S.bulkSetPriority(list(), ["a"], "bogus").changed.length, 0);
  const m = S.bulkMove(list(), ["a", "b"], { folderId: "f2" }); assert.deepEqual(m.changed, ["a", "b"]); assert.deepEqual([m.tasks[0].folderId, "pageId" in m.tasks[0], m.tasks[1].folderId], ["f2", false, "f2"]);
  const m2 = S.bulkMove(list(), ["a"], { folderId: "f1", pageId: "p1" }); assert.equal(m2.changed.length, 0); const m3 = S.bulkMove(list(), ["a"], { folderId: null }); assert.equal("folderId" in m3.tasks[0], false);
  assert.equal(S.normalizeTag("  #Deep  Work "), "Deep-Work"); assert.equal(S.normalizeTag("###"), "");
  const at = S.bulkAddTag(list(), ["a", "b", "c"], "#x"); assert.deepEqual(at.changed, ["b"]); assert.deepEqual(at.tasks[1].tags, ["x"]); assert.equal(S.bulkAddTag(list(), ["a"], "#").info, "invalid");
  const rt = S.bulkRemoveTag(list(), ["a", "b", "c"], "x"); assert.deepEqual(rt.changed, ["a", "c"]); assert.deepEqual(rt.tasks[2].tags, ["y"]);
  assert.equal(S.bulkToggleTag(list(), ["a", "c"], "x").info, "tag-removed"); assert.equal(S.bulkToggleTag(list(), ["a", "b"], "x").info, "tag-added");
  assert.deepEqual(S.tagsInSelection(list(), ["a", "c"]), [{ tag: "x", count: 2 }, { tag: "y", count: 1 }]);
});

test("smart quick-add gate: only explicit true enables", () => {
  assert.equal(A.isSmartQuickAddEnabled(undefined), false);
  assert.equal(A.isSmartQuickAddEnabled(null), false);
  assert.equal(A.isSmartQuickAddEnabled({}), false);
  assert.equal(A.isSmartQuickAddEnabled({ smartQuickAdd: false }), false);
  assert.equal(A.isSmartQuickAddEnabled({ smartQuickAdd: "true" }), false);
  assert.equal(A.isSmartQuickAddEnabled({ smartQuickAdd: 1 }), false);
  assert.equal(A.isSmartQuickAddEnabled({ smartQuickAdd: true }), true);
});
