// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, importCsvTasks, importJsonTasks } from './importParsers';

test('csv parse with quotes', () => {
  assert.deepEqual(parseCsv('a,"b,c","d""e"\n1,2,3'), [['a', 'b,c', 'd"e'], ['1', '2', '3']]);
});
test('header-based csv import', () => {
  const csv = 'Title,Due Date,Priority,Tags,Status\nBuy milk,2026-12-01,high,"home,kids",open\nDone thing,,low,,completed\n,2026-01-01,,,';
  const t = importCsvTasks(csv);
  assert.equal(t.length, 2);
  assert.deepEqual(t[0], { title: 'Buy milk', dueDate: '2026-12-01', priority: 'high', tags: ['home', 'kids'], status: 'open' });
  assert.equal(t[1].status, 'done');
});
test('json import variants', () => {
  const t = importJsonTasks(JSON.stringify({ tasks: [{ name: 'A', completed: true, labels: ['#x'] }, { content: 'B', due: '2026-01-02T10:00' }] }));
  assert.equal(t.length, 2);
  assert.equal(t[0].status, 'done'); assert.deepEqual(t[0].tags, ['x']);
  assert.equal(t[1].dueDate, '2026-01-02');
  assert.deepEqual(importJsonTasks('not json'), []);
});
