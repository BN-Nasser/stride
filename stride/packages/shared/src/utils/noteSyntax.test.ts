// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { noteSplitHighlight, noteHeadingLevel, noteHeadingKeys, noteVisibleLines, noteSlashContext, noteFilterSlash, noteApplySlash, NOTE_SLASH_ITEMS } from "./noteSyntax";

test("highlight: splits plain and marked segments", () => {
  assert.deepEqual(noteSplitHighlight("a ==b== c"), [{ text: "a ", hl: false }, { text: "b", hl: true }, { text: " c", hl: false }]);
  assert.deepEqual(noteSplitHighlight("==x====y=="), [{ text: "x", hl: true }, { text: "y", hl: true }]);
});
test("highlight: unclosed, empty and plain stay text", () => {
  assert.deepEqual(noteSplitHighlight("a ==b"), [{ text: "a ==b", hl: false }]);
  assert.deepEqual(noteSplitHighlight("===="), [{ text: "====", hl: false }]);
  assert.deepEqual(noteSplitHighlight(""), [{ text: "", hl: false }]);
  assert.deepEqual(noteSplitHighlight("x == y"), [{ text: "x == y", hl: false }]);
});
test("highlight: Arabic text", () => {
  assert.deepEqual(noteSplitHighlight("هذا ==مهم== جدا"), [{ text: "هذا ", hl: false }, { text: "مهم", hl: true }, { text: " جدا", hl: false }]);
});
test("heading level matches renderer rule", () => {
  assert.equal(noteHeadingLevel("# A"), 1); assert.equal(noteHeadingLevel("### A"), 3);
  assert.equal(noteHeadingLevel("#### A"), 0); assert.equal(noteHeadingLevel("#A"), 0); assert.equal(noteHeadingLevel("text"), 0);
});
test("heading keys count repeated headings", () => {
  const k = noteHeadingKeys(["# A", "x", "# A", "## A"]);
  assert.deepEqual(k, ["1|A|1", null, "1|A|2", "2|A|1"]);
});
const doc = ["# One", "a", "## Sub", "b", "# Two", "c"];
test("collapse hides until next heading of same or higher level", () => {
  assert.deepEqual(noteVisibleLines(doc, new Set(["1|One|1"])), [true, false, false, false, true, true]);
  assert.deepEqual(noteVisibleLines(doc, new Set(["2|Sub|1"])), [true, true, true, false, true, true]);
  assert.deepEqual(noteVisibleLines(doc, new Set(["1|Two|1"])), [true, true, true, true, true, false]);
});
test("collapse: nothing collapsed or unknown key shows all", () => {
  assert.deepEqual(noteVisibleLines(doc, new Set()), doc.map(() => true));
  assert.deepEqual(noteVisibleLines(doc, new Set(["1|Nope|1"])), doc.map(() => true));
});
test("collapse survives an edit above the heading", () => {
  const edited = ["intro", ...doc];
  assert.deepEqual(noteVisibleLines(edited, new Set(["1|One|1"])), [true, true, false, false, false, true, true]);
});
test("slash context: only a lone /word at line start", () => {
  assert.deepEqual(noteSlashContext("hi\n/he", 6), { lineStart: 3, query: "he" });
  assert.deepEqual(noteSlashContext("/", 1), { lineStart: 0, query: "" });
  assert.equal(noteSlashContext("a /he", 5), null);
  assert.equal(noteSlashContext("/he llo", 7), null);
  assert.equal(noteSlashContext("http://x", 8), null);
  assert.equal(noteSlashContext("/he\nnext", 8), null);
});
test("slash filter: by id, label, words, Arabic", () => {
  assert.equal(noteFilterSlash("").length, NOTE_SLASH_ITEMS.length);
  assert.deepEqual(noteFilterSlash("h2").map((i) => i.id), ["h2"]);
  assert.ok(noteFilterSlash("head").length === 3);
  assert.deepEqual(noteFilterSlash("todo").map((i) => i.id), ["todo"]);
  assert.deepEqual(noteFilterSlash("تمييز").map((i) => i.id), ["highlight"]);
  assert.deepEqual(noteFilterSlash("zzz"), []);
});
test("slash apply: replaces /query and places caret", () => {
  const todo = NOTE_SLASH_ITEMS.find((i) => i.id === "todo");
  assert.deepEqual(noteApplySlash("x\n/to\ny", 2, 5, todo), { text: "x\n- [ ] \ny", caret: 8 });
  const hl = NOTE_SLASH_ITEMS.find((i) => i.id === "highlight");
  assert.deepEqual(noteApplySlash("/hi", 0, 3, hl), { text: "====", caret: 2 });
});
