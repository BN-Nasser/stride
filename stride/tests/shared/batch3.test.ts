// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 3: list groups, focus session edit, focus display, multi-day range. Pure logic, REAL in Node. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as G from "../../packages/shared/src/utils/listGroups";
import * as E from "../../packages/shared/src/utils/focusSessionEdit";
import * as D from "../../packages/shared/src/utils/focusDisplay";
import * as M from "../../packages/shared/src/utils/multiDayRange";

// ---- list groups
const mk = (b) => ({ ...b });
const L = () => [{ id: "a", name: "A", parentId: null }, { id: "b", name: "B", parentId: null }, { id: "c", name: "C", parentId: "b" }, { id: "d", name: "D", parentId: null }];
test("group: new folder takes the target's place and holds both", () => {
  const src = L();
  const r = G.groupIntoFolder(src, "d", "b", "g1", " Work ", mk);
  assert.equal(r.ok, true);
  assert.deepEqual(r.list.map((f) => [f.id, f.parentId]), [["a", null], ["g1", null], ["b", "g1"], ["d", "g1"], ["c", "b"]]);
  assert.equal(r.list[1].name, "Work");
  assert.equal(src.length, 4);
  assert.equal(src[3].parentId, null);
});
test("group: errors", () => {
  assert.equal(G.groupIntoFolder(L(), "a", "a", "g", "x", mk).error, "same");
  assert.equal(G.groupIntoFolder(L(), "a", "zz", "g", "x", mk).error, "missing");
  assert.equal(G.groupIntoFolder(L(), "b", "c", "g", "x", mk).error, "cycle"); // c sits inside b
  assert.equal(G.groupIntoFolder(L(), "a", "b", "g", "  ", mk).error, "name");
  assert.equal(G.groupIntoFolder(L(), "a", "b", "d", "x", mk).error, "name"); // id in use
  const deep = [1, 2, 3, 4, 5].map((n, i) => ({ id: "n" + n, parentId: i ? "n" + i : null }));
  deep.push({ id: "x", parentId: null });
  assert.equal(G.folderDepth(deep, "n5"), 5);
  assert.equal(G.groupIntoFolder(deep, "x", "n5", "g", "x", mk).error, "depth");
  assert.equal(G.groupIntoFolder(deep, "x", "n4", "g", "x", mk).error, "depth"); // n4 holds n5, the group adds a level
  assert.equal(G.groupIntoFolder(deep, "x", "n3", "g", "x", mk).error, "depth");
  assert.equal(G.groupIntoFolder(L(), "d", "c", "g", "x", mk).ok, true); // depth 3 is fine
});
test("ungroup moves children up in place", () => {
  const g = [{ id: "p", parentId: null }, { id: "g", parentId: "p" }, { id: "x", parentId: "g" }, { id: "y", parentId: "g" }];
  const r = G.ungroupFolder(g, "g");
  assert.deepEqual(r.list.map((f) => [f.id, f.parentId]), [["p", null], ["x", "p"], ["y", "p"]]);
  assert.deepEqual(r.moved, ["x", "y"]);
  assert.equal(G.ungroupFolder(g, "zz").list, g);
});
test("moveAmongSiblings swaps with the sibling only", () => {
  const l = [{ id: "a", parentId: null }, { id: "c", parentId: "b" }, { id: "b", parentId: null }, { id: "d", parentId: null }, { id: "e", parentId: "b" }];
  assert.deepEqual(G.moveAmongSiblings(l, "b", -1).map((f) => f.id), ["b", "c", "a", "d", "e"]);
  assert.deepEqual(G.moveAmongSiblings(l, "b", 1).map((f) => f.id), ["a", "c", "d", "b", "e"]);
  assert.equal(G.moveAmongSiblings(l, "a", -1), l);
  assert.equal(G.moveAmongSiblings(l, "d", 1), l);
  assert.equal(G.moveAmongSiblings(l, "zz", 1), l);
  assert.deepEqual(G.moveAmongSiblings(l, "e", -1).map((f) => f.id), ["a", "e", "b", "d", "c"]);
});
test("sidebarRows depth, collapse, cycle safety", () => {
  const l = [{ id: "a", parentId: null }, { id: "b", parentId: "a" }, { id: "c", parentId: "b" }, { id: "d", parentId: null }];
  assert.deepEqual(G.sidebarRows(l).map((r) => [r.node.id, r.depth, r.hasChildren]), [["a", 0, true], ["b", 1, true], ["c", 2, false], ["d", 0, false]]);
  assert.deepEqual(G.sidebarRows(l, new Set(["a"])).map((r) => r.node.id), ["a", "d"]);
  const cyc = [{ id: "x", parentId: "y" }, { id: "y", parentId: "x" }];
  assert.deepEqual(G.sidebarRows(cyc), []);
  assert.equal(G.folderDepth(cyc, "x") <= 2, true);
});

