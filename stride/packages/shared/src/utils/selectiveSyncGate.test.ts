// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './selectiveSync';
import * as G from './selectiveSyncGate';
const F = [{ id: 'notes_root', parentId: null }, { id: 'p', parentId: 'notes_root' }, { id: 'c', parentId: 'p' }, { id: 'o', parentId: 'notes_root' }];
test('extras frozen while rules active', () => {
  assert.equal(G.extrasFrozen(S.DEFAULT_SYNC_RULES), false);
  const r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p');
  assert.equal(G.extrasFrozen(r), true);
  assert.deepEqual(G.extrasForPush({ a: 1 }, { a: 9 }, r), { a: 9 });
  assert.deepEqual(G.extrasForPush({ a: 1 }, { a: 9 }, S.DEFAULT_SYNC_RULES), { a: 1 });
  assert.deepEqual(G.extrasForPull({ a: 1 }, { a: 9 }, r), { a: 1 });
  assert.equal(G.skipExtrasPush({ a: 9 }, r), true);
  assert.equal(G.skipExtrasPush(null, r), false);
  assert.equal(G.extrasFrozen(S.setSyncAll(r, true)), false);
});
test('tasks inherit exclusion from ancestors', () => {
  const r = S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p');
  assert.equal(G.taskIncluded({ id: 't', folderId: 'c' }, r, F), false);
  assert.equal(G.taskIncluded({ id: 't', folderId: 'o' }, r, F), true);
  assert.equal(G.taskIncluded({ id: 't' }, r, F), true);
  const push = G.mergeTasksForPush([{ id: 'a', folderId: 'c', v: 'L' }, { id: 'b', folderId: 'o' }], [{ id: 'a', folderId: 'c', v: 'R' }, { id: 'z', folderId: 'p' }], r, F);
  assert.deepEqual(push.map((x) => x.id).sort(), ['a', 'b', 'z']); assert.equal(push.find((x) => x.id === 'a').v, 'R');
  const pull = G.mergeTasksForPull([{ id: 'a', folderId: 'c' }], [{ id: 'b', folderId: 'o' }], r, F);
  assert.deepEqual(pull.map((x) => x.id).sort(), ['a', 'b']);
});
test('courseDefs push/pull', () => {
  const r = S.toggleCourse(S.DEFAULT_SYNC_RULES, 'c1');
  const push = G.mergeCourseDefsForPush([{ id: 'c1', n: 'L' }, { id: 'c2' }], [{ id: 'c1', n: 'R' }, { id: 'c3' }], r);
  assert.deepEqual(push.map((x) => x.id).sort(), ['c1', 'c2']); assert.equal(push.find((x) => x.id === 'c1').n, 'R');
  const pull = G.mergeCourseDefsForPull([{ id: 'c1', n: 'L' }], [{ id: 'c2' }, { id: 'c1', n: 'R' }], r);
  assert.equal(pull.find((x) => x.id === 'c1').n, 'L'); assert.equal(pull.length, 2);
});
test('guard errors never throw', () => {
  const g = G.guarded(() => { throw new Error('boom'); });
  assert.equal(g.ok, false); assert.equal(g.error, 'boom');
  assert.deepEqual(G.guardedOr(() => { throw 1; }, ['remote']), ['remote']);
  assert.equal(G.guarded(() => 5).value, 5);
  const bad = G.guarded(() => G.mergeTasksForPush(null, [], S.toggleFolder(S.DEFAULT_SYNC_RULES, 'p'), F));
  assert.equal(bad.ok, false);
});
