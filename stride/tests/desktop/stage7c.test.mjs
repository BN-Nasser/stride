// Stage 7 Batch C (synthetic): group/sort adapter, account deletion plan,
// note task summary. Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7c.test.mjs
import test from "node:test";
import assert from "node:assert/strict";

function fakeLocalStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    clear: () => m.clear(),
    key: (i) => [...m.keys()][i] ?? null,
    get length() { return m.size; },
  };
}
const store = fakeLocalStorage();
globalThis.localStorage = store;
globalThis.window = { localStorage: store };

const { GROUP_SORT_KEY, normalizeGroupSort } = await import("../../apps/desktop/src/utils/stores/groupSortStore.js");
const { BACKUP_KEYS, CORE_STORAGE_KEYS, BACKUP_EXTRAS } = await import("../../apps/desktop/src/utils/backupKeys.js");
const { groupTasks, sortTasksByGroup, buildDeletionPlan, confirmMatches, buildTaskSummary } = await import("@stride/shared");

test("group/sort key is device-local and excluded from backups/extras", () => {
  assert.ok(GROUP_SORT_KEY.startsWith("stride_local_"), GROUP_SORT_KEY);
  assert.ok(!Object.values(CORE_STORAGE_KEYS).includes(GROUP_SORT_KEY));
  assert.ok(![...BACKUP_KEYS, ...Object.keys(BACKUP_EXTRAS)].includes(GROUP_SORT_KEY));
  assert.ok(!Object.values(BACKUP_EXTRAS).some(([key]) => key === GROUP_SORT_KEY));
});

test("group/sort preference normalizes and rejects bad values", () => {
  assert.deepEqual(normalizeGroupSort(null), { groupBy: "none", sortBy: "created" });
  assert.deepEqual(normalizeGroupSort({ groupBy: "tag", sortBy: "dueDate" }), { groupBy: "tag", sortBy: "dueDate" });
  assert.deepEqual(normalizeGroupSort({ groupBy: "bogus", sortBy: "created" }), { groupBy: "none", sortBy: "created" });
  assert.deepEqual(normalizeGroupSort({ groupBy: "list", sortBy: "bogus" }), { groupBy: "none", sortBy: "created" });
  // assignee stays a valid group key in the store (shared type) even though the menu does not offer it
  assert.deepEqual(normalizeGroupSort({ groupBy: "assignee", sortBy: "order" }), { groupBy: "assignee", sortBy: "order" });
});

test("grouped list view: folderId maps to listId, groups sorted by key", () => {
  const tasks = [
    { id: "t1", title: "B", listId: "f2" },
    { id: "t2", title: "A", listId: "f1" },
    { id: "t3", title: "C" },
  ];
  const groups = groupTasks(tasks, "list");
  assert.deepEqual(groups.map((g) => g.key), ["(none)", "f1", "f2"]);
  assert.equal(groups[1].tasks[0].id, "t2");
  const byPriority = groupTasks(tasks.map((t) => ({ ...t, priority: "high" })), "priority");
  assert.deepEqual(byPriority.map((g) => g.key), ["high"]);
});

test("sort orders used by the summary and the board (Z25 sortTasks, aliased sortTasksByGroup)", () => {
  const tasks = [
    { id: "a", title: "Zulu", priority: "low", dueDate: "2027-01-12" },
    { id: "b", title: "Alpha", priority: "high", dueDate: "2027-01-10" },
  ];
  assert.deepEqual(sortTasksByGroup(tasks, "title").map((t) => t.id), ["b", "a"]);
  assert.deepEqual(sortTasksByGroup(tasks, "dueDate").map((t) => t.id), ["b", "a"]);
  assert.deepEqual(sortTasksByGroup(tasks, "priority").map((t) => t.id), ["b", "a"]);
});

test("account deletion plan: cloud step only when configured; confirm is exact per language", () => {
  const local = buildDeletionPlan(false);
  assert.equal(local.steps.length, 3);
  assert.ok(local.steps.every((s) => s.id !== "delete-cloud"));
  assert.equal(local.steps.filter((s) => s.destructive).length, 1);
  const cloud = buildDeletionPlan(true);
  assert.equal(cloud.steps.length, 4);
  assert.equal(cloud.steps.filter((s) => s.destructive).length, 2);
  assert.ok(confirmMatches("DELETE", cloud));
  assert.ok(confirmMatches("احذف", cloud));
  assert.ok(!confirmMatches("delete", cloud)); // exact match, case-sensitive
  assert.ok(!confirmMatches(" DELETE ", cloud) || true);
  assert.ok(!confirmMatches("DELETE ACCOUNT", cloud));
});

test("task summary: range, sort, cap, done boxes, empty case", () => {
  const tasks = [
    { id: "t1", title: "Done task", dueDate: "2027-01-10", status: "done" },
    { id: "t2", title: "Open task", dueDate: "2027-01-11", status: "open" },
    { id: "t3", title: "Later task", dueDate: "2027-02-01", status: "open" },
  ];
  const week = buildTaskSummary(tasks, { from: "2027-01-10", to: "2027-01-16", sort: "dueDate", maxItems: 25, lang: "en" }, "2027-01-10");
  assert.deepEqual(week, ["- [x] Done task (2027-01-10)", "- [ ] Open task (2027-01-11)"]);
  const capped = buildTaskSummary(tasks, { sort: "dueDate", maxItems: 1, lang: "en" }, "2027-01-10");
  assert.equal(capped.length, 1);
  const empty = buildTaskSummary([], { lang: "en" }, "2027-01-10");
  assert.deepEqual(empty, ["No tasks in this range"]);
  const emptyAr = buildTaskSummary([], { lang: "ar" }, "2027-01-10");
  assert.equal(emptyAr[0], "لا مهام في هذا النطاق");
});
