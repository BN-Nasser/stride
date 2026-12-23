// Stage 7 Batch B (synthetic): focus presets + calendar color rules adapters,
// import parsers, batch edit mapping and quick-add defaults semantics.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7bStores.test.mjs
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

const { FOCUS_PRESETS_KEY, isValidFocusPresets, addFocusPreset, deleteFocusPreset } =
  await import("../../apps/desktop/src/utils/stores/focusPresetsStore.js");
const { CALENDAR_COLOR_RULES_KEY, normalizeStore, addColorRule, removeColorRule, toggleListVisible } =
  await import("../../apps/desktop/src/utils/stores/calendarColorRulesStore.js");
const { BACKUP_KEYS, CORE_STORAGE_KEYS, BACKUP_EXTRAS } = await import("../../apps/desktop/src/utils/backupKeys.js");
const { DEFAULT_FOCUS_PRESETS, colorForTask, filterByLists, importCsvTasks, importJsonTasks, applyBatchEdit, applyTaskDefaults, resolveTaskDefaults, DEFAULT_TASK_DEFAULTS } =
  await import("@stride/shared");

test("focus presets are a synced setting; the legacy calendar rules key stays out of backups/extras", () => {
  assert.equal(FOCUS_PRESETS_KEY, "mlpv4_focus_presets");
  assert.deepEqual(BACKUP_EXTRAS.focusPresets, [FOCUS_PRESETS_KEY, "array"]);
  assert.ok(CALENDAR_COLOR_RULES_KEY.startsWith("stride_local_"), CALENDAR_COLOR_RULES_KEY);
  assert.ok(!Object.values(CORE_STORAGE_KEYS).includes(CALENDAR_COLOR_RULES_KEY));
  assert.ok(!Object.values(BACKUP_EXTRAS).some(([key]) => key === CALENDAR_COLOR_RULES_KEY));
});

test("focus presets: defaults bundled, custom add/delete validated", () => {
  assert.ok(DEFAULT_FOCUS_PRESETS.length >= 1);
  let list = addFocusPreset([], { name: "Deep 90/15", focusMinutes: 90, breakMinutes: 15, cycles: 2 }, 5);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, "fp_5");
  const clamped = addFocusPreset(list, { name: "bad", focusMinutes: -3, breakMinutes: 5, cycles: 2 }, 6);
  assert.equal(clamped.length, 2);
  assert.equal(clamped[1].focusMinutes, 1); // normalizeFocusTimerPreset clamps to 1..240
  assert.equal(addFocusPreset(list, null, 7).length, 1); // non-object rejected
  assert.ok(isValidFocusPresets(list));
  assert.equal(deleteFocusPreset(list, "fp_5").length, 0);
});

test("calendar color rules: first match wins, visibility toggle round-trips", () => {
  let s = normalizeStore(null);
  s = addColorRule(s, { kind: "priority", key: "high", color: "#111111" });
  s = addColorRule(s, { kind: "list", key: "f1", color: "#222222" });
  s = addColorRule(s, { kind: "bogus", key: "x", color: "#000000" });
  assert.equal(s.rules.length, 2);
  // rules are checked in array order: the priority rule (index 0) wins.
  assert.equal(colorForTask({ listId: "f1", tags: [], priority: "high" }, s.rules, "#fff"), "#111111");
  assert.equal(colorForTask({ listId: "f2", tags: [], priority: "high" }, s.rules, "#fff"), "#111111");
  assert.equal(colorForTask({ listId: "f2", tags: [], priority: "low" }, s.rules, "#fff"), "#fff");
  s = removeColorRule(s, 0);
  assert.equal(s.rules.length, 1);
  const all = ["f1", "f2"];
  s = toggleListVisible(s, "f2", all);
  assert.deepEqual(filterByLists([{ listId: "f1" }, { listId: "f2" }], s.visible).map((t) => t.listId), ["f1"]);
  s = toggleListVisible(s, "f2", all);
  assert.equal(s.visible, null);
});

test("import parsers: csv + json fixtures (synthetic only)", () => {
  const csv = "title,dueDate,priority,tags\nBuy milk,2027-01-11,high,\"errands,home\"\nCall Sam,2027-01-12,none,\n";
  const rows = importCsvTasks(csv);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].title, "Buy milk");
  assert.deepEqual(rows[0].tags, ["errands", "home"]);
  const json = JSON.stringify([{ title: "Read", status: "done", dueDate: "2027-01-10" }]);
  const jr = importJsonTasks(json);
  assert.equal(jr.length, 1);
  assert.equal(jr[0].status, "done");
  assert.deepEqual(importJsonTasks("{not json"), []); // parse failure returns no rows, not a throw
});

test("batch edit: listId mapping, tags add/remove, one inverse for one undo", () => {
  const tasks = [
    { id: "t1", listId: "f1", priority: "low", tags: ["a"] },
    { id: "t2", listId: "f1", priority: "none", tags: [] },
    { id: "t3", listId: "f2", priority: "high", tags: ["a"] },
  ];
  const { tasks: next, inverse } = applyBatchEdit(tasks, ["t1", "t2"], { listId: "f2", priority: "medium", addTags: ["x"], removeTags: ["a"] }, 1000);
  const t1 = next.find((t) => t.id === "t1");
  assert.equal(t1.listId, "f2");
  assert.equal(t1.priority, "medium");
  assert.deepEqual(t1.tags, ["x"]);
  assert.equal(next.find((t) => t.id === "t3").listId, "f2");
  assert.equal(inverse.length, 2);
});

test("quick-add defaults: untouched fields take defaults, explicit wins", () => {
  const app = { ...DEFAULT_TASK_DEFAULTS, date: "tomorrow", priority: "high", reminderMinutes: 30 };
  const defs = resolveTaskDefaults(app, {}, null);
  const untouched = applyTaskDefaults({ listId: null, priority: null, dueDate: null }, defs, "2027-01-10");
  assert.equal(untouched.dueDate, "2027-01-11");
  assert.equal(untouched.priority, "high");
  assert.deepEqual(untouched.reminders, [30]);
  const explicit = applyTaskDefaults({ listId: "f1", priority: "low", dueDate: "2027-02-01" }, defs, "2027-01-10");
  assert.equal(explicit.dueDate, "2027-02-01");
  assert.equal(explicit.priority, "low");
});
