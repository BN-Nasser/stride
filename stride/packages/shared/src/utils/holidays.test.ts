// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { holidaysOn, holidayLabel } from './holidays';

test('fixed Egyptian dates', () => {
  const h = holidaysOn(new Date(2026, 0, 7));
  assert.equal(h.length, 1); assert.equal(h[0].id, 'coptic-christmas'); assert.equal(h[0].expected, false);
  assert.equal(holidaysOn(new Date(2026, 9, 6))[0].id, 'armed-forces-day');
});
test('islamic occasions follow the calculated hijri date; ramadan 1448 starts 2027-02-08 (umalqura)', () => {
  const h = holidaysOn(new Date(Date.UTC(2027, 1, 8)));
  assert.ok(h.some((x) => x.id === 'ramadan-start' && x.expected));
});
test('adjustment shifts islamic occasion detection by a day', () => {
  const before = holidaysOn(new Date(Date.UTC(2027, 1, 7)), 1);
  assert.ok(before.some((x) => x.id === 'ramadan-start'));
});
test('labels carry the expected caveat', () => {
  const h = holidaysOn(new Date(Date.UTC(2027, 1, 8))).find((x) => x.id === 'ramadan-start')!;
  assert.equal(holidayLabel(h, 'en'), 'Ramadan begins (expected)');
  assert.ok(holidayLabel(h, 'ar').includes('متوقع'));
});
