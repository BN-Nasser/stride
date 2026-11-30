// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { startSelection, toggleSelection, selectRange, pruneSelection, selectAll, EMPTY_SELECTION } from "./selection";
test("selection", () => {
  let s = startSelection("a"); s = toggleSelection(s, "b"); assert.deepEqual(s.ids, ["a", "b"]);
  assert.deepEqual(toggleSelection(toggleSelection(s, "a"), "b"), EMPTY_SELECTION);
  assert.deepEqual(selectRange(startSelection("b"), ["a", "b", "c", "d"], "d").ids, ["b", "c", "d"]);
  assert.deepEqual(pruneSelection(s, ["b"]).ids, ["b"]); assert.equal(selectAll([]).active, false);
});
