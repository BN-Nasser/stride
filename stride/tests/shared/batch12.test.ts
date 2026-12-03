// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeRailOrder } from "../../packages/shared/src/utils/railVisible";
const ALL = ["tasks", "today", "matrix", "settings"];
const FALLBACK = ["tasks", "today", "matrix", "settings"];
test("a saved order with settings and without matrix gets matrix right before settings", () => {
  assert.deepEqual(normalizeRailOrder(["tasks", "today", "settings"], ALL, FALLBACK), ["tasks", "today", "matrix", "settings"]);
  assert.deepEqual(normalizeRailOrder(["settings", "tasks", "today"], ALL, FALLBACK), ["matrix", "settings", "tasks", "today"]);
});
test("a saved order with neither matrix nor settings appends the missing ids in catalog order", () => {
  assert.deepEqual(normalizeRailOrder(["today", "tasks"], ALL, FALLBACK), ["today", "tasks", "matrix", "settings"]);
});
test("a saved order that already has matrix keeps its position", () => {
  assert.deepEqual(normalizeRailOrder(["matrix", "tasks", "settings", "today"], ALL, FALLBACK), ["matrix", "tasks", "settings", "today"]);
  assert.deepEqual(normalizeRailOrder(["tasks", "settings", "matrix", "today"], ALL, FALLBACK), ["tasks", "settings", "matrix", "today"]);
});
test("nothing saved falls back to the default order", () => {
  assert.deepEqual(normalizeRailOrder(undefined, ALL, FALLBACK), FALLBACK);
  assert.deepEqual(normalizeRailOrder([], ALL, FALLBACK), FALLBACK);
});
test("unknown ids and duplicates are dropped", () => {
  assert.deepEqual(normalizeRailOrder(["tasks", "nope", "tasks", "settings"], ALL, FALLBACK), ["tasks", "matrix", "settings", "today"]);
});
