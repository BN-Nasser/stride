// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { subtaskProgress, calculateProgressDeep, flatSubsDeep } from "./subtasks";

test("subtaskProgress: empty input", () => {
  assert.deepEqual(subtaskProgress([]), { done: 0, total: 0, pct: 0 });
  assert.deepEqual(subtaskProgress(undefined), { done: 0, total: 0, pct: 0 });
});

test("subtaskProgress: flat list matches flatSubsDeep counting", () => {
  const subs = [
    { id: "a", title: "A", done: true, subtasks: [] },
    { id: "b", title: "B", done: false, subtasks: [] },
    { id: "c", title: "C", done: true, subtasks: [] },
  ];
  const p = subtaskProgress(subs);
  assert.deepEqual(p, { done: 2, total: 3, pct: 67 });
  assert.equal(p.total, flatSubsDeep(subs).length);
});

test("subtaskProgress: counts ALL nodes (parents included), unlike calculateProgressDeep", () => {
  const subs = [
    { id: "p", title: "Parent", done: false, subtasks: [
      { id: "k1", title: "K1", done: true, subtasks: [] },
      { id: "k2", title: "K2", done: false, subtasks: [] },
    ] },
  ];
  // all-node semantics: 3 nodes, 1 done => 33%
  assert.deepEqual(subtaskProgress(subs), { done: 1, total: 3, pct: 33 });
  // leaf semantics: 2 leaves, 1 done => 50% (existing behavior, unchanged)
  assert.deepEqual(calculateProgressDeep(subs), { done: 1, total: 2, pct: 50 });
});

test("subtaskProgress: rounding and 100% state", () => {
  const thirds = [0, 1, 2].map((i) => ({ id: "s" + i, title: "S", done: i === 0, subtasks: [] }));
  assert.equal(subtaskProgress(thirds).pct, 33);
  const allDone = [0, 1].map((i) => ({ id: "d" + i, title: "D", done: true, subtasks: [] }));
  assert.deepEqual(subtaskProgress(allDone), { done: 2, total: 2, pct: 100 });
});

test("subtaskProgress: deep nesting aggregates every level", () => {
  const subs = [{ id: "a", title: "A", done: true, subtasks: [
    { id: "b", title: "B", done: false, subtasks: [
      { id: "c", title: "C", done: true, subtasks: [] },
    ] },
  ] }];
  assert.deepEqual(subtaskProgress(subs), { done: 2, total: 3, pct: 67 });
});
