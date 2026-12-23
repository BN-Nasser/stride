// Synced settings migration: the eight settings that used to live only on
// the device now belong to the account. Legacy values are copied once to the
// synced key and left in place; an existing synced value always wins; a
// fresh device invents nothing. Shown-today markers, snooze and collapsed
// sections stay device-local.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/syncedSettingsMigration.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { EXTRAS: DEVICE_BACKUP_EXTRAS } = require("../../apps/desktop/electron/deviceBackup.cjs");

// Fake window: localStorage (legacy add-bar / sketch) + app storage (synced
// keys) + the storage-sync event bus.
function fakeWindow() {
  const local = new Map();
  const app = new Map();
  const listeners = new Map();
  const win = {
    localStorage: {
      getItem: (k) => (local.has(k) ? local.get(k) : null),
      setItem: (k, v) => local.set(k, String(v)),
      removeItem: (k) => local.delete(k),
      clear: () => local.clear(),
      key: (i) => [...local.keys()][i] ?? null,
      get length() { return local.size; },
    },
    storage: {
      get: async (k) => (app.has(k) ? { value: app.get(k) } : null),
      set: async (k, v) => { app.set(k, String(v)); return true; },
    },
    addEventListener: (type, fn) => { if (!listeners.has(type)) listeners.set(type, new Set()); listeners.get(type).add(fn); },
    removeEventListener: (type, fn) => listeners.get(type)?.delete(fn),
    dispatchEvent: (e) => { listeners.get(e.type)?.forEach((fn) => fn(e)); return true; },
  };
  return { win, local, app };
}
const fake = fakeWindow();
globalThis.window = fake.win;
globalThis.localStorage = fake.win.localStorage;
globalThis.CustomEvent = class { constructor(type, opts) { this.type = type; this.detail = opts?.detail; } };

const { SYNCED_SETTINGS, planSyncedSettingMigration, migrateSyncedSettingsOnFirstRun, createSyncedSettingStore } =
  await import("../../apps/desktop/src/utils/stores/syncedSetting.js");
const { BACKUP_EXTRAS, checkShape } = await import("../../apps/desktop/src/utils/backupKeys.js");
const { normalizeAddBarPrefs } = await import("../../apps/desktop/src/utils/stores/addBarPrefsStore.js");
const { normalizeFocusPresets } = await import("../../apps/desktop/src/utils/stores/focusPresetsStore.js");
const { normalizeGroupSort } = await import("../../apps/desktop/src/utils/stores/groupSortStore.js");
const { normalizeListPrefs } = await import("../../apps/desktop/src/utils/stores/listPrefsStore.js");
const { normalizeSmartListModes } = await import("../../apps/desktop/src/utils/stores/smartListStore.js");
const { normalizeCalendarVisible } = await import("../../apps/desktop/src/utils/stores/calendarColorRulesStore.js");
const { normalizeQuotePrefs, QUOTE_PREFS_DEFAULTS } = await import("../../apps/desktop/src/utils/stores/quotesPrefsStore.js");
const { normalizeSketchScope } = await import("../../apps/desktop/src/hooks/backgroundScope.js");

const NAMES = ["addBarPrefs", "focusPresets", "groupSort", "listPrefs", "quotesPrefs", "smartListModes", "calendarVisible", "sketchScope"];
const LEGACY = {
  addBarPrefs: { order: ["note", "due"], inputStyle: "soft", templates: [], hidden: ["tags"], shape: "card", enterMode: "enter-newline", rows: 5 },
  focusPresets: [{ id: "fp_1", name: "Deep", focusMinutes: 90, breakMinutes: 15, cycles: 2 }],
  groupSort: { groupBy: "tag", sortBy: "dueDate" },
  listPrefs: { pinned: ["f2"], order: ["f2", "f1"] },
  smartListModes: { today: "hide", pinned: "showIfNotEmpty" },
  calendarVisible: ["f1", "f3"],
  sketchScope: { notes: false, stats: false },
};

test("registry: all eight settings registered for sync, backup and the main-process allowlist", () => {
  assert.deepEqual(Object.keys(SYNCED_SETTINGS).sort(), NAMES.slice().sort());
  const syncSrc = readFileSync(new URL("../../packages/shared/src/firebase/sync.ts", import.meta.url), "utf8");
  const extrasKeys = [...syncSrc.match(/const EXTRAS_KEYS = \[([^\]]*)\]/)[1].matchAll(/"(\w+)"/g)].map((m) => m[1]);
  for (const name of NAMES) {
    const def = SYNCED_SETTINGS[name];
    assert.ok(def.key.startsWith("mlpv4_"), name + " synced key");
    assert.equal(BACKUP_EXTRAS[name][0], def.key, name + " in BACKUP_EXTRAS");
    assert.ok(extrasKeys.includes(name), name + " in sync EXTRAS_KEYS");
    assert.equal(DEVICE_BACKUP_EXTRAS[name], def.key, name + " in deviceBackup allowlist");
    if (name !== "quotesPrefs") assert.ok(def.legacyKey && def.legacyKey !== def.key, name + " has a legacy key");
  }
  // State, not settings: these stay device-local and out of every synced list.
  for (const localKey of ["stride_local_sectionCollapsed", "stride_local_reminder_prefs_v1", "stride_local_review_nudge_last_v1"]) {
    assert.ok(!Object.values(SYNCED_SETTINGS).some((d) => d.key === localKey || d.legacyKey === localKey), localKey);
    assert.ok(!Object.values(BACKUP_EXTRAS).some(([k]) => k === localKey), localKey);
  }
});

