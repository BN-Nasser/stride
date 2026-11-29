import assert from "node:assert/strict";
import { initKeys, reconcileKeys, sessionSignature } from "./sessionKeys.ts";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("PASS " + name);
}
const S = (name, subs) => sessionSignature({ name, subs });
const st = (...names) => initKeys(names.map((n) => S(n)));

test("signature changes with name and subs, ignores collapsed", () => {
  assert.notEqual(S("a"), S("b"));
  assert.notEqual(S("a", ["x"]), S("a", ["y"]));
  assert.equal(sessionSignature({ name: "a", subs: ["x"], collapsed: true }), S("a", ["x"]));
});
test("no change keeps the same state object", () => {
  const a = st("a", "b");
  assert.equal(reconcileKeys(a, [S("a"), S("b")]), a);
});
test("delete a middle session: later sessions keep their keys", () => {
  const a = st("a", "b", "c");
  const r = reconcileKeys(a, [S("a"), S("c")]);
  assert.deepEqual(r.keys, [a.keys[0], a.keys[2]]);
});
test("delete first and last", () => {
  const a = st("a", "b", "c");
  assert.deepEqual(reconcileKeys(a, [S("b"), S("c")]).keys, [a.keys[1], a.keys[2]]);
  assert.deepEqual(reconcileKeys(a, [S("a"), S("b")]).keys, [a.keys[0], a.keys[1]]);
});
test("insert in the middle gets a new unique key", () => {
  const a = st("a", "c");
  const r = reconcileKeys(a, [S("a"), S("b"), S("c")]);
  assert.equal(r.keys[0], a.keys[0]);
  assert.equal(r.keys[2], a.keys[1]);
  assert.ok(!a.keys.includes(r.keys[1]));
  assert.equal(new Set(r.keys).size, 3);
});
test("reorder of distinct sessions moves keys with them", () => {
  const a = st("a", "b", "c");
  const r = reconcileKeys(a, [S("c"), S("a"), S("b")]);
  assert.deepEqual(r.keys, [a.keys[2], a.keys[0], a.keys[1]]);
});
test("in-place edit (rename or new sub) keeps its key", () => {
  const a = st("a", "b");
  assert.deepEqual(reconcileKeys(a, [S("a"), S("b2")]).keys, a.keys);
  assert.deepEqual(reconcileKeys(a, [S("a", ["x"]), S("b")]).keys, a.keys);
});
test("delete plus edit in one sync cannot be matched: all keys fresh and unique", () => {
  const a = st("a", "b", "c");
  const r = reconcileKeys(a, [S("a"), S("c2")]);
  assert.equal(new Set(r.keys).size, 2);
  assert.ok(r.keys.every((k) => !a.keys.includes(k)));
});
test("fresh keys never collide with earlier ones across repeated changes", () => {
  let a = st("a", "b", "c");
  const seen = new Set(a.keys);
  a = reconcileKeys(a, [S("x"), S("y")]);
  a.keys.forEach((k) => assert.ok(!seen.has(k)) || seen.add(k));
  const before = new Set(a.keys);
  a = reconcileKeys(a, [S("x"), S("y"), S("z")]);
  assert.equal(a.keys.filter((k) => !before.has(k)).length, 1);
});
test("identical duplicates: delete one keeps n-1 unique keys", () => {
  const a = st("a", "a", "b");
  const r = reconcileKeys(a, [S("a"), S("b")]);
  assert.equal(new Set(r.keys).size, 2);
  assert.equal(r.keys[1], a.keys[2]);
});
test("empty to some and some to empty", () => {
  const a = initKeys([]);
  const r = reconcileKeys(a, [S("a")]);
  assert.equal(r.keys.length, 1);
  assert.deepEqual(reconcileKeys(r, []).keys, []);
});
console.log(passed + " tests passed");
