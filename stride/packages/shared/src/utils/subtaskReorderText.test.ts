// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { moveSubDeep, subtasksToText, textToSubtasks } from "./subtasks";

const mk = (id, done = false, subtasks = []) => ({ id, title: id.toUpperCase(), done, subtasks });
const ids = (l) => l.map((s) => s.id).join(",");

test("moveSubDeep: swaps siblings up and down", () => {
  const subs = [mk("a"), mk("b"), mk("c")];
  assert.equal(ids(moveSubDeep(subs, "b", -1)), "b,a,c");
  assert.equal(ids(moveSubDeep(subs, "b", 1)), "a,c,b");
  assert.equal(ids(subs), "a,b,c");
});

test("moveSubDeep: edges return the same array", () => {
  const subs = [mk("a"), mk("b")];
  assert.equal(moveSubDeep(subs, "a", -1), subs);
  assert.equal(moveSubDeep(subs, "b", 1), subs);
  assert.equal(moveSubDeep(subs, "zzz", 1), subs);
});

test("moveSubDeep: nested node moves only inside its parent", () => {
  const subs = [mk("p", false, [mk("k1"), mk("k2")]), mk("q")];
  const out = moveSubDeep(subs, "k2", -1);
  assert.equal(ids(out), "p,q");
  assert.equal(ids(out[0].subtasks), "k2,k1");
  assert.equal(moveSubDeep(subs, "k1", -1), subs);
});

test("moveSubDeep: sameDone skips siblings with another done state", () => {
  const subs = [mk("a"), mk("x", true), mk("b"), mk("y", true)];
  assert.equal(ids(moveSubDeep(subs, "a", 1, true)), "b,x,a,y");
  assert.equal(ids(moveSubDeep(subs, "b", 1, true)), "a,x,b,y");
  assert.equal(ids(moveSubDeep(subs, "x", 1, true)), "a,y,b,x");
});

test("subtasksToText: outline with markers", () => {
  const subs = [mk("a", true, [mk("a1")]), mk("b")];
  assert.equal(subtasksToText(subs), "- [x] A\n  - [ ] A1\n- [ ] B");
});

test("textToSubtasks: round trip keeps ids, notes and done", () => {
  const subs = [{ ...mk("a", true, [mk("a1")]), note: "keep me" }, mk("b")];
  const back = textToSubtasks(subtasksToText(subs), subs);
  assert.deepEqual(back, subs);
});

test("textToSubtasks: new lines get ids, plain and bullet forms parse", () => {
  let n = 0;
  const out = textToSubtasks("one\n- two\n  - [x] three\n\n[ ] four", [], () => `n${n++}`);
  assert.equal(subtasksToText(out), "- [ ] one\n- [ ] two\n  - [x] three\n- [ ] four");
  assert.equal(out[1].subtasks[0].id, "n2");
});

test("textToSubtasks: over-indented line nests one level only, tabs count as a level", () => {
  const out = textToSubtasks("a\n      b\n\tc", [], () => "x");
  assert.equal(subtasksToText(out), "- [ ] a\n  - [ ] b\n  - [ ] c");
});

test("textToSubtasks: reorder in text keeps data by title, duplicates map in order", () => {
  const prev = [{ ...mk("a"), note: "N" }, mk("b"), { ...mk("a2"), title: "A" }];
  const out = textToSubtasks("- [ ] B\n- [ ] A\n- [ ] A", prev);
  assert.deepEqual(out.map((s) => s.id), ["b", "a", "a2"]);
  assert.equal(out[1].note, "N");
});

test("textToSubtasks: marker-less line keeps the old done state", () => {
  const prev = [mk("a", true)];
  assert.equal(textToSubtasks("A", prev)[0].done, true);
  assert.equal(textToSubtasks("- [ ] A", prev)[0].done, false);
});
