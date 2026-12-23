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
  saveLastRunAt,
  overdueOnStartup,
  backupChip,
  listVisibleSnapshots,
  planSnapshotRestore,
  restoreGateAllows,
  extractAccountMarkers,
  readSnapshotForRestore,
  refreshSnapshotsMeta,
  startBackupScheduler,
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

test("restore: list filters by owner folder, pending-other marker blocks restore but not the list, planRestore plans only", () => {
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
  // The rows come from this owner's folder on disk, so the marker cannot blank
  // the list (a restore rewrites the marker); it still blocks restoring.
  assert.deepEqual(listVisibleSnapshots("u1").map((s) => s.id), ["s2", "s1"]);
  assert.equal(planSnapshotRestore("u1", "s1").ok, false);
});

test("restore gate: refuse a file containing a different account's marker", () => {
  store.clear();
  store.setItem("stride_sync_owner_email", "u1@example.com");
  // Account-free payloads (current format) pass.
  assert.equal(restoreGateAllows('{"todos":[],"notes":[]}', "u1"), true);
  // Legacy files carrying only this account's own marker pass.
  assert.equal(restoreGateAllows('{"uid":"u1","todos":[]}', "u1"), true);
  assert.equal(restoreGateAllows('{"ownerEmail":"u1@example.com"}', "u1"), true);
  // A different account's uid or email anywhere in the payload refuses.
  assert.equal(restoreGateAllows('{"uid":"other-uid","todos":[]}', "u1"), false);
  assert.equal(restoreGateAllows('{"email":"someone@else.com"}', "u1"), false);
  // Mixed own + foreign markers refuse.
  assert.equal(restoreGateAllows('{"ownerId":"u1","email":"someone@else.com"}', "u1"), false);
  // Non-marker fields named like accounts are not markers.
  assert.deepEqual(extractAccountMarkers('{"owner":"someone-else"}'), []);
});

test("snapshot meta reads via deviceBackup.listSnapshots IPC", async () => {
  store.clear();
  const prevWindow = globalThis.window;
  const meta = [
    { id: "d2", createdAt: 200, ownerId: "u2", bytes: 10, format: "json", kind: "manual", sha256: "x" },
    { id: "d1", createdAt: 100, ownerId: "u2", bytes: 10, format: "json", kind: "manual", sha256: "y" },
  ];
  globalThis.window = { deviceBackup: { listSnapshots: async (oid) => ({ ok: oid === "u2", snapshots: oid === "u2" ? meta : [] }) } };
  try {
    const got = await refreshSnapshotsMeta("u2");
    assert.equal(got.length, 2);
    assert.deepEqual(listVisibleSnapshots("u2").map((x) => x.id), ["d2", "d1"]);
    // Falls back to the local key when IPC reports failure.
    store.setItem(BACKUP_SNAPS_KEY_PREFIX + "u3", JSON.stringify([{ id: "l1", createdAt: 50, ownerId: "u3" }]));
    const got3 = await refreshSnapshotsMeta("u3");
    assert.deepEqual(got3.map((x) => x.id), ["l1"]);
  } finally {
    globalThis.window = prevWindow;
  }
});

test("scheduled runner writes an overdue snapshot and records lastRunAt", async () => {
  store.clear();
  const prevWindow = globalThis.window;
  const writes = [];
  const t = 2000000000000;
  saveBackupConfig("u4", { frequency: "daily", keepLast: 2 });
  saveLastRunAt("u4", t - 25 * 3600e3); // overdue: daily schedule, last run 25h ago
  globalThis.window = {
    deviceBackup: {
      listSnapshots: async () => ({ ok: true, snapshots: [] }),
      writeSnapshot: async (oid, opts) => { writes.push({ oid, ...opts }); return { ok: true }; },
    },
  };
  const dispose = startBackupScheduler("u4", { intervalMs: 60000, now: () => t });
  try {
    await new Promise((r) => setTimeout(r, 10)); // let the first tick finish
    assert.equal(writes.length, 1);
    assert.equal(writes[0].oid, "u4");
    assert.equal(writes[0].kind, "scheduled");
    assert.equal(writes[0].keepLast, 2);
    assert.deepEqual(writes[0].markers, ["u4", ""]);
    assert.equal(readLastRunAt("u4"), t);
  } finally {
    dispose();
    globalThis.window = prevWindow;
  }
});

test("scheduled runner is a no-op off-desktop and skips when not overdue", async () => {
  store.clear();
  // No window.deviceBackup: dispose-only no-op.
  const dispose = startBackupScheduler("u5");
  assert.equal(typeof dispose, "function");
  dispose();
  // On-desktop but not overdue: no write.
  const prevWindow = globalThis.window;
  const writes = [];
  const t = 2000000000000;
  saveBackupConfig("u5", { frequency: "daily", keepLast: 2 });
  saveLastRunAt("u5", t - 3600e3); // daily schedule ran an hour ago: not overdue
  globalThis.window = {
    deviceBackup: {
      listSnapshots: async () => ({ ok: true, snapshots: [] }),
      writeSnapshot: async () => { writes.push(1); return { ok: true }; },
    },
  };
  const dispose2 = startBackupScheduler("u5", { intervalMs: 60000, now: () => t });
  try {
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(writes.length, 0);
  } finally {
    dispose2();
    globalThis.window = prevWindow;
  }
});
