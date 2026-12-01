// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { applyBatchEdit, applyInverse, duplicateTask } from './taskOps';
import { colorForTask, normalizeColorRules, filterByLists } from './calendarColors';

test('batch edit with one inverse', () => {
  const tasks = [{ id: '1', tags: ['a'], priority: 'low' }, { id: '2', tags: [] }];
  const { tasks: out, inverse } = applyBatchEdit(tasks, ['1'], { priority: 'high', addTags: ['x'], markDone: true }, 5);
  assert.equal(out[0].priority, 'high'); assert.deepEqual(out[0].tags, ['a', 'x']); assert.equal(out[0].status, 'done');
  assert.equal(out[1].priority, undefined);
  const back = applyInverse(out, inverse);
  assert.equal(back[0].priority, 'low'); assert.deepEqual(back[0].tags, ['a']);
});
test('duplicate resets state with fresh ids', () => {
  let n = 0;
  const d = duplicateTask({ id: '1', title: 'T', status: 'done', completedAt: 3, subtasks: [{ id: 's1', title: 'sub', done: true }] }, () => `n${++n}`);
  assert.equal(d.id, 'n1'); assert.equal(d.status, 'open'); assert.equal(d.completedAt, null);
  assert.deepEqual(d.subtasks, [{ id: 'n2', title: 'sub', done: false }]);
});
test('calendar colors and list filter', () => {
  const rules = normalizeColorRules([{ kind: 'list', key: 'l1', color: '#ff0000' }, { kind: 'priority', key: 'high', color: '#00ff00' }, { kind: 'tag', key: 'x', color: 'bad' }]);
  assert.equal(rules.length, 2);
  assert.equal(colorForTask({ listId: 'l1', priority: 'high' }, rules, '#fff'), '#ff0000');
  assert.equal(colorForTask({ listId: 'l2', priority: 'high' }, rules, '#fff'), '#00ff00');
  assert.equal(filterByLists([{ listId: 'l1' }, { listId: 'l2' }], ['l1']).length, 1);
});
