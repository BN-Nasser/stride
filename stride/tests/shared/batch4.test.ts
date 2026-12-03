// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 4: countdown groups, bar customization, note board. Pure logic, REAL in Node. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../../packages/shared/src/utils/countdownGroups";
import * as B from "../../packages/shared/src/utils/barCustomize";
import * as N from "../../packages/shared/src/utils/noteBoard";

// ---- countdown groups
const cd = (id, date, o = {}) => ({ id, title: id, date, type: "countdown", repeat: "none", ...o });
const TODAY = "2026-12-03";
test("pin and archive toggles (archive unpins)", () => {
  const l = [cd("a", "2026-12-10", { pinned: true }), cd("b", "2026-12-11")];
  assert.equal(C.setPinned(l, "b", true)[1].pinned, true);
  const ar = C.setCountdownArchived(l, "a", true);
  assert.deepEqual([ar[0].archived, ar[0].pinned], [true, false]);
  assert.equal(C.setCountdownArchived(ar, "a", false)[0].archived, false);
  assert.equal(l[0].pinned, true);
  assert.equal(C.setPinned(l, "zz", true)[0], l[0]);
});
test("groupCountdowns: sections in order, bad dates skipped, empties dropped", () => {
  const l = [
    cd("up2", "2026-12-20"), cd("up1", "2026-12-05"), cd("past", "2026-11-01"), cd("pin", "2026-12-30", { pinned: true }),
    cd("arch", "2026-12-09", { archived: true, pinned: true }), cd("up", "2026-01-01", { countUp: true }), { id: "bad", title: "bad", date: "nope", type: "countdown", repeat: "none" },
    cd("yearly", "2020-12-25", { repeat: "yearly" }),
  ];
  const g = C.groupCountdowns(l, TODAY);
  assert.deepEqual(g.map((x) => x.section), ["pinned", "upcoming", "past", "archived"]);
  assert.deepEqual(g[0].items.map((c) => c.id), ["pin"]);
  assert.deepEqual(g[1].items.map((c) => c.id).sort(), ["up", "up1", "up2", "yearly"]);
  assert.deepEqual(g[2].items.map((c) => c.id), ["past"]);
  assert.deepEqual(g[3].items.map((c) => c.id), ["arch"]);
  assert.deepEqual(C.groupCountdowns([], TODAY), []);
  assert.deepEqual(C.groupCountdowns([cd("x", "2026-12-04")], TODAY).map((x) => x.section), ["upcoming"]);
});
test("countdownsOfType", () => {
  const l = [cd("a", "2026-12-10", { type: "birthday" }), cd("b", "2026-12-11")];
  assert.equal(C.countdownsOfType(l, "all").length, 2);
  assert.deepEqual(C.countdownsOfType(l, "birthday").map((c) => c.id), ["a"]);
});
test("addRecommended: next yearly date, no duplicate, Arabic title", () => {
  let n = 0;
  const id = () => "r" + ++n;
  const a = C.addRecommended([], "labour", TODAY, id);
  assert.equal(a.added.date, "2027-05-01");
  assert.equal(a.added.repeat, "yearly");
  const b = C.addRecommended([], "new-year", "2026-01-01", id);
  assert.equal(b.added.date, "2026-01-01"); // today counts
  const dup = C.addRecommended(a.list, "labour", TODAY, id);
  assert.equal(dup.added, null);
  assert.equal(dup.list, a.list);
  assert.equal(C.addRecommended([], "nope", TODAY, id).added, null);
  assert.equal(C.addRecommended([], "labour", "bad", id).added, null);
  assert.equal(C.addRecommended([], "labour", TODAY, id, "ar").added.title, "عيد العمال");
  assert.equal(C.RECOMMENDED_COUNTDOWNS.every((r) => r.month >= 1 && r.month <= 12 && r.day >= 1 && r.day <= 31), true);
});
test("countdownLabel", () => {
  assert.equal(C.countdownLabel(cd("a", "2026-12-03"), TODAY), "Today");
  assert.equal(C.countdownLabel(cd("a", "2026-12-04"), TODAY), "1 day left");
  assert.equal(C.countdownLabel(cd("a", "2026-12-13"), TODAY), "10 days left");
  assert.equal(C.countdownLabel(cd("a", "2026-12-01"), TODAY), "2 days ago");
  assert.equal(C.countdownLabel(cd("a", "2026-12-02"), TODAY), "1 day ago");
  assert.equal(C.countdownLabel(cd("a", "2026-11-23", { countUp: true }), TODAY), "Day 10");
  assert.equal(C.countdownLabel(cd("a", "2026-12-13"), TODAY, "ar"), "باقي 10 يوم");
});

