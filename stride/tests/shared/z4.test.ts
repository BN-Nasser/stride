// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeSections, renameSection, recolorSection, setSectionSort, sortSectionCards, normalizeSectionColor } from "../../packages/shared/src/utils/kanbanSections";
import { normalizeListStyle, normalizeListView, normalizeEmoji, listViewKey } from "../../packages/shared/src/utils/listStyle";
import { weekStartKey, visibleDays, stepAnchor, splitAllDay, dragRange, coversDay, layoutColumns } from "../../packages/shared/src/utils/weekLayout";
import { applyDrop, arrowNav } from "../../packages/shared/src/utils/dragActions";
import { eventsToday, eventsNext7 } from "../../packages/shared/src/utils/subscribedToday";
import { addDaysKey } from "../../packages/shared/src/utils/dayKeys";

test("kanban sections", () => {
  const s = normalizeSections([{ id: "a", name: " To do ", color: "#ABCDEF" }, { id: "a", name: "dup" }, { id: "b", name: "" }, { id: "c", name: "Done", color: "red", sort: "due" }, 5]);
  assert.deepEqual(s, [{ id: "a", name: "To do", color: "#abcdef", sort: "manual" }, { id: "c", name: "Done", color: undefined, sort: "due" }]);
  assert.equal(renameSection(s, "a", "  ")[0].name, "To do");
  assert.equal(renameSection(s, "a", "Next")[0].name, "Next");
  assert.equal(recolorSection(s, "a", "nope")[0].color, "#abcdef");
  assert.equal(recolorSection(s, "a", undefined)[0].color, undefined);
  assert.equal(setSectionSort(s, "a", "title")[0].sort, "title");
  assert.equal(normalizeSectionColor("#12345"), undefined);
  const cards = [{ title: "b", dueDate: "2026-12-02", priority: "low" }, { title: "a", priority: "urgent" }, { title: "c", dueDate: "2026-12-01", priority: "low" }];
  assert.deepEqual(sortSectionCards(cards, "due").map((c) => c.title), ["c", "b", "a"]);
  assert.deepEqual(sortSectionCards(cards, "priority").map((c) => c.title), ["a", "b", "c"]);
  assert.deepEqual(sortSectionCards(cards, "title").map((c) => c.title), ["a", "b", "c"]);
  assert.deepEqual(sortSectionCards(cards, "manual").map((c) => c.title), ["b", "a", "c"]);
});

test("list style and per-device view", () => {
  assert.equal(normalizeEmoji("📚"), "📚");
  assert.equal(normalizeEmoji("abc"), undefined);
  assert.equal(normalizeEmoji("كتاب"), undefined);
  assert.deepEqual(normalizeListStyle({ emoji: "🔥", color: "#FF0000", background: "dusk" }), { emoji: "🔥", color: "#ff0000", background: "dusk" });
  assert.deepEqual(normalizeListStyle({ color: "x", background: "none" }), {});
  assert.deepEqual(normalizeListStyle(null), {});
  assert.deepEqual(normalizeListView({ groupBy: "tag", sortBy: "zzz", showCompleted: false }), { groupBy: "tag", sortBy: "manual", showCompleted: false, showDetails: true });
  assert.equal(listViewKey("L1"), "stride_list_view_L1");
});

