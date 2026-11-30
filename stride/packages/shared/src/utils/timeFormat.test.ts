// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { formatTimeOfDay, formatTimeDate, parseTimeOfDay, normalizeTimeFormat } from './timeFormat';

test('12h and 24h formatting, both languages', () => {
  assert.equal(formatTimeOfDay(0, '12h'), '12:00 AM');
  assert.equal(formatTimeOfDay(13 * 60 + 5, '12h'), '1:05 PM');
  assert.equal(formatTimeOfDay(13 * 60 + 5, '12h', 'ar'), '1:05 م');
  assert.equal(formatTimeOfDay(13 * 60 + 5, '24h'), '13:05');
  assert.equal(formatTimeOfDay(-5, '24h'), '00:00');
  assert.equal(formatTimeDate(new Date(2026, 0, 1, 23, 59), '12h'), '11:59 PM');
});
test('parse round trip and rejection', () => {
  assert.equal(parseTimeOfDay('9:05 PM'), 21 * 60 + 5);
  assert.equal(parseTimeOfDay('21:05'), 21 * 60 + 5);
  assert.equal(parseTimeOfDay('9:05 م'), 21 * 60 + 5);
  assert.equal(parseTimeOfDay('12:00 AM'), 0);
  assert.equal(parseTimeOfDay('25:00'), null);
  assert.equal(parseTimeOfDay('13:00 PM'), null);
  assert.equal(parseTimeOfDay('junk'), null);
  assert.equal(normalizeTimeFormat('x'), '24h');
});
