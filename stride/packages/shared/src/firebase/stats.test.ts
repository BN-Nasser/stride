// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import { getStats } from "./stats";
import { toDateKey } from "../utils/dates";

// getStats must apply the measured-habit target rule, so a partial amount
// no longer counts as "completed today" and the productivity score reflects it. Synthetic only.
const TODAY = toDateKey();

const base = {
  tasks: [],
  notesLen: 0,
  habitHistory: {},
  habitDefs: [],
};

test("legacy boolean habit: done counts, not-done does not (unchanged)", () => {
  const s = getStats({
    ...base,
    habitDefs: [{ id: "h1" }, { id: "h2" }],
    habitHistory: { [TODAY]: { h1: true, h2: false } },
  });
  assert.equal(s.habitsCompletedToday, 1);
});

test("measured habit: partial amount does NOT count; at/above target counts", () => {
  const defs = [
    { id: "water", target: 8, unit: "cups" },
    { id: "read", target: 10, unit: "pages" },
  ];
  const partial = getStats({ ...base, habitDefs: defs, habitHistory: { [TODAY]: { water: 5, read: 10 } } });
  assert.equal(partial.habitsCompletedToday, 1);
  const both = getStats({ ...base, habitDefs: defs, habitHistory: { [TODAY]: { water: 8, read: 12 } } });
  assert.equal(both.habitsCompletedToday, 2);
});

test("productivity score drops for a partial measured amount vs a met target", () => {
  const defs = [{ id: "water", target: 8, unit: "cups" }];
  const partial = getStats({ ...base, habitDefs: defs, habitHistory: { [TODAY]: { water: 5 } } });
  const met = getStats({ ...base, habitDefs: defs, habitHistory: { [TODAY]: { water: 8 } } });
  assert.ok(partial.productivityScore < met.productivityScore, `${partial.productivityScore} < ${met.productivityScore}`);
});

test("measured habit without a target: any positive amount still counts (old rule)", () => {
  const s = getStats({ ...base, habitDefs: [{ id: "h1", target: 8 }], habitHistory: { [TODAY]: { h1: 0 } } });
  assert.equal(s.habitsCompletedToday, 0);
  const noTarget = getStats({ ...base, habitDefs: [{ id: "h1" }], habitHistory: { [TODAY]: { h1: 3 } } });
  assert.equal(noTarget.habitsCompletedToday, 1);
});

test("task and notes counters are untouched by the targets change", () => {
  const s = getStats({
    tasks: [
      { id: "t1", done: true, completedOn: TODAY },
      { id: "t2", done: false },
    ],
    notesLen: 4,
    habitDefs: [],
    habitHistory: {},
  });
  assert.equal(s.tasksDoneToday, 1);
  assert.equal(s.tasksTotal, 2);
  assert.equal(s.notesCount, 4);
});
