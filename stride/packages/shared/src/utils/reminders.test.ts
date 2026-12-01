// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REMINDER_AT_END,
  REMINDER_CODE_OFFSETS_MS,
  CONSTANT_NAG_INTERVAL_MS,
  CONSTANT_NAG_LEAD_MS,
  REMINDER_SNOOZE_MAX,
  DEFAULT_REMINDER_QUIET_HOURS,
  reminderTaskIsOpen,
  reminderDueMomentMs,
  reminderCodesForTask,
  reminderWindowMs,
  dueReminderCodesNow,
  reminderAlertKey,
  constantNagBucketNow,
  normalizeReminderQuietHours,
  isReminderQuietMinute,
  reminderMinutesOfDay,
  normalizeReminderSnoozeMap,
  reminderSnoozeActive,
  withReminderSnooze,
  reminderSnoozeUntilFor,
} from './reminders';

const TASK = { id: 't1', title: 'Report', dueDate: '2026-12-01', dueTime: '17:00', reminder: 'none', reminderList: [], status: 'open' };
// Local-time anchors (constructed from components so they are timezone independent).
const DUE = new Date(2026, 11, 1, 17, 0, 0).getTime(); // 2026-12-01 17:00 local

test('reminderCodesForTask merges reminderList + reminder, dedupes, drops none and unknown codes', () => {
  assert.deepEqual(
    reminderCodesForTask({ ...TASK, reminder: '15m', reminderList: ['15m', '60m', 'none', 'bogus', REMINDER_AT_END] }),
    ['15m', '60m', REMINDER_AT_END]
  );
  assert.deepEqual(reminderCodesForTask({ ...TASK, reminder: 'none', reminderList: null }), []);
  assert.deepEqual(reminderCodesForTask({ ...TASK, reminder: 'beforeDay' }), ['beforeDay']);
});

test('reminderDueMomentMs: with time, without time (23:59), invalid inputs', () => {
  assert.equal(reminderDueMomentMs(TASK), DUE);
  assert.equal(reminderDueMomentMs({ ...TASK, dueTime: '' }), new Date(2026, 11, 1, 23, 59, 0).getTime());
  assert.equal(reminderDueMomentMs({ ...TASK, dueTime: '25:99' }), new Date(2026, 11, 1, 23, 59, 0).getTime());
  assert.equal(reminderDueMomentMs({ ...TASK, dueDate: 'not-a-date' }), null);
  assert.equal(reminderDueMomentMs({ ...TASK, dueDate: null }), null);
});

test('reminderWindowMs: offsets end at the due moment; at_end is open-ended', () => {
  assert.deepEqual(reminderWindowMs(TASK, '15m'), { start: DUE - 15 * 60000, end: DUE });
  assert.deepEqual(reminderWindowMs(TASK, '1d'), { start: DUE - 24 * 60 * 60000, end: DUE });
  const w = reminderWindowMs(TASK, REMINDER_AT_END);
  assert.equal(w.start, DUE);
  assert.equal(w.end, Number.POSITIVE_INFINITY);
  assert.equal(reminderWindowMs(TASK, 'bogus'), null);
});

test('dueReminderCodesNow fires only inside the window and only for open tasks', () => {
  const t = { ...TASK, reminderList: ['15m', '1d'], reminder: 'none' };
  assert.deepEqual(dueReminderCodesNow(t, DUE - 20 * 60000), ['1d']);
  assert.deepEqual(dueReminderCodesNow(t, DUE - 10 * 60000), ['15m', '1d']);
  assert.deepEqual(dueReminderCodesNow(t, DUE + 60000), []);
  assert.deepEqual(dueReminderCodesNow({ ...t, done: true, status: undefined }, DUE - 10 * 60000), []);
  assert.deepEqual(dueReminderCodesNow({ ...t, status: 'done' }, DUE - 10 * 60000), []);
});

test('at_end fires at and after the due moment, never before', () => {
  const t = { ...TASK, reminder: REMINDER_AT_END };
  assert.deepEqual(dueReminderCodesNow(t, DUE - 1), []);
  assert.deepEqual(dueReminderCodesNow(t, DUE), [REMINDER_AT_END]);
  assert.deepEqual(dueReminderCodesNow(t, DUE + 3 * 86400000), [REMINDER_AT_END]);
});

test('reminderAlertKey keeps the existing task_date_time_code shape', () => {
  assert.equal(reminderAlertKey(TASK, '15m'), 't1_2026-12-01_17:00_15m');
  assert.equal(reminderAlertKey({ ...TASK, dueTime: '' }, REMINDER_AT_END), 't1_2026-12-01__at_end');
});

