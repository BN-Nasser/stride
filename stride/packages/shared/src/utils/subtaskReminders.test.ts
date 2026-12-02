// Reminder per subtask: pure subtaskReminderStates(tasks). Synthetic data only.
// Run: npx tsx --test packages/shared/src/utils/subtaskReminders.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import { subtaskReminderStates, reminderAlertKey, dueReminderCodesNow, reminderCodesForTask } from "./reminders";

const sub = (id: string, over: Record<string, unknown> = {}) => ({ id, title: `Sub ${id}`, done: false, subtasks: [], ...over });
const task = (over: Record<string, unknown> = {}) => ({ id: "t1", title: "Parent", done: false, dueTime: "09:00", location: "Lab", subtasks: [], ...over });

test("undone subtask with dueDate and reminder yields one state with the composite id", () => {
  const t = task({ subtasks: [sub("s1", { dueDate: "2026-12-05", reminder: "15m" })] });
  const out = subtaskReminderStates([t]);
  assert.equal(out.length, 1);
  const s = out[0];
  assert.equal(s.id, "t1:s1");
  assert.equal(s.parentTaskId, "t1");
  assert.equal(s.subtaskId, "s1");
  assert.equal(s.title, "Parent > Sub s1");
  assert.equal(s.dueDate, "2026-12-05");
  assert.equal(s.dueTime, "09:00"); // the parent's time
  assert.equal(s.reminder, "15m");
  assert.equal(s.location, "Lab");
  assert.deepEqual(reminderCodesForTask(s), ["15m"]);
});

test("done subtask is skipped, undone sibling is kept", () => {
  const t = task({ subtasks: [sub("a", { done: true, dueDate: "2026-12-05", reminder: "60m" }), sub("b", { dueDate: "2026-12-05", reminder: "60m" })] });
  assert.deepEqual(subtaskReminderStates([t]).map((s) => s.id), ["t1:b"]);
});

test("no subtask dueDate (missing, empty, malformed): no state", () => {
  const t = task({ subtasks: [sub("a", { reminder: "at_time" }), sub("b", { dueDate: "", reminder: "at_time" }), sub("c", { dueDate: "tomorrow", reminder: "at_time" })] });
  assert.equal(subtaskReminderStates([t]).length, 0);
});

test("reminder missing, empty, none, unknown or a task-only code: no state", () => {
  const d = "2026-12-05";
  const t = task({ subtasks: [sub("a", { dueDate: d }), sub("b", { dueDate: d, reminder: "" }), sub("c", { dueDate: d, reminder: "none" }), sub("d", { dueDate: d, reminder: "2h" }), sub("e", { dueDate: d, reminder: "at_end" })] });
  assert.equal(subtaskReminderStates([t]).length, 0);
});

test("all four codes are accepted", () => {
  const t = task({ subtasks: ["at_time", "15m", "60m", "1d"].map((c, i) => sub(`s${i}`, { dueDate: "2026-12-05", reminder: c })) });
  assert.deepEqual(subtaskReminderStates([t]).map((s) => s.reminder), ["at_time", "15m", "60m", "1d"]);
});

test("nested subtasks are found at any depth", () => {
  const t = task({ subtasks: [sub("a", { subtasks: [sub("b", { subtasks: [sub("c", { dueDate: "2026-12-05", reminder: "1d" })] })] })] });
  assert.deepEqual(subtaskReminderStates([t]).map((s) => s.id), ["t1:c"]);
});

test("parent done (done flag or status) or not open: no states", () => {
  const subs = [sub("a", { dueDate: "2026-12-05", reminder: "15m" })];
  assert.equal(subtaskReminderStates([task({ done: true, subtasks: subs })]).length, 0);
  assert.equal(subtaskReminderStates([task({ status: "done", subtasks: subs })]).length, 0);
  assert.equal(subtaskReminderStates([task({ status: "open", subtasks: subs })]).length, 1);
});

test("keys are unique across subtasks and across tasks sharing a subtask id", () => {
  const mk = (id: string) => task({ id, subtasks: [sub("s1", { dueDate: "2026-12-05", reminder: "15m" }), sub("s2", { dueDate: "2026-12-05", reminder: "15m" })] });
  const out = subtaskReminderStates([mk("t1"), mk("t2")]);
  assert.equal(out.length, 4);
  assert.equal(new Set(out.map((s) => s.id)).size, 4);
  assert.equal(new Set(out.map((s) => reminderAlertKey(s, "15m"))).size, 4);
});

test("a node without the field (legacy data) and junk input are safe", () => {
  assert.deepEqual(subtaskReminderStates([task({ subtasks: [sub("a")] })]), []);
  assert.deepEqual(subtaskReminderStates(null), []);
  assert.deepEqual(subtaskReminderStates([null, { id: "x" }, { id: "y", subtasks: "no" }]), []);
});

test("parent without a time: engine end-of-day rule (23:59) applies to the subtask's date", () => {
  const t = task({ dueTime: "", subtasks: [sub("a", { dueDate: "2026-12-05", reminder: "at_time" })] });
  const [s] = subtaskReminderStates([t]);
  assert.equal(s.dueTime, null);
  const eod = new Date("2026-12-05T23:59:00").getTime();
  assert.deepEqual(dueReminderCodesNow(s, eod), ["at_time"]);
  assert.deepEqual(dueReminderCodesNow(s, eod - 60000), []);
});

test("parent time is used: 15m before 09:00 on the subtask's day", () => {
  const [s] = subtaskReminderStates([task({ subtasks: [sub("a", { dueDate: "2026-12-05", reminder: "15m" })] })]);
  assert.deepEqual(dueReminderCodesNow(s, new Date("2026-12-05T08:50:00").getTime()), ["15m"]);
  assert.deepEqual(dueReminderCodesNow(s, new Date("2026-12-05T08:40:00").getTime()), []);
});

test("input tasks are not mutated", () => {
  const t = task({ subtasks: [sub("a", { dueDate: "2026-12-05", reminder: "15m" })] });
  const before = JSON.stringify(t);
  subtaskReminderStates([t]);
  assert.equal(JSON.stringify(t), before);
});
