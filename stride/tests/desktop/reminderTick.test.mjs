// Item 1 follow-up (touch 52, synthetic): REAL node tests for the pure
// reminder-engine tick extracted from the desktop hook. Covers fire on due
// code, remindedSet dedupe, snooze-active suppression, quiet-hours nag skip,
// constant-nag bucket, and snooze expiry resume. OS side effects (notify,
// tone, voice, title) stay in the hook and are NOT RUN here (no DOM).
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/reminderTick.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { taskReminderTick } from "../../apps/desktop/src/hooks/useTaskReminders.js";
import { reminderAlertKey } from "@stride/shared";

// Local YYYY-MM-DD and HH:MM for a Date, so reminderDueMomentMs (local time)
// lands exactly where the test wants it.
function localDue(d) {
  const p = (n) => String(n).padStart(2, "0");
  return {
    dueDate: `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`,
    dueTime: `${p(d.getHours())}:${p(d.getMinutes())}`,
  };
}

const BASE = { id: "t1", title: "Submit the quarterly report", location: "Office", reminderChannel: "notification" };

function tick(over) {
  return taskReminderTick({ tasks: [], snoozeMap: {}, quietHours: undefined, reminded: new Set(), defaultNotifySound: "tick", ...over });
}

test("fires an actionable alert when a reminder code is inside its window", () => {
  const now = new Date("2026-12-01T16:50:00").getTime();
  const due = localDue(new Date(now + 5 * 60000)); // due in 5 min: "15m" window [due-15m, due] contains now
  const task = { ...BASE, ...due, reminder: "15m" };
  const alerts = tick({ tasks: [task], now });
  assert.equal(alerts.length, 1);
  const a = alerts[0];
  assert.equal(a.code, "15m");
  assert.equal(a.key, reminderAlertKey(task, "15m"));
  assert.equal(a.taskId, "t1");
  assert.equal(a.channel, "notification");
  assert.equal(a.sound, "tick");
  assert.deepEqual(a.action, { key: a.key, code: "15m", taskId: "t1", title: task.title, body: a.body });
  assert.ok(a.body.includes(due.dueDate));
  assert.ok(a.body.includes("Office"));
});

test("dedupes: a second tick with the same reminded set fires nothing", () => {
  const now = new Date("2026-12-01T16:50:00").getTime();
  const task = { ...BASE, ...localDue(new Date(now + 5 * 60000)), reminder: "15m" };
  const reminded = new Set();
  const first = tick({ tasks: [task], now, reminded });
  assert.equal(first.length, 1);
  const second = tick({ tasks: [task], now, reminded });
  assert.equal(second.length, 0);
  assert.equal(reminded.size, 1);
});

test("snooze-active suppression: a snoozed alert stays quiet", () => {
  const now = new Date("2026-12-01T16:50:00").getTime();
  const task = { ...BASE, ...localDue(new Date(now + 5 * 60000)), reminder: "15m" };
  const key = reminderAlertKey(task, "15m");
  const alerts = tick({ tasks: [task], now, snoozeMap: { [key]: now + 10 * 60000 } });
  assert.equal(alerts.length, 0);
});

test("quiet hours skip the constant nag (default 22:00 to 08:00 local)", () => {
  const now = new Date("2026-12-01T23:30:00").getTime();
  const task = { ...BASE, ...localDue(new Date(now - 60000)), constantReminder: true }; // due 1 min ago, inside nag lead window
  const alerts = tick({ tasks: [task], now });
  assert.equal(alerts.length, 0);
});

test("constant nag fires one alert per 10-minute bucket outside quiet hours", () => {
  const now = new Date("2026-12-01T12:00:00").getTime();
  const task = { ...BASE, ...localDue(new Date(now - 60000)), constantReminder: true };
  const alerts = tick({ tasks: [task], now });
  assert.equal(alerts.length, 1);
  const a = alerts[0];
  assert.ok(a.key.includes("_const_"));
  assert.ok(a.body.startsWith("Constant reminder"));
  assert.equal(a.action, null);
  // Same bucket again: deduped. Next bucket: fires again.
  const reminded = new Set([a.key]);
  assert.equal(tick({ tasks: [task], now, reminded }).length, 0);
  assert.equal(tick({ tasks: [task], now: now + 10 * 60000, reminded }).length, 1);
});

test("snooze expiry resumes firing once the reminder is unsnoozed and re-armed", () => {
  const now = new Date("2026-12-01T16:50:00").getTime();
  const task = { ...BASE, ...localDue(new Date(now + 5 * 60000)), reminder: "15m" };
  const key = reminderAlertKey(task, "15m");
  // Expired snooze (until < now) no longer suppresses.
  const reminded = new Set();
  const alerts = tick({ tasks: [task], now, snoozeMap: { [key]: now - 1000 }, reminded });
  assert.equal(alerts.length, 1);
  // Host re-arms after a snooze by clearing the key from the reminded set;
  // with the snooze gone, the next tick fires again.
  reminded.delete(key);
  assert.equal(tick({ tasks: [task], now, reminded }).length, 1);
});

test("skips tasks with no due moment, no reminders, or not open", () => {
  const now = new Date("2026-12-01T12:00:00").getTime();
  const due = localDue(new Date(now + 5 * 60000));
  const alerts = tick({
    tasks: [
      { ...BASE, id: "a", reminder: "15m" },                       // no dueDate
      { ...BASE, id: "b", ...due },                                // no reminders at all
      { ...BASE, id: "c", ...due, reminder: "15m", status: "done" }, // done
    ],
    now,
  });
  assert.equal(alerts.length, 0);
});
