// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Regression tests for the device owner marker. Reproduced on the deployed web app on 2026-12-20: a device that had
// already taken the cloud copy ended its sync cycle with no owner marker and reported "Could not record that this
// device now belongs to this account. Nothing was uploaded.", because the marker was written only after the larger
// baseline write, which a nearly full store can refuse.
// Runs with: npx tsx --test packages/shared/src/firebase/sync.owner.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { ensureOwnerMarker, writeBaseline, type SyncKeyValueStore } from "./sync";

const OWNER_KEY = "stride_sync_owner";
const OWNER_EMAIL_KEY = "stride_sync_owner_email";
const BASELINE_PREFIX = "stride_sync_baseline_";

function memStore(maxValueLength = Infinity): SyncKeyValueStore & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? (map.get(k) as string) : null),
    setItem: (k, v) => {
      const s = String(v);
      if (s.length > maxValueLength) throw new Error("QuotaExceededError");
      map.set(k, s);
    },
    removeItem: (k) => void map.delete(k),
    key: (i) => Array.from(map.keys())[i] ?? null,
    get length() {
      return map.size;
    },
    map,
  };
}

test("owner marker is written and read back", () => {
  const kv = memStore();
  assert.equal(ensureOwnerMarker(kv, "uid-a", "a@example.com"), true);
  assert.equal(kv.getItem(OWNER_KEY), "uid-a");
  assert.equal(kv.getItem(OWNER_EMAIL_KEY), "a@example.com");
});

test("owner marker fails closed when the store refuses even the small write", () => {
  const kv = memStore(4);
  assert.equal(ensureOwnerMarker(kv, "uid-a", "a@example.com"), false);
  assert.equal(kv.getItem(OWNER_KEY), null);
});

test("writeBaseline keeps the owner marker when the baseline write is refused", () => {
  const kv = memStore(200);
  writeBaseline("uid-a", "L".repeat(500), "R".repeat(500), "a@example.com", kv);
  assert.equal(kv.getItem(OWNER_KEY), "uid-a", "the device must still name its owner after the cloud copy was applied");
  assert.equal(kv.getItem(BASELINE_PREFIX + "uid-a"), null, "the oversized baseline is refused, not faked");
});

test("writeBaseline stores both when the store has room", () => {
  const kv = memStore();
  writeBaseline("uid-a", "local-hash", "remote-hash", "a@example.com", kv);
  assert.equal(kv.getItem(OWNER_KEY), "uid-a");
  assert.deepEqual(JSON.parse(kv.getItem(BASELINE_PREFIX + "uid-a") as string), { local: "local-hash", remote: "remote-hash" });
});