// ---- focus session edit
const day = (d, h = 12) => Date.parse(`${d}T${String(h).padStart(2, "0")}:00:00Z`);
const st = () => ({ records: [{ id: "r1", startedAt: day("2026-12-01", 10), durationSec: 1500, note: "" }, { id: "r2", startedAt: day("2026-12-01", 23), durationSec: 600 }], totalFocusSecs: 5000, dailyLog: { "2026-12-01": 1500, "2026-12-02": 0 } });
test("note: trimmed, capped, other fields kept", () => {
  const s = st();
  const n = E.setFocusNote(s, "r1", "  hello\r\nworld  ");
  assert.equal(n.records[0].note, "hello\nworld");
  assert.equal(n.totalFocusSecs, 5000);
  assert.equal(E.setFocusNote(s, "zz", "x"), s);
  assert.equal(E.setFocusNote(s, "r1", "x".repeat(900)).records[0].note.length, E.FOCUS_NOTE_MAX);
  assert.equal(E.setFocusNote(s, "r1", 42).records[0].note, "");
  assert.equal(s.records[0].note, "");
});
test("duration: total and the log move by the difference", () => {
  const r = E.setFocusDuration(st(), "r1", 40);
  assert.equal(r.ok, true);
  assert.equal(r.deltaSec, 900);
  assert.equal(r.state.totalFocusSecs, 5900);
  assert.equal(r.state.dailyLog["2026-12-01"], 2400);
  assert.equal(r.state.records[0].durationSec, 2400);
});
test("duration: crossing midnight moves the seconds to the next log day", () => {
  const r = E.addFocusMinutes(st(), "r2", 90); // 23:00 + 100 min ends 00:40 next day
  assert.equal(r.ok, true);
  assert.equal(r.state.dailyLog["2026-12-02"], 6000);
  assert.equal(r.state.totalFocusSecs, 5000 - 600 + 6000);
  const back = E.setFocusDuration(r.state, "r2", 10);
  assert.equal(back.ok, true);
  assert.equal("2026-12-02" in back.state.dailyLog, false); // emptied day is dropped, nothing negative
  assert.equal(back.state.dailyLog["2026-12-01"], 1500); // 1500 - 600 (moved out) + 600 (back)
});
test("duration: bounds and missing", () => {
  assert.equal(E.setFocusDuration(st(), "zz", 10).error, "missing");
  assert.equal(E.setFocusDuration(st(), "r1", 0).error, "duration");
  assert.equal(E.setFocusDuration(st(), "r1", 721).error, "duration");
  assert.equal(E.setFocusDuration(st(), "r1", NaN).error, "duration");
  assert.equal(E.addFocusMinutes(st(), "r1", -25).error, "duration"); // 25 - 25 = 0
  assert.equal(E.addFocusMinutes(st(), "r1", -24).ok, true);
  assert.equal(E.addFocusMinutes(st(), "r1", NaN).error, "duration");
});

