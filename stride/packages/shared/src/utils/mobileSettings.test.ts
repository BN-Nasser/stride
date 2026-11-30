// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from './mobileSettings';
const d = M.normalizeMobileSettings(null);
test('defaults: Saturday week start, Friday weekend, safe fallback', () => {
  assert.equal(d.datetime.weekStart, 6); assert.deepEqual(d.datetime.weekend, [5]); assert.equal(d.datetime.timezone, null);
  assert.deepEqual(M.parseMobileSettings('{bad'), d); assert.deepEqual(M.parseMobileSettings(M.serializeMobileSettings(d)), d);
  const n = M.normalizeMobileSettings({ datetime: { weekStart: 3, timezone: 'Not/AZone', weekend: 'x' }, notifications: { quietStart: '25:00', dailyDigest: 'yes' } });
  assert.deepEqual([n.datetime.weekStart, n.datetime.timezone, n.datetime.weekend, n.notifications.quietStart, n.notifications.dailyDigest], [6, null, [5], '22:00', false]);
  assert.equal(M.isValidTimezone('Africa/Cairo'), true); assert.equal(M.isValidTime('7:00'), false);
});
test('setters ignore invalid values; weekend keeps a work day; smart list order', () => {
  assert.equal(M.setWeekStart(d, 1).datetime.weekStart, 1); assert.equal(M.setWeekStart(d, 4).datetime.weekStart, 6);
  assert.equal(M.setTimezone(d, 'Africa/Cairo').datetime.timezone, 'Africa/Cairo'); assert.equal(M.setTimezone(d, 'nope').datetime.timezone, null);
  assert.deepEqual(M.toggleWeekendDay(d, 6).datetime.weekend, [5, 6]); assert.deepEqual(M.toggleWeekendDay(M.toggleWeekendDay(d, 5), 5).datetime.weekend, [5]);
  let w = d; for (const k of [0, 1, 2, 3, 4, 6]) w = M.toggleWeekendDay(w, k); assert.equal(w.datetime.weekend.length, 6); assert.equal(M.toggleWeekendDay(w, 6).datetime.weekend.length, 6); assert.equal(M.toggleWeekendDay(w, 5).datetime.weekend.length, 5);
  assert.equal(M.setNotification(d, 'dailyDigestTime', '9:5').notifications.dailyDigestTime, '08:00'); assert.equal(M.setNotification(d, 'dailyDigestTime', '09:30').notifications.dailyDigestTime, '09:30');
  assert.deepEqual(M.moveSmartList(d, 'tomorrow', -1).smartLists.slice(0, 2).map((x) => x.id), ['tomorrow', 'today']); assert.equal(M.moveSmartList(d, 'today', -1), d);
  assert.equal(M.toggleSmartList(d, 'completed').smartLists.find((x) => x.id === 'completed').visible, true);
  assert.equal(M.normalizeSmartLists([{ id: 'bad' }, { id: 'high', visible: false }, { id: 'high' }]).length, 7);
});
test('quiet hours wrap midnight; focus end ignores quiet; master switch', () => {
  const s = M.setNotification(M.setNotification(d, 'quietHours', true), 'quietEnd', '07:00');
  const n = s.notifications; assert.equal(M.isQuietTime(n, 23 * 60), true); assert.equal(M.isQuietTime(n, 6 * 60 + 59), true); assert.equal(M.isQuietTime(n, 7 * 60), false); assert.equal(M.isQuietTime(n, 12 * 60), false);
  const day = M.setNotification(M.setNotification(M.setNotification(d, 'quietHours', true), 'quietStart', '13:00'), 'quietEnd', '14:00').notifications; assert.equal(M.isQuietTime(day, 13 * 60 + 30), true); assert.equal(M.isQuietTime(day, 15 * 60), false);
  const t = Date.UTC(2026, 10, 30, 21, 30); // 23:30 in Cairo (UTC+2)
  const cairo = M.setTimezone(s, 'Africa/Cairo'); assert.equal(M.minutesNow(t, 'Africa/Cairo'), 23 * 60 + 30);
  assert.equal(M.shouldNotify(cairo, 'taskReminder', t), false); assert.equal(M.shouldNotify(cairo, 'focusEnd', t), true);
  assert.equal(M.shouldNotify(M.setTimezone(s, 'UTC'), 'taskReminder', t), true); // 21:30 UTC is before the 22:00 quiet start
  assert.equal(M.shouldNotify(M.setNotification(cairo, 'enabled', false), 'focusEnd', t), false);
});
test('week start and timezone date keys', () => {
  assert.equal(M.weekStartKey('2026-11-30', 6), '2026-11-28'); assert.equal(M.weekStartKey('2026-11-28', 6), '2026-11-28'); assert.equal(M.weekStartKey('2026-11-30', 1), '2026-11-30'); assert.equal(M.weekStartKey('2026-11-30', 0), '2026-11-29');
  assert.deepEqual(M.weekdayOrder(6), [6, 0, 1, 2, 3, 4, 5]);
  const t = Date.UTC(2026, 10, 30, 22, 30); assert.equal(M.todayKeyIn(t, 'Africa/Cairo'), '2026-12-01'); assert.equal(M.todayKeyIn(t, 'UTC'), '2026-11-30');
  assert.equal(M.addDaysKey('2026-12-31', 1), '2027-01-01');
});
test('smart lists', () => {
  const tk = '2026-11-30'; const tasks = [{ dueDate: tk }, { dueDate: '2026-12-01' }, { dueDate: '2026-12-05' }, { dueDate: '2026-12-09' }, { dueDate: '2026-11-20' }, {}, { priority: 'urgent', dueDate: tk }, { done: true, dueDate: tk }];
  const c = Object.fromEntries(M.smartListCounts(M.toggleSmartList(d, 'completed'), tasks, tk).map((x) => [x.id, x.count]));
  assert.deepEqual(c, { today: 2, tomorrow: 1, next7: 2, overdue: 1, nodate: 1, high: 1, completed: 1 });
  assert.equal(M.smartListCounts(d, tasks, tk).some((x) => x.id === 'completed'), false);
});
