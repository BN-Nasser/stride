// Premium tabs + real trash: week is Saturday..Friday, counts equal rows,
// Waiting/Someday are real task states, delete lands in Trash and restores.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  PREMIUM_TABS, weekDays, premiumTabTasks, premiumTabCounts,
  trashTask, restoreTask, setFlowState,
} from "../../apps/desktop/src/utils/premiumTabs.js";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
// 2026-12-24 is a Thursday; its Saturday-start week is 12-19 .. 12-25.
const TODAY = "2026-12-24";
const opts = { dayIso: TODAY, todayIso: TODAY, rootFolderId: "my_life" };
const tasks = [
  { id: "in1", title: "Inbox one", folderId: "my_life", dueDate: TODAY, status: "open", createdAt: 1 },
  { id: "in2", title: "Inbox two", folderId: null, dueDate: "2026-12-20", status: "open", createdAt: 2 },
  { id: "wk", title: "In list this week", folderId: "work", dueDate: "2026-12-25", status: "open", createdAt: 3 },
  { id: "out", title: "Next week", folderId: "work", dueDate: "2026-12-26", status: "open", createdAt: 4 },
  { id: "wait", title: "Waiting", folderId: "my_life", dueDate: TODAY, status: "open", flowState: "waiting", createdAt: 5 },
  { id: "some", title: "Someday", folderId: "my_life", status: "open", flowState: "someday", createdAt: 6 },
  { id: "done1", title: "Done today", folderId: "work", status: "done", done: true, completedOn: TODAY, createdAt: 7 },
  { id: "doneOld", title: "Done yesterday", folderId: "work", status: "done", done: true, completedOn: "2026-12-23", createdAt: 8 },
  { id: "trash1", title: "Trashed", folderId: "my_life", status: "trash", createdAt: 9 },
];

test("week runs Saturday to Friday", () => {
  assert.deepEqual(weekDays(TODAY), ["2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"]);
  assert.deepEqual(weekDays("2026-12-19")[0], "2026-12-19"); // Saturday itself
  assert.deepEqual(weekDays("2026-12-25")[6], "2026-12-25"); // Friday itself
});

test("tabs are exactly the premium set, counts equal rows", () => {
  assert.deepEqual(PREMIUM_TABS, ["inbox", "next", "week", "waiting", "someday", "done", "trash"]);
  const counts = premiumTabCounts(tasks, opts);
  for (const id of PREMIUM_TABS) assert.equal(counts[id], premiumTabTasks(tasks, id, opts).length, id);
  assert.equal(counts.inbox, 2);
  assert.equal(counts.next, 1);
  assert.equal(premiumTabTasks(tasks, "next", opts)[0].id, "in2"); // oldest overdue first
  assert.equal(counts.week, 3); // in1, in2, wk — not next week, not waiting
  assert.equal(counts.waiting, 1);
  assert.equal(counts.someday, 1);
  assert.equal(counts.done, 1); // today only
  assert.equal(counts.trash, 1);
});

test("Waiting/Someday are settable states and leave Inbox/Week", () => {
  const moved = setFlowState(tasks[0], "waiting");
  assert.equal(moved.flowState, "waiting");
  const list = tasks.map((t) => (t.id === "in1" ? moved : t));
  assert.equal(premiumTabCounts(list, opts).inbox, 1);
  assert.equal(premiumTabCounts(list, opts).waiting, 2);
  assert.equal(setFlowState(moved, null).flowState, null);
});

test("delete lands in Trash, restore brings it back, empty is the only hard delete", () => {
  const trashed = trashTask(tasks[0], 123);
  assert.equal(trashed.status, "trash");
  assert.equal(trashed.trashedAt, 123);
  const restored = restoreTask(trashed);
  assert.equal(restored.status, "open");
  assert.equal(restored.trashedAt, undefined);
  const doneTrashed = trashTask(tasks[6]);
  assert.equal(restoreTask(doneTrashed).status, "done");
});

test("wiring: bottom bar is navigation only, top icons hold account/sync/notifications/About", () => {
  const bottom = read("../../apps/desktop/src/components/AppShell/BottomBar.jsx");
  assert.doesNotMatch(bottom, /About Stride|Notifications|Local on this device/);
  const top = read("../../apps/desktop/src/components/AppShell/TopIcons.jsx");
  assert.match(top, /data-testid="top-icons"/);
  assert.match(top, /About Stride/);
  assert.match(top, /sync-status/);
  const sidebar = read("../../apps/desktop/src/layout/Sidebar/Sidebar.jsx");
  assert.doesNotMatch(sidebar, /Next 7 Days|Smart Lists/);
  const board = read("../../apps/desktop/src/components/TaskBoard.jsx");
  assert.match(board, /PremiumTabsBar/);
  assert.match(board, /trashTask\(x\)/);
  assert.match(board, /emptyTrash/);
});
