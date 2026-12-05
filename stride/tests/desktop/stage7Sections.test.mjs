// Item 3 (synthetic): folder sections. Survival tests against the REAL
// shared functions the fields ride through (updateTask, renameStrideFolder,
// deleteFolderCascade, mergeTasksForPush/Pull as whole objects), the
// approved option-b createTask pattern (callers set sectionId/sectionOrder
// on the returned object), and the device-local collapse store.
// Run:
//   TSX_TSCONFIG_PATH=tests/desktop/tsconfig.capture.json /usr/bin/tsx --test tests/desktop/stage7Sections.test.mjs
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

const {
  createTask,
  updateTask,
  renameStrideFolder,
  deleteFolderCascade,
  removeSectionFromFolder,
  removeSectionFromTasks,
} = await import("@stride/shared");
const { mergeTasksForPush, mergeTasksForPull } = await import("../../packages/shared/src/utils/selectiveSyncGate");
const {
  SECTION_COLLAPSE_KEY,
  sectionCollapseKey,
  readSectionCollapse,
  writeSectionCollapse,
  toggleSectionCollapsed,
  isSectionCollapsed,
  pruneSectionCollapse,
} = await import("../../apps/desktop/src/utils/stores/sectionCollapseStore.js");

const ALL_RULES = { all: true, excludedFolderIds: [], excludedCourseIds: [], maxFileBytes: null, excludedExtraKeys: [] };

test("collapse key is stride_local_ prefixed (out of sync, extras and backups)", () => {
  assert.equal(SECTION_COLLAPSE_KEY, "stride_local_sectionCollapsed");
  assert.equal(SECTION_COLLAPSE_KEY.startsWith("stride_local_"), true);
});

test("collapse store: toggle, persistence round-trip, corrupt fallback, prune", () => {
  const now = Date.now();
  let m = toggleSectionCollapsed({}, "f1", "s1");
  assert.equal(isSectionCollapsed(m, "f1", "s1"), true);
  m = writeSectionCollapse(m, now);
  assert.deepEqual(readSectionCollapse(), m, "persisted bytes read back identical");
  assert.equal(isSectionCollapsed(readSectionCollapse(), "f1", "s2"), false, "default is expanded");
  store.setItem(SECTION_COLLAPSE_KEY, "{not json");
  assert.deepEqual(readSectionCollapse(), {});
  store.removeItem(SECTION_COLLAPSE_KEY);
  const pruned = pruneSectionCollapse({ "f1:s1": true, "f1:gone": true, junk: true }, new Set(["f1:s1"]));
  assert.deepEqual(pruned, { "f1:s1": true });
  assert.equal(sectionCollapseKey("f1", "s1"), "f1:s1");
});

test("option b: createTask strips unknown fields; caller-set fields then survive updateTask", () => {
  const made = createTask({ title: "Ship it", sectionId: "s1", sectionOrder: 4 });
  assert.equal("sectionId" in made, false, "createTask builds from an explicit field list");
  // Approved pattern: the caller sets the fields on the returned object.
  made.sectionId = "s1";
  made.sectionOrder = 4;
  const after = updateTask([made], made.id, { title: "Ship it v2", done: true });
  assert.equal(after[0].sectionId, "s1", "updateTask spreads, section fields survive");
  assert.equal(after[0].sectionOrder, 4);
  assert.equal(after[0].title, "Ship it v2");
});

test("folder rename and deleteFolderCascade keep sections as whole objects", () => {
  const folders = [
    { id: "f1", name: "Work", parentId: null, sections: [{ id: "s1", name: "Doing" }] },
    { id: "f2", name: "Child", parentId: "f1", sections: [{ id: "s2", name: "Nested" }] },
    { id: "f3", name: "Other", parentId: null, sections: [{ id: "s3", name: "Kept" }] },
  ];
  const renamed = renameStrideFolder(folders, "f1", "Work v2");
  assert.deepEqual(renamed[0].sections, [{ id: "s1", name: "Doing" }], "rename maps only the name");
  const afterDelete = deleteFolderCascade(folders, "f1");
  assert.deepEqual(afterDelete.map((f) => f.id), ["f3"], "cascade removes the folder and its child");
  assert.deepEqual(afterDelete[0].sections, [{ id: "s3", name: "Kept" }], "surviving folders keep their sections");
});

test("mergeTasksForPush/Pull pass section fields through as whole objects", () => {
  const local = [
    { id: "t1", folderId: "f1", title: "A", sectionId: "s1", sectionOrder: 2 },
    { id: "t2", folderId: "f1", title: "B" },
  ];
  const remote = [{ id: "t1", folderId: "f1", title: "A old" }];
  const folders = [{ id: "f1", parentId: null }];
  const pushed = mergeTasksForPush(local, remote, ALL_RULES, folders);
  assert.equal(pushed.find((t) => t.id === "t1").sectionId, "s1");
  assert.equal(pushed.find((t) => t.id === "t1").sectionOrder, 2);
  const remoteWithSections = [
    { id: "t1", folderId: "f1", title: "A", sectionId: "s1", sectionOrder: 2 },
    { id: "t3", folderId: "f1", title: "C", sectionId: "s2", sectionOrder: 1 },
  ];
  const pulled = mergeTasksForPull(local, remoteWithSections, ALL_RULES, folders);
  assert.equal(pulled.find((t) => t.id === "t3").sectionId, "s2", "remote section fields land whole on pull");
  assert.equal(pulled.find((t) => t.id === "t3").sectionOrder, 1);
});

test("deleteSection moves its tasks to unsectioned (fields removed)", () => {
  const folder = { id: "f1", name: "Work", parentId: null, sections: [{ id: "s1", name: "Doing" }, { id: "s2", name: "Later" }] };
  const tasks = [
    { id: "t1", folderId: "f1", sectionId: "s1", sectionOrder: 1 },
    { id: "t2", folderId: "f1", sectionId: "s1", sectionOrder: 2 },
    { id: "t3", folderId: "f1", sectionId: "s2", sectionOrder: 1 },
  ];
  const nextFolder = removeSectionFromFolder(folder, "s1");
  assert.deepEqual(nextFolder.sections, [{ id: "s2", name: "Later" }]);
  const nextTasks = removeSectionFromTasks(tasks, "s1");
  assert.equal("sectionId" in nextTasks[0], false);
  assert.equal("sectionId" in nextTasks[1], false);
  assert.equal(nextTasks[2].sectionId, "s2", "other sections untouched");
});
