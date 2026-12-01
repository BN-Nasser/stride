// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseQuickAdd } from './quickAdd';

const NOW = '2026-12-01'; // a Tuesday

test('Arabic tomorrow with tanween (غدًا) parses whole, clean title', () => {
  const r = parseQuickAdd('تقرير غدًا 5م', { now: NOW });
  assert.equal(r.title, 'تقرير');
  assert.equal(r.dueDate, '2026-12-02');
  assert.equal(r.dueTime, '17:00');
  const date = r.matches.find((m) => m.kind === 'date');
  assert.equal(date?.text, 'غدًا');
});

test('Arabic tomorrow without tanween (غدا) parses as before', () => {
  const r = parseQuickAdd('تقرير غدا 5م', { now: NOW });
  assert.equal(r.title, 'تقرير');
  assert.equal(r.dueDate, '2026-12-02');
  assert.equal(r.dueTime, '17:00');
});

test('tanween alef form (غداً) parses whole, no dangling mark', () => {
  const r = parseQuickAdd('تقرير غداً', { now: NOW });
  assert.equal(r.title, 'تقرير');
  assert.equal(r.dueDate, '2026-12-02');
});

test('day after tomorrow with tanween (بعد غدًا) still parses', () => {
  const r = parseQuickAdd('مكالمة بعد غدًا', { now: NOW });
  assert.equal(r.title, 'مكالمة');
  assert.equal(r.dueDate, '2026-12-03');
});

test('English regression: tomorrow / plain title unchanged', () => {
  const r = parseQuickAdd('report tomorrow 5pm !high #work', { now: NOW });
  assert.equal(r.title, 'report');
  assert.equal(r.dueDate, '2026-12-02');
  assert.equal(r.dueTime, '17:00');
  assert.equal(r.priority, 'high');
  assert.deepEqual(r.tags, ['work']);
  const plain = parseQuickAdd('buy milk', { now: NOW });
  assert.equal(plain.title, 'buy milk');
  assert.equal(plain.matches.length, 0);
});
