// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as Q from './quickCapture';
const folders = [{ id: 'notes_root', name: 'All Notes' }, { id: 'f1', name: 'School', parentId: 'notes_root' }, { id: 'f2', name: 'Physics', parentId: 'f1' }];
const courses = [{ id: 'c1', name: 'Calculus', sections: [{ id: 's1', name: 'Week 1' }] }, { id: 'c2', name: 'Biology' }];
const notes = [{ id: 'n1', title: 'Lecture', folderId: 'f2', updatedAt: 5 }, { id: 'n2', title: 'Ideas', updatedAt: 9 }];
let id = 0; const base = { folders, courses, notes, now: 1000, newId: () => 'id' + ++id };
const draft = (html, target) => Q.setDraftTarget(Q.setDraftHtml(Q.newDraft(1), html, 2), target || Q.DEFAULT_TARGET, 3);

test('draft state, text to html, persistence', () => {
  assert.equal(Q.textToHtml('a <b>\n\nc'), '<p>a &lt;b&gt;</p><p><br></p><p>c</p>');
  assert.equal(Q.isDraftEmpty(Q.newDraft(1)), true);
  assert.equal(Q.isDraftEmpty(draft('<p><br></p>')), true);
  const d = draft('<p>hello</p>', { kind: 'note-new', folderId: 'f1' });
  assert.deepEqual(Q.parseDraft(Q.serializeDraft(d), 9), d);
  assert.equal(Q.parseDraft('{bad', 1), null); assert.equal(Q.parseDraft(Q.serializeDraft(Q.newDraft(1)), 1), null);
  assert.deepEqual(Q.normalizeTarget({ kind: 'course-item' }), Q.DEFAULT_TARGET);
});
test('prefs remember last and recents without duplicates', () => {
  let p = Q.DEFAULT_CAPTURE_PREFS;
  for (let i = 0; i < 9; i++) p = Q.rememberTarget(p, { kind: 'note-new', folderId: 'f' + i });
  p = Q.rememberTarget(p, { kind: 'note-new', folderId: 'f5' });
  assert.equal(p.recent.length, 6); assert.equal(p.recent[0].folderId, 'f5'); assert.equal(new Set(p.recent.map(Q.targetKey)).size, 6);
  assert.equal(Q.rememberTarget(p, { kind: 'course-new' }).lastTarget.folderId, 'f5');
  assert.deepEqual(Q.parsePrefs(Q.serializePrefs(p)), p);
});
test('picker: last first, paths, filter, arabic fold, stays-local hint', () => {
  const prefs = Q.rememberTarget(Q.DEFAULT_CAPTURE_PREFS, { kind: 'note-new', folderId: 'f2' });
  const all = Q.buildPicker({ ...base, prefs }, '');
  assert.equal(all[0].group, 'recent'); assert.equal(all[0].label, 'New note in School / Physics');
  assert.equal(all.filter((o) => o.key === all[0].key).length, 1);
  assert.ok(all.some((o) => o.label === 'New item in Calculus')); assert.equal(all.at(-1).target.kind, 'course-new');
  const q = Q.buildPicker(base, 'phys'); assert.ok(q.every((o) => /phys/i.test(o.label + (o.sub || ''))));
  assert.ok(Q.buildPicker(base, 'lect').some((o) => o.target.kind === 'note-append'));
  assert.equal(Q.buildPicker(base, 'l').some((o) => o.target.kind === 'note-append'), false);
  const r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1');
  const hint = Q.buildPicker({ ...base, rules: r }, 'physics')[0]; assert.equal(hint.stays_local, true);
  assert.equal(Q.buildPicker({ ...base, rules: r }, 'calc').every((o) => !o.stays_local), true);
  assert.equal(Q.folderPath('f2', folders), 'School / Physics');
});
test('routing to note, append, course item, course notes, new course', () => {
  let p = Q.planSave(draft('<p>Remember this</p><p>more</p>', { kind: 'note-new', folderId: 'f2' }), base);
  assert.equal(p.ok, true); assert.equal(p.ops[0].op, 'createNote'); assert.equal(p.ops[0].title, 'Remember this'); assert.equal(p.ops[0].folderId, 'f2'); assert.equal(p.fallback, null);
  p = Q.planSave(draft('<p>x</p>', { kind: 'note-append', noteId: 'n1' }), base); assert.equal(p.ops[0].op, 'appendToNote');
  assert.equal(Q.applyAppendToNote('<p>a</p>', { html: '<p>b</p>' }), '<p>a</p><p><br></p><p>b</p>');
  p = Q.planSave(draft('<p>Read ch 3</p><p>pages 10-20</p>', { kind: 'course-item', courseId: 'c1', sectionId: 's1' }), base);
  assert.deepEqual([p.ops[0].op, p.ops[0].title, p.ops[0].notes, p.ops[0].sectionId], ['createCourseItem', 'Read ch 3', 'pages 10-20', 's1']);
  p = Q.planSave(draft('<p>t</p>', { kind: 'course-item', courseId: 'c1', sectionId: 'gone' }), base); assert.equal(p.ops[0].sectionId, null);
  p = Q.planSave(draft('<p>t</p>', { kind: 'course-notes', courseId: 'c2' }), base); assert.equal(p.ops[0].op, 'appendCourseNotes');
  p = Q.planSave(draft('<p>New course</p>', { kind: 'course-new' }), base); assert.equal(p.ops[0].op, 'createCourse');
});
test('never loses a capture: missing targets fall back to inbox; empty is rejected', () => {
  for (const t of [{ kind: 'note-new', folderId: 'zzz' }, { kind: 'note-append', noteId: 'zzz' }, { kind: 'course-item', courseId: 'zzz' }, { kind: 'course-notes', courseId: 'zzz' }]) {
    const p = Q.planSave(draft('<p>keep me</p>', t), base); assert.equal(p.ok, true); assert.equal(p.fallback, 'inbox'); assert.equal(p.ops[0].folderId, 'notes_root');
  }
  assert.deepEqual(Q.planSave(draft('<p><br></p>'), base), { ok: false, error: 'empty' });
  assert.equal(Q.deriveTitle('<p></p>'), 'Quick note'); assert.ok(Q.deriveTitle('<p>' + 'a'.repeat(200) + '</p>').length <= 60);
});
test('save respects selective sync (stays local) and never changes rules', () => {
  const r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'f1'); const rb = JSON.stringify(r);
  assert.equal(Q.planSave(draft('<p>a</p>', { kind: 'note-new', folderId: 'f2' }), { ...base, rules: r }).staysLocal, true);
  assert.equal(Q.planSave(draft('<p>a</p>', { kind: 'note-new', folderId: 'notes_root' }), { ...base, rules: r }).staysLocal, false);
  assert.equal(Q.planSave(draft('<p>a</p>', { kind: 'note-append', noteId: 'n1' }), { ...base, rules: r }).staysLocal, true);
  const rc = S.toggleCourse(S.DEFAULT_SYNC_RULES, 'c1');
  assert.equal(Q.planSave(draft('<p>a</p>', { kind: 'course-notes', courseId: 'c1' }), { ...base, rules: rc }).staysLocal, true);
  assert.equal(JSON.stringify(r), rb);
});
test('accelerators', () => {
  assert.deepEqual(Q.validateAccelerator('ctrl+alt+n'), { ok: true, normalized: 'Control+Alt+N' });
  assert.equal(Q.validateAccelerator('N').error, 'no-modifier'); assert.equal(Q.validateAccelerator('F9').ok, true);
  assert.equal(Q.validateAccelerator('Control+C').error, 'reserved'); assert.equal(Q.validateAccelerator('Control+Shift').error, 'no-key');
  assert.equal(Q.validateAccelerator('Control+A+B').error, 'bad-key'); assert.equal(Q.validateAccelerator('').error, 'empty');
  assert.equal(Q.chooseAccelerator('linux', null), 'Control+Alt+N');
  assert.equal(Q.chooseAccelerator('windows', 'Control+Alt+N', ['control+alt+n']), 'Control+Shift+Space');
  assert.equal(Q.chooseAccelerator('windows', 'Control+V'), 'Control+Alt+N');
  assert.equal(Q.chooseAccelerator('linux', null, ['Control+Alt+N', 'Control+Shift+Space', 'Control+Alt+Q']), null);
});
test('platform capabilities are honest', () => {
  assert.ok(Q.captureCapabilities('windows').entries.includes('global-shortcut'));
  assert.equal(Q.captureCapabilities('linux', { wayland: true }).entries.includes('global-shortcut'), false);
  assert.ok(Q.captureCapabilities('linux', { wayland: true }).entries.includes('cli-command'));
  const a = Q.captureCapabilities('android'); assert.equal(a.entries.includes('overlay-bubble'), false); assert.ok(a.needsPermission.includes('SYSTEM_ALERT_WINDOW')); assert.equal(a.nativeModule, true);
  assert.ok(Q.captureCapabilities('android', { overlayPermission: true }).entries.includes('overlay-bubble'));
  assert.equal(Q.captureCapabilities('ios').entries.includes('overlay-bubble'), false);
});
test('bubble snapping and window placement stay on screen', () => {
  const s = { w: 400, h: 800 };
  assert.deepEqual(Q.snapBubble({ x: 100, y: 300 }, s), { x: 8, y: 300 });
  assert.deepEqual(Q.snapBubble({ x: 300, y: -50 }, s, { top: 40 }), { x: 340, y: 48 });
  assert.equal(Q.snapBubble({ x: 0, y: 9999 }, s, { bottom: 30 }).y, 800 - 30 - 52 - 8);
  const w = Q.placeWindow({ x: 390, y: 20 }, s, { w: 440, h: 380 }); assert.ok(w.x >= 0 && w.y >= 0);
  const w2 = Q.placeWindow({ x: 200, y: 700 }, { w: 1920, h: 1080 }); assert.ok(w2.x + 440 <= 1920 && w2.y + 380 <= 1080);
});