// ---- bar customization
const KNOWN = ["date", "priority", "tag", "list", "reminder"];
test("normalizeBarItems keeps order, drops unknown/dupes, appends missing", () => {
  const r = B.normalizeBarItems([{ id: "tag", on: false }, "date", { id: "zzz" }, { id: "tag" }, { id: "list", on: true }], KNOWN);
  assert.deepEqual(r, [{ id: "tag", on: false }, { id: "date", on: true }, { id: "list", on: true }, { id: "priority", on: true }, { id: "reminder", on: true }]);
  assert.deepEqual(B.normalizeBarItems(null, ["a", "b"]), [{ id: "a", on: true }, { id: "b", on: true }]);
  assert.deepEqual(B.normalizeBarItems("x", []), []);
});
test("toggle respects fixed ids; move clamps", () => {
  const items = B.normalizeBarItems(null, KNOWN);
  assert.equal(B.toggleBarItem(items, "tag", false)[2].on, false);
  assert.equal(B.toggleBarItem(items, "date", false, ["date"]), items);
  assert.deepEqual(B.moveBarItem(items, "reminder", 0).map((i) => i.id), ["reminder", "date", "priority", "tag", "list"]);
  assert.deepEqual(B.moveBarItem(items, "date", 99).map((i) => i.id), ["priority", "tag", "list", "reminder", "date"]);
  assert.equal(B.moveBarItem(items, "zz", 1), items);
  assert.equal(B.moveBarItem(items, "date", 0), items);
  assert.deepEqual(B.visibleBarIds(B.toggleBarItem(items, "tag", false)), ["date", "priority", "list", "reminder"]);
});
test("style normalize and enter actions", () => {
  assert.deepEqual(B.normalizeAddBarStyle(null), B.DEFAULT_ADD_BAR_STYLE);
  assert.deepEqual(B.normalizeAddBarStyle({ input: "card", enterMode: "enter-newline", rows: 99 }), { input: "card", enterMode: "enter-newline", rows: 8 });
  assert.equal(B.normalizeAddBarStyle({ input: "x", rows: 0 }).rows, 2);
  const s = B.DEFAULT_ADD_BAR_STYLE;
  const nl = { ...s, enterMode: "enter-newline" };
  assert.equal(B.enterAction({ key: "Enter" }, s, true), "add");
  assert.equal(B.enterAction({ key: "Enter" }, s, false), "ignore");
  assert.equal(B.enterAction({ key: "Enter", shiftKey: true }, s, true), "description");
  assert.equal(B.enterAction({ key: "Enter", composing: true }, s, true), "ignore");
  assert.equal(B.enterAction({ key: "a" }, s, true), "ignore");
  assert.equal(B.enterAction({ key: "Enter" }, nl, true), "newline");
  assert.equal(B.enterAction({ key: "Enter", shiftKey: true }, nl, true), "add");
  assert.equal(B.enterAction({ key: "Enter", shiftKey: true }, nl, false), "ignore");
});
test("template trigger", () => {
  const t = [{ id: "1", name: "Weekly report" }, { id: "2", name: "Weekly" }, { id: "3", name: "Shop" }];
  assert.deepEqual(B.matchTemplateTrigger("/we", t).map((x) => x.id), ["2", "1"]);
  assert.equal(B.matchTemplateTrigger("/", t).length, 3);
  assert.deepEqual(B.matchTemplateTrigger("/WEEKLY r", t).map((x) => x.id), ["1"]);
  assert.deepEqual(B.matchTemplateTrigger("buy milk", t), []);
  assert.deepEqual(B.matchTemplateTrigger("  /sh", t).map((x) => x.id), ["3"]);
  assert.deepEqual(B.matchTemplateTrigger(null, t), []);
});

