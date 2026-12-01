// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
const MB = 1048576;
test('sync all ignores lists', () => {
  const r = { ...S.DEFAULT_SYNC_RULES, excludedFolderIds: ['f1'] };
  assert.equal(S.decideSync({ kind: 'note', id: 'n', folderId: 'f1' }, r).sync, true);
});
test('folder, course, size exclusions', () => {
  let r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1'); r = S.toggleCourse(r, 'c1'); r = S.setMaxFileBytes(r, 5 * MB);
  assert.equal(r.all, false);
  assert.equal(S.decideSync({ kind: 'note', id: 'n', folderId: 'f1' }, r).reason, 'folder');
  assert.equal(S.decideSync({ kind: 'task', id: 't', courseId: 'c1' }, r).reason, 'course');
  assert.equal(S.decideSync({ kind: 'course', id: 'c1' }, r).sync, false);
  assert.equal(S.decideSync({ kind: 'file', id: 'x', sizeBytes: 6 * MB }, r).reason, 'size');
  assert.equal(S.decideSync({ kind: 'file', id: 'y', sizeBytes: 5 * MB }, r).sync, true);
  assert.equal(S.decideSync({ kind: 'note', id: 'm', folderId: 'f2' }, r).sync, true);
  assert.equal(S.toggleFolder(r, 'f1').excludedFolderIds.length, 0);
});
test('exclusion never deletes; remote delete needs confirmation of exact ids', () => {
  const r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1');
  const items = [{ kind: 'note', id: 'a', folderId: 'f1', syncedBefore: true }, { kind: 'note', id: 'b', folderId: 'f1' }, { kind: 'note', id: 'c', folderId: 'f2', syncedBefore: true }];
  const p = S.planExclusion(items, r);
  assert.deepEqual(p.stop, ['a', 'b']); assert.deepEqual(p.remoteCleanupCandidates, ['a']);
  assert.deepEqual(p.localDeletes, []); assert.deepEqual(p.remoteDeletes, []);
  assert.deepEqual(S.confirmedRemoteDeletes(p, null), []);
  assert.deepEqual(S.confirmedRemoteDeletes(p, ['a', 'c', 'zzz']), ['a']);
  assert.equal(S.shouldApplyRemote(items[0], r), false);
});
test('re-include catches up only unsynced; parse/summary are safe', () => {
  const r = S.DEFAULT_SYNC_RULES;
  assert.deepEqual(S.needsCatchUp([{ kind: 'note', id: 'a', syncedBefore: true }, { kind: 'note', id: 'b' }], r), ['b']);
  assert.deepEqual(S.parseSyncRules('{bad'), S.DEFAULT_SYNC_RULES);
  assert.equal(S.parseSyncRules('{"all":false,"maxFileBytes":-4}').maxFileBytes, null);
  const q = S.toggleCourse(S.setMaxFileBytes(S.toggleFolder(r, 'f'), 10 * MB), 'c');
  assert.equal(S.summarizeSyncRules(q), '1 folder off, 1 course off, files under 10 MB');
  assert.equal(S.summarizeSyncRules(r), 'Everything');
  assert.deepEqual(S.parseSyncRules(S.serializeSyncRules(q)), q);
});
test('summary reflects excluded extras and never claims Everything under exclusion', () => {
  const r = S.setExtraKeyExcluded(S.DEFAULT_SYNC_RULES, 'tagDefs', true);
  const s = S.summarizeSyncRules(r);
  assert.ok(s.includes('tagDefs'));
  assert.notEqual(s, 'Everything');
  // stored/legacy state can hold all:true alongside exclusions (normalize keeps both) - still no "Everything"
  const legacy = S.summarizeSyncRules({ all: true, excludedFolderIds: [], excludedCourseIds: [], maxFileBytes: null, excludedExtraKeys: ['savedFilters', 'tagDefs'] });
  assert.notEqual(legacy, 'Everything');
  assert.ok(legacy.includes('savedFilters') && legacy.includes('tagDefs'));
  // no exclusions anywhere still summarizes as Everything
  assert.equal(S.summarizeSyncRules(S.DEFAULT_SYNC_RULES), 'Everything');
});
test('diff guard hides exclusions; re-include merges by id', () => {
  const r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1');
  const d = [{ op: 'delete', item: { kind: 'note', id: 'a', folderId: 'f1' } }, { op: 'delete', item: { kind: 'note', id: 'b', folderId: 'f2' } }];
  assert.deepEqual(S.guardDiff(d, r).map((x) => x.item.id), ['b']);
  assert.equal(S.reincludeAction({ id: 'a', updatedAt: 2 }, { id: 'a', updatedAt: 1 }), 'push');
  assert.equal(S.reincludeAction({ id: 'a', updatedAt: 1 }, { id: 'a', updatedAt: 2 }), 'pull');
  assert.equal(S.reincludeAction({ id: 'a', updatedAt: 1 }, { id: 'a', updatedAt: 1 }), 'noop');
  assert.equal(S.reincludeAction(null, { id: 'a', updatedAt: 1 }), 'create-local');
});
