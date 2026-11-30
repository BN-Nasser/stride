// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultModuleConfig, normalizeModuleConfig, toggleModule, moveModule, barLayout, isModuleOn, ALL_MODULES } from "../../packages/shared/src/utils/moduleConfig";

test("module config: defaults, locks, normalize", () => {
  const d = defaultModuleConfig();
  assert.equal(d.entries.length, ALL_MODULES.length);
  assert.equal(isModuleOn(d, "tasks"), true); assert.equal(isModuleOn(d, "journal"), false);
  assert.equal(isModuleOn(toggleModule(d, "tasks", false), "tasks"), true);
  assert.equal(isModuleOn(toggleModule(d, "settings", false), "settings"), true);
  assert.equal(isModuleOn(toggleModule(d, "journal", true), "journal"), true);
  const n = normalizeModuleConfig({ entries: [{ id: "habits", on: false }, { id: "habits", on: true }, { id: "bogus", on: true }, { id: "tasks", on: false }], barSize: 99 });
  assert.deepEqual(n.entries.slice(0, 2).map((e) => [e.id, e.on]), [["habits", false], ["tasks", true]]);
  assert.equal(n.entries.length, ALL_MODULES.length);
  assert.equal(n.barSize, 6);
  assert.equal(isModuleOn(n, "calendar"), false); // missing ids from a stored config come back off
  assert.deepEqual(normalizeModuleConfig(null), defaultModuleConfig());
  assert.equal(normalizeModuleConfig({ barSize: 1 }).barSize, 3);
});
test("module config: order and bar layout", () => {
  let c = defaultModuleConfig();
  c = moveModule(c, "settings", 0);
  assert.equal(c.entries[0].id, "settings");
  assert.equal(moveModule(c, "nope" as never, 0), c);
  const l = barLayout(defaultModuleConfig());
  assert.deepEqual(l.bar, ["tasks", "calendar", "habits", "focus"]);
  assert.deepEqual(l.more, ["notes", "courses", "search", "settings"]);
  let few = defaultModuleConfig();
  for (const id of ["habits", "focus", "notes", "courses", "search"] as const) few = toggleModule(few, id, false);
  assert.deepEqual(barLayout(few), { bar: ["tasks", "calendar", "settings"], more: [] });
});
