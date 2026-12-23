// Restore execution (synthetic): gate -> safety copy -> existing import path
// -> verify, against a fake deviceBackup IPC store. No real electron host.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/restoreExec.test.mjs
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

// Fake snapshot store mirroring electron/snapshotStore.cjs semantics.
const snaps = new Map();
let writeCalls = [];
globalThis.window = {
  localStorage: store,
  deviceBackup: {
    listSnapshots: async (owner) => ({ ok: true, snapshots: [...snaps.values()].map((v) => v.meta) }),
    readSnapshot: async (owner, id) => (snaps.has(id) ? { ok: true, text: snaps.get(id).text, meta: snaps.get(id).meta } : { ok: false, reason: "missing" }),
    writeSnapshot: async (owner, { text, kind = "manual", keepLast = 2, markers = [] } = {}) => {
      writeCalls.push({ kind, keepLast });
      if (typeof text !== "string" || !text) return { ok: false, reason: "bad-payload" };
      if (markers.some((m) => m && text.includes(m))) return { ok: false, reason: "account-marker-in-payload" };
      const id = "snap_" + String(snaps.size + 1).padStart(3, "0");
      const meta = { id, createdAt: Date.now() + snaps.size, ownerId: owner, bytes: text.length, format: "json", kind, sha256: "" };
      snaps.set(id, { text, meta });
      return { ok: true, id };
    },
    // Main-process fallback (backup:buildText): builds from the store allowlist.
    buildText: async () => ({ ok: true, text: JSON.stringify({ format: "stride-backup", version: 2, data: { tasks: [{ id: "t1", title: "from main process" }] }, extras: {} }) }),
  },
};

const {
  executeSnapshotRestore,
  writeSafetySnapshot,
  refreshSnapshotsMeta,
  listVisibleSnapshots,
} = await import("../../apps/desktop/src/views/SettingsView/backupState.js");

const OWNER = "user-1";
const backupDoc = (title) => JSON.stringify({ format: "stride-backup", version: 1, data: { tasks: [{ id: "t1", title }] }, extras: {} });

function seed() {
  snaps.clear();
  writeCalls = [];
  store.clear();
}

const fakeImportPath = () => {
  const applied = [];
  return {
    applied,
    buildText: async () => backupDoc("current state"),
    parseText: async (text) => {
      const p = JSON.parse(text);
      return p && p.format === "stride-backup" ? { ok: true, data: p.data, extras: p.extras || {}, core: Object.keys(p.data), ext: [] } : { ok: false, error: "bad" };
    },
    apply: async (parsed) => { applied.push(parsed); return { ok: true, restored: parsed.core }; },
  };
};

test("a safety snapshot is written with kind safety and refuses account markers", async () => {
  seed();
  const ok = await writeSafetySnapshot(OWNER, backupDoc("state"), 2);
  assert.equal(ok.ok, true);
  assert.equal(writeCalls[0].kind, "safety");
  store.setItem("stride_sync_owner_email", "me@example.com");
  const bad = await writeSafetySnapshot(OWNER, backupDoc("state") + " me@example.com", 2);
  assert.equal(bad.ok, false);
  assert.equal(bad.reason, "account-marker-in-payload");
});

test("executeSnapshotRestore: gate -> safety copy -> parse -> apply -> verify", async () => {
  seed();
  await window.deviceBackup.writeSnapshot(OWNER, { text: backupDoc("older state"), kind: "manual" });
  await refreshSnapshotsMeta(OWNER);
  const target = listVisibleSnapshots(OWNER)[0];
  assert.ok(target, "seeded snapshot visible");
  const imp = fakeImportPath();
  const r = await executeSnapshotRestore(OWNER, target.id, { buildText: imp.buildText, parseText: imp.parseText, apply: imp.apply, keepLast: 2 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.restored, ["tasks"]);
  assert.equal(r.verified, true);
  assert.equal(imp.applied.length, 1);
  assert.equal(imp.applied[0].data.tasks[0].title, "older state");
  const kinds = [...snaps.values()].map((v) => v.meta.kind);
  assert.ok(kinds.includes("safety"), "safety copy kept in the store");
  assert.equal(writeCalls.filter((c) => c.kind === "safety").length, 1);
});

test("restore refuses when the safety copy cannot be written (nothing applied)", async () => {
  seed();
  store.setItem("stride_sync_owner_email", "me@example.com");
  // The current-state text will contain the marker, so the safety write is refused.
  await window.deviceBackup.writeSnapshot(OWNER, { text: backupDoc("older"), kind: "manual" });
  await refreshSnapshotsMeta(OWNER);
  const target = listVisibleSnapshots(OWNER)[0];
  const imp = fakeImportPath();
  imp.buildText = async () => backupDoc("state") + " me@example.com";
  const r = await executeSnapshotRestore(OWNER, target.id, { buildText: imp.buildText, parseText: imp.parseText, apply: imp.apply });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "safety-failed");
  assert.equal(imp.applied.length, 0, "nothing applied without a safety copy");
});

