// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBackupConfig, backupConfigKey, nextRunAt, isBackupOverdue, pruneSnapshots, visibleSnapshots, planRestore, fileContainsAccountMarker, backupStatus, type BackupSnapshotMeta } from './backupSchedule';

const day = 86400000;
test('config: per-account key, off by default, retention default 2, clamps', () => {
  assert.equal(backupConfigKey('u1'), 'stride_backup_cfg_v1:u1');
  assert.deepEqual(normalizeBackupConfig(null), { frequency: 'off', keepLast: 2, folder: null, timeOfDay: '03:00', format: 'json' });
  assert.equal(normalizeBackupConfig({ frequency: 'weekly', keepLast: 99 }).keepLast, 30);
  assert.equal(normalizeBackupConfig({ timeOfDay: '99:99' }).timeOfDay, '03:00');
  assert.equal(normalizeBackupConfig({ format: 'sqlite' }).format, 'sqlite');
});

test('schedule: daily and weekly next run; off never runs; overdue detection', () => {
  const cfg = normalizeBackupConfig({ frequency: 'daily', timeOfDay: '03:00' });
  const t0 = new Date(2026, 10, 30, 1, 0).getTime();
  const n = nextRunAt(cfg, null, t0)!;
  assert.equal(new Date(n).getHours(), 3); assert.ok(n > t0);
  assert.ok(nextRunAt(cfg, n, n + 1)! >= n + day - 1);
  assert.equal(nextRunAt(normalizeBackupConfig(null), null, t0), null);
  assert.equal(isBackupOverdue(cfg, null, t0), false);
  assert.equal(isBackupOverdue(cfg, n, n + day + 1), true);
  assert.equal(isBackupOverdue(normalizeBackupConfig(null), null, t0 + 99 * day), false); // off: never overdue, never blocks saves
});

test('retention: keep newest N of own account; never delete the last copy', () => {
  const mk = (id: string, t: number, ownerId = 'u1'): BackupSnapshotMeta => ({ id, createdAt: t, ownerId, bytes: 1, format: 'json' });
  const snaps = [mk('a', 1), mk('b', 2), mk('c', 3), mk('x', 4, 'u2')];
  const p = pruneSnapshots(snaps, 2, 'u1');
  assert.deepEqual(p.keep.map((s) => s.id), ['c', 'b']);
  assert.deepEqual(p.remove.map((s) => s.id), ['a']);
  const one = pruneSnapshots([mk('a', 1)], 1, 'u1');
  assert.equal(one.remove.length, 0);
  assert.deepEqual(pruneSnapshots(snaps, 1, 'u2').keep.map((s) => s.id), ['x']); // other account untouched
});

test('visibility and restore: own account only, pending-other blocks, safety copy first', () => {
  const mk = (id: string, ownerId: string): BackupSnapshotMeta => ({ id, createdAt: 1, ownerId, bytes: 1, format: 'json' });
  const snaps = [mk('a', 'u1'), mk('x', 'u2')];
  assert.deepEqual(visibleSnapshots(snaps, 'u1', null).map((s) => s.id), ['a']);
  assert.deepEqual(visibleSnapshots(snaps, 'u1', { ownerId: 'u2', pendingOther: true }), []);
  const bad = planRestore(snaps, 'x', 'u1', null);
  assert.equal(bad.ok, false);
  const gated = planRestore(snaps, 'a', 'u1', { ownerId: 'u2', pendingOther: true });
  assert.deepEqual(gated, { ok: false, reason: 'another-account-pending' });
  const ok = planRestore(snaps, 'a', 'u1', null);
  assert.deepEqual(ok, { ok: true, steps: ['safety-copy', 'restore', 'verify'], snapshotId: 'a' });
});

test('account-free file check and status text', () => {
  assert.equal(fileContainsAccountMarker('{"tasks":[]}', ['u1', 'a@b.c']), false);
  assert.equal(fileContainsAccountMarker('{"uid":"u1"}', ['u1']), true);
  assert.equal(backupStatus(normalizeBackupConfig(null), null, 0, 'en'), 'Backup is off');
  assert.equal(backupStatus(normalizeBackupConfig({ frequency: 'daily' }), null, 0, 'ar'), 'النسخ الاحتياطي مُحدَّث');
  assert.equal(backupStatus(normalizeBackupConfig({ frequency: 'daily' }), 1, 1 + 86400001, 'ar'), 'النسخ الاحتياطي متأخر');
});
