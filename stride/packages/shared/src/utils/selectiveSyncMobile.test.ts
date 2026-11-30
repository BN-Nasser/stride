// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as E from './selectiveSyncExt';
const folders = [{ id: 'notes_root', parentId: null }, { id: 'f1', parentId: 'notes_root' }];
test('missing folderId means notes_root (mobile)', () => {
  const m = { id: 'm1', html: '<p>Hi</p>', body: 'Hi' };
  assert.equal(E.noteIncludedExt(m, S.DEFAULT_SYNC_RULES, folders), true);
  assert.equal(E.noteIncludedExt(m, S.toggleFolder(S.DEFAULT_SYNC_RULES, 'notes_root'), folders), false);
  assert.equal(E.noteIncludedExt({ ...m, folderId: 'f1' }, S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1'), folders), false);
  assert.equal(E.noteIncludedExt(m, S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1'), folders), true);
});
test('mobile note without attachments/images has zero bytes; desktop-origin attachments still counted', () => {
  assert.equal(E.noteAttachmentBytes({ id: 'm', html: '<p>x</p>', body: 'x' }), 0);
  assert.equal(E.noteAttachmentBytes({ id: 'm', html: '<p>x</p>', body: 'x', attachments: [{ data: 'data:a;b,CC' }], images: [{ src: 'data:i,DD' }] }), 'data:a;b,CC'.length + 'data:i,DD'.length);
});
test('JSON fallback does not count body twice', () => {
  const n = { id: 'a', html: 'h', body: 'B'.repeat(500), get attachments() { throw new Error('x'); } };
  const l = E.noteAttachmentBytes(n);
  assert.ok(l === Number.MAX_SAFE_INTEGER || l < 400);
  const m = { id: 'a', html: 'h', body: 'B'.repeat(500) };
  assert.equal(E.mergeNotesForPush([m], [], S.toggleFolder(S.DEFAULT_SYNC_RULES, 'notes_root'), folders).length, 0);
});
