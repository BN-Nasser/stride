// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Synthetic real-format samples (shapes read from head code by the sync side, not run in a live editor).
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as E from './selectiveSyncExt';
const embed = '<p>See file</p><p><span class="ql-note-attachment" contenteditable="false" data-name="demo.pdf" data-size="2048" data-src="data:application/pdf;base64,AAAA" data-mime="application/pdf" aria-label="demo.pdf"><span class="note-attach-chip-inner" contenteditable="false"><span class="note-attach-chip-icon" aria-hidden="true">x</span><span class="note-attach-chip-meta"><span class="note-attach-chip-name">demo.pdf</span><span class="note-attach-chip-size">2 KB</span></span><a class="note-attach-chip-dl" href="data:application/pdf;base64,AAAA" download="demo.pdf" contenteditable="false">Download</a></span></span></p>';
const notes = [{ id: 'n_demo_embed', html: embed, folderId: 'f_demo', attachments: [], images: [] },
  { id: 'n_demo_rec', html: '<p>Meeting</p>', folderId: 'notes_root', attachments: [{ id: 'a', name: 'Recording 1', type: 'audio', data: 'data:audio/webm;base64,AAAAAAAA', duration: '00:12' }], images: [{ id: 'i', type: 'image', src: 'data:image/png;base64,AAAA', x: 10 }] }];
const folders = [{ id: 'notes_root', name: 'All Notes', parentId: null }, { id: 'f_demo', name: 'Demo', parentId: 'notes_root' }];
test('embed counts data-size once (not the download link copy)', () => {
  assert.equal(E.noteAttachmentBytes(notes[0]), 2048);
});
test('data-size 0 or missing falls back to data-src length', () => {
  const len = 'data:application/pdf;base64,AAAA'.length;
  assert.equal(E.noteAttachmentBytes({ html: embed.replace('data-size="2048"', 'data-size="0"') }), len);
  assert.equal(E.noteAttachmentBytes({ html: embed.replace(' data-size="2048"', '') }), len);
});
test('recording data and pasted image src lengths are summed', () => {
  assert.equal(E.noteAttachmentBytes(notes[1]), 'data:audio/webm;base64,AAAAAAAA'.length + 'data:image/png;base64,AAAA'.length);
});
test('folder subtree via notes_root, size limit, shapes', () => {
  const r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'notes_root');
  assert.equal(E.noteIncludedExt(notes[0], r, folders), false);
  assert.equal(E.noteIncludedExt(notes[1], r, folders), false);
  const s = S.setMaxFileBytes(S.DEFAULT_SYNC_RULES, 1024);
  assert.equal(E.noteIncludedExt(notes[0], s, folders), false);
  assert.equal(E.noteIncludedExt(notes[1], s, folders), true);
  assert.equal(E.flattenNotes({ notes, folders }).length, 2);
  assert.equal(E.flattenNotes(notes).length, 2);
});
