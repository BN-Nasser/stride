// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { hijriDate, normalizeHijriAdjust, hijriNote } from './hijri';

test('known date (umalqura): 2026-11-29 = 19 Jumada al-Akhirah 1448', () => {
  const h = hijriDate(new Date(Date.UTC(2026, 10, 29)), 0, 'en')!;
  assert.equal(h.day, 19); assert.equal(h.month, 6); assert.equal(h.year, 1448);
});
test('adjustment shifts by days and is normalized', () => {
  const base = hijriDate(new Date(Date.UTC(2026, 10, 29)), 0, 'en')!;
  const plus = hijriDate(new Date(Date.UTC(2026, 10, 29)), 1, 'en')!;
  const minus = hijriDate(new Date(Date.UTC(2026, 10, 29)), -1, 'en')!;
  assert.equal(plus.day, base.day + 1);
  assert.equal(minus.day, base.day - 1);
  assert.equal(normalizeHijriAdjust(5), 0);
  assert.equal(normalizeHijriAdjust(1), 1);
});
test('arabic label carries هـ and is marked calculated', () => {
  const h = hijriDate(new Date(Date.UTC(2026, 10, 29)), 0, 'ar')!;
  assert.ok(h.label.includes('هـ'));
  assert.equal(h.calculated, true);
  assert.equal(hijriNote('ar'), 'تاريخ محسوب');
});
