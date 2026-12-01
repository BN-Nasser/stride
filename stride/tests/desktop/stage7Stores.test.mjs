// Stage 7 Batch A (synthetic): device-local storage adapters for saved
// filters, tag defs and task defaults. No real storage host: pure helpers plus
// key-exclusion evidence (Rafiq rule 5: keys stay out of sync/extras/backups).
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7Stores.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

function fakeLocalStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
}
const store = fakeLocalStorage();
globalThis.localStorage = store;
globalThis.window = { localStorage: store };

const { SAVED_FILTERS_KEY, normalizeSavedFilter, isValidSavedFilters, addSavedFilter, renameSavedFilter, deleteSavedFilter } =
  await import("../../apps/desktop/src/utils/stores/savedFiltersStore.js");
const { TAG_DEFS_KEY, isValidTagDefs, addTagDef, renameTagDef, setTagDefColor, toggleTagDefPinned, deleteTagDef } =
  await import("../../apps/desktop/src/utils/stores/tagDefsStore.js");
const { TASK_DEFAULTS_KEY, normalizeStore, setAppDefaults, setListDefaults, clearListDefaults } =
  await import("../../apps/desktop/src/utils/stores/taskDefaultsStore.js");
const { BACKUP_KEYS, CORE_STORAGE_KEYS, BACKUP_EXTRAS } = await import("../../apps/desktop/src/utils/backupKeys.js");
const { DEFAULT_TASK_DEFAULTS, resolveTaskDefaults } = await import("@stride/shared");

const GROUP = { combinator: "and", rules: [{ field: "priority", op: "is", value: "high" }] };

test("adapter keys are device-local and excluded from backups/extras", () => {
  for (const k of [SAVED_FILTERS_KEY, TAG_DEFS_KEY, TASK_DEFAULTS_KEY]) {
    assert.ok(k.startsWith("stride_local_"), k);
    assert.ok(!Object.values(CORE_STORAGE_KEYS).includes(k), k);
    assert.ok(![...BACKUP_KEYS, ...Object.keys(BACKUP_EXTRAS)].includes(k), k);
    assert.ok(!Object.values(BACKUP_EXTRAS).some(([key]) => key === k), k);
  }
});

test("saved filters: normalize, add, rename, delete", () => {
  assert.equal(normalizeSavedFilter({ name: "  " }), null);
  assert.equal(normalizeSavedFilter({ name: "x", group: { combinator: "and", rules: [] } }), null);
  assert.equal(normalizeSavedFilter({ name: "x", group: { combinator: "bogus", rules: [{ field: "nope", op: "is" }] } }), null);
  const f = normalizeSavedFilter({ id: "sf_1", name: " High ", group: GROUP, createdAt: 7 });
  assert.deepEqual(f, { id: "sf_1", name: "High", group: GROUP, createdAt: 7 });
  assert.ok(isValidSavedFilters([f]));
  assert.ok(!isValidSavedFilters([{ name: "" }]));
  let list = addSavedFilter([], { name: "High", group: GROUP }, 100);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, "sf_100");
  list = renameSavedFilter(list, "sf_100", " Urgent ");
  assert.equal(list[0].name, "Urgent");
  assert.equal(renameSavedFilter(list, "sf_100", "  ")[0].name, "Urgent");
  assert.equal(deleteSavedFilter(list, "sf_100").length, 0);
});

test("tag defs: normalize names, dedupe, pin order, def-only delete", () => {
  let list = addTagDef([], "#Work/Deep", "blue", 1);
  assert.equal(list[0].name, "work/deep");
  assert.equal(addTagDef(list, "work/deep", null, 2).length, 1);
  assert.equal(addTagDef(list, "!!bad name!!", null, 3).length, 1);
  list = addTagDef(list, "admin", null, 4);
  const byName = (l, n) => l.find((t) => t.name === n);
  const adminId = byName(list, "admin").id;
  const deepId = byName(list, "work/deep").id;
  const collided = renameTagDef(list, adminId, "work/deep");
  assert.equal(collided.length, 2);
  assert.equal(byName(collided, "admin").name, "admin");
  const pinned = toggleTagDefPinned(list, adminId);
  assert.equal(pinned[0].name, "admin");
  const colored = setTagDefColor(list, deepId, "red");
  assert.equal(byName(colored, "work/deep").color, "red");
  assert.equal(byName(setTagDefColor(colored, deepId, null), "work/deep").color, null);
  assert.ok(isValidTagDefs(list));
  assert.equal(deleteTagDef(list, list[0].id).length, 1);
});

test("task defaults: normalize, per-list override wins, clear", () => {
  assert.deepEqual(normalizeStore(null), { app: DEFAULT_TASK_DEFAULTS, perList: {} });
  assert.deepEqual(normalizeStore({ app: { date: "today", priority: "high", reminderMinutes: 30.4 }, perList: {} }).app,
    { date: "today", listId: null, priority: "high", reminderMinutes: 30 });
  let s = normalizeStore(null);
  s = setAppDefaults(s, { date: "tomorrow", priority: "low" });
  s = setListDefaults(s, "list_1", { priority: "high" });
  assert.equal(resolveTaskDefaults(s.app, s.perList, "list_1").priority, "high");
  assert.equal(resolveTaskDefaults(s.app, s.perList, "list_2").priority, "low");
  assert.equal(resolveTaskDefaults(s.app, s.perList, null).date, "tomorrow");
  s = clearListDefaults(s, "list_1");
  assert.equal(resolveTaskDefaults(s.app, s.perList, "list_1").priority, "low");
  assert.equal(clearListDefaults(s, "nope"), s);
});
