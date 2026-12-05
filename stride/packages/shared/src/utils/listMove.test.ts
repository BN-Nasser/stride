// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { listMoveDescendantIds, listMoveAllowed, listMoveTargets, listMoveApply } from "./listMove";
const F = [{ id: "root", parentId: null }, { id: "a", parentId: "root" }, { id: "b", parentId: "a" }, { id: "c", parentId: "b" }, { id: "d", parentId: "root" }];
test("descendants are collected at every depth", () => {
  assert.deepEqual([...listMoveDescendantIds(F, "a")].sort(), ["b", "c"]);
  assert.deepEqual([...listMoveDescendantIds(F, "d")], []);
});
test("cannot move under itself or any descendant", () => {
  assert.equal(listMoveAllowed(F, "a", "a"), false);
  assert.equal(listMoveAllowed(F, "a", "b"), false);
  assert.equal(listMoveAllowed(F, "a", "c"), false);
});
test("can move to a sibling, to root, or up", () => {
  assert.equal(listMoveAllowed(F, "a", "d"), true);
  assert.equal(listMoveAllowed(F, "c", "root"), true);
  assert.equal(listMoveAllowed(F, "b", "root"), true);
});
test("unknown ids and the root list are rejected", () => {
  assert.equal(listMoveAllowed(F, "zz", "a"), false);
  assert.equal(listMoveAllowed(F, "a", "zz"), false);
  assert.equal(listMoveAllowed(F, "root", "a", "root"), false);
  assert.equal(listMoveAllowed(F, "a", "", "root"), false);
});
test("targets list excludes self and descendants; skipCurrent drops the current parent", () => {
  assert.deepEqual(listMoveTargets(F, "a").map((f) => f.id), ["root", "d"]);
  assert.deepEqual(listMoveTargets(F, "a", "root", true).map((f) => f.id), ["d"]);
});
test("apply re-parents one list, keeps the rest, and returns the same array when refused", () => {
  const n = listMoveApply(F, "a", "d");
  assert.equal(n.find((f) => f.id === "a").parentId, "d");
  assert.equal(n.find((f) => f.id === "b").parentId, "a");
  assert.equal(n.length, F.length);
  assert.equal(listMoveApply(F, "a", "c"), F);
});
test("a pre-existing cycle in bad data does not loop forever", () => {
  const bad = [{ id: "x", parentId: "y" }, { id: "y", parentId: "x" }];
  assert.deepEqual([...listMoveDescendantIds(bad, "x")], ["y"]);
});

// Item 8 additions: emoji validation with real code points, and a move keeps everything else on the list.
import { normalizeEmoji } from "./listStyle";
const E = {
  thumbsTone: "\u{1F44D}\u{1F3FD}",
  flagEG: "\u{1F1EA}\u{1F1EC}",
  familyZwj: "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}",
  womanTechZwj: "\u{1F469}\u{1F3FD}\u200D\u{1F4BB}",
  rainbowFlag: "\u{1F3F3}\uFE0F\u200D\u{1F308}",
  familyOfFour: "\u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466}",
  keycap: "1\uFE0F\u20E3",
};
test("emoji field accepts real skin tone, flag and short ZWJ sequences unchanged", () => {
  for (const k of ["thumbsTone", "flagEG", "familyZwj", "womanTechZwj", "rainbowFlag"]) assert.equal(normalizeEmoji(E[k]), E[k], k);
  assert.equal(normalizeEmoji("  " + E.flagEG + " "), E.flagEG);
});
test("emoji field rejects letters, Arabic letters, digits (keycap) and over 8 UTF-16 units", () => {
  assert.equal(normalizeEmoji("ab"), undefined);
  assert.equal(normalizeEmoji("\u0627"), undefined);
  assert.equal(normalizeEmoji(E.keycap), undefined);
  assert.equal(E.familyOfFour.length > 8, true);
  assert.equal(normalizeEmoji(E.familyOfFour), undefined);
  assert.equal(normalizeEmoji(""), undefined);
});
test("moving a list keeps its tasks, sections, emoji and color; only parentId changes", () => {
  const sections = [{ id: "s1", name: "Week 1" }];
  const folders = [
    { id: "root", parentId: null }, { id: "a", parentId: "root", name: "A", color: "#22c55e", emoji: E.flagEG, sections },
    { id: "b", parentId: "root", name: "B" },
  ];
  const tasks = [{ id: "t1", folderId: "a", title: "x" }, { id: "t2", folderId: "b", title: "y" }];
  const before = JSON.stringify(tasks);
  const next = listMoveApply(folders, "a", "b", "root");
  assert.notEqual(next, folders);
  const a = next.find((f) => f.id === "a");
  assert.equal(a.parentId, "b");
  assert.equal(a.sections, sections);
  assert.equal(a.emoji, E.flagEG);
  assert.equal(a.color, "#22c55e");
  assert.equal(a.name, "A");
  assert.equal(JSON.stringify(tasks), before);
  assert.equal(next.find((f) => f.id === "b"), folders[2]);
});
test("a root-level list can move under another list and back to the top level", () => {
  const folders = [{ id: "root", parentId: null }, { id: "a", parentId: "root" }, { id: "b", parentId: "root" }];
  assert.deepEqual(listMoveTargets(folders, "a", "root", true).map((f) => f.id), ["b"]);
  const under = listMoveApply(folders, "a", "b", "root");
  assert.equal(under.find((f) => f.id === "a").parentId, "b");
  assert.deepEqual(listMoveTargets(under, "a", "root", true).map((f) => f.id), ["root"]);
  const back = listMoveApply(under, "a", "root", "root");
  assert.equal(back.find((f) => f.id === "a").parentId, "root");
});
