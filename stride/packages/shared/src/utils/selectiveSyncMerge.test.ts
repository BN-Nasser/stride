// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as M from './selectiveSyncMerge';
const R = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1');
const n = (id, folderId, extra = {}) => ({ id, folderId, ...extra });
test('exclude folder then push keeps remote excluded copies', () => {
  const local = [n('a', 'f1', { v: 'L' }), n('b', 'f2'), n('c', 'f1')];
  const remote = [n('a', 'f1', { v: 'R' }), n('b', 'f2'), n('z', 'f1')];
  const p = M.mergeForPush('note', local, remote, R);
  assert.deepEqual(p.map((x) => x.id).sort(), ['a', 'b', 'z']);
  assert.equal(p.find((x) => x.id === 'a').v, 'R');
  assert.deepEqual(M.lostExcluded('note', remote, p, R), []);
  assert.deepEqual(M.lostExcluded('note', remote, [n('b', 'f2')], R).sort(), ['a', 'z']);
});
test('exclude then pull on a second device keeps local excluded, never drops', () => {
  const dev2 = [n('a', 'f1', { v: 'D2' }), n('q', 'f1'), n('b', 'f2', { v: 'old' })];
  const remote = [n('b', 'f2', { v: 'new' })];
  const r = M.mergeForPull('note', dev2, remote, R);
  assert.deepEqual(r.map((x) => x.id).sort(), ['a', 'b', 'q']);
  assert.equal(r.find((x) => x.id === 'b').v, 'new');
});
test('all notes excluded with baseline: no wipe, no conflict', () => {
  const all = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1');
  const local = [n('a', 'f1')], remote = [n('a', 'f1'), n('b', 'f1')];
  const p = M.mergeForPush('note', local, remote, all);
  assert.equal(M.wouldWipeRemote(remote, p), false);
  assert.equal(M.wouldWipeRemote(remote, []), true);
  assert.equal(M.sameUnderRules('note', [n('a', 'f1', { v: 1 })], [n('a', 'f1', { v: 2 })], all), true);
  assert.equal(M.sameUnderRules('note', [n('b', 'f2')], [n('b', 'f2'), n('c', 'f2')], all), false);
});
test('conflict replace both directions goes through merge', () => {
  const local = [n('a', 'f1', { v: 'L' }), n('b', 'f2', { v: 'L' })], remote = [n('a', 'f1', { v: 'R' }), n('b', 'f2', { v: 'R' })];
  const d = M.resolveConflict('note', 'device', local, remote, R), c = M.resolveConflict('note', 'cloud', local, remote, R);
  assert.deepEqual([d.find((x) => x.id === 'a').v, d.find((x) => x.id === 'b').v], ['R', 'L']);
  assert.deepEqual([c.find((x) => x.id === 'a').v, c.find((x) => x.id === 'b').v], ['L', 'R']);
});
test('note-level size unit: one big attachment keeps the whole note local', () => {
  const r = S.setMaxFileBytes(S.DEFAULT_SYNC_RULES, 5 * 1048576);
  assert.equal(M.noteIncluded(n('a', null, { attachments: [{ size: 1 }, { size: 6 * 1048576 }] }), r), false);
  assert.equal(M.noteIncluded(n('b', null, { embeds: [{ size: 1000 }] }), r), true);
  const rc = S.toggleCourse(S.DEFAULT_SYNC_RULES, 'c1');
  assert.equal(M.includedFn('task', rc)({ id: 't', courseId: 'c1' }), false);
});
