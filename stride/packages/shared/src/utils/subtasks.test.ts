// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { reparentSubDeep, SUBTASK_MAX_DEPTH, flatSubsDeep } from "./subtasks";

const n = (id, kids = []) => ({ id, title: id, done: false, subtasks: kids });

test("a dropped subtask becomes the last child of its target and leaves the top level", () => {
  const tree = [n("a"), n("b"), n("c")];
  const out = reparentSubDeep(tree, "c", "a");
  assert.deepEqual(out.map((s) => s.id), ["a", "b"]);
  assert.deepEqual(out[0].subtasks.map((s) => s.id), ["c"]);
  assert.equal(out[1].subtasks.length, 0);
});

test("everything under the moved subtask comes with it", () => {
  const tree = [n("a"), n("b", [n("b1", [n("b1x")])])];
  const out = reparentSubDeep(tree, "b", "a");
  const a = out.find((s) => s.id === "a");
  assert.equal(a.subtasks[0].id, "b");
  assert.equal(a.subtasks[0].subtasks[0].id, "b1");
  assert.equal(a.subtasks[0].subtasks[0].subtasks[0].id, "b1x");
});

test("dropping onto itself, or into its own subtree, changes nothing", () => {
  const tree = [n("a", [n("a1", [n("a1x")])]), n("b")];
  assert.equal(reparentSubDeep(tree, "a", "a"), tree);
  assert.equal(reparentSubDeep(tree, "a", "a1"), tree);
  assert.equal(reparentSubDeep(tree, "a", "a1x"), tree);
  assert.equal(reparentSubDeep(tree, "missing", "b"), tree);
  assert.equal(reparentSubDeep(tree, "a", "missing"), tree);
});

test("the level cap is respected, counting the height of what is being moved", () => {
  // a chain 1 > 2 > 3 > 4 already sits at the deepest level the app draws
  const tree = [n("1", [n("2", [n("3", [n("4")])])]), n("solo"), n("pair", [n("pair1")])];
  assert.equal(SUBTASK_MAX_DEPTH, 5);
  const underFour = reparentSubDeep(tree, "solo", "4");
  assert.notEqual(underFour, tree, "a single node under level 4 lands on level 5, which is allowed");
  const deep = [n("1", [n("2", [n("3", [n("4", [n("5")])])])]), n("solo"), n("tall", [n("t1", [n("t2")])])];
  assert.equal(reparentSubDeep(deep, "solo", "5"), deep, "level 6 is refused");
  assert.equal(reparentSubDeep(deep, "missing", "5"), deep, "an unknown node is refused");
  assert.equal(reparentSubDeep(deep, "tall", "5"), deep, "a two-level subtree under level 5 is refused");
  const wide = [n("1", [n("2", [n("3")])]), n("tall", [n("t1")])];
  assert.notEqual(reparentSubDeep(wide, "tall", "3"), wide, "level 3 plus a two-level subtree lands exactly on level 5");
  assert.equal(reparentSubDeep(wide, "tall", "3").length, 1, "the moved node leaves the top level");
});

test("dropping on the empty area puts it back at the top level", () => {
  const tree = [n("a", [n("a1"), n("a2")]), n("b")];
  const out = reparentSubDeep(tree, "a1", null);
  assert.deepEqual(out.map((s) => s.id), ["a", "b", "a1"]);
  assert.deepEqual(out[0].subtasks.map((s) => s.id), ["a2"]);
});

test("the flattened order still walks the new shape", () => {
  const out = reparentSubDeep([n("a"), n("b")], "b", "a");
  assert.deepEqual(flatSubsDeep(out).map((s) => `${s._depth}${s.id}`), ["0a", "1b"]);
});
