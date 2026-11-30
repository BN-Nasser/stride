// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as Q from './quickCapture';
const folders = [{ id: 'notes_root', name: 'All Notes' }, { id: 'f1', name: 'School', parentId: 'notes_root' }, { id: 'f2', name: 'Physics', parentId: 'f1' }];
const courses = [{ id: 'c1', name: 'Calculus', sessions: [{ name: 'Week 1', subs: [] }, { name: 'Week 2', subs: [] }] }, { id: 'c2', name: 'Biology', sessions: [] }];
const notes = [{ id: 'n1', title: 'Lecture', folderId: 'f2', updatedAt: 5 }, { id: 'n2', title: 'Ideas', updatedAt: 9 }];
const base = { folders, courses, notes, now: 1000 };
const draft = (html, target, id = 'd1') => Q.setDraftTarget(Q.setDraftHtml(Q.newDraft(1, null, id), html, 2), target || Q.DEFAULT_TARGET, 3);

test('draft state, text to html, persistence', () => {
  assert.equal(Q.textToHtml('a <b>\n\nc'), '<p>a &lt;b&gt;</p><p><br></p><p>c</p>');
  assert.equal(Q.isDraftEmpty(Q.newDraft(1)), true);
  assert.equal(Q.isDraftEmpty(draft('<p><br></p>')), true);
  const d = draft('<p>hello</p>', { kind: 'note-new', folderId: 'f1' });
  assert.deepEqual(Q.parseDraft(Q.serializeDraft(d), 9), d); assert.equal(d.id, 'd1');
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
test('routing: note, append, course item by session index, course notes, new course', () => {
  let p = Q.planSave(draft('<p>Remember this</p><p>more</p>', { kind: 'note-new', folderId: 'f2' }), base);
  assert.equal(p.ok, true); assert.deepEqual([p.ops[0].op, p.ops[0].id, p.ops[0].title, p.ops[0].folderId, p.fallback], ['createNote', 'cap_d1', 'Remember this', 'f2', null]);
  p = Q.planSave(draft('<p>x</p>', { kind: 'note-append', noteId: 'n1' }), base); assert.equal(p.ops[0].op, 'appendToNote');
  assert.equal(Q.applyAppendToNote('<p>a</p>', { html: '<p>b</p>' }), '<p>a</p><p><br></p><p>b</p>');
  p = Q.planSave(draft('<p>Read ch 3</p>', { kind: 'course-item', courseId: 'c1', sessionIndex: 1 }), base);
  assert.deepEqual(p.ops, [{ op: 'addCourseSubtask', courseId: 'c1', sessionIndex: 1, title: 'Read ch 3', createSession: false }]);
  p = Q.planSave(draft('<p>Read ch 3</p><p>pages 10-20</p>', { kind: 'course-item', courseId: 'c1', sessionIndex: 0 }), { ...base, folders: [...folders, { id: 'fc', name: 'calculus' }] });
  assert.equal(p.ops.length, 2); assert.equal(p.ops[1].title, 'Calculus - Read ch 3'); assert.equal(p.ops[1].folderId, 'fc'); assert.equal(p.ops[1].id, 'cap_d1_n'); assert.equal(p.ops[1].body, 'pages 10-20');
  assert.equal(Q.planSave(draft('<p>a</p><p>b</p>', { kind: 'course-item', courseId: 'c1', sessionIndex: 0 }), base).ops[1].folderId, 'notes_root');
  assert.equal(Q.planSave(draft('<p>t</p>', { kind: 'course-item', courseId: 'c1', sessionIndex: 99 }), base).ops[0].sessionIndex, 0);
  assert.equal(Q.planSave(draft('<p>t</p>', { kind: 'course-item', courseId: 'c2', sessionIndex: 3 }), base).ops[0].createSession, true);
  assert.equal(Q.planSave(draft('<p>t</p>', { kind: 'course-item', courseId: 'c1', sessionIndex: -4 }), base).ops[0].sessionIndex, 0);
  p = Q.planSave(draft('<p>t</p>', { kind: 'course-notes', courseId: 'c2' }), base);
  assert.deepEqual([p.ops[0].op, p.ops[0].title, p.ops[0].id], ['createNote', 'Biology notes', 'course_notes_c2']);
  const withNote = [...notes, { id: 'course_notes_c2', title: 'Biology notes' }];
  p = Q.planSave(draft('<p>t2</p>', { kind: 'course-notes', courseId: 'c2' }), { ...base, notes: withNote });
  assert.deepEqual([p.ops[0].op, p.ops[0].noteId], ['appendToNote', 'course_notes_c2']);
  p = Q.planSave(draft('<p>Chemistry</p><p>intro text</p>', { kind: 'course-new' }), base);
  assert.deepEqual(p.ops[0], { op: 'createCourse', id: 'cap_d1', name: 'Chemistry', sessions: [{ name: 'First Section', subs: [] }], createdAt: 1000 });
  assert.equal(p.ops[1].title, 'Chemistry notes');
  assert.equal(Q.planSave(draft('<p>' + 'x'.repeat(300) + '</p>', { kind: 'course-item', courseId: 'c1' }), base).ops[0].title.length, 120);
});
test('idempotent replay: ids derive from capture id, ledger blocks repeats', () => {
  const d = draft('<p>Item</p><p>extra</p>', { kind: 'course-item', courseId: 'c1', sessionIndex: 0 }, 'r1');
  const p1 = Q.planSave(d, base); assert.equal(p1.replayed, false); assert.equal(p1.ops.length, 2);
  // second run: the note exists, the ledger has the id
  const ledger = Q.recordApplied([], 'r1');
  const p2 = Q.planSave(d, { ...base, notes: [...notes, { id: 'cap_r1_n', title: 'Calculus - Item' }], applied: ledger });
  assert.deepEqual([p2.replayed, p2.ops.length], [true, 0]);
  // crash after the note was written but before the ledger: the note op is skipped, the subtask op is repeated by design (ledger is the guard)
  const p3 = Q.planSave(d, { ...base, notes: [...notes, { id: 'cap_r1_n', title: 'x' }] });
  assert.deepEqual(p3.ops.map((o) => o.op), ['addCourseSubtask']);
  const n1 = Q.planSave(draft('<p>a</p>', { kind: 'note-new', folderId: 'f1' }, 'r2'), base);
  assert.equal(Q.planSave(draft('<p>a</p>', { kind: 'note-new', folderId: 'f1' }, 'r2'), { ...base, notes: [...notes, { id: n1.ops[0].id, title: 'a' }] }).replayed, true);
  const c1 = Q.planSave(draft('<p>Course</p>', { kind: 'course-new' }, 'r3'), base);
  assert.equal(Q.planSave(draft('<p>Course</p>', { kind: 'course-new' }, 'r3'), { ...base, courses: [...courses, { id: 'cap_r3', name: 'Course', sessions: [] }] }).ops.length, 0);
  assert.equal(c1.ops.length, 1);
  const big = Array.from({ length: 60 }, (_, i) => 'id' + i).reduce((l, i) => Q.recordApplied(l, i), []); assert.equal(big.length, 50); assert.equal(big[0], 'id59');
});
test('never loses a capture: missing targets fall back to inbox; empty is rejected', () => {
  for (const t of [{ kind: 'note-new', folderId: 'zzz' }, { kind: 'note-append', noteId: 'zzz' }, { kind: 'course-item', courseId: 'zzz', sessionIndex: 0 }, { kind: 'course-notes', courseId: 'zzz' }]) {
    const p = Q.planSave(draft('<p>keep me</p>', t), base); assert.equal(p.ok, true); assert.equal(p.fallback, 'inbox'); assert.equal(p.ops[0].folderId, 'notes_root'); assert.equal(p.ops[0].op, 'createNote');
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
