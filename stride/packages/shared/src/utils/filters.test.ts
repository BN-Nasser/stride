// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateFilter, normalizeFilterGroup, priorityRank } from './filters';

const t = { listId: 'l1', tags: ['home'], priority: 'high', dueDate: '2026-12-01', status: 'open', reminders: [{}], subtasks: [{}] };
test('and/or evaluation across fields', () => {
  assert.equal(evaluateFilter({ combinator: 'and', rules: [{ field: 'tag', op: 'is', value: 'home' }, { field: 'priority', op: 'is', value: 'high' }] }, t, '2026-11-30'), true);
  assert.equal(evaluateFilter({ combinator: 'and', rules: [{ field: 'tag', op: 'isNot', value: 'home' }] }, t, '2026-11-30'), false);
  assert.equal(evaluateFilter({ combinator: 'or', rules: [{ field: 'tag', op: 'is', value: 'work' }, { field: 'priority', op: 'is', value: 'high' }] }, t, '2026-11-30'), true);
  assert.equal(evaluateFilter({ combinator: 'and', rules: [{ field: 'dueDate', op: 'onOrBefore', value: '2026-12-01' }] }, t, '2026-11-30'), true);
  assert.equal(evaluateFilter({ combinator: 'and', rules: [{ field: 'dueDate', op: 'before', value: '2026-12-02' }] }, t, '2026-12-02'), true); // due 12-01 is before 12-02
  assert.equal(evaluateFilter({ combinator: 'and', rules: [{ field: 'dueDate', op: 'before', value: '2026-11-30' }] }, t, '2026-11-30'), false);
  assert.equal(evaluateFilter({ combinator: 'and', rules: [] }, t, '2026-11-30'), true);
  assert.equal(evaluateFilter({ combinator: 'and', rules: [{ field: 'hasReminder', op: 'any' }] }, t, '2026-11-30'), true);
});
test('normalize drops bad rules and keeps combinator', () => {
  const g = normalizeFilterGroup({ combinator: 'or', rules: [{ field: 'tag', op: 'is', value: 'x' }, { field: 'nope' }, null] });
  assert.equal(g.combinator, 'or'); assert.equal(g.rules.length, 1);
  assert.equal(priorityRank('high'), 3); assert.equal(priorityRank(undefined), 0);
});
