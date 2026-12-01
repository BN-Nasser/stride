// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { groupTasks, sortTasks } from './taskGroupSort';
import { buildDeletionPlan, confirmMatches } from './accountDeletion';
import { buildTaskSummary } from './noteSummary';

test('group and sort extras', () => {
  const t = [
    { id: '1', title: 'b', assigneeId: 'u1', createdAt: 1, modifiedAt: 9, priority: 'low' },
    { id: '2', title: 'a', assigneeId: 'u2', createdAt: 5, modifiedAt: 2, priority: 'high' },
  ];
  assert.deepEqual(groupTasks(t, 'assignee').map((g) => g.key), ['u1', 'u2']);
  assert.equal(sortTasks(t, 'created')[0].id, '2');
  assert.equal(sortTasks(t, 'modified')[0].id, '1');
});
test('deletion plan and confirm', () => {
  const p = buildDeletionPlan(true);
  assert.equal(p.steps.filter((s) => s.destructive).length, 2);
  assert.ok(confirmMatches('DELETE', p));
  assert.ok(confirmMatches('احذف', p));
  assert.ok(!confirmMatches('delete', p));
  assert.equal(buildDeletionPlan(false).steps.length, 3);
});
test('task summary rendering', () => {
  const lines = buildTaskSummary(
    [{ id: '1', title: 'A', dueDate: '2026-12-01', status: 'done', tags: [] }, { id: '2', title: 'B', dueDate: '2026-12-05', status: 'open', tags: [] }],
    { from: '2026-12-02', lang: 'ar' }, '2026-11-30');
  assert.deepEqual(lines, ['- [ ] B (2026-12-05)']);
  assert.deepEqual(buildTaskSummary([], {}, '2026-11-30'), ['No tasks in this range']);
});
