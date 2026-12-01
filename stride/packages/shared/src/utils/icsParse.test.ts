// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseIcs, unfoldIcs } from './icsParse';
import { buildIcs } from './ics';

test('unfold and parse a small feed', () => {
  const ics = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:u1', 'SUMMARY:Long meet', ' ing title', 'DTSTART:20261201T090000Z', 'DTEND:20261201T100000Z', 'END:VEVENT', 'BEGIN:VEVENT', 'UID:u2', 'SUMMARY:Holiday', 'DTSTART;VALUE=DATE:20261225', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const ev = parseIcs(ics);
  assert.equal(ev.length, 2);
  assert.equal(ev[0].uid, 'u1'); assert.equal(ev[0].allDay, false);
  assert.equal(ev[0].summary, 'Long meeting title');
  assert.equal(ev[0].end! - ev[0].start, 3600000);
  assert.equal(ev[1].uid, 'u2'); assert.equal(ev[1].allDay, true);
  assert.equal(ev[1].end! - ev[1].start, 86400000);
});
test('round trip with the export builder', () => {
  const ics = buildIcs([{ id: 't1', title: 'Write report', dueDate: '2026-12-01', dueTime: '09:00', status: 'open' } as any], { now: 0, calendarName: 'x' });
  const ev = parseIcs(ics);
  assert.equal(ev.length, 1);
  assert.equal(ev[0].summary, 'Write report');
});
