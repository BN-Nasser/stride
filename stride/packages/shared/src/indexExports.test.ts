// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Guards the journal/syncedLists star-export collision on the package index:
// both modules export `upsertEntry`; the star export is ambiguous (TS2308, and the name is dropped
// under native ESM). The index therefore re-exports the synced-lists upsert under the alias
// `upsertSyncedEntry` and explicitly resolves the bare name to the journal one (pre-existing
// behavior). NOTE: imports ./index, so it needs a full package checkout (pnpm install) to run.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as idx from './index';
import { upsertEntry as syncedUpsertEntry } from './utils/syncedLists';
import { upsertEntry as journalUpsertEntry } from './utils/journal';

test('index exports upsertSyncedEntry as the synced-lists upsertEntry', () => {
  assert.equal(typeof (idx as any).upsertSyncedEntry, 'function');
  assert.equal((idx as any).upsertSyncedEntry, syncedUpsertEntry);
});

test('bare upsertEntry stays the journal one (explicit ambiguity resolution, no TS2308)', () => {
  assert.equal((idx as any).upsertEntry, journalUpsertEntry);
  assert.notEqual((idx as any).upsertEntry, (idx as any).upsertSyncedEntry);
});

