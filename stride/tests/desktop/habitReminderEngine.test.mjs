// Synthetic: the desktop habit-remaining notification must use the injected
// done-rule so a PARTIAL measured amount still counts as remaining. Engine stays import-free;
// the test injects habitValueDone exactly like useNotifications.js does. No DOM, no OS calls.
import test from "node:test";
import assert from "node:assert/strict";

// The engine reads localStorage for send-dedupe; give it an in-memory shim (node has none).
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};

const { createNotificationEngine } = await import("../../apps/desktop/src/notificationEngine.js");
const { habitValueDone } = await import("@stride/shared");

const DAY = "2026-12-02";
const isHabitDone = (habit, dayMap) => habitValueDone(dayMap?.[habit?.id], habit?.target);

function runHabitReminder({ habitDefs, habits, withRule = true }) {
  store.clear();
  const pushed = [];
  const engine = createNotificationEngine({
    getSettings: () => ({ habitReminderTime: "00:00", enableOsNotifications: false }),
    getTasks: () => [],
    getHabitDefs: () => habitDefs,
    getHabitCalendar: () => habits,
    ...(withRule ? { isHabitDone } : {}),
    getTodayKeyFn: () => DAY,
    pushNotification: (e) => pushed.push(e),
    notifyNative: () => {},
  });
  engine.start();
  engine.stop();
  return new Promise((r) => setTimeout(() => r(pushed), 50));
}

test("partial measured amount stays 'remaining'; met target and legacy done do not", async () => {
  const pushed = await runHabitReminder({
    habitDefs: [
      { id: "water", target: 8, nameEn: "Water" },
      { id: "read", target: 10, nameEn: "Read" },
      { id: "gym", nameEn: "Gym" },
    ],
    habits: { [DAY]: { water: 5, read: 12, gym: true } },
  });
  assert.equal(pushed.length, 1);
  assert.equal(pushed[0].type, "habit");
  assert.equal(pushed[0].title, "1 habits remaining today");
});

test("all habits done (mixed boolean and measured) sends nothing", async () => {
  const pushed = await runHabitReminder({
    habitDefs: [
      { id: "water", target: 8 },
      { id: "gym" },
    ],
    habits: { [DAY]: { water: 8, gym: true } },
  });
  assert.equal(pushed.length, 0);
});

test("without the injected rule the legacy truthy read is kept (number > 0 counts done)", async () => {
  const pushed = await runHabitReminder({
    habitDefs: [{ id: "water", target: 8 }],
    habits: { [DAY]: { water: 5 } },
    withRule: false,
  });
  assert.equal(pushed.length, 0);
});

test("recovery pseudo-habit is skipped and the remaining count keeps its meaning", async () => {
  store.clear();
  const sigs = [];
  const engine = createNotificationEngine({
    getSettings: () => ({ habitReminderTime: "00:00", enableOsNotifications: false }),
    getTasks: () => [],
    getHabitDefs: () => [
      { id: "b-habit" },
      { id: "a-habit" },
      { id: "recovery" },
    ],
    getHabitCalendar: () => ({}),
    isHabitDone,
    getTodayKeyFn: () => DAY,
    pushNotification: (e) => sigs.push(e),
    notifyNative: () => {},
  });
  engine.start();
  engine.stop();
  await new Promise((r) => setTimeout(r, 50));
  assert.equal(sigs.length, 1);
  assert.equal(sigs[0].title, "2 habits remaining today");
});
