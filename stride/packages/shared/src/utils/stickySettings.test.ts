// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { normalizeSticky, DEFAULT_STICKY, snapToGrid, arrangeStickies, firstLine } from "./stickySettings";
test("normalize clamps and defaults", () => {
  assert.deepEqual(normalizeSticky(null), DEFAULT_STICKY);
  const n = normalizeSticky({ defaultColor: "#ABCDEF", fontSize: 99, gridSpacing: -4, alwaysOnTop: "yes" });
  assert.equal(n.defaultColor, "#abcdef"); assert.equal(n.fontSize, 32); assert.equal(n.gridSpacing, 0); assert.equal(n.alwaysOnTop, false);
  assert.equal(normalizeSticky({ defaultColor: "red" }).defaultColor, DEFAULT_STICKY.defaultColor);
});
test("snap and arrange", () => {
  assert.equal(snapToGrid(37, 20), 40); assert.equal(snapToGrid(37, 0), 37);
  const r = arrangeStickies([{ id: "a", x: 9, y: 9, w: 100, h: 80 }, { id: "b", x: 0, y: 0, w: 100, h: 120 }, { id: "c", x: 0, y: 0, w: 100, h: 50 }], 260);
  assert.deepEqual(r.map((s) => [s.x, s.y]), [[12, 12], [124, 12], [12, 144]]);
  assert.equal(firstLine("\n\n hi\nx"), " hi");
});
