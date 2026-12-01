// Multi-snapshot store (main process logic). Plain Node, real temp dir: REAL fs, but no Electron (IPC wiring is SIMULATED/NOT RUN here).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { createSnapshotStore } = require("../../apps/desktop/electron/snapshotStore.cjs");
const { buildBackupText } = require("../../apps/desktop/electron/deviceBackup.cjs");

const mk = () => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ss-")); let t = 1700000000000; let n = 0; return { dir, store: createSnapshotStore({ rootDir: dir, now: () => (t += 1000), rand: () => (n++).toString(16).padStart(8, "0") }) }; };
const payload = (tasks = []) => buildBackupText({ mlpv4_tasks: JSON.stringify(tasks), mlpv4_sessionKeys: "secret", stride_token: "tok" }, { createdAt: 1, appVersion: "t" }).text;

test("write, list newest first, read back verified", () => {
  const { store } = mk();
  const a = store.writeSnapshot("u1", { text: payload([1]), kind: "scheduled" }); assert.equal(a.ok, true);
  const b = store.writeSnapshot("u1", { text: payload([2]) }); assert.equal(b.ok, true);
  const l = store.listSnapshots("u1"); assert.deepEqual(l.snapshots.map((s) => s.id), [b.meta.id, a.meta.id]);
  const r = store.readSnapshot("u1", a.meta.id); assert.equal(r.ok, true); assert.equal(JSON.parse(r.text).data.tasks[0], 1);
  assert.equal(r.text.includes("secret"), false); assert.equal(r.text.includes("tok"), false);
});
test("retention keeps newest keepLast, never removes the only copy, safety copies survive pruning", () => {
  const { store, dir } = mk();
  const ids = []; for (let i = 0; i < 4; i++) ids.push(store.writeSnapshot("u1", { text: payload([i]), keepLast: 2 }).meta.id);
  assert.deepEqual(store.listSnapshots("u1").snapshots.map((s) => s.id), [ids[3], ids[2]]);
  assert.equal(fs.existsSync(path.join(dir, "u1", ids[0] + ".json")), false);
  const s = store.writeSnapshot("u1", { text: payload([9]), kind: "safety", keepLast: 1 });
  assert.equal(s.ok, true); const after = store.listSnapshots("u1").snapshots.map((x) => x.id); assert.ok(after.includes(s.meta.id));
  const one = mk().store; const o = one.writeSnapshot("u2", { text: payload(), keepLast: 1 }); assert.equal(one.listSnapshots("u2").snapshots.length, 1); assert.equal(o.removed.length, 0);
});
test("owners are isolated; bad owner and bad ids refused; traversal impossible", () => {
  const { store, dir } = mk();
  const a = store.writeSnapshot("u1", { text: payload() });
  assert.deepEqual(store.listSnapshots("u2").snapshots, []);
  assert.equal(store.readSnapshot("u2", a.meta.id).reason, "not-found");
  for (const bad of ["../x", "a/b", "", "u1/..", "x".repeat(129), 5, null]) assert.equal(store.listSnapshots(bad).ok, false);
  assert.equal(store.readSnapshot("u1", "../../etc/passwd").reason, "bad-id");
  assert.equal(store.deleteSnapshots("u1", ["../x"]).reason, "bad-id");
  assert.equal(fs.readdirSync(dir).length, 1);
});
test("payload checks: wrong format, account marker, oversize, bad kind refused and nothing written", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ss-")); const store = createSnapshotStore({ rootDir: dir, maxBytes: 100000 });
  assert.equal(store.writeSnapshot("u1", { text: "{}" }).reason, "bad-payload");
  assert.equal(store.writeSnapshot("u1", { text: payload(["me@example.com"]), markers: ["me@example.com"] }).reason, "account-marker-in-payload");
  assert.equal(store.writeSnapshot("u1", { text: payload(), kind: "x" }).reason, "bad-kind");
  assert.equal(store.writeSnapshot("u1", { text: payload(["x".repeat(200000)]) }).reason, "too-large");
  assert.equal(fs.existsSync(path.join(dir, "u1")), false);
});
test("delete: removes requested, refuses to empty the list (keeps newest)", () => {
  const { store } = mk();
  const a = store.writeSnapshot("u1", { text: payload([1]), keepLast: 5 }).meta, b = store.writeSnapshot("u1", { text: payload([2]), keepLast: 5 }).meta;
  const r = store.deleteSnapshots("u1", [a.id, b.id]); assert.equal(r.ok, true); assert.equal(r.keptLast, true); assert.deepEqual(r.removed, [a.id]);
  assert.deepEqual(store.listSnapshots("u1").snapshots.map((s) => s.id), [b.id]);
});
test("corrupt or missing index is rebuilt from verified snapshot files; corrupt snapshot is refused on read", () => {
  const { store, dir } = mk();
  const a = store.writeSnapshot("u1", { text: payload([1]) }).meta;
  fs.writeFileSync(path.join(dir, "u1", "index.json"), "garbage"); fs.rmSync(path.join(dir, "u1", "index.json.bak"), { force: true });
  assert.deepEqual(store.listSnapshots("u1").snapshots.map((s) => s.id), [a.id]);
  fs.writeFileSync(path.join(dir, "u1", a.id + ".json"), payload([1]).replace("\"tasks\":[1]", "\"tasks\":[2]"));
  assert.equal(store.readSnapshot("u1", a.id).ok, false); // unverified file is not listed after a rebuild
  const { store: s2, dir: d2 } = mk(); const x = s2.writeSnapshot("u9", { text: payload([1]), keepLast: 5 }).meta; s2.writeSnapshot("u9", { text: payload([2]), keepLast: 5 });
  fs.writeFileSync(path.join(d2, "u9", x.id + ".json"), payload([1]).replace("\"tasks\":[1]", "\"tasks\":[2]"));
  assert.equal(s2.readSnapshot("u9", x.id).reason, "corrupt"); // index intact, bytes altered
});
test("failed write leaves earlier snapshots intact and no temp files", () => {
  const { store, dir } = mk(); const a = store.writeSnapshot("u1", { text: payload([1]) }).meta;
  const realWrite = fs.writeSync; fs.writeSync = () => { throw new Error("disk"); };
  let r; try { r = store.writeSnapshot("u1", { text: payload([2]) }); } finally { fs.writeSync = realWrite; }
  assert.equal(r.ok, false); assert.deepEqual(store.listSnapshots("u1").snapshots.map((s) => s.id), [a.id]);
  assert.equal(fs.readdirSync(path.join(dir, "u1")).some((n) => n.endsWith(".stride-tmp")), false);
});