test("plan: synced value wins, legacy migrates once, absent invents nothing, stored null only where allowed", () => {
  assert.deepEqual(planSyncedSettingMigration({ existing: { a: 1 }, legacy: { b: 2 } }), { action: "keep", value: { a: 1 } });
  assert.deepEqual(planSyncedSettingMigration({ existing: undefined, legacy: { b: 2 } }), { action: "migrate", value: { b: 2 }, from: "legacy" });
  assert.equal(planSyncedSettingMigration({ existing: undefined, legacy: undefined }).action, "none");
  assert.equal(planSyncedSettingMigration({ existing: undefined, legacy: null }).action, "none", "null legacy does not migrate defaults");
  assert.deepEqual(
    planSyncedSettingMigration({ existing: undefined, legacy: null, seed: ["f1"], legacyMayBeNull: true }),
    { action: "migrate", value: null, from: "legacy" },
    "explicit null (all calendars show) beats the older seed",
  );
  assert.deepEqual(
    planSyncedSettingMigration({ existing: undefined, legacy: undefined, seed: ["f1"], legacyMayBeNull: true }),
    { action: "migrate", value: ["f1"], from: "seed" },
  );
});

test("first run: every legacy value is preserved under its synced key, legacy keys untouched", async () => {
  const appStore = new Map();
  const localStore = new Map();
  for (const [name, value] of Object.entries(LEGACY)) {
    const def = SYNCED_SETTINGS[name];
    if (def.legacySource === "localStorage") localStore.set(def.legacyKey, JSON.stringify(value));
    else appStore.set(def.legacyKey, value);
  }
  const io = {
    get: async (k) => (appStore.has(k) ? appStore.get(k) : undefined),
    set: async (k, v) => { appStore.set(k, v); },
    getLocal: (k) => (localStore.has(k) ? JSON.parse(localStore.get(k)) : null),
  };
  const status = await migrateSyncedSettingsOnFirstRun(io);
  for (const name of Object.keys(LEGACY)) assert.equal(status[name], "migrated", name);
  assert.equal(status.quotesPrefs, "already", "quotes prefs already synced, nothing to migrate");
  assert.deepEqual(appStore.get("mlpv4_addbar_prefs"), LEGACY.addBarPrefs);
  assert.deepEqual(appStore.get("mlpv4_focus_presets"), LEGACY.focusPresets);
  assert.deepEqual(appStore.get("mlpv4_group_sort"), LEGACY.groupSort);
  assert.deepEqual(appStore.get("mlpv4_list_prefs"), LEGACY.listPrefs);
  assert.deepEqual(appStore.get("mlpv4_smart_list_modes"), LEGACY.smartListModes);
  assert.deepEqual(appStore.get("mlpv4_calendar_visible"), { visible: ["f1", "f3"] }, "wrapped so null stays a real value");
  assert.deepEqual(appStore.get("mlpv4_sketch_surfaces"), LEGACY.sketchScope);
  // Legacy bytes are exactly as they were.
  assert.equal(localStore.get("stride_local_addbar_prefs"), JSON.stringify(LEGACY.addBarPrefs));
  assert.equal(localStore.get("stride_sketch_surfaces_v1"), JSON.stringify(LEGACY.sketchScope));
  assert.deepEqual(appStore.get("stride_local_group_sort"), LEGACY.groupSort);
  // Second run: everything already there, nothing rewritten.
  const again = await migrateSyncedSettingsOnFirstRun(io);
  for (const name of NAMES) assert.equal(again[name], "already", name);
});

test("first run: existing synced value wins, absent legacy writes nothing, bad shape is skipped", async () => {
  const appStore = new Map([
    ["mlpv4_group_sort", { groupBy: "list", sortBy: "title" }],
    ["stride_local_group_sort", LEGACY.groupSort],
    ["stride_local_list_prefs", "not-an-object"],
    ["stride_local_calendar_color_rules", { rules: [], visible: ["f9"] }],
  ]);
  const io = {
    get: async (k) => (appStore.has(k) ? appStore.get(k) : undefined),
    set: async (k, v) => { appStore.set(k, v); },
    getLocal: () => null,
  };
  const status = await migrateSyncedSettingsOnFirstRun(io);
  assert.equal(status.groupSort, "already");
  assert.deepEqual(appStore.get("mlpv4_group_sort"), { groupBy: "list", sortBy: "title" }, "synced value not overwritten by legacy");
  assert.equal(status.listPrefs, "skipped", "bad legacy shape never reaches an extras key");
  assert.equal(appStore.has("mlpv4_list_prefs"), false);
  assert.equal(status.calendarVisible, "migrated", "seeded from the older rules shape");
  assert.deepEqual(appStore.get("mlpv4_calendar_visible"), { visible: ["f9"] });
  assert.equal(status.focusPresets, "none");
  assert.equal(appStore.has("mlpv4_focus_presets"), false, "fresh device pushes no defaults");
});

