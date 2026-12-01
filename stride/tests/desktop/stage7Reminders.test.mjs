// Item 1 (T10/T11/Y12, synthetic): device-local reminder prefs store:
// snooze map persistence, quiet hours normalization, corrupt storage fallback.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7Reminders.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

function fakeLocalStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
}
const store = fakeLocalStorage();
globalThis.localStorage = store;
globalThis.window = { localStorage: store };

const {
  REMINDER_PREFS_KEY,
  normalizeReminderPrefs,
  readReminderPrefs,
  writeReminderPrefs,
  snoozeAlertInPrefs,
  setQuietHoursInPrefs,
} = await import("../../apps/desktop/src/utils/stores/reminderPrefsStore.js");
const { DEFAULT_REMINDER_QUIET_HOURS, reminderSnoozeActive } = await import("@stride/shared");

test("key uses the stride_local_ prefix (stays out of sync, extras and backups)", () => {
  assert.equal(REMINDER_PREFS_KEY.startsWith("stride_local_"), true);
});

test("empty storage reads defaults: empty snooze map, default quiet hours", () => {
  const p = readReminderPrefs();
  assert.deepEqual(p.snooze, {});
  assert.deepEqual(p.quiet, DEFAULT_REMINDER_QUIET_HOURS);
});

test("write then read round-trips a snooze entry and quiet hours", () => {
  const now = Date.now();
  let p = readReminderPrefs();
  p = snoozeAlertInPrefs(p, "t1_2026-12-01_17:00_15m", now + 60000, now);
  p = setQuietHoursInPrefs(p, { enabled: true, startMin: 21 * 60, endMin: 7 * 60 });
  writeReminderPrefs(p);
  const back = readReminderPrefs();
  assert.equal(reminderSnoozeActive(back.snooze, "t1_2026-12-01_17:00_15m", now), true);
  assert.deepEqual(back.quiet, { enabled: true, startMin: 1260, endMin: 420 });
});

test("corrupt JSON falls back to defaults", () => {
  store.setItem(REMINDER_PREFS_KEY, "{not json");
  const p = readReminderPrefs();
  assert.deepEqual(p.snooze, {});
  assert.deepEqual(p.quiet, DEFAULT_REMINDER_QUIET_HOURS);
});

test("normalizeReminderPrefs drops junk shapes", () => {
  assert.deepEqual(normalizeReminderPrefs(null).snooze, {});
  assert.deepEqual(normalizeReminderPrefs([1, 2]).snooze, {});
  assert.deepEqual(normalizeReminderPrefs({ snooze: { a: "bad" }, quiet: "x" }).snooze, {});
});

test("expired snoozes are pruned on the next set", () => {
  const now = Date.now();
  let p = normalizeReminderPrefs({ snooze: { old: now - 1000 } });
  p = snoozeAlertInPrefs(p, "fresh", now + 60000, now);
  assert.deepEqual(Object.keys(p.snooze), ["fresh"]);
});
