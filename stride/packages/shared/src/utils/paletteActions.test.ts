// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { filterPaletteActions, foldQuery } from "./paletteActions";

const ACTIONS = [
  { id: "nav:today", label: "Today", keywords: ["اليوم", "home"], group: "Go to" },
  { id: "nav:tasks", label: "Tasks", keywords: ["المهام", "todo"], group: "Go to" },
  { id: "nav:habits", label: "Habits", keywords: ["العادات"], group: "Go to" },
  { id: "nav:settings", label: "Settings", keywords: ["الاعدادات", "prefs"], group: "Go to" },
  { id: "create:task", label: "Create task", keywords: ["مهمه", "اضافه مهمه", "new task"], group: "Create" },
];

test("empty query keeps original order and caps at limit", () => {
  const out = filterPaletteActions(ACTIONS, "", 3);
  assert.deepEqual(out.map((o) => o.action.id), ["nav:today", "nav:tasks", "nav:habits"]);
});

test("prefix beats substring beats keyword", () => {
  const out = filterPaletteActions(ACTIONS, "t");
  assert.equal(out[0].action.id, "nav:today");
  assert.equal(out[1].action.id, "nav:tasks");
  // "settings" only contains t -> below prefixes
  assert.ok(out.findIndex((o) => o.action.id === "nav:settings") > 1);
});

test("exact match ranks first", () => {
  const out = filterPaletteActions(ACTIONS, "tasks");
  assert.equal(out[0].action.id, "nav:tasks");
});

test("arabic keyword matches with alef and tatweel folding", () => {
  const out = filterPaletteActions(ACTIONS, "الـمهام");
  assert.equal(out[0].action.id, "nav:tasks");
});

test("teh-marbuta folds so مهمه matches اضافه مهمه", () => {
  const out = filterPaletteActions(ACTIONS, "مهمه");
  assert.equal(out[0].action.id, "create:task");
});

test("no match returns empty", () => {
  assert.deepEqual(filterPaletteActions(ACTIONS, "zzz-no-such"), []);
});

test("foldQuery handles junk safely", () => {
  assert.equal(foldQuery("  أـإآ ة ى "), "ااا ه ي");
  assert.equal(foldQuery(null as unknown as string), "");
});
