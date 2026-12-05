// Item 3: sections module unit tests (synthetic fixtures only).
import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeFolderSections,
  addSectionToFolder,
  renameSectionInFolder,
  removeSectionFromFolder,
  removeSectionFromTasks,
  nextSectionOrder,
  orderBetween,
  rebalanceSectionOrders,
  moveTaskToSection,
  groupTasksBySection,
  MAX_SECTIONS_PER_FOLDER,
} from "./sections";

test("normalizeFolderSections keeps well-formed entries, dedupes by id, drops junk", () => {
  const out = normalizeFolderSections([
    { id: "s1", name: " Doing " },
    { id: "s1", name: "Duplicate loses" },
    { id: "s2", name: "" },
    { id: 7, name: "bad id" },
    { name: "no id" },
    "nope",
    null,
    { id: "s3", name: "Later" },
  ]);
  assert.deepEqual(out, [
    { id: "s1", name: "Doing" },
    { id: "s3", name: "Later" },
  ]);
  assert.deepEqual(normalizeFolderSections(undefined), []);
  assert.deepEqual(normalizeFolderSections("x"), []);
});

test("addSectionToFolder appends with trimmed name; blank name and full folder are no-ops", () => {
  const f: any = { id: "f1", name: "Folder" };
  const f2 = addSectionToFolder(f, "  Deep work ", "sec_a");
  assert.equal(f2.sections.length, 1);
  assert.deepEqual(f2.sections[0], { id: "sec_a", name: "Deep work" });
  assert.equal(f.sections, undefined, "original untouched");
  assert.equal(addSectionToFolder(f2, "   "), f2, "blank name returns same reference");
  const full: any = { id: "f2", sections: Array.from({ length: MAX_SECTIONS_PER_FOLDER }, (_, i) => ({ id: `s${i}`, name: `S${i}` })) };
  assert.equal(addSectionToFolder(full, "One more"), full, "cap reached returns same reference");
});

test("renameSectionInFolder renames by id only; unknown id and blank name are no-ops", () => {
  const f: any = { id: "f1", sections: [{ id: "s1", name: "A" }, { id: "s2", name: "B" }] };
  const out = renameSectionInFolder(f, "s2", " B2 ");
  assert.deepEqual(out.sections, [{ id: "s1", name: "A" }, { id: "s2", name: "B2" }]);
  assert.equal(renameSectionInFolder(f, "nope", "X"), f);
  assert.equal(renameSectionInFolder(f, "s1", "  "), f);
});

test("removeSectionFromFolder drops the id and deletes the field when empty", () => {
  const f: any = { id: "f1", sections: [{ id: "s1", name: "A" }] };
  const out = removeSectionFromFolder(f, "s1");
  assert.equal("sections" in out, false, "empty sections array is removed from the folder");
  assert.equal(removeSectionFromFolder(f, "nope"), f);
});

test("removeSectionFromTasks clears section fields (deleted, not nulled)", () => {
  const tasks: any[] = [
    { id: "t1", sectionId: "s1", sectionOrder: 2 },
    { id: "t2", sectionId: "s2", sectionOrder: 1 },
    { id: "t3" },
  ];
  const out = removeSectionFromTasks(tasks, "s1");
  assert.equal("sectionId" in out[0], false);
  assert.equal("sectionOrder" in out[0], false);
  assert.equal(out[1].sectionId, "s2");
  assert.equal(out[2], tasks[2], "untouched tasks keep their reference");
});

test("nextSectionOrder appends after the max, starts at 1", () => {
  const tasks: any[] = [
    { id: "t1", sectionId: "s1", sectionOrder: 3 },
    { id: "t2", sectionId: "s1", sectionOrder: 7.5 },
    { id: "t3", sectionId: "s2", sectionOrder: 100 },
  ];
  assert.equal(nextSectionOrder(tasks, "s1"), 8.5);
  assert.equal(nextSectionOrder(tasks, "s9"), 1);
});

test("orderBetween midpoint, ends, and too-small gap", () => {
  assert.equal(orderBetween(null, null), 1);
  assert.equal(orderBetween(null, 4), 2);
  assert.equal(orderBetween(4, null), 5);
  assert.equal(orderBetween(1, 3), 2);
  assert.equal(orderBetween(1, 1 + 1e-5), null, "gap below threshold asks for rebalance");
});

test("rebalanceSectionOrders rewrites as 1..n in current order, touches only the section", () => {
  const tasks: any[] = [
    { id: "t1", sectionId: "s1", sectionOrder: 0.5 },
    { id: "t2", sectionId: "s1", sectionOrder: 0.25 },
    { id: "t3", sectionId: "s2", sectionOrder: 9 },
  ];
  const out = rebalanceSectionOrders(tasks, "s1");
  assert.equal(out.find((t) => t.id === "t2").sectionOrder, 1);
  assert.equal(out.find((t) => t.id === "t1").sectionOrder, 2);
  assert.equal(out[2], tasks[2], "other sections keep references");
});

test("moveTaskToSection assigns with append order; null clears the fields", () => {
  const tasks: any[] = [
    { id: "t1", sectionId: "s1", sectionOrder: 1 },
    { id: "t2" },
  ];
  const moved = moveTaskToSection(tasks, "t2", "s1");
  assert.equal(moved[1].sectionId, "s1");
  assert.equal(moved[1].sectionOrder, 2, "appends after existing max");
  const cleared = moveTaskToSection(moved, "t1", null);
  assert.equal("sectionId" in cleared[0], false);
  assert.equal("sectionOrder" in cleared[0], false);
  assert.equal(moved[0] !== cleared[0], true);
});

test("groupTasksBySection: unsectioned first, sections in folder order, unknown ids unsectioned", () => {
  const sections = [
    { id: "s1", name: "Doing" },
    { id: "s2", name: "Waiting" },
  ];
  const tasks: any[] = [
    { id: "t1", folderId: "f1", sectionId: "s2", sectionOrder: 2, createdAt: 3 },
    { id: "t2", folderId: "f1", createdAt: 1 },
    { id: "t3", folderId: "f1", sectionId: "s1", sectionOrder: 1, createdAt: 2 },
    { id: "t4", folderId: "f1", sectionId: "ghost", sectionOrder: 1, createdAt: 4 },
    { id: "t5", folderId: "other", sectionId: "s1", sectionOrder: 1, createdAt: 5 },
    { id: "t6", folderId: "f1", sectionId: "s2", sectionOrder: 1, createdAt: 6 },
  ];
  const groups = groupTasksBySection(tasks, "f1", sections, "No section");
  assert.deepEqual(groups.map((g) => g.sectionId), [null, "s1", "s2"]);
  assert.deepEqual(groups[0].tasks.map((t) => t.id), ["t2", "t4", "t5"], "unknown + other-folder ids are unsectioned");
  assert.deepEqual(groups[1].tasks.map((t) => t.id), ["t3"]);
  assert.deepEqual(groups[2].tasks.map((t) => t.id), ["t6", "t1"], "sorted by sectionOrder");
});