test('constant nag: lead window, while-open after due, stops when done', () => {
  const t = { ...TASK, constantReminder: true };
  const quietOff = { enabled: false, startMin: 0, endMin: 0 };
  assert.equal(constantNagBucketNow(t, DUE - CONSTANT_NAG_LEAD_MS - 60000, quietOff), null);
  const b1 = constantNagBucketNow(t, DUE - 60000, quietOff);
  assert.equal(b1, Math.floor((DUE - 60000) / CONSTANT_NAG_INTERVAL_MS));
  const b2 = constantNagBucketNow(t, DUE + 2 * 86400000, quietOff);
  assert.equal(b2, Math.floor((DUE + 2 * 86400000) / CONSTANT_NAG_INTERVAL_MS));
  assert.equal(constantNagBucketNow({ ...t, status: 'done' }, DUE - 60000, quietOff), null);
  assert.equal(constantNagBucketNow({ ...t, constantReminder: false }, DUE - 60000, quietOff), null);
});

test('constant nag honors quiet hours (default 22:00 to 08:00), no catch-up', () => {
  const t = { ...TASK, constantReminder: true };
  const lateEvening = new Date(2026, 11, 1, 23, 30, 0).getTime();
  const morning = new Date(2026, 11, 2, 9, 0, 0).getTime();
  assert.equal(constantNagBucketNow(t, lateEvening, DEFAULT_REMINDER_QUIET_HOURS), null);
  assert.notEqual(constantNagBucketNow(t, morning, DEFAULT_REMINDER_QUIET_HOURS), null);
  assert.notEqual(constantNagBucketNow(t, lateEvening, { enabled: false, startMin: 1320, endMin: 480 }), null);
  assert.equal(constantNagBucketNow(t, lateEvening, null), constantNagBucketNow(t, lateEvening, undefined));
});

test('quiet hours: normalize garbage to defaults, overnight wrap, equal start and end means never quiet', () => {
  assert.deepEqual(normalizeReminderQuietHours('junk'), DEFAULT_REMINDER_QUIET_HOURS);
  assert.deepEqual(normalizeReminderQuietHours({ enabled: false, startMin: 9999, endMin: -5 }), { enabled: false, startMin: 1439, endMin: 0 });
  const q = { enabled: true, startMin: 22 * 60, endMin: 8 * 60 };
  assert.equal(isReminderQuietMinute(23 * 60, q), true);
  assert.equal(isReminderQuietMinute(3 * 60, q), true);
  assert.equal(isReminderQuietMinute(12 * 60, q), false);
  assert.equal(isReminderQuietMinute(8 * 60, q), false);
  assert.equal(isReminderQuietMinute(23 * 60, { enabled: true, startMin: 100, endMin: 100 }), false);
  assert.equal(reminderMinutesOfDay(new Date(2026, 11, 1, 23, 30).getTime()), 23 * 60 + 30);
});

test('snooze map: normalize drops junk, active check, set prunes expired and caps', () => {
  assert.deepEqual(normalizeReminderSnoozeMap(['x']), {});
  assert.deepEqual(normalizeReminderSnoozeMap({ a: 100, b: 'x', c: -1, d: NaN }), { a: 100 });
  const now = 1_000_000;
  assert.equal(reminderSnoozeActive({ k: now + 1 }, 'k', now), true);
  assert.equal(reminderSnoozeActive({ k: now - 1 }, 'k', now), false);
  assert.equal(reminderSnoozeActive({}, 'k', now), false);
  let m = withReminderSnooze({ old: now - 5, keep: now + 9999 }, 'new', now + 5000, now);
  assert.deepEqual(m, { keep: now + 9999, new: now + 5000 });
  let big = {};
  for (let i = 0; i < REMINDER_SNOOZE_MAX + 10; i++) big['k' + i] = now + i;
  big = withReminderSnooze(big, 'extra', now + 99999, now - 1);
  assert.equal(Object.keys(big).length, REMINDER_SNOOZE_MAX);
  assert.equal(big.extra, now + 99999);
  assert.equal(big.k0, undefined); // oldest pruned
});

test('snooze targets: 10m, 1h, tomorrow 09:00 local', () => {
  const now = new Date(2026, 11, 1, 17, 0, 0).getTime();
  assert.equal(reminderSnoozeUntilFor('10m', now), now + 10 * 60000);
  assert.equal(reminderSnoozeUntilFor('1h', now), now + 60 * 60000);
  assert.equal(reminderSnoozeUntilFor('tomorrow9', now), new Date(2026, 11, 2, 9, 0, 0).getTime());
});

test('offset table matches the legacy engine values', () => {
  assert.equal(REMINDER_CODE_OFFSETS_MS.at_time, 0);
  assert.equal(REMINDER_CODE_OFFSETS_MS['15m'], 15 * 60000);
  assert.equal(REMINDER_CODE_OFFSETS_MS.before60, 60 * 60000);
  assert.equal(REMINDER_CODE_OFFSETS_MS['1d'], 24 * 60 * 60000);
});
