// Source-level check: every extras key sync uploads is reset by the desktop cloud-choice reset (so none is left holding old values next to the cloud copy),
// and none is missing from the backup key table. Reads the repo files as text; set STRIDE_SRC to the repo root that holds packages/ and apps/.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
const root = [process.env.STRIDE_SRC, "/tmp/s/stride", "./stride", "."].filter(Boolean).find((r) => existsSync(r + "/packages/shared/src/firebase/sync.ts"));
const read = (p) => readFileSync(root + "/" + p, "utf8");

test("EXTRAS_KEYS (sync), BACKUP_EXTRAS (desktop) and the reset's emptyExtras cover the same names", () => {
  assert.ok(root, "repo root not found; set STRIDE_SRC");
  const sync = read("packages/shared/src/firebase/sync.ts");
  const syncKeys = [...sync.match(/const EXTRAS_KEYS = \[([^\]]*)\]/)[1].matchAll(/"(\w+)"/g)].map((m) => m[1]).sort();
  const bk = read("apps/desktop/src/utils/backupKeys.js");
  const backupKeys = [...bk.match(/export const BACKUP_EXTRAS = \{([\s\S]*?)\n\};/)[1].matchAll(/(\w+): \["mlpv4_/g)].map((m) => m[1]).sort();
  const app = read("apps/desktop/src/hooks/useAppState.js");
  const block = app.slice(app.indexOf("const emptyExtras = {"), app.indexOf("for (const name of resetScope.extras)"));
  const resetKeys = syncKeys.filter((k) => new RegExp("[\\s{,]" + k + ":").test(block)).sort();
  assert.deepEqual(backupKeys, syncKeys, "BACKUP_EXTRAS and sync EXTRAS_KEYS differ");
  assert.deepEqual(resetKeys, syncKeys, "extras keys sync uploads but the desktop reset does not give a default: " + syncKeys.filter((k) => !resetKeys.includes(k)).join(","));
});