test("restore refuses a payload carrying a foreign account marker", async () => {
  seed();
  const foreign = JSON.stringify({ format: "stride-backup", data: { tasks: [] }, extras: {}, uid: "someone-else" });
  snaps.set("snap_x", { text: foreign, meta: { id: "snap_x", createdAt: 1, ownerId: OWNER, bytes: foreign.length, format: "json", kind: "manual", sha256: "" } });
  await refreshSnapshotsMeta(OWNER);
  const imp = fakeImportPath();
  const r = await executeSnapshotRestore(OWNER, "snap_x", { buildText: imp.buildText, parseText: imp.parseText, apply: imp.apply });
  assert.equal(r.ok, false);
  assert.equal(r.reason, "foreign-account-marker");
  assert.equal(imp.applied.length, 0);
});

test("restore reports bad payloads and apply failures without touching data", async () => {
  seed();
  await window.deviceBackup.writeSnapshot(OWNER, { text: backupDoc("older"), kind: "manual" });
  await refreshSnapshotsMeta(OWNER);
  const target = listVisibleSnapshots(OWNER)[0];
  const imp = fakeImportPath();
  imp.parseText = async () => ({ ok: false, error: "bad" });
  const r1 = await executeSnapshotRestore(OWNER, target.id, { buildText: imp.buildText, parseText: imp.parseText, apply: imp.apply });
  assert.equal(r1.reason, "bad-payload");
  const imp2 = fakeImportPath();
  imp2.apply = async () => ({ ok: false, error: "boom" });
  const r2 = await executeSnapshotRestore(OWNER, target.id, { buildText: imp2.buildText, parseText: imp2.parseText, apply: imp2.apply });
  assert.equal(r2.reason, "apply-failed");
});

test("restore without a buildText prop falls back to the main-process builder", async () => {
  seed();
  await window.deviceBackup.writeSnapshot(OWNER, { text: backupDoc("older state"), kind: "manual" });
  await refreshSnapshotsMeta(OWNER);
  const target = listVisibleSnapshots(OWNER)[0];
  const imp = fakeImportPath();
  // buildText omitted entirely, like the Account card path that reported no-import-path.
  const r = await executeSnapshotRestore(OWNER, target.id, { parseText: imp.parseText, apply: imp.apply, keepLast: 2 });
  assert.equal(r.ok, true);
  assert.equal(imp.applied[0].data.tasks[0].title, "older state");
  const safety = [...snaps.values()].find((v) => v.meta.kind === "safety");
  assert.ok(safety, "safety copy written from the fallback text");
  assert.equal(JSON.parse(safety.text).data.tasks[0].title, "from main process");
});

test("the copy list survives a restore that rewrites the owner marker", async () => {
  seed();
  await window.deviceBackup.writeSnapshot(OWNER, { text: backupDoc("older state"), kind: "manual" });
  await refreshSnapshotsMeta(OWNER);
  const target = listVisibleSnapshots(OWNER)[0];
  const imp = fakeImportPath();
  const applyAndRewriteMarker = async (parsed) => {
    const r = await imp.apply(parsed);
    store.setItem("stride_sync_owner", "pending:someone-else");
    return r;
  };
  const r = await executeSnapshotRestore(OWNER, target.id, { buildText: imp.buildText, parseText: imp.parseText, apply: applyAndRewriteMarker, keepLast: 2 });
  assert.equal(r.ok, true);
  assert.equal(r.verified, true, "safety copy verified even with a pending-other marker");
  const rows = listVisibleSnapshots(OWNER);
  assert.equal(rows.length, 2, "manual + safety rows still listed after the restore");
  assert.ok(rows.some((m) => m.kind === "safety"));
});
