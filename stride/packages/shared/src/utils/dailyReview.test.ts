// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import {
  DEFAULT_REVIEW_NUDGE,
  REVIEW_NUDGE_WEEKDAYS,
  planDay,
  reviewDay,
  reviewNudgeDue,
  normalizeReviewReminder,
} from "./dailyReview";

const T = (id, o = {}) => ({ id, title: id, done: false, ...o });

test("planDay splits overdue, today and undated priority work, and counts minutes", () => {
  const tasks = [
    T("late", { dueDate: "2026-12-20", estimateMin: 30, priority: "high" }),
    T("today", { dueDate: "2026-12-23", estimateMin: 90 }),
    T("idea", { priority: "medium" }),
    T("done", { done: true, dueDate: "2026-12-23" }),
    T("low", { priority: "low" }),
  ];
  const p = planDay(tasks, "2026-12-23", 120);
  assert.deepEqual(p.overdue.map((t) => t.id), ["late"]);
  assert.deepEqual(p.dueToday.map((t) => t.id), ["today"]);
  assert.deepEqual(p.candidates.map((t) => t.id), ["idea", "low"]); // any priority above none counts
  assert.equal(p.plannedMin, 120);
  assert.equal(p.unestimated, 0);
  assert.equal(p.overByMin, 0);
});

test("planDay reports how far past capacity it is and how many tasks have no estimate", () => {
  const p = planDay([T("a", { dueDate: "2026-12-23", estimateMin: 300 }), T("b", { dueDate: "2026-12-23" })], "2026-12-23", 120);
  assert.equal(p.plannedMin, 300);
  assert.equal(p.unestimated, 1);
  assert.equal(p.overByMin, 180);
});

test("reviewDay counts what was completed on the day and what is still open", () => {
  const r = reviewDay([T("a", { done: true, completedOn: "2026-12-23" }), T("b", { dueDate: "2026-12-23" }), T("c", { done: true, completedOn: "2026-12-22" })], "2026-12-23");
  assert.deepEqual(r.completed.map((t) => t.id), ["a"]);
  assert.deepEqual(r.stillOpen.map((t) => t.id), ["b"]);
  assert.equal(r.completionPct, 50);
  assert.equal(reviewDay([], "2026-12-23").completionPct, 0);
});

test("the nudge never lands on a Friday by default", () => {
  assert.deepEqual([...REVIEW_NUDGE_WEEKDAYS], [0, 1, 2, 3, 4, 6]);
  assert.equal(DEFAULT_REVIEW_NUDGE.weekdays.includes(5), false);
  assert.equal(DEFAULT_REVIEW_NUDGE.enabled, false);
  assert.equal(DEFAULT_REVIEW_NUDGE.timeMin, 20 * 60);
});

test("the nudge fires once after its time on an allowed day, and catches up on a late open", () => {
  const cfg = { ...DEFAULT_REVIEW_NUDGE, enabled: true };
  assert.equal(reviewNudgeDue(cfg, "2026-12-24", 4, 19 * 60, null), false, "before its time");
  assert.equal(reviewNudgeDue(cfg, "2026-12-24", 4, 21 * 60, null), true, "after its time");
  assert.equal(reviewNudgeDue(cfg, "2026-12-24", 4, 23 * 60, null), true, "late open still fires once");
  assert.equal(reviewNudgeDue(cfg, "2026-12-24", 4, 21 * 60, "2026-12-24"), false, "already shown today");
  assert.equal(reviewNudgeDue(cfg, "2026-12-25", 5, 21 * 60, null), false, "Friday is the weekend");
  assert.equal(reviewNudgeDue({ ...cfg, weekdays: [5] }, "2026-12-25", 5, 21 * 60, null), true, "Friday when he turns it on");
  assert.equal(reviewNudgeDue({ ...cfg, enabled: false }, "2026-12-24", 4, 21 * 60, null), false, "off");
});

test("a stored nudge config is repaired rather than trusted", () => {
  assert.deepEqual(normalizeReviewReminder(null).weekdays, []);
  assert.deepEqual(normalizeReviewReminder({ enabled: "yes", timeMin: 5000, weekdays: [7, -1, 5, 5] }), { enabled: false, timeMin: 1439, weekdays: [5] });
});
