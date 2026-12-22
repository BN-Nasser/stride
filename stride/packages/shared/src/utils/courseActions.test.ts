// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as A from './courseActions';
let n = 0; const env = () => ({ newId: () => 'i' + ++n, todayKey: '2026-11-30', now: 5 });
const sub = (id, title, done = false, subtasks = []) => ({ id, title, done, subtasks });
const mk = () => ({
  courseDefs: [
    { id: 'a', name: 'Algebra', folderId: 'f1', color: '#112233', sessions: [{ name: 'S1', subtasks: [sub('t1', 'one', true), sub('t2', 'two', true)] }, { name: 'S2', subtasks: [sub('t3', 'three')] }, { name: 'S3', subtasks: [sub('t4', 'four', true)] }] },
    { id: 'b', name: 'Bio', sessions: [{ name: 'B1', subtasks: [sub('b1', 'x')] }] },
    { id: 'c', name: 'Chem', locked: true, sessions: [{ name: 'C1', subtasks: [] }] },
  ],
  progress: { a: [0, 2], b: [], c: [] }, subProg: { a_0: 2, a_1: 0, a_2: 1, zzz: 9 },
});
const get = (r) => { assert.equal(r.ok, true, JSON.stringify(r)); return r.state; };
test('patchCourse validates existing fields only, locked refuses', () => {
  const s = get(A.patchCourse(mk(), 'a', { name: ' Algebra 2 ', color: '#aabbcc', iconKey: 'star', priority: 'high', tags: ['x'] }));
  const c = s.courseDefs[0]; assert.deepEqual([c.name, c.nameEn, c.color, c.iconKey, c.priority, c.tags], ['Algebra 2', 'Algebra 2', '#aabbcc', 'star', undefined, undefined]);
  assert.equal(A.patchCourse(mk(), 'a', { color: 'red' }).error, 'invalid'); assert.equal(A.patchCourse(mk(), 'a', { name: ' ' }).error, 'invalid');
  assert.equal(A.patchCourse(mk(), 'c', { name: 'x' }).error, 'locked'); assert.equal(A.patchCourse(mk(), 'zz', {}).error, 'not-found');
  const u = get(A.setCourseLocked(mk(), 'c', false)); assert.equal(get(A.patchCourse(u, 'c', { name: 'Chem 2' })).courseDefs[2].name, 'Chem 2');
  assert.equal(A.patchSubtask(mk(), 'c', 0, 'q', {}).error, 'locked');
  const p = get(A.patchSubtask(mk(), 'a', 1, 't3', { priority: 'high', dueDate: '2026-12-01', note: 'n' })); assert.equal(p.courseDefs[0].sessions[1].subtasks[0].priority, 'high');
  assert.equal(A.patchSubtask(mk(), 'a', 1, 't3', { title: '  ' }).error, 'invalid'); assert.equal(A.patchSubtask(mk(), 'a', 1, 't3', { dueDate: '12/1' }).error, 'invalid');
});
test('reorder sessions remaps progress and subProg; courses; subtasks', () => {
  const s = get(A.reorderSessions(mk(), 'a', 0, 2)); // S1 goes to the end
  assert.deepEqual(s.courseDefs[0].sessions.map((x) => x.name), ['S2', 'S3', 'S1']);
  assert.deepEqual(s.progress.a, [1, 2]); assert.deepEqual([s.subProg.a_2, s.subProg.a_0, s.subProg.a_1, s.subProg.zzz], [2, 0, 1, 9]);
  assert.equal(A.reorderSessions(mk(), 'a', 0, 9).error, 'invalid'); assert.equal(A.reorderSessions(mk(), 'c', 0, 0).error, 'locked');
  assert.deepEqual(get(A.reorderCourses(mk(), 'c', 'a')).courseDefs.map((x) => x.id), ['c', 'a', 'b']);
  const r = get(A.reorderSubtasks({ ...mk(), courseDefs: [{ id: 'a', name: 'A', sessions: [{ name: 's', subtasks: [sub('x', '1'), sub('y', '2')] }] }] }, 'a', 0, 'x', 'y'));
  assert.deepEqual(r.courseDefs[0].sessions[0].subtasks.map((q) => q.id), ['y', 'x']);
});
test('duplicate resets everything and keeps original intact', () => {
  const src = mk(); const r = A.duplicateCourse(src, 'c', 'f9', null, env()); const s = get(r); const cp = s.courseDefs.find((x) => x.id === r.info.newCourseId);
  assert.deepEqual([cp.locked, cp.done, cp.folderId, s.progress[cp.id]], [false, false, 'f9', []]);
  const d = A.duplicateCourse(src, 'a', undefined, null, env()); const ds = get(d); const dc = ds.courseDefs.find((x) => x.id === d.info.newCourseId);
  assert.ok(dc.sessions.every((q) => q.subtasks.every((t) => t.done === false))); assert.notEqual(dc.sessions[0].subtasks[0].id, 't1');
  assert.equal(src.courseDefs[0].sessions[0].subtasks[0].done, true); assert.equal(dc.folderId, 'f1');
});
test('move session between courses keeps index state coherent', () => {
  const s = get(A.moveSessionToCourse(mk(), 'a', 0, 'b', env()));
  assert.deepEqual(s.courseDefs[0].sessions.map((x) => x.name), ['S2', 'S3']); assert.deepEqual(s.progress.a, [1]); assert.deepEqual([s.subProg.a_0, s.subProg.a_1, s.subProg.zzz], [0, 1, 9]);
  assert.deepEqual(s.courseDefs[1].sessions.map((x) => x.name), ['B1', 'S1']); assert.deepEqual(s.progress.b, [1]); // moved S1 has all leaves done
  assert.equal(A.moveSessionToCourse(mk(), 'a', 0, 'c', env()).error, 'locked'); assert.equal(A.moveSessionToCourse(mk(), 'a', 0, 'a', env()).error, 'invalid');
  const cp = get(A.copySessionToCourse(mk(), 'a', 1, 'b', env())); assert.equal(cp.courseDefs[0].sessions.length, 3); assert.notEqual(cp.courseDefs[1].sessions[1].subtasks[0].id, 't3');
  const nw = A.moveSessionToNewCourse(mk(), 'a', 2, 'f2', null, 'Extra', env()); const ns = get(nw);
  assert.equal(ns.courseDefs.at(-1).name, 'Extra'); assert.equal(ns.courseDefs.at(-1).sessions[0].name, 'S3'); assert.deepEqual(ns.progress.a, [0]); assert.equal(A.moveSessionToNewCourse(mk(), 'a', 2, undefined, null, ' ', env()).error, 'invalid');
});
test('course completion follows moves', () => {
  const st = { courseDefs: [{ id: 'a', name: 'A', done: false, sessions: [{ name: 's1', subtasks: [sub('x', 'x', true)] }, { name: 's2', subtasks: [sub('y', 'y')] }] }, { id: 'b', name: 'B', sessions: [{ name: 'b', subtasks: [] }] }], progress: { a: [0], b: [] }, subProg: {} };
  const s = get(A.moveSessionToCourse(st, 'a', 1, 'b', env())); assert.equal(s.courseDefs[0].done, true); assert.equal(s.courseDefs[0].completedOn, '2026-11-30');
});
test('move/copy task, new course, convert, export', () => {
  const m = get(A.moveTask(mk(), 'a', 1, 't3', 'b', 0, null, false, env())); assert.equal(m.courseDefs[0].sessions[1].subtasks.length, 0); assert.equal(m.courseDefs[1].sessions[0].subtasks.length, 2);
  const c = get(A.moveTask(mk(), 'a', 1, 't3', 'b', 0, 'New part', true, env())); assert.equal(c.courseDefs[0].sessions[1].subtasks.length, 1); assert.equal(c.courseDefs[1].sessions.at(-1).name, 'New part');
  assert.equal(A.moveTask(mk(), 'a', 1, 'zz', 'b', 0, null, false, env()).error, 'not-found'); assert.equal(A.moveTask(mk(), 'a', 1, 't3', 'c', 0, null, false, env()).error, 'locked');
  const nc = get(A.moveTaskToNewCourse(mk(), 'a', 1, 't3', 'f1', null, 'Solo', env())); assert.equal(nc.courseDefs.at(-1).sessions[0].subtasks[0].title, 'three');
  const cv = A.convertTaskToStandalone(mk(), 'a', 1, 't3', env()); assert.equal(cv.ok, true); assert.equal(cv.task.title, 'three'); assert.equal(cv.task.folderId, 'f1'); assert.equal(cv.state.courseDefs[0].sessions[1].subtasks.length, 0);
  assert.deepEqual(cv.state.progress.a, [0, 2]); assert.equal(!!cv.state.courseDefs[0].done, false); // an emptied session is not marked done (existing rule: needs at least one leaf)
  assert.equal(A.convertTaskToStandalone(mk(), 'c', 0, 'q', env()).error, 'locked');
  const ex = A.exportCourseAsTasks(mk(), 'a', env()); assert.equal(ex.tasks.length, 4); assert.deepEqual(ex.tasks[0].tags, ['from:Algebra', 'S1']); assert.equal(new Set(ex.tasks.map((t) => t.id)).size, 4);
});
test('reset progress', () => {
  const s = get(A.resetCourseProgress({ ...mk(), courseDefs: [{ ...mk().courseDefs[0], done: true, completedOn: 'x', completedAt: 1 }, ...mk().courseDefs.slice(1)] }, 'a'));
  assert.deepEqual([s.progress.a, s.courseDefs[0].done, s.courseDefs[0].completedOn, s.subProg], [[], false, null, { zzz: 9 }]);
  assert.ok(s.courseDefs[0].sessions.every((q) => q.subtasks.every((t) => !t.done))); assert.equal(s.courseDefs[0].sessions.length, 3);
  assert.equal(A.resetCourseProgress(mk(), 'c').error, 'locked');
});

