// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as X from './selectiveSyncExtras';
const F = [{ id: 'notes_root', parentId: null }, { id: 'p', parentId: 'notes_root' }, { id: 'c', parentId: 'p' }, { id: 'o', parentId: 'notes_root' }, { id: 'a__b', parentId: null }];
const R = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p');
const pages = [{ id: 'pg1', folderId: 'c' }, { id: 'pg2', folderId: 'o' }];
const local = { items: { customTags: ['L'], coreFolderPages: { core1: 'L' },
  folderPageItems: { c__x: 'Lc', o__y: 'Lo', 'a__b__z': 'Lab', '__bad': 'Lbad', nosep: 'Lns' },
  folderPageNotebooks: { pg1: 'Lnc', pg2: 'Lno', unknownpage: 'Lu', c__nb: 'Lcnb' }, countdowns: ['L'] } };
const remote = { items: { customTags: ['R'], coreFolderPages: { core1: 'R' },
  folderPageItems: { c__x: 'Rc', p__w: 'Rp', o__y: 'Ro' }, folderPageNotebooks: { pg1: 'Rnc', pg2: 'Rno', unknownpage: 'Ru' }, countdowns: ['R'] } };
test('resolve keys', () => {
  const ids = new Set(F.map((f) => f.id));
  assert.equal(X.folderOfKey('c__x', ids, pages), 'c');
  assert.equal(X.folderOfKey('a__b__z', ids, pages), 'a__b');
  assert.equal(X.folderOfKey('q__x', ids, pages), 'q');
  assert.equal(X.folderOfKey('pg1', ids, pages), 'c');
  assert.equal(X.folderOfKey('unknownpage', ids, pages), null);
  assert.equal(X.folderOfKey('__bad', ids, pages), null);
});
test('push: remote copy for excluded/unresolvable, local elsewhere, other keys normal', () => {
  const p = X.mergeExtrasForPush(local, remote, R, F, pages).items;
  assert.deepEqual(p.folderPageItems, { o__y: 'Lo', a__b__z: 'Lab', c__x: 'Rc', p__w: 'Rp' });
  assert.deepEqual(p.folderPageNotebooks, { pg2: 'Lno', pg1: 'Rnc', unknownpage: 'Ru' });
  assert.deepEqual(p.customTags, ['L']); assert.deepEqual(p.coreFolderPages, { core1: 'L' }); assert.deepEqual(p.countdowns, ['L']);
  assert.deepEqual(X.lostExtras(remote, { items: {} }, R, F, pages).length > 0, true);
  assert.deepEqual(X.lostExtras(remote, X.mergeExtrasForPush(local, remote, R, F, pages), R, F, pages), []);
});
test('pull: local copy kept for excluded/unresolvable, remote elsewhere', () => {
  const p = X.mergeExtrasForPull(local, remote, R, F, pages).items;
  assert.deepEqual(p.folderPageItems, { o__y: 'Ro', c__x: 'Lc', __bad: 'Lbad', nosep: 'Lns' });
  assert.deepEqual(p.folderPageNotebooks, { pg2: 'Rno', pg1: 'Lnc', unknownpage: 'Lu', c__nb: 'Lcnb' });
  assert.deepEqual(p.customTags, ['R']); assert.deepEqual(p.countdowns, ['R']);
});
test('no rules = passthrough; view; never throws', () => {
  assert.equal(X.mergeExtrasForPush(local, remote, S.DEFAULT_SYNC_RULES, F, pages), local);
  assert.equal(X.mergeExtrasForPull(local, remote, S.DEFAULT_SYNC_RULES, F, pages), remote);
  assert.deepEqual(Object.keys(X.extrasView(local, R, F, pages).items.folderPageItems).sort(), ['a__b__z', 'o__y']);
  assert.deepEqual(X.mergeExtrasForPush(null, null, R, F), { items: {} });
  assert.deepEqual(X.mergeExtrasForPush(local, remote, R, null, null).items.customTags, ['L']);
  assert.deepEqual(X.mergeExtrasForPull(local, remote, R, [{ get id() { throw new Error('x'); } }]), local);
});
