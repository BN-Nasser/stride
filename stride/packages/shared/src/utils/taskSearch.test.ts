// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { searchTasks, queryToFilterGroup } from './taskSearch';

const tasks = [
  { id: '1', title: 'Buy milk', tags: ['home'], listId: 'l1' },
  { id: '2', title: 'Report', note: 'quarterly milk sales', tags: [], listId: 'l2' },
];
test('search matches title, note, tag and list name', () => {
  assert.equal(searchTasks(tasks, 'milk', { today: '2026-11-30' }).length, 2);
  assert.equal(searchTasks(tasks, 'home', { today: '2026-11-30' }).length, 1);
  const byList = searchTasks(tasks, 'groceries', { lists: [{ id: 'l1', name: 'Groceries' }], today: '2026-11-30' });
  assert.deepEqual(byList.map((t) => t.id), ['1']);
  assert.equal(searchTasks(tasks, '', { today: '2026-11-30' }).length, 2);
});
test('query to filter group', () => {
  const g = queryToFilterGroup('#home high');
  assert.deepEqual(g.rules, [{ field: 'tag', op: 'is', value: 'home' }, { field: 'priority', op: 'is', value: 'high' }]);
});
