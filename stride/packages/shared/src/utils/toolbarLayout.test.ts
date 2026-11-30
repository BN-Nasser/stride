// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import * as L from "./toolbarLayout";
import { TOOLBAR_ROWS, toolbarRows } from "./editorToolbar";

test("everything fits: no overflow button reserved", () => {
  const items = ["bold", "italic", "underline", "strike"];
  const p = L.layoutToolbar(items, { availableWidth: 4 * 44 + 3 * 8 });
  assert.deepEqual(p.visible, items); assert.deepEqual(p.overflow, []);
  assert.equal(L.layoutToolbar(items, { availableWidth: 4 * 44 + 3 * 8 - 1 }).visible.length, 2); // 199 - 52 reserve = 147 -> 2 fit
});
test("greedy fit keeps order and reserves the overflow button only when needed", () => {
  const items = Array.from({ length: 10 }, () => "bold"); // 10 x 44 + 9 x 8 = 512
  const all = L.layoutToolbar(items, { availableWidth: 512 }); assert.equal(all.visible.length, 10);
  const p = L.layoutToolbar(items, { availableWidth: 511 }); // budget 511-44-8=459 -> 8 fit
  assert.equal(p.visible.length, 8); assert.equal(p.overflow.length, 2); assert.equal(p.usedWidth, 408 + 52);
  assert.deepEqual([...p.visible, ...p.overflow], items); // order preserved, nothing lost
});
test("edge cases: zero width, NaN width, minVisible, per-item widths, empty row", () => {
  const items = ["undo", "redo", "font", "size"];
  assert.deepEqual(L.layoutToolbar(items, { availableWidth: 0 }).visible, []);
  assert.deepEqual(L.layoutToolbar(items, { availableWidth: NaN }).visible, []);
  const mv = L.layoutToolbar(items, { availableWidth: 10, minVisible: 2 });
  assert.deepEqual(mv.visible, ["undo", "redo"]); assert.deepEqual(mv.overflow, ["font", "size"]);
  const wide = L.layoutToolbar(items, { availableWidth: 44 + 8 + 100, itemWidths: { font: 100 } });
  assert.deepEqual(wide.visible, ["undo", "redo"]); // font (100) does not fit the 108-remaining budget
  assert.deepEqual(L.layoutToolbar([], { availableWidth: 500 }), { visible: [], overflow: [], usedWidth: 0 });
});
test("rows helper maps every row and composes with Z14 toolbarRows (incl. RTL mirror)", () => {
  const out = L.layoutToolbarRows(toolbarRows(true), { availableWidth: 6 * 44 + 5 * 8 }); // 6 per row
  assert.equal(out.length, TOOLBAR_ROWS.length);
  for (const p of out) assert.ok(p.visible.length > 0 && p.overflow.length >= 0);
  assert.deepEqual(out[0].visible, ["outdent", "indent", "todo", "bullet", "heading"]); // RTL row mirrored; budget 304-52=252 -> 5 fit
  assert.deepEqual(out[0].overflow, ["underline", "italic", "bold", "redo", "undo"]);
});
