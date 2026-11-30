// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as E from './selectiveSyncExt';
const F = [{ id: 'p' }, { id: 'c1', parentId: 'p' }, { id: 'c2', parentId: 'c1' }, { id: 'x', parentId: 'y' }, { id: 'y', parentId: 'x' }, { id: 'o' }];
test('subtree exclusion, cycle-safe, re-include parent keeps excluded child', () => {
  assert.deepEqual(E.expandExcludedFolders(F, ['p']).sort(), ['c1', 'c2', 'p']);
  assert.deepEqual(E.expandExcludedFolders(F, ['x']).sort(), ['x', 'y']);
  let r = S.toggleFolder(S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p'), 'c2');
  r = S.toggleFolder(r, 'p');
  assert.deepEqual(E.expandExcludedFolders(F, r.excludedFolderIds), ['c2']);
  assert.equal(E.noteIncludedExt({ id: 'n', folderId: 'c2' }, S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p'), F), false);
  assert.equal(E.noteIncludedExt({ id: 'n', folderId: 'o' }, S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p'), F), true);
});
test('flattenNotes shapes', () => {
  assert.equal(E.flattenNotes([{ id: 'a' }]).length, 1);
  assert.deepEqual(E.flattenNotes({ notes: { a: { title: 't' } } }).map((n) => n.id), ['a']);
  assert.equal(E.flattenNotes(null).length, 0);
});
test('attachment size: html, delta, recordings, fallback', () => {
  assert.equal(E.noteAttachmentBytes({ content: '<div class="note-attachment" data-size="1000" data-name="a.pdf"></div><img src="data:image/png;base64,AAAA">' }), 1000 + 'data:image/png;base64,AAAA'.length);
  assert.equal(E.noteAttachmentBytes({ content: JSON.stringify({ ops: [{ insert: 'hi' }, { insert: { 'note-attachment': { size: 500, src: 'x' } } }, { insert: { image: 'data:abcd' } }] }) }), 509);
  assert.equal(E.noteAttachmentBytes({ content: '<p>text</p>', attachments: [{ size: 70 }, { src: 'abc' }] }), 73);
  const cyc = { get content() { throw new Error('x'); } };
  assert.equal(E.noteAttachmentBytes(cyc) > 1e12, true);
  const r = S.setMaxFileBytes(S.DEFAULT_SYNC_RULES, 600);
  assert.equal(E.noteIncludedExt({ id: 'a', content: '<div data-size="400"></div><div data-size="300"></div>' }, r, []), false);
  assert.equal(E.noteIncludedExt({ id: 'b', content: '<div data-size="400"></div>' }, r, []), true);
});
test('note merge uses extended rule; record substitution', () => {
  const r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p');
  const l = [{ id: 'a', folderId: 'c1', v: 'L' }, { id: 'b', folderId: 'o' }], rm = [{ id: 'a', folderId: 'c1', v: 'R' }, { id: 'z', folderId: 'p' }];
  const p = E.mergeNotesForPush(l, rm, r, F);
  assert.deepEqual(p.map((x) => x.id).sort(), ['a', 'b', 'z']); assert.equal(p.find((x) => x.id === 'a').v, 'R');
  const q = E.mergeNotesForPull([{ id: 'a', folderId: 'c1', v: 'L' }], [{ id: 'b', folderId: 'o' }], r, F);
  assert.deepEqual(q.map((x) => x.id).sort(), ['a', 'b']);
  const rc = S.toggleCourse(S.DEFAULT_SYNC_RULES, 'c1');
  assert.deepEqual(E.mergeRecordForPush({ c1: 1, c2: 2 }, { c1: 9, c3: 3 }, rc), { c2: 2, c1: 9 });
  assert.deepEqual(E.mergeRecordForPull({ c1: 1, c2: 2 }, { c1: 9, c2: 8 }, rc), { c2: 8, c1: 1 });
});