// ---- focus display
test("display options normalize", () => {
  assert.deepEqual(D.normalizeFocusDisplay(null), D.DEFAULT_FOCUS_DISPLAY);
  assert.deepEqual(D.normalizeFocusDisplay({ faceStyle: "flip", autoFullscreen: true, keepAwake: "yes", showSeconds: false, x: 1 }), { faceStyle: "flip", autoFullscreen: true, keepAwake: true, showSeconds: false });
  assert.equal(D.normalizeFocusDisplay({ faceStyle: "neon" }).faceStyle, "digital");
});
test("adjustSession keeps bounds", () => {
  assert.deepEqual(D.adjustSession({ totalSec: 1500, remainingSec: 600 }, 5), { totalSec: 1800, remainingSec: 900 });
  assert.deepEqual(D.adjustSession({ totalSec: 1500, remainingSec: 600 }, -5), { totalSec: 1200, remainingSec: 300 });
  assert.deepEqual(D.adjustSession({ totalSec: 1500, remainingSec: 120 }, -10), { totalSec: 900, remainingSec: 1 });
  assert.deepEqual(D.adjustSession({ totalSec: 100, remainingSec: 50 }, -5), { totalSec: 60, remainingSec: 10 });
  assert.equal(D.adjustSession({ totalSec: 43000, remainingSec: 100 }, 60).totalSec, D.MAX_SESSION_SEC);
  assert.deepEqual(D.adjustSession({ totalSec: 1500, remainingSec: 600 }, NaN), { totalSec: 1500, remainingSec: 600 });
});
test("formatRemaining", () => {
  assert.equal(D.formatRemaining(0), "00:00");
  assert.equal(D.formatRemaining(65), "01:05");
  assert.equal(D.formatRemaining(3725), "1:02:05");
  assert.equal(D.formatRemaining(-5), "00:00");
  assert.equal(D.formatRemaining(61, false), "02");
  assert.equal(D.formatRemaining(3725, false), "1:03"); // rounds minutes up
  assert.equal(D.formatRemaining(3600, false), "1:00");
});

// ---- multi-day range
test("rangeBounds for days and weeks (Saturday weeks)", () => {
  assert.deepEqual(M.rangeBounds("2026-12-03", { unit: "days", count: 3 }), { from: "2026-12-03", to: "2026-12-05", days: 3 });
  assert.deepEqual(M.rangeBounds("2026-12-03", { unit: "weeks", count: 2 }), { from: "2026-11-28", to: "2026-12-11", days: 14 });
  assert.equal(M.rangeBounds("2026-12-03", { unit: "weeks", count: 1 }, 1).from, "2026-11-30");
  assert.deepEqual(M.clampSpec({ unit: "days", count: 99 }), { unit: "days", count: 14 });
  assert.deepEqual(M.clampSpec({ unit: "days", count: 0 }), { unit: "days", count: 2 });
  assert.deepEqual(M.clampSpec({ unit: "weeks", count: 99 }), { unit: "weeks", count: 6 });
  assert.deepEqual(M.clampSpec({ unit: "weeks", count: "x" }), { unit: "weeks", count: 1 });
  assert.equal(M.rangeDays("2026-12-03", { unit: "days", count: 4 }).length, 4);
});
test("stepRange moves by the range and weekRows chunks by 7", () => {
  assert.equal(M.stepRange("2026-12-03", { unit: "days", count: 3 }, 1), "2026-12-06");
  assert.equal(M.stepRange("2026-12-03", { unit: "days", count: 3 }, -1), "2026-11-30");
  assert.equal(M.stepRange("2026-12-03", { unit: "weeks", count: 2 }, 1), "2026-12-12");
  assert.equal(M.stepRange("2026-12-03", { unit: "weeks", count: 2 }, -1), "2026-11-14");
  const rows = M.weekRows("2026-12-03", { unit: "weeks", count: 3 });
  assert.equal(rows.length, 3);
  assert.equal(rows[0][0], "2026-11-28");
  assert.equal(rows[2][6], "2026-12-18");
  assert.equal(M.rangeHas("2026-12-03", { unit: "weeks", count: 1 }, "2026-12-04"), true);
  assert.equal(M.rangeHas("2026-12-03", { unit: "weeks", count: 1 }, "2026-12-05"), false);
});
test("itemsInRange includes spanning items and ignores bad end dates", () => {
  const items = [{ date: "2026-12-01" }, { date: "2026-11-29", endDate: "2026-12-02" }, { date: "2026-12-05" }, { date: "2026-12-03", endDate: "2026-12-01" }, { date: "2026-11-20", endDate: "2026-11-25" }];
  assert.deepEqual(M.itemsInRange(items, "2026-12-01", "2026-12-03").map((i) => i.date), ["2026-12-01", "2026-11-29", "2026-12-03"]);
});
