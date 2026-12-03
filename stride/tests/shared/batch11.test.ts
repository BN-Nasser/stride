// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeRailVisible } from "../../packages/shared/src/utils/railVisible";
const ALL = ["tasks", "today", "calendar", "settings"];
test("a saved list keeps only what was checked, nothing else is re-added", () => {
  assert.deepEqual(normalizeRailVisible(["tasks", "settings"], ALL, ALL), ["tasks", "settings"]);
  assert.deepEqual(normalizeRailVisible(["settings", "calendar"], ALL, ALL), ["settings", "calendar"]);
});
test("an empty saved list still keeps settings", () => {
  assert.deepEqual(normalizeRailVisible([], ALL, ALL), ["settings"]);
});
test("a saved list without settings gets settings appended", () => {
  assert.deepEqual(normalizeRailVisible(["tasks", "today"], ALL, ALL), ["tasks", "today", "settings"]);
});
test("nothing saved yet falls back to the default, settings kept", () => {
  assert.deepEqual(normalizeRailVisible(undefined, ALL, ["tasks", "calendar", "settings"]), ["tasks", "calendar", "settings"]);
  assert.deepEqual(normalizeRailVisible("x", ALL, ["tasks"]), ["tasks", "settings"]);
});
test("unknown ids and duplicates are dropped", () => {
  assert.deepEqual(normalizeRailVisible(["tasks", "tasks", "ghost", 5, null, "settings"], ALL, ALL), ["tasks", "settings"]);
});
test("input is not mutated", () => {
  const i = ["tasks"]; normalizeRailVisible(i, ALL, ALL); assert.deepEqual(i, ["tasks"]);
});
test("an id not in the catalog yet is dropped from the default, so the default can list matrix early", () => {
  assert.deepEqual(normalizeRailVisible(undefined, ["tasks", "settings"], ["tasks", "matrix", "settings"]), ["tasks", "settings"]);
  assert.deepEqual(normalizeRailVisible(undefined, ["tasks", "matrix", "settings"], ["tasks", "matrix", "settings"]), ["tasks", "matrix", "settings"]);
});
