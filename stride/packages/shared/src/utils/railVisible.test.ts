// Runs with: npx tsx --test packages/shared/src/utils/railVisible.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { ensureNavEntry, ensureNavEntries, repairNavLayout } from "./railVisible";

test("a saved layout that lacks the entry gets it once, before the named one", () => {
  const saved = { order: ["tasks", "today", "notes", "settings"], visible: ["tasks", "today", "notes", "settings"] };
  const r = ensureNavEntry(saved, "courses", "settings");
  assert.equal(r.changed, true);
  assert.deepEqual(r.layout.order, ["tasks", "today", "notes", "courses", "settings"]);
  assert.deepEqual(r.layout.visible, ["tasks", "today", "notes", "settings", "courses"]);
  // second run is a no-op, so the migration flag cannot loop
  const again = ensureNavEntry(r.layout, "courses", "settings");
  assert.equal(again.changed, false);
  assert.deepEqual(again.layout.order, r.layout.order);
});

test("an entry that is hidden stays hidden but joins the order list", () => {
  const saved = { order: ["tasks"], visible: [] };
  const r = ensureNavEntry(saved, "graph");
  assert.equal(r.changed, true);
  assert.deepEqual(r.layout.order, ["tasks", "graph"]);
  assert.deepEqual(r.layout.visible, ["graph"]);
});

test("an unknown anchor appends instead of dropping the entry", () => {
  const r = ensureNavEntry({ order: ["a"], visible: ["a"] }, "b", "nope");
  assert.deepEqual(r.layout.order, ["a", "b"]);
});

test("several entries at once report exactly what was added", () => {
  const r = ensureNavEntries({ order: ["tasks", "settings"], visible: ["tasks", "settings"] }, ["courses", "graph"], "settings");
  assert.deepEqual(r.added, ["courses", "graph"]);
  assert.deepEqual(r.layout.order, ["tasks", "courses", "graph", "settings"]);
  const none = ensureNavEntries(r.layout, ["courses"], "settings");
  assert.deepEqual(none.added, []);
  assert.equal(none.changed, false);
});

test("visible entries missing from the order are appended, so they can be dragged", () => {
  const r = repairNavLayout({ order: ["tasks"], visible: ["tasks", "stats"] });
  assert.equal(r.changed, true);
  assert.deepEqual(r.layout.order, ["tasks", "stats"]);
  assert.equal(repairNavLayout(r.layout).changed, false);
});

test("junk in the stored value does not throw or duplicate", () => {
  const r = ensureNavEntry({ order: ["a", "a"], visible: ["a"] }, "b");
  assert.deepEqual(r.layout.order, ["a", "a", "b"]);
  const bad = ensureNavEntry({ order: undefined as unknown as string[], visible: undefined as unknown as string[] }, "x");
  assert.deepEqual(bad.layout.order, ["x"]);
  assert.deepEqual(bad.layout.visible, ["x"]);
});
