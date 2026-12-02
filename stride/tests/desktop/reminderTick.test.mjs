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

// ---- Reminder per subtask: same tick, same keys, same snooze path ----
import { readFileSync } from "node:fs";
import { toggleSubDeep, patchSubDeep } from "@stride/shared";
import { popupDoneAction, popupFocusAction } from "../../apps/desktop/src/components/TaskBoard/reminderPopupModel.js";
import { useTaskActions } from "../../apps/desktop/src/hooks/useTaskActions.js";

const mkSub = (id, over = {}) => ({ id, title: `Step ${id}`, done: false, subtasks: [], ...over });

function subCase() {
  const now = new Date("2026-12-01T16:50:00").getTime();
  const due = localDue(new Date(now + 5 * 60000));
  const task = { ...BASE, ...due, subtasks: [mkSub("s1", { dueDate: due.dueDate, reminder: "15m" })] };
  return { now, due, task };
}

test("subtask reminder fires through the same tick with title 'Task > subtask' and composite id", () => {
  const { now, due, task } = subCase();
  const alerts = tick({ tasks: [task], now });
  assert.equal(alerts.length, 1);
  const a = alerts[0];
  assert.equal(a.title, "Submit the quarterly report > Step s1");
  assert.equal(a.taskId, "t1:s1");
  assert.equal(a.parentTaskId, "t1");
  assert.equal(a.subtaskId, "s1");
  assert.equal(a.code, "15m");
  assert.equal(a.channel, "notification");
  assert.ok(a.body.includes(due.dueDate) && a.body.includes("Office"));
  assert.deepEqual(a.action, { key: a.key, code: "15m", taskId: "t1:s1", parentTaskId: "t1", subtaskId: "s1", title: a.title, body: a.body });
});

test("subtask alert dedupes and honors the device-local snooze map", () => {
  const { now, task } = subCase();
  const reminded = new Set();
  const [a] = tick({ tasks: [task], now, reminded });
  assert.equal(tick({ tasks: [task], now, reminded }).length, 0);
  assert.equal(tick({ tasks: [task], now, snoozeMap: { [a.key]: now + 600000 } }).length, 0);
  assert.equal(tick({ tasks: [task], now, snoozeMap: { [a.key]: now - 1 } }).length, 1);
});

test("task and subtask reminders coexist; plain task alert is unchanged (no extra fields)", () => {
  const { now, due, task } = subCase();
  const both = { ...task, reminder: "15m" };
  const alerts = tick({ tasks: [both], now });
  assert.equal(alerts.length, 2);
  const plain = alerts.find((x) => x.taskId === "t1");
  assert.equal("subtaskId" in plain, false);
  assert.deepEqual(plain.action, { key: plain.key, code: "15m", taskId: "t1", title: both.title, body: plain.body });
  assert.notEqual(alerts[0].key, alerts[1].key);
});

test("done parent or done subtask: no subtask alert", () => {
  const { now, task } = subCase();
  assert.equal(tick({ tasks: [{ ...task, done: true }], now }).length, 0);
  assert.equal(tick({ tasks: [{ ...task, subtasks: [{ ...task.subtasks[0], done: true }] }], now }).length, 0);
});

test("popup intents: Done carries the composite id, plain task intent unchanged", () => {
  const { now, task } = subCase();
  const [a] = tick({ tasks: [task], now });
  assert.deepEqual(popupDoneAction(a.action), { type: "done", taskId: "t1:s1" });
  assert.deepEqual(popupFocusAction(a.action), { type: "focus", taskId: "t1:s1" });
  assert.deepEqual(popupDoneAction({ taskId: "t1" }), { type: "done", taskId: "t1" });
});

// TaskBoard.jsx popup handlers (host code, no DOM here): assert the wiring text, then run the
// exact state updaters those handlers use.
const BOARD = readFileSync(new URL("../../apps/desktop/src/components/TaskBoard.jsx", import.meta.url), "utf8");

test("TaskBoard popup wiring: subtask Done -> toggleSubtask(parent, sub); Focus -> parent id; plain -> toggleTask / task id", () => {
  assert.ok(BOARD.includes("if (reminderAlert.subtaskId) toggleSubtask(reminderAlert.parentTaskId, reminderAlert.subtaskId); else toggleTask(a.taskId); setReminderAlert(null);"));
  assert.ok(BOARD.includes("startFocusOnTask(reminderAlert.subtaskId ? reminderAlert.parentTaskId : a.taskId); setReminderAlert(null);"));
  // the handler target is the board's own toggleSubtask line, exactly as the list checkbox uses it
  assert.ok(BOARD.includes("const toggleSubtask = (tid, sid) => setTasks(p => (p || []).map(x => x.id !== tid ? x : { ...x, subtasks: toggleSubDeep(x.subtasks, sid) }));"));
});

test("popup Done on the LAST undone subtask: board path marks the subtask done and leaves the parent open (same as the list checkbox)", () => {
  const parent = { id: "t1", title: "P", done: false, status: "open", subtasks: [mkSub("a", { done: true }), mkSub("b")] };
  // TaskBoard.toggleSubtask updater, verbatim
  const next = [parent].map((x) => (x.id !== "t1" ? x : { ...x, subtasks: toggleSubDeep(x.subtasks, "b") }));
  assert.equal(next[0].subtasks.find((s) => s.id === "b").done, true);
  assert.equal(next[0].done, false);
  assert.equal(next[0].status, "open");
});

test("checkSubtasksCompletion path (App-level useTaskActions.toggleSubtask) auto-completes the parent when the last subtask is done", () => {
  let tasks = [{ id: "t1", title: "P", done: false, status: "open", subtasks: [mkSub("a", { done: true }), mkSub("b")] }];
  let notice = null;
  const S = { tasks, setTasks: (fn) => { tasks = fn(tasks); }, TODAY: "2026-12-01", settings: { lang: "en" }, setGentleTaskNotice: (m) => { notice = m; } };
  useTaskActions(S).toggleSubtask("t1", "b");
  assert.equal(tasks[0].done, true);
  assert.equal(tasks[0].completedOn, "2026-12-01");
  assert.equal(notice, '"P" completed!');
});

test("startFocus target: the parent task id resolves to a real task, the composite id does not", () => {
  const { now, task } = subCase();
  const [a] = tick({ tasks: [task], now });
  const focusId = a.subtaskId ? a.parentTaskId : a.taskId; // same expression as the handler
  assert.equal([task].find((x) => x.id === focusId)?.id, "t1");
  assert.equal([task].find((x) => x.id === a.taskId), undefined);
});

test("patchSubDeep reminder write/clear (the list UI path) touches only that node and keeps strings", () => {
  const subs = [mkSub("a", { subtasks: [mkSub("b", { dueDate: "2026-12-02" })] }), mkSub("c")];
  const set = patchSubDeep(subs, "b", { reminder: "1d" });
  assert.equal(set[0].subtasks[0].reminder, "1d");
  assert.equal("reminder" in set[1], false);
  const cleared = patchSubDeep(set, "b", { reminder: "" });
  assert.equal(cleared[0].subtasks[0].reminder, "");
});
