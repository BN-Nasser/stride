// Stage 2 UI wiring (synthetic): cloud switch + auto-sync chip + backup schedule
// helpers against a fake localStorage. Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage2wiring.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

function fakeLocalStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
  };
}

const store = fakeLocalStorage();
globalThis.localStorage = store;

const {
  readCloudChoice,
  saveCloudChoice,
  readAutoSyncConfig,
  autoSyncChip,
} = await import("../../apps/desktop/src/views/SettingsView/cloudSyncState.js");
const {
  readBackupConfig,
  saveBackupConfig,
  readLastRunAt,
  overdueOnStartup,
  backupChip,
  listVisibleSnapshots,
  planSnapshotRestore,
  payloadHasAccountMarker,
  BACKUP_LASTRUN_KEY_PREFIX,
  BACKUP_SNAPS_KEY_PREFIX,
} = await import("../../apps/desktop/src/views/SettingsView/backupState.js");
const { AUTO_SYNC_KEY, backupConfigKey, DEFAULT_BACKUP_CONFIG } = await import("@stride/shared");

test("cloud choice defaults to off and persists", () => {
  store.clear();
  assert.equal(readCloudChoice().cloud, "off");
  saveCloudChoice({ cloud: "on" });
  assert.equal(readCloudChoice().cloud, "on");
});

test("legacy Auto Sync checkbox maps to stored config enabled=false on first read", () => {
  store.clear();
  const cfg = readAutoSyncConfig();
  assert.equal(cfg.enabled, false);
  const raw = store.getItem(AUTO_SYNC_KEY);
  assert.ok(raw, "migration writes AUTO_SYNC_KEY");
  assert.equal(JSON.parse(raw).enabled, false);
  // A second read keeps the stored disabled config.
  assert.equal(readAutoSyncConfig().enabled, false);
});

test("auto sync chip reflects cloud off / disabled states (auto sync stays OFF)", () => {
  store.clear();
  assert.equal(autoSyncChip("en"), "Cloud sync is off");
  saveCloudChoice({ cloud: "on" });
  assert.equal(autoSyncChip("en"), "Auto sync is off");
  assert.equal(autoSyncChip("ar"), "المزامنة التلقائية متوقفة");
});

test("backup config defaults: keepLast 2, timeOfDay 03:00, json; persists per owner", () => {
  store.clear();
  const cfg = readBackupConfig("u1");
  assert.equal(cfg.keepLast, 2);
  assert.equal(cfg.timeOfDay, "03:00");
  assert.equal(cfg.format, "json");
  assert.equal(cfg.frequency, "off");
  saveBackupConfig("u1", { ...cfg, frequency: "daily" });
  assert.equal(readBackupConfig("u1").frequency, "daily");
  assert.deepEqual(readBackupConfig("u2"), DEFAULT_BACKUP_CONFIG);
});

test("startup overdue via isBackupOverdue: only with a stored last run", () => {
  store.clear();
  const cfg = { ...DEFAULT_BACKUP_CONFIG, frequency: "daily" };
  const now = Date.now();
  assert.equal(overdueOnStartup(cfg, "u1", now), false); // fresh schedule never overdue
  store.setItem(BACKUP_LASTRUN_KEY_PREFIX + "u1", String(now - 2 * 24 * 60 * 60 * 1000));
  assert.equal(overdueOnStartup(cfg, "u1", now), true);
  assert.equal(backupChip(cfg, "u1", now, "en"), "Backup overdue");
});

test("restore: visibleSnapshots filters by owner, pending-other marker blocks, planRestore plans only", () => {
  store.clear();
  const snaps = [
    { id: "s1", createdAt: 1000, ownerId: "u1", bytes: 10, format: "json" },
    { id: "s2", createdAt: 2000, ownerId: "u1", bytes: 20, format: "json" },
    { id: "s3", createdAt: 3000, ownerId: "u2", bytes: 30, format: "json" },
  ];
  store.setItem(BACKUP_SNAPS_KEY_PREFIX + "u1", JSON.stringify(snaps));
  assert.deepEqual(listVisibleSnapshots("u1").map((s) => s.id), ["s2", "s1"]);
  const plan = planSnapshotRestore("u1", "s1");
  assert.equal(plan.ok, true);
  assert.deepEqual(plan.steps, ["safety-copy", "restore", "verify"]);
  assert.equal(planSnapshotRestore("u1", "s3").ok, false); // another account's snapshot
  store.setItem("stride_sync_owner", "pending:other-uid");
  assert.deepEqual(listVisibleSnapshots("u1"), []);
  assert.equal(planSnapshotRestore("u1", "s1").ok, false);
});

test("file account marker: uid or owner email must appear in the payload", () => {
  store.clear();
  store.setItem("stride_sync_owner_email", "u1@example.com");
  assert.equal(payloadHasAccountMarker('{"owner":"u1"}', "u1"), true);
  assert.equal(payloadHasAccountMarker('{"owner":"u1@example.com"}', "u1"), true);
  assert.equal(payloadHasAccountMarker('{"owner":"someone-else"}', "u1"), false);
});