test('copy a session or a task into a brand-new course leaves the source intact', () => {
  const s = get(A.copySessionToNewCourse(mk(), 'a', 1, 'f2', null, 'Algebra copy', env()));
  const src = s.courseDefs.find((c) => c.id === 'a');
  const made = s.courseDefs.at(-1);
  assert.equal(src.sessions.length, 3);
  assert.equal(made.name, 'Algebra copy');
  assert.equal(made.sessions[0].name, 'S2');
  assert.notEqual(made.sessions[0].subtasks[0].id, 't3');
  assert.deepEqual(s.progress[made.id], []);
  assert.equal(A.copySessionToNewCourse(mk(), 'a', 9, undefined, null, 'x', env()).error, 'not-found');
  assert.equal(A.copySessionToNewCourse(mk(), 'a', 1, undefined, null, '  ', env()).error, 'invalid');
  // copying out of a locked course is allowed: the locked course is not modified
  assert.equal(A.copySessionToNewCourse(mk(), 'c', 0, undefined, null, 'From locked', env()).ok, true);

  const t = get(A.copyTaskToNewCourse(mk(), 'a', 1, 't3', 'f1', null, 'Solo copy', env()));
  const srcT = t.courseDefs.find((c) => c.id === 'a');
  const madeT = t.courseDefs.at(-1);
  assert.equal(srcT.sessions[1].subtasks.length, 1);
  assert.equal(madeT.name, 'Solo copy');
  assert.equal(madeT.sessions[0].subtasks[0].title, 'three');
  assert.notEqual(madeT.sessions[0].subtasks[0].id, 't3');
  assert.deepEqual(t.progress[madeT.id], []);
  assert.equal(A.copyTaskToNewCourse(mk(), 'a', 1, 'nope', 'f1', null, 'x', env()).error, 'not-found');
  assert.equal(A.copyTaskToNewCourse(mk(), 'a', 1, 't3', 'f1', null, '', env()).error, 'invalid');
});
