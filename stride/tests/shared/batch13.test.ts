// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import { test } from "node:test";
import assert from "node:assert/strict";
import { edgeColor, contrastRatio } from "../../packages/shared/src/utils/edgeColor";
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16));
test("a low contrast dark border is moved until it reaches 3:1 on its surface", () => {
  const out = edgeColor("#252F45", "#EEF2FF", "#0F1524");
  assert.ok(contrastRatio(rgb(out), rgb("#0F1524")) >= 3);
  assert.notEqual(out, "#252F45");
});
test("a low contrast light border is moved until it reaches 3:1 on its surface", () => {
  const out = edgeColor("#CBD5E1", "#0F172A", "#FFFFFF");
  assert.ok(contrastRatio(rgb(out), rgb("#FFFFFF")) >= 3);
});
test("a border that already passes keeps its value", () => {
  assert.equal(edgeColor("#64748B", "#0F172A", "#FFFFFF"), "#64748b");
});
test("non-hex colours are returned unchanged", () => {
  assert.equal(edgeColor("rgba(0,0,0,0.2)", "#fff", "#000"), "rgba(0,0,0,0.2)");
  assert.equal(edgeColor("#123456", "nope", "#000"), "#123456");
});
test("a higher minimum moves the colour further", () => {
  const a = edgeColor("#252F45", "#EEF2FF", "#0F1524", 3), b = edgeColor("#252F45", "#EEF2FF", "#0F1524", 4.5);
  assert.ok(contrastRatio(rgb(b), rgb("#0F1524")) >= 4.5 && contrastRatio(rgb(b), rgb("#0F1524")) > contrastRatio(rgb(a), rgb("#0F1524")));
});
