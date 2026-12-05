// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 9: module switches and Eisenhower matrix settings. Pure logic, REAL in Node. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as N from "../../packages/shared/src/utils/moduleNav";
import * as P from "../../packages/shared/src/utils/matrixPrefs";
import { toggleModule, isModuleOn } from "../../packages/shared/src/utils/moduleConfig";
import { buildMatrix } from "../../packages/shared/src/utils/matrix";

test("nothing stored means every module is on, matrix included", () => {
  const c = N.modulesFromStored(undefined);
  for (const id of ["tasks", "calendar", "habits", "focus", "matrix", "notes", "settings"]) assert.equal(isModuleOn(c, id), true, id);
  assert.equal(N.modulesFromStored(null).entries.length, c.entries.length);
});

test("switching a module off hides exactly its navigation entries", () => {
  let c = N.modulesFromStored(undefined);
  c = toggleModule(c, "habits", false);
  c = toggleModule(c, "focus", false);
  assert.equal(N.navAllowed(c, "habits"), false);
  assert.equal(N.navAllowed(c, "pomodoro"), false);
  assert.equal(N.navAllowed(c, "notes"), true);
  assert.equal(N.navAllowed(c, "tasks"), true);
  assert.equal(N.navAllowed(c, "today"), true); // not owned by a module: always shown
  assert.equal(N.navAllowed(c, "settings"), true);
  assert.equal(N.tabAllowed(c, "pomodoro"), false);
  assert.equal(N.tabAllowed(c, "tasks"), true);
});

test("tasks and settings cannot be switched off", () => {
  let c = N.modulesFromStored(undefined);
  c = toggleModule(c, "tasks", false);
  c = toggleModule(c, "settings", false);
  assert.equal(isModuleOn(c, "tasks"), true);
  assert.equal(isModuleOn(c, "settings"), true);
  assert.equal(N.isFixedModule("tasks"), true);
  assert.equal(N.isFixedModule("settings"), true);
  assert.equal(N.isFixedModule("matrix"), false);
});

test("stored junk and old configs are handled, new modules appended off rather than crashing", () => {
  assert.doesNotThrow(() => N.modulesFromStored("nope"));
  assert.doesNotThrow(() => N.modulesFromStored({ entries: [{ id: "bogus", on: true }, { id: "habits", on: false }, { id: "habits", on: true }] }));
  const c = N.modulesFromStored({ entries: [{ id: "habits", on: false }, { id: "calendar", on: true }] });
  assert.equal(isModuleOn(c, "habits"), false);
  assert.equal(isModuleOn(c, "tasks"), true);
  assert.equal(isModuleOn(c, "settings"), true);
});

test("every wired module has a label in both languages and every nav entry points at a wired module", () => {
  for (const id of N.WIRED_MODULES) { assert.ok(N.MODULE_LABELS[id].en); assert.ok(N.MODULE_LABELS[id].ar); }
  for (const m of Object.values(N.NAV_MODULE)) assert.ok(N.WIRED_MODULES.includes(m), m);
  for (const m of Object.values(N.TAB_MODULE)) assert.ok(N.WIRED_MODULES.includes(m), m);
});

test("matrix prefs: defaults, clamping, junk", () => {
  assert.deepEqual(P.normalizeMatrixPrefs(undefined), { importantAtLeast: "high", urgentDays: 2 });
  assert.deepEqual(P.normalizeMatrixPrefs({ importantAtLeast: "medium", urgentDays: 7 }), { importantAtLeast: "medium", urgentDays: 7 });
  assert.deepEqual(P.normalizeMatrixPrefs({ importantAtLeast: "huge", urgentDays: 5 }), { importantAtLeast: "high", urgentDays: 2 });
  assert.deepEqual(P.normalizeMatrixPrefs("x"), { importantAtLeast: "high", urgentDays: 2 });
});

test("matrix prefs drive the quadrants", () => {
  const today = "2026-12-03";
  const tasks = [
    { id: "a", done: false, priority: "high", dueDate: "2026-12-04" },
    { id: "b", done: false, priority: "high", dueDate: "2026-12-20" },
    { id: "c", done: false, priority: "low", dueDate: "2026-12-03" },
    { id: "d", done: false, priority: "low" },
    { id: "e", done: true, priority: "urgent", dueDate: "2026-12-03" },
    { id: "f", done: false, priority: "medium", dueDate: "2026-12-01" },
  ];
  let q = buildMatrix(P.matrixViewFromPrefs({ importantAtLeast: "high", urgentDays: 2 }), tasks, today);
  assert.deepEqual(q, { 1: ["a"], 2: ["b"], 3: ["c", "f"], 4: ["d"] });
  q = buildMatrix(P.matrixViewFromPrefs({ importantAtLeast: "medium", urgentDays: 0 }), tasks, today);
  assert.deepEqual(q, { 1: ["f"], 2: ["a", "b"], 3: ["c"], 4: ["d"] });
});

test("quadrant labels exist in both languages", () => {
  for (const n of [1, 2, 3, 4]) { const m = P.QUADRANTS[n]; assert.ok(m.en && m.ar && m.hintEn && m.hintAr); }
});