test("each store's normalize preserves its legacy value and fills gaps", () => {
  const addBar = normalizeAddBarPrefs(LEGACY.addBarPrefs);
  assert.equal(addBar.shape, "card");
  assert.equal(addBar.inputStyle, "soft");
  assert.deepEqual(addBar.hidden, ["tags"]);
  assert.equal(addBar.order[0], "note");
  assert.deepEqual(normalizeFocusPresets([...LEGACY.focusPresets, { bogus: true }]), LEGACY.focusPresets);
  assert.deepEqual(normalizeGroupSort(LEGACY.groupSort), LEGACY.groupSort);
  assert.deepEqual(normalizeListPrefs(LEGACY.listPrefs), LEGACY.listPrefs);
  const modes = normalizeSmartListModes(LEGACY.smartListModes);
  assert.equal(modes.today, "hide");
  assert.equal(modes.pinned, "showIfNotEmpty");
  assert.equal(modes.overdue, "show");
  assert.deepEqual(normalizeCalendarVisible(LEGACY.calendarVisible), { visible: ["f1", "f3"] });
  assert.deepEqual(normalizeCalendarVisible(null), { visible: null });
  assert.deepEqual(normalizeCalendarVisible({ visible: null }), { visible: null });
  const scope = normalizeSketchScope(LEGACY.sketchScope);
  assert.equal(scope.notes, false);
  assert.equal(scope.today, true);
  const quotes = normalizeQuotePrefs({ mode: "ar", categories: { quran: false } });
  assert.equal(quotes.mode, "ar");
  assert.equal(quotes.categories.quran, false);
  assert.equal(quotes.categories.islamic, true, "missing category filled from defaults");
  assert.equal(quotes.widgetHeight, QUOTE_PREFS_DEFAULTS.widgetHeight);
});

test("backup shape check accepts each migrated value and rejects wrong shapes", () => {
  const good = {
    addBarPrefs: normalizeAddBarPrefs(LEGACY.addBarPrefs),
    focusPresets: LEGACY.focusPresets,
    groupSort: LEGACY.groupSort,
    listPrefs: LEGACY.listPrefs,
    smartListModes: LEGACY.smartListModes,
    calendarVisible: { visible: ["f1"] },
    sketchScope: normalizeSketchScope(LEGACY.sketchScope),
  };
  for (const [name, v] of Object.entries(good)) assert.equal(checkShape(name, v), "", name);
  assert.equal(checkShape("calendarVisible", { visible: null }), "");
  assert.notEqual(checkShape("calendarVisible", ["f1"]), "", "bare array is the legacy shape, not the synced one");
  assert.notEqual(checkShape("focusPresets", { id: "x" }), "");
  assert.notEqual(checkShape("groupSort", []), "");
});

test("external store (sketch scope): legacy shows at once, migrates to the synced key, writes stay synced", async () => {
  fake.local.set("stride_sketch_surfaces_v1", JSON.stringify({ notes: false }));
  const store = createSyncedSettingStore("sketchScope", { normalize: normalizeSketchScope });
  const unsubscribe = store.subscribe(() => {});
  assert.equal(store.read().notes, false, "first paint already shows the old local value");
  await new Promise((r) => setTimeout(r, 20));
  const migrated = JSON.parse(fake.app.get("mlpv4_sketch_surfaces"));
  assert.equal(migrated.notes, false, "legacy value copied to the synced key");
  assert.equal(migrated.today, true);
  assert.equal(fake.local.get("stride_sketch_surfaces_v1"), JSON.stringify({ notes: false }), "legacy key untouched");

  store.write({ ...store.read(), habits: false });
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(JSON.parse(fake.app.get("mlpv4_sketch_surfaces")).habits, false, "write lands on the synced key");
  assert.equal(fake.local.get("stride_sketch_surfaces_v1"), JSON.stringify({ notes: false }), "legacy key still untouched");

  // A value applied from the account replaces the cache.
  fake.win.dispatchEvent(new CustomEvent("mlpv4-storage-sync", { detail: { key: "mlpv4_sketch_surfaces", value: { notes: true, habits: true, stats: false } } }));
  assert.equal(store.read().stats, false);
  assert.equal(store.read().notes, true);
  unsubscribe();
});
