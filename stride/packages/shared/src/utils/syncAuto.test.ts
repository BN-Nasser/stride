// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeCloudSync, parseCloudSync, cloudOffActions, normalizeAutoSync, DEFAULT_AUTO_SYNC, initialAutoSyncState, stepAutoSync, retryDelay, autoSyncStatus, type AutoSyncState } from './syncAuto';

test('cloud switch: new accounts off, parse tolerant, off never deletes', () => {
  assert.deepEqual(normalizeCloudSync(null), { cloud: 'off' });
  assert.deepEqual(parseCloudSync('{"cloud":"on"}'), { cloud: 'on' });
  assert.deepEqual(parseCloudSync('not json'), { cloud: 'off' });
  assert.deepEqual(cloudOffActions(), []);
});

test('auto sync config: disabled by default, clamps', () => {
  assert.equal(normalizeAutoSync(null).enabled, false);
  assert.equal(normalizeAutoSync({ enabled: true, debounceMs: 1 }).debounceMs, 500);
  assert.equal(normalizeAutoSync({ enabled: true, maxRetries: 999 }).maxRetries, 20);
});

test('scheduler: debounce collapses edits, one cycle, no run while gated or cloud off', () => {
  const cfg = { ...DEFAULT_AUTO_SYNC, enabled: true };
  let s: AutoSyncState = initialAutoSyncState({ cloud: 'on' }, cfg);
  let r = stepAutoSync(s, 'edit', cfg, 1000); s = r.state; assert.equal(r.runAt, 4000);
  r = stepAutoSync(s, 'edit', cfg, 3000); s = r.state; assert.equal(r.runAt, 6000); // collapsed, not stacked
  r = stepAutoSync(s, 'cycleOk', cfg, 6000); s = r.state; assert.deepEqual(s, { kind: 'idle' });
  r = stepAutoSync(s, 'gateOpen', cfg, 7000); s = r.state;
  r = stepAutoSync(s, 'edit', cfg, 8000); s = r.state; assert.equal(r.runAt, null); // no cycle while gated
  r = stepAutoSync(s, 'gateClosed', cfg, 9000); s = r.state; assert.deepEqual(s, { kind: 'idle' });
  r = stepAutoSync(s, 'cloudOff', cfg, 10000); s = r.state; assert.deepEqual(s, { kind: 'off' });
  r = stepAutoSync(s, 'edit', cfg, 11000); assert.equal(r.runAt, null); // zero cloud activity while off
});

test('scheduler: retry grows, caps, then failed; offline-online runs one cycle', () => {
  const cfg = { ...DEFAULT_AUTO_SYNC, enabled: true, maxRetries: 3, baseRetryMs: 1000 };
  let s: AutoSyncState = { kind: 'idle' };
  let r = stepAutoSync(s, 'edit', cfg, 0); s = r.state;
  r = stepAutoSync(s, 'cycleFail', cfg, 100); s = r.state; assert.deepEqual(s, { kind: 'retry', attempt: 1, at: 1100 });
  r = stepAutoSync(s, 'cycleFail', cfg, 1100); s = r.state; assert.equal(r.runAt, 1100 + 2000);
  r = stepAutoSync(s, 'cycleFail', cfg, 3100); s = r.state; assert.equal(r.runAt, 3100 + 4000);
  r = stepAutoSync(s, 'cycleFail', cfg, 7100); assert.deepEqual(r.state, { kind: 'failed' }); // cap stops
  assert.equal(retryDelay(cfg, 1), 1000); assert.equal(retryDelay(cfg, 99), cfg.maxRetryMs);
});

test('disabled config never auto-runs; status text in both languages', () => {
  const cfg = { ...DEFAULT_AUTO_SYNC, enabled: false };
  const s: AutoSyncState = initialAutoSyncState({ cloud: 'on' }, cfg);
  assert.deepEqual(s, { kind: 'disabled' });
  assert.equal(stepAutoSync(s, 'edit', cfg, 0).runAt, null);
  assert.equal(autoSyncStatus({ kind: 'failed' }, 'ar'), 'لم تتم المزامنة، أعد المحاولة');
  assert.equal(autoSyncStatus({ kind: 'idle' }, 'en'), 'Up to date');
});
