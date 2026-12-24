// Backup on a real disk store: the scheduled runner watched across a real
// (short) interval, and a restore whose result matches the snapshot byte for
// byte in content, with the safety copy holding the pre-restore state.
// The deviceBackup bridge here mirrors electron/main.cjs: writeSnapshot and
// buildText build the payload in the "main process" from the storage map and
// ignore any bytes the renderer hands in. No Electron host, no real account.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/backupDisk.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { createSnapshotStore } = require("../../apps/desktop/electron/snapshotStore.cjs");
const { buildBackupText } = require("../../apps/desktop/electron/deviceBackup.cjs");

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

// The device storage map the main process reads (allowlisted keys only reach
// a backup; the session key below must never appear in one).
let deviceMap = {};
function installBridge(snapshotStore) {
  globalThis.window = {
    localStorage: store,
    deviceBackup: {
      listSnapshots: async (ownerId) => snapshotStore.listSnapshots(ownerId),
      readSnapshot: async (ownerId, id) => snapshotStore.readSnapshot(ownerId, id),
      writeSnapshot: async (ownerId, opts = {}) => {
        const built = buildBackupText(deviceMap, { createdAt: Date.now(), appVersion: "test" });
        if (built.error) return { ok: false, reason: built.error };
        return snapshotStore.writeSnapshot(ownerId, { text: built.text, kind: opts.kind, keepLast: opts.keepLast, markers: opts.markers || [] });
      },
      buildText: async () => {
        const built = buildBackupText(deviceMap, { createdAt: Date.now(), appVersion: "test" });
        return built.error ? { ok: false, reason: built.error } : { ok: true, text: built.text };
      },
    },
  };
}

const {
  executeSnapshotRestore,
  refreshSnapshotsMeta,
  listVisibleSnapshots,
  startBackupScheduler,
  saveBackupConfig,
  saveLastRunAt,
  readLastRunAt,
} = await import("../../apps/desktop/src/views/SettingsView/backupState.js");

const waitFor = async (fn, ms = 3000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 10));
  }
  return false;
};

test("scheduled backup appears across a real interval, once, and records the run", async () => {
  store.clear();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stride-backup-disk-"));
  const snapshotStore = createSnapshotStore({ rootDir: dir });
  installBridge(snapshotStore);
  deviceMap = {
    mlpv4_tasks: JSON.stringify([{ id: "t1", title: "scheduled state" }]),
    mlpv4_sessionKeys: "must-not-leak",
  };
  const owner = "disk-sched";
  saveBackupConfig(owner, { frequency: "daily", keepLast: 5, timeOfDay: "03:00", format: "json" });
  const startedAt = Date.now();
  saveLastRunAt(owner, startedAt - 25 * 3600e3); // daily schedule, overdue
  const dispose = startBackupScheduler(owner, { intervalMs: 15 });
  try {
    const appeared = await waitFor(() => snapshotStore.listSnapshots(owner).snapshots.some((s) => s.kind === "scheduled"));
    assert.equal(appeared, true, "a scheduled copy was written while the scheduler ran");
    // Several more ticks: the run just recorded means it is no longer overdue.
    await new Promise((r) => setTimeout(r, 90));
    const rows = snapshotStore.listSnapshots(owner).snapshots;
    assert.equal(rows.length, 1, "exactly one scheduled copy, no repeat on later ticks");
    assert.ok(readLastRunAt(owner) >= startedAt, "last run recorded at the tick that wrote it");
    const read = snapshotStore.readSnapshot(owner, rows[0].id);
    assert.equal(read.ok, true);
    assert.equal(JSON.parse(read.text).data.tasks[0].title, "scheduled state");
    assert.equal(read.text.includes("must-not-leak"), false);
    assert.ok(fs.existsSync(path.join(dir, owner, rows[0].id + ".json")), "copy is a real file in the owner folder");
  } finally {
    dispose();
  }
});