test("week layout: Saturday start, views, month grid", () => {
  assert.equal(weekStartKey("2026-11-30"), "2026-11-28"); // Mon -> Sat
  assert.equal(weekStartKey("2026-11-28"), "2026-11-28");
  assert.equal(weekStartKey("2026-11-27"), "2026-11-21");
  assert.equal(weekStartKey("2026-11-30", 0), "2026-11-29");
  assert.deepEqual(visibleDays("week", "2026-11-30"), ["2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
  assert.deepEqual(visibleDays("threeDay", "2026-12-30"), ["2026-12-30", "2026-12-31", "2027-01-01"]);
  assert.equal(visibleDays("day", "2026-02-01").length, 1);
  const m = visibleDays("month", "2026-11-15");
  assert.equal(m.length % 7, 0); assert.equal(m[0], "2026-10-31"); assert.ok(m.includes("2026-11-30")); // Nov 1 2026 is Sunday
  assert.equal(stepAnchor("month", "2026-01-31", -1), "2025-12-01");
  assert.equal(stepAnchor("week", "2026-12-30", 1), "2027-01-06");
});

test("week layout: all-day, drag range, overlap columns", () => {
  const items = [{ id: "a", date: "2026-12-01" }, { id: "b", date: "2026-12-01", startMin: 540 }];
  const sp = splitAllDay(items); assert.equal(sp.allDay[0].id, "a"); assert.equal(sp.timed[0].id, "b");
  assert.deepEqual(dragRange("2026-12-05", "2026-12-03"), { start: "2026-12-03", end: "2026-12-05", days: 3 });
  assert.equal(coversDay({ id: "x", date: "2026-12-03", endDate: "2026-12-05" }, "2026-12-04"), true);
  assert.equal(coversDay({ id: "x", date: "2026-12-03" }, "2026-12-04"), false);
  const L = layoutColumns([{ id: "1", date: "d", startMin: 600, endMin: 660 }, { id: "2", date: "d", startMin: 620, endMin: 700 }, { id: "3", date: "d", startMin: 700, endMin: 730 }, { id: "4", date: "d", startMin: 660, endMin: 690 }]);
  const by = Object.fromEntries(L.map((l) => [l.item.id, l]));
  assert.equal(by["1"].col, 0); assert.equal(by["2"].col, 1); assert.equal(by["4"].col, 0); assert.equal(by["1"].cols, 2); assert.equal(by["3"].cols, 1);
});

test("drag actions", () => {
  const t = { id: "t", tags: ["a"], dueDate: "2026-12-09" };
  assert.deepEqual(applyDrop(t, { kind: "smartList", id: "tomorrow" }, "2026-12-01", addDaysKey), { patch: { dueDate: "2026-12-02" }, duplicate: false });
  assert.deepEqual(applyDrop(t, { kind: "tag", tag: "#b" }, "2026-12-01", addDaysKey, true), { patch: { tags: ["a", "b"] }, duplicate: true });
  assert.deepEqual(applyDrop(t, { kind: "tag", tag: "a" }, "2026-12-01", addDaysKey)!.patch, { tags: ["a"] });
  assert.equal(applyDrop(t, { kind: "tag", tag: " " }, "2026-12-01", addDaysKey), null);
  assert.deepEqual(applyDrop(t, { kind: "list", listId: "L2" }, "2026-12-01", addDaysKey)!.patch, { listId: "L2" });
  assert.equal(applyDrop(t, { kind: "list", listId: "" }, "2026-12-01", addDaysKey), null);
  assert.equal(arrowNav(["a", "b", "c"], "a", "ArrowDown"), "b");
  assert.equal(arrowNav(["a", "b", "c"], "c", "ArrowDown"), "c");
  assert.equal(arrowNav(["a", "b", "c"], null, "ArrowUp"), "c");
  assert.equal(arrowNav([], null, "Home"), null);
});

test("subscribed events in Today and Next 7", () => {
  const ev = [
    { id: "1", calendarId: "c1", title: "A", date: "2026-12-01", startMin: 600 },
    { id: "2", calendarId: "c2", title: "B", date: "2026-11-29", endDate: "2026-12-02" },
    { id: "3", calendarId: "c1", title: "C", date: "2026-12-07" },
    { id: "4", calendarId: "c1", title: "D", date: "2026-12-08" },
  ];
  assert.deepEqual(eventsToday(ev, "2026-12-01").map((e) => e.id), ["2", "1"]);
  assert.deepEqual(eventsNext7(ev, "2026-12-01", addDaysKey).map((e) => e.id), ["2", "1", "3"]);
  assert.deepEqual(eventsToday(ev, "2026-12-01", ["c2"]).map((e) => e.id), ["1"]);
});

test("week start: Saturday is the default and invalid values never fall back to Sunday or Monday", () => {
  for (const bad of [undefined, NaN, 7, -1, 1.5, "1" as unknown as number, null as unknown as number]) {
    assert.equal(weekStartKey("2026-11-30", bad as number), "2026-11-28");
    assert.equal(visibleDays("week", "2026-11-30", bad as number)[0], "2026-11-28");
  }
  assert.equal(visibleDays("week", "2026-11-28")[0], "2026-11-28"); // a Saturday stays first
  assert.equal(visibleDays("week", "2026-11-27")[0], "2026-11-21"); // Friday belongs to the week that began the previous Saturday
  assert.equal(visibleDays("month", "2026-11-15")[0], "2026-10-31"); // Oct 31 2026 is a Saturday
  assert.equal(new Date(visibleDays("month", "2026-12-10")[0] + "T00:00:00").getDay(), 6);
  assert.equal(dragRange("2026-11-28", "2026-12-01").days, 4); // Sat to Tue
});
