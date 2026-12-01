// Settings > Sync: per-set toggles for the four synced lists (synthetic, pure logic REAL).
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/syncScopeExtraToggle.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

const { toggleExtraSet, EXTRA_SET_LABELS } = await import("../../apps/desktop/src/views/SettingsView/SyncScopeCard.jsx");
const { DEFAULT_SYNC_RULES, EXCLUDABLE_EXTRA_KEYS, parseSyncRules, serializeSyncRules, summarizeSyncRules } = await import("@stride/shared");

test("labels exist in English and Arabic for every excludable set", () => {
  for (const k of EXCLUDABLE_EXTRA_KEYS) {
    assert.ok(EXTRA_SET_LABELS[k] && EXTRA_SET_LABELS[k].en && EXTRA_SET_LABELS[k].ar, k);
  }
  assert.deepEqual(Object.keys(EXTRA_SET_LABELS).sort(), [...EXCLUDABLE_EXTRA_KEYS].sort());
});

test("unchecking a set excludes only that set and turns Sync all off", () => {
  const r = toggleExtraSet(DEFAULT_SYNC_RULES, "tagDefs");
  assert.deepEqual(r.excludedExtraKeys, ["tagDefs"]);
  assert.equal(r.all, false);
  assert.deepEqual(r.excludedFolderIds, []);
});

test("re-checking a set removes it; while Sync all is on it stays on", () => {
  const off = toggleExtraSet(DEFAULT_SYNC_RULES, "savedFilters");
  const back = toggleExtraSet(off, "savedFilters");
  assert.deepEqual(back.excludedExtraKeys, []);
  assert.equal(back.all, false); // Sync all was turned off by the exclusion, re-checking does not flip it back
  const allOnWithSaved = { ...off, all: true };
  const kept = toggleExtraSet(allOnWithSaved, "savedFilters");
  assert.equal(kept.all, true);
  assert.deepEqual(kept.excludedExtraKeys, []);
});

test("several sets can be excluded; other rules are untouched", () => {
  let r = { ...DEFAULT_SYNC_RULES, excludedFolderIds: ["f1"], maxFileBytes: 5 * 1048576 };
  r = toggleExtraSet(r, "taskDefaults");
  r = toggleExtraSet(r, "calendarColorRules");
  assert.deepEqual([...r.excludedExtraKeys].sort(), ["calendarColorRules", "taskDefaults"]);
  assert.deepEqual(r.excludedFolderIds, ["f1"]);
  assert.equal(r.maxFileBytes, 5 * 1048576);
});

test("unknown names are ignored and the choice survives a save and reload", () => {
  const same = toggleExtraSet(DEFAULT_SYNC_RULES, "journalEntries");
  assert.deepEqual(same.excludedExtraKeys, []);
  const saved = serializeSyncRules(toggleExtraSet(DEFAULT_SYNC_RULES, "tagDefs"));
  const loaded = parseSyncRules(saved);
  assert.deepEqual(loaded.excludedExtraKeys, ["tagDefs"]);
  assert.equal(loaded.all, false);
  assert.ok(summarizeSyncRules(loaded).length > 0);
});