test("restore on disk: applied data matches the snapshot, safety copy holds the state before", async () => {
  store.clear();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stride-backup-disk-"));
  const snapshotStore = createSnapshotStore({ rootDir: dir });
  installBridge(snapshotStore);
  const owner = "disk-restore";

  deviceMap = { mlpv4_tasks: JSON.stringify([{ id: "t1", title: "the state to go back to" }]), mlpv4_settings: JSON.stringify({ lang: "ar" }) };
  const made = await window.deviceBackup.writeSnapshot(owner, { kind: "manual", keepLast: 5, markers: [owner, ""] });
  assert.equal(made.ok, true);

  // The device moves on, then the user restores the older copy.
  deviceMap = { mlpv4_tasks: JSON.stringify([{ id: "t2", title: "newer work" }]), mlpv4_settings: JSON.stringify({ lang: "en" }) };
  await refreshSnapshotsMeta(owner);
  const target = listVisibleSnapshots(owner)[0];
  assert.equal(target.id, made.id || target.id);

  const applied = [];
  const r = await executeSnapshotRestore(owner, target.id, {
    // No buildText: the Account-card path, served by the main-process fallback.
    parseText: async (text) => {
      const p = JSON.parse(text);
      return p && p.format === "stride-backup" ? { ok: true, data: p.data, extras: p.extras || {}, core: Object.keys(p.data), ext: [] } : { ok: false, error: "bad" };
    },
    apply: async (parsed) => {
      applied.push(parsed);
      deviceMap = { mlpv4_tasks: JSON.stringify(parsed.data.tasks), mlpv4_settings: JSON.stringify(parsed.data.settings) };
      // A real restore replaces the local store, owner marker included.
      store.setItem("stride_sync_owner", "pending:someone-else");
      return { ok: true, restored: parsed.core };
    },
    keepLast: 5,
  });
  assert.equal(r.ok, true);
  assert.equal(r.verified, true);
  assert.deepEqual(JSON.parse(deviceMap.mlpv4_tasks), [{ id: "t1", title: "the state to go back to" }]);
  assert.deepEqual(JSON.parse(deviceMap.mlpv4_settings), { lang: "ar" });

  await refreshSnapshotsMeta(owner);
  const rows = listVisibleSnapshots(owner);
  assert.equal(rows.length, 2, "manual + safety copies listed after the restore");
  const safetyRow = rows.find((m) => m.kind === "safety");
  assert.ok(safetyRow, "safety copy listed");
  const safety = snapshotStore.readSnapshot(owner, safetyRow.id);
  assert.equal(safety.ok, true);
  assert.deepEqual(JSON.parse(safety.text).data.tasks, [{ id: "t2", title: "newer work" }], "safety copy is the pre-restore state");
  assert.deepEqual(JSON.parse(safety.text).data.settings, { lang: "en" });
});

test("signed-in owner: copies stay in that account's folder and Reading links survive", async () => {
  store.clear();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stride-backup-disk-"));
  const snapshotStore = createSnapshotStore({ rootDir: dir });
  installBridge(snapshotStore);
  const owner = "signed-in-uid-1";
  const email = "signed.in@example.com";
  store.setItem("stride_sync_owner", owner);
  store.setItem("stride_sync_owner_email", email);
  const reading = {
    sections: [{ id: "s1", name: "Programming", color: "#22c55e", createdAt: 1 }],
    links: [{ id: "l1", url: "https://example.com/a", sectionId: "s1", title: "A link", status: "toread", savedAt: 1 }],
  };
  deviceMap = {
    mlpv4_tasks: JSON.stringify([{ id: "t1", title: "signed-in state" }]),
    mlpv4_settings: JSON.stringify({ lang: "en", theme: "light" }),
    mlpv4_reading: JSON.stringify(reading),
    mlpv4_sessionKeys: "must-not-leak",
  };
  const made = await window.deviceBackup.writeSnapshot(owner, { kind: "manual", keepLast: 5, markers: [owner, email] });
  assert.equal(made.ok, true);
  const rows = snapshotStore.listSnapshots(owner).snapshots;
  assert.equal(rows.length, 1);
  assert.equal(snapshotStore.listSnapshots("someone-else").snapshots.length, 0, "another account sees no copies");
  assert.equal(snapshotStore.listSnapshots("local-device").snapshots.length, 0, "local mode sees no copies");
  const read = snapshotStore.readSnapshot(owner, rows[0].id);
  assert.equal(read.ok, true);
  assert.equal(read.text.includes(email), false, "no account email in the file");
  assert.equal(read.text.includes(owner), false, "no uid in the file");
  assert.equal(read.text.includes("must-not-leak"), false);
  assert.deepEqual(JSON.parse(read.text).extras.reading, reading, "Reading links are in the device backup");

  // Device moves on (links changed), then restore brings the saved ones back.
  deviceMap = { ...deviceMap, mlpv4_reading: JSON.stringify({ sections: [], links: [] }) };
  await refreshSnapshotsMeta(owner);
  const target = listVisibleSnapshots(owner)[0];
  let appliedReading = null;
  const r = await executeSnapshotRestore(owner, target.id, {
    parseText: async (text) => {
      const p = JSON.parse(text);
      return { ok: true, data: p.data, extras: p.extras || {}, core: Object.keys(p.data), ext: Object.keys(p.extras || {}) };
    },
    apply: async (parsed) => { appliedReading = parsed.extras.reading; return { ok: true, restored: [...parsed.core, ...parsed.ext] }; },
    keepLast: 5,
  });
  assert.equal(r.ok, true);
  assert.ok(r.restored.includes("reading"));
  assert.deepEqual(appliedReading, reading, "restore returns the saved Reading links");
});
