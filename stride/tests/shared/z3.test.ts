// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import { parseClipboardLines, worthOffering } from "../../packages/shared/src/utils/clipboardTasks.ts";
import { treeDepth, setAllCollapsed, indentNode, outdentNode, linkAsSubtask, unlinkNode, mergeTasks, MAX_SUBTASK_DEPTH } from "../../packages/shared/src/utils/subtaskTree.ts";
import { isSmartListVisible, normalizeMode, searchTemplates, moveItem } from "../../packages/shared/src/utils/listDisplay.ts";

const N = (id: string, subtasks: any[] = [], o: any = {}) => ({ id, title: id, done: false, subtasks, ...o });

test("clipboard: lines to drafts", () => {
  const d = parseClipboardLines("- [ ] Buy milk 18:30\n2) Call Sam 2026-12-01\n\n  \u2022 رد على الرسالة\r\n* \n1. Plain");
  assert.deepEqual(d.map((x) => x.title), ["Buy milk 18:30", "Call Sam 2026-12-01", "رد على الرسالة", "Plain"]);
  assert.equal(d[0].time, "18:30");
  assert.equal(d[1].date, "2026-12-01");
  assert.equal(parseClipboardLines("Pay 2026-02-30")[0].date, undefined);
  assert.equal(parseClipboardLines("x".repeat(500))[0].title.length, 300);
  assert.equal(parseClipboardLines(Array.from({ length: 80 }, (_, i) => "t" + i).join("\n")).length, 50);
  assert.equal(parseClipboardLines(null as any).length, 0);
  assert.equal(parseClipboardLines("a\u0000b")[0].title, "a b");
  assert.equal(parseClipboardLines("١. بند")[0].title, "بند");
  assert.equal(worthOffering("Buy milk"), true);
  assert.equal(worthOffering("   "), false);
  assert.equal(worthOffering("https://example.com/x"), false);
  assert.equal(worthOffering("12345"), false);
});

test("subtask tree: depth, indent, outdent, collapse", () => {
  const t = [N("a"), N("b", [N("b1")]), N("c")];
  assert.equal(treeDepth(t), 2);
  const i = indentNode(t, "c")!;
  assert.deepEqual(i[1].subtasks.map((x) => x.id), ["b1", "c"]);
  assert.equal(indentNode(t, "a"), null); // first sibling cannot indent
  assert.equal(t[2].id, "c"); // input untouched
  const o = outdentNode(i, "c")!;
  assert.deepEqual(o.map((x) => x.id), ["a", "b", "c"]);
  assert.equal(outdentNode(t, "a"), null);
  assert.deepEqual(outdentNode([N("p", [N("x", [N("y")]), N("z")])], "x")!.map((n) => n.id), ["p", "x"]);
  assert.deepEqual(outdentNode([N("p", [N("x", [N("y")]), N("z")])], "x")![1].subtasks.map((n) => n.id), ["y"]);
  const c = setAllCollapsed(t, true);
  assert.equal(c[1].collapsed, true);
  assert.equal(c[0].collapsed, undefined);
  assert.equal(setAllCollapsed(c, false)[1].collapsed, false);
});

test("subtask tree: depth limit of 5", () => {
  const five = N("m", [N("n", [N("o", [N("q", [N("r")])])])]);
  const four = N("m", [N("n", [N("o", [N("q")])])]);
  assert.equal(treeDepth([five]), 5);
  assert.equal(indentNode([N("a"), five], "m"), null); // a>m>n>o>q>r would be 6 levels
  const ok = indentNode([N("a"), four], "m")!; // a>m>n>o>q is 5 levels
  assert.equal(treeDepth(ok), 5);
  assert.equal(linkAsSubtask([], { id: "x", title: "x", done: false, subtasks: [five] }), null);
  assert.ok(linkAsSubtask([], { id: "x", title: "x", done: false, subtasks: [four] })); // x>m>n>o>q is exactly 5 levels
});

test("subtask tree: link, unlink, merge", () => {
  const l = linkAsSubtask([N("a")], { id: "t9", title: "Task nine", done: true, subtasks: [N("s")] })!;
  assert.deepEqual(l.map((n) => n.id), ["a", "t9"]);
  assert.equal(l[1].done, true);
  const u = unlinkNode(l, "s")!;
  assert.equal(u.removed.id, "s");
  assert.equal(u.tree[1].subtasks.length, 0);
  assert.equal(unlinkNode(l, "zzz"), null);
  const m = mergeTasks([
    { id: "1", title: "One", done: true, tags: ["a"], note: "n1", dueDate: "2026-12-05", subtasks: [N("s1")] },
    { id: "2", title: "Two", done: false, tags: ["a", "b"], note: "n2", dueDate: "2026-12-01", subtasks: [N("s2")] },
    { id: "3", title: "Three", done: false, tags: [], subtasks: [] },
  ])!;
  assert.equal(m.merged.id, "1");
  assert.equal(m.merged.done, false);
  assert.deepEqual(m.merged.tags, ["a", "b"]);
  assert.equal(m.merged.dueDate, "2026-12-01");
  assert.equal(m.merged.note, "n1\n\nn2");
  assert.deepEqual(m.merged.subtasks.map((n) => n.id), ["s1", "2", "3"]);
  assert.deepEqual(m.merged.subtasks[1].subtasks.map((n) => n.id), ["s2"]);
  assert.deepEqual(m.removedIds, ["2", "3"]);
  assert.equal(mergeTasks([{ id: "1", title: "x", done: false, tags: [], subtasks: [] }]), null);
  const deepOne = { id: "d", title: "d", done: false, tags: [], subtasks: [N("a", [N("b", [N("c", [N("e", [N("f")])])])])] };
  assert.equal(mergeTasks([{ id: "1", title: "x", done: false, tags: [], subtasks: [] }, deepOne]), null); // would reach 6 levels
  assert.equal(MAX_SUBTASK_DEPTH, 5);
});

test("list display: smart list modes, template search and reorder", () => {
  assert.equal(isSmartListVisible("show", 0), true);
  assert.equal(isSmartListVisible("hide", 9), false);
  assert.equal(isSmartListVisible("showIfNotEmpty", 0), false);
  assert.equal(isSmartListVisible("showIfNotEmpty", 2), true);
  assert.equal(normalizeMode("junk"), "show");
  assert.equal(normalizeMode("hide"), "hide");
  const tp = [{ id: "1", name: "Weekly review" }, { id: "2", name: "اجتماع الأسبوع" }, { id: "3", name: "Trip checklist" }];
  assert.deepEqual(searchTemplates(tp, "REVIEW").map((x) => x.id), ["1"]);
  assert.deepEqual(searchTemplates(tp, "اسبوع").map((x) => x.id), ["2"]); // alef variants are merged
  assert.deepEqual(searchTemplates(tp, "الأسبوع").map((x) => x.id), ["2"]);
  assert.equal(searchTemplates(tp, "").length, 3);
  assert.deepEqual(moveItem(tp, "3", 0).map((x) => x.id), ["3", "1", "2"]);
  assert.deepEqual(moveItem(tp, "1", 99).map((x) => x.id), ["2", "3", "1"]);
  assert.deepEqual(moveItem(tp, "nope", 0), tp);
});
