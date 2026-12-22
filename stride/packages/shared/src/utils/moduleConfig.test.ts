// Runs with: npx tsx --test packages/shared/src/utils/moduleConfig.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { ALL_MODULES, LOCKED_MODULES, normalizeModuleConfig } from "./moduleConfig";
import { modulesFromStored } from "./moduleNav";

const on = (c: ReturnType<typeof modulesFromStored>, id: string) =>
  c.entries.some((e) => e.id === id && e.on);

test("a device that never stored a config gets every module on", () => {
  const c = modulesFromStored(undefined);
  for (const id of ALL_MODULES) assert.equal(on(c, id), true, `${id} should start on`);
});

test("a module added after the config was saved arrives on, like a fresh install", () => {
  const stored = {
    entries: [
      { id: "tasks", on: true },
      { id: "calendar", on: true },
      { id: "habits", on: true },
      { id: "focus", on: true },
      { id: "notes", on: true },
      { id: "settings", on: true },
    ],
    barSize: 5,
  };
  const c = modulesFromStored(stored);
  for (const id of ["courses", "matrix", "countdown", "journal", "search", "ai"]) {
    assert.equal(on(c, id), true, `${id} was added later and must not stay hidden`);
  }
});

test("a module the user switched off stays off", () => {
  const c = modulesFromStored({ entries: [{ id: "habits", on: false }], barSize: 5 });
  assert.equal(on(c, "habits"), false);
  assert.equal(on(c, "tasks"), true);
});

test("locked modules cannot be stored as off", () => {
  const c = modulesFromStored({ entries: [{ id: "tasks", on: false }, { id: "settings", on: false }], barSize: 5 });
  for (const id of LOCKED_MODULES) assert.equal(on(c, id), true, `${id} is locked on`);
});

test("unknown ids are dropped and the bar size is clamped", () => {
  const c = modulesFromStored({ entries: [{ id: "bogus", on: true }], barSize: 99 });
  assert.equal(c.entries.some((e) => (e.id as string) === "bogus"), false);
  assert.equal(c.barSize, 6);
  assert.equal(modulesFromStored({ entries: [], barSize: 1 }).barSize, 3);
});

test("normalizeModuleConfig itself still appends unknown ids off", () => {
  const c = normalizeModuleConfig({ entries: [{ id: "tasks", on: true }], barSize: 5 });
  assert.equal(c.entries.find((e) => e.id === "courses")?.on, false);
});
