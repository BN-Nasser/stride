// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as X from './selectiveSyncExtras';
const F = [{ id: 'notes_root', parentId: null }, { id: 'p', parentId: 'notes_root' }, { id: 'c', parentId: 'p' }, { id: 'o', parentId: 'notes_root' }];
const R = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p');
const local = { coreFolderPages: { c: 'Lc', o: 'Lo', q: 'Lq' }, folderPageItems: [{ folderId: 'c', v: 'L' }, { folderId: 'o', v: 'L' }], folderPageNotebooks: { o: 1 }, other: 'L' };
const remote = { coreFolderPages: { c: 'Rc', o: 'Ro', z: 'Rz' }, folderPageItems: [{ folderId: 'c', v: 'R' }, { folderId: 'p', v: 'R' }], other: 'R' };
test('push keeps remote excluded entries, local included', () => {
  const p = X.mergeExtrasForPush(local, remote, R, F);
  assert.deepEqual(p.coreFolderPages, { o: 'Lo', q: 'Lq', c: 'Rc' });
  assert.deepEqual(p.folderPageItems.map((x) => x.folderId + x.v).sort(), ['cR', 'oL', 'pR']);
  assert.deepEqual(p.folderPageNotebooks, { o: 1 });
  assert.equal(p.other, 'R');
  assert.deepEqual(X.lostExtras(remote, p, R, F), []);
  assert.deepEqual(X.lostExtras(remote, local, R, F).length > 0, true);
});
test('pull keeps local excluded, remote included, never deletes locals', () => {
  const p = X.mergeExtrasForPull(local, remote, R, F);
  assert.deepEqual(p.coreFolderPages, { o: 'Ro', z: 'Rz', c: 'Lc' });
  assert.deepEqual(p.folderPageItems.map((x) => x.folderId + x.v).sort(), ['cL']);
  assert.equal(p.other, 'L');
  assert.deepEqual(p.folderPageNotebooks, {});
});
test('unknownKeys sync option, no rules passthrough, view', () => {
  assert.equal(X.mergeExtrasForPush(local, remote, S.DEFAULT_SYNC_RULES, F), local);
  assert.equal(X.mergeExtrasForPull(local, remote, S.DEFAULT_SYNC_RULES, F), remote);
  assert.equal(X.mergeExtrasForPush(local, remote, R, F, { unknownKeys: 'sync' }).other, 'L');
  const v = X.extrasView(local, R, F);
  assert.deepEqual(v.coreFolderPages, { o: 'Lo', q: 'Lq' }); assert.equal(v.other, undefined);
  assert.deepEqual(X.mergeExtrasForPush(null, null, R, F), {});
});