// ---- note board
const notes = () => [
  { id: "n1", title: "b", folderId: "f1", updatedAt: 10, createdAt: 1 },
  { id: "n2", title: "a", folderId: "gone", updatedAt: 30, createdAt: 2, pinned: true },
  { id: "n3", title: "c", updatedAt: 20, createdAt: 3 },
  { id: "n4", title: "d", folderId: "f2", updatedAt: 5, createdAt: 4 },
];
const folders = [{ id: "f1", name: "One" }, { id: "f2", name: "Two" }, { id: "f3", name: "Empty" }];
test("note view normalize and sort", () => {
  assert.deepEqual(N.normalizeNoteView(undefined), N.DEFAULT_NOTE_VIEW);
  assert.deepEqual(N.normalizeNoteView({ view: "board", sort: "title", pinnedFirst: false }), { view: "board", sort: "title", pinnedFirst: false });
  assert.equal(N.normalizeNoteView({ view: "x", sort: "y" }).sort, "updated");
  assert.deepEqual(N.sortNotes(notes(), { sort: "updated", pinnedFirst: true }).map((n) => n.id), ["n2", "n3", "n1", "n4"]);
  assert.deepEqual(N.sortNotes(notes(), { sort: "updated", pinnedFirst: false }).map((n) => n.id), ["n2", "n3", "n1", "n4"]);
  assert.deepEqual(N.sortNotes(notes(), { sort: "title", pinnedFirst: false }).map((n) => n.id), ["n2", "n1", "n3", "n4"]);
  assert.deepEqual(N.sortNotes(notes(), { sort: "created", pinnedFirst: false }).map((n) => n.id), ["n4", "n3", "n2", "n1"]);
  assert.deepEqual(N.sortNotes([{ id: "x", pinned: false }, { id: "y", pinned: true }], { sort: "title", pinnedFirst: true }).map((n) => n.id), ["y", "x"]);
});
test("noteColumns: no-folder first, orphans fall there, empty columns kept", () => {
  const c = N.noteColumns(notes(), folders);
  assert.deepEqual(c.map((x) => [x.folderId, x.notes.map((n) => n.id)]), [["", ["n2", "n3"]], ["f1", ["n1"]], ["f2", ["n4"]], ["f3", []]]);
  assert.equal(c[0].name, null);
  assert.deepEqual(N.noteColumns([], folders).map((x) => x.folderId), ["f1", "f2", "f3"]);
});
test("moveNoteToFolder", () => {
  const src = notes();
  const r = N.moveNoteToFolder(src, "n3", "f2", folders, 99);
  assert.equal(r.changed, true);
  assert.deepEqual([r.notes[2].folderId, r.notes[2].updatedAt], ["f2", 99]);
  assert.equal(src[2].folderId, undefined);
  const clear = N.moveNoteToFolder(src, "n1", "", folders, 99);
  assert.equal("folderId" in clear.notes[0], false);
  assert.equal(N.moveNoteToFolder(src, "n1", "f1", folders, 99).changed, false);
  assert.equal(N.moveNoteToFolder(src, "n1", "nope", folders, 99).changed, false);
  assert.equal(N.moveNoteToFolder(src, "zz", "f1", folders, 99).changed, false);
  assert.equal(N.moveNoteToFolder(src, "n3", "", folders, 99).changed, false);
});
