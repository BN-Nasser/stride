// P02 guard: sticky-note content/positions live in the main process
// (userData/sticky-notes.json) and must NEVER enter synced/backed-up storage keys.
// Run: /usr/bin/tsx --test src/utils/backupKeys.stickyGuard.test.mjs  (desktop has no CI test step)
import { test } from "node:test";
import assert from "node:assert/strict";
import { BACKUP_KEYS, CORE_STORAGE_KEYS, BACKUP_EXTRAS } from "./backupKeys.js";

test("no sticky key is synced or backed up", () => {
  const allKeys = [...BACKUP_KEYS, ...Object.keys(CORE_STORAGE_KEYS), ...Object.keys(BACKUP_EXTRAS)];
  const allValues = [...Object.values(CORE_STORAGE_KEYS), ...Object.values(BACKUP_EXTRAS).map((v) => v[0])];
  const stickyish = (k) => /sticky/i.test(String(k));
  assert.deepEqual(allKeys.filter(stickyish), []);
  assert.deepEqual(allValues.filter(stickyish), []);
});
