// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { achievementList, achievementLevel, achievementScore, completionStats } from "./achievements";

test("completionStats counts finished tasks, the best day and the longest run", () => {
  const tasks = [
    { done: true, completedOn: "2026-12-01" },
    { done: true, completedOn: "2026-12-01" },
    { done: true, completedOn: "2026-12-02" },
    { done: true, completedOn: "2026-12-03" },
    { done: true, completedOn: "2026-12-09" },
    { done: false, completedOn: null },
    { done: true, completedOn: "not-a-day" },
  ];
  const s = completionStats(tasks);
  assert.equal(s.tasksDone, 6, "undated finished tasks still count as finished");
  assert.equal(s.bestDayDone, 2);
  assert.equal(s.streakDays, 3);
});

test("completionStats copes with nothing at all", () => {
  assert.deepEqual(completionStats(null), { tasksDone: 0, bestDayDone: 0, streakDays: 0 });
  assert.deepEqual(completionStats([]), { tasksDone: 0, bestDayDone: 0, streakDays: 0 });
});

test("badges unlock on their target and never report more than the target", () => {
  const list = achievementList({ tasksDone: 12, bestDayDone: 2, streakDays: 2, focusMinutes: 0, notes: 0, habitChecks: 0 });
  const byId = Object.fromEntries(list.map((a) => [a.id, a]));
  assert.equal(byId.first.unlocked, true);
  assert.equal(byId.ten.unlocked, true);
  assert.equal(byId.ten.value, 10);
  assert.equal(byId.fifty.unlocked, false);
  assert.equal(byId.fifty.value, 12);
  assert.equal(byId.streak3.unlocked, false);
});

test("score adds only unlocked badges and levels every 50 points", () => {
  const list = achievementList({ tasksDone: 10, bestDayDone: 0, streakDays: 0, focusMinutes: 0, notes: 0, habitChecks: 0 });
  assert.equal(achievementScore(list), 15, "first 5 + ten 10");
  assert.deepEqual(achievementLevel(0), { level: 1, intoLevel: 0, nextAt: 50 });
  assert.deepEqual(achievementLevel(75), { level: 2, intoLevel: 25, nextAt: 100 });
  assert.equal(achievementLevel(-5).level, 1);
});

test("junk input does not throw and unlocks nothing", () => {
  const list = achievementList({ tasksDone: "many", streakDays: null, focusMinutes: -3 });
  assert.equal(list.every((a) => !a.unlocked), true);
  assert.equal(list.length, 12);
  assert.equal(achievementList(undefined).length, 12);
});
