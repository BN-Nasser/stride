// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import * as V from "./taskViews";

// Item 9: the row pin button flips task.pinned (same as pinTask in the desktop hook). The list order comes from filterAndSortTasks.
const env = { today: "2026-11-30", nowMs: new Date("2026-11-30T10:00:00").getTime() };
const T = (id, o = {}) => ({ id, title: id, priority: "medium", tags: [], ...o });
const flip = (tasks, id) => tasks.map((x) => (x.id === id ? { ...x, pinned: !x.pinned } : x));
const order = (tasks) => V.filterAndSortTasks(tasks, {}, env).map((t) => t.id).join("");

test("pinning moves a task to the top; unpinning restores the original order", () => {
  const base = [T("a", { createdAt: 3 }), T("b", { createdAt: 2 }), T("c", { createdAt: 1 })];
  assert.equal(order(base), "abc");
  const pinned = flip(base, "c");
  assert.equal(order(pinned), "cab");
  const two = flip(pinned, "b");
  assert.equal(order(two).slice(0, 2).split("").sort().join(""), "bc");
  assert.equal(order(flip(two, "b")), "cab");
  const back = flip(pinned, "c");
  assert.equal(order(back), "abc");
  assert.equal(back.find((t) => t.id === "c").pinned, false);
});
