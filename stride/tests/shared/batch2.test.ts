// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 2: focus statistics, habit actions, tag drop. Pure logic, REAL in Node. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as F from "../../packages/shared/src/utils/focusStats";
import * as H from "../../packages/shared/src/utils/habitActions";
import * as T from "../../packages/shared/src/utils/tagDrop";

const fns = { dayOf: (ms) => new Date(ms).toISOString().slice(0, 10), minuteOf: (ms) => { const d = new Date(ms); return d.getUTCHours() * 60 + d.getUTCMinutes(); } };
const at = (d, h = 12, m = 0) => Date.parse(`${d}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00Z`);

// ---- focus stats
test("bucketStart: Saturday weeks, months, years", () => {
  assert.equal(F.bucketStart("2026-12-03", "week"), "2026-11-28"); // Thursday -> previous Saturday
  assert.equal(F.bucketStart("2026-11-28", "week"), "2026-11-28");
  assert.equal(F.bucketStart("2026-12-03", "week", 1), "2026-11-30"); // Monday start
  assert.equal(F.bucketStart("2026-12-03", "week", 99), "2026-11-28"); // bad value falls back to Saturday
  assert.equal(F.bucketStart("2026-12-03", "month"), "2026-12-01");
  assert.equal(F.bucketStart("2026-12-03", "year"), "2026-01-01");
});
test("focusTrend: buckets oldest first, empty kept, bad records ignored", () => {
  const recs = [
    { startedAt: at("2026-12-02"), durationSec: 1500 },
    { startedAt: at("2026-12-03"), durationSec: 300 },
    { startedAt: at("2026-11-20"), durationSec: 600 },
    { startedAt: at("2026-12-03"), durationSec: 0 },
    { startedAt: at("2026-12-03"), durationSec: NaN },
    { startedAt: at("2025-01-01"), durationSec: 999 },
  ];
  const w = F.focusTrend(recs, "week", 3, "2026-12-03", fns);
  assert.deepEqual(w.map((b) => b.from), ["2026-11-14", "2026-11-21", "2026-11-28"]);
  assert.deepEqual(w.map((b) => b.sec), [600, 0, 1800]); // 11-20 is a Friday: last day of the week that starts Sat 11-14
  assert.deepEqual(w.map((b) => b.sessions), [1, 0, 2]);
  const m = F.focusTrend(recs, "month", 2, "2026-12-03", fns);
  assert.deepEqual(m.map((b) => [b.from, b.to, b.sec]), [["2026-11-01", "2026-11-30", 600], ["2026-12-01", "2026-12-31", 1800]]);
  const y = F.focusTrend(recs, "year", 2, "2026-12-03", fns);
  assert.deepEqual(y.map((b) => [b.from, b.to]), [["2025-01-01", "2025-12-31"], ["2026-01-01", "2026-12-31"]]);
  assert.equal(y[0].sec, 999);
  assert.equal(F.focusTrend([], "week", 0, "2026-12-03", fns).length, 1);
  assert.equal(F.focusTrend([], "week", 500, "2026-12-03", fns).length, 60);
});
test("hourProfile splits a session across hours; mostFocusedHour", () => {
  const p = F.hourProfile([{ startedAt: at("2026-12-03", 9, 50), durationSec: 1200 }, { startedAt: at("2026-12-03", 14, 0), durationSec: 600 }], fns);
  assert.equal(p[9], 600);
  assert.equal(p[10], 600);
  assert.equal(p[14], 600);
  assert.equal(p.reduce((a, b) => a + b, 0), 1800);
  assert.equal(F.mostFocusedHour(p), 9); // tie -> earlier hour
  assert.equal(F.mostFocusedHour(new Array(24).fill(0)), null);
  const wrap = F.hourProfile([{ startedAt: at("2026-12-03", 23, 30), durationSec: 3600 }], fns);
  assert.equal(wrap[23], 1800);
  assert.equal(wrap[0], 1800);
});
test("dayTimeline clips a session that crosses midnight", () => {
  const r = [{ startedAt: at("2026-12-03", 23, 30), durationSec: 3600 }, { startedAt: at("2026-12-03", 8, 0), durationSec: 1500 }];
  const d3 = F.dayTimeline(r, "2026-12-03", fns);
  assert.deepEqual(d3.map((s) => [s.startMin, s.endMin]), [[480, 505], [1410, 1440]]);
  const d4 = F.dayTimeline(r, "2026-12-04", fns);
  assert.deepEqual(d4.map((s) => [s.startMin, s.endMin]), [[0, 30]]);
  assert.deepEqual(F.dayTimeline(r, "2026-12-05", fns), []);
});
test("yearGrid: one cell per day, levels by share of the busiest day", () => {
  const g = F.yearGrid([{ startedAt: at("2026-03-01"), durationSec: 4000 }, { startedAt: at("2026-03-02"), durationSec: 1000 }, { startedAt: at("2026-03-03"), durationSec: 10 }, { startedAt: at("2025-03-03"), durationSec: 9999 }], 2026, fns);
  assert.equal(g.length, 365);
  const by = Object.fromEntries(g.map((c) => [c.day, c]));
  assert.equal(by["2026-03-01"].level, 4);
  assert.equal(by["2026-03-02"].level, 1);
  assert.equal(by["2026-03-03"].level, 1);
  assert.equal(by["2026-03-04"].level, 0);
  assert.equal(F.yearGrid([], 2028, fns).length, 366);
  assert.equal(F.yearGrid([], 2026, fns).every((c) => c.level === 0), true);
});

// ---- habit actions
test("archive and restore keep order and other habits", () => {
  const hs = [{ id: "a" }, { id: "b" }, { id: "c", archived: true }];
  const n = H.setArchived(hs, "b", true);
  assert.deepEqual(H.activeHabits(n).map((h) => h.id), ["a"]);
  assert.deepEqual(H.archivedHabits(n).map((h) => h.id), ["b", "c"]);
  assert.deepEqual(H.activeHabits(H.setArchived(n, "c", false)).map((h) => h.id), ["a", "c"]);
  assert.equal(hs[1].archived, undefined); // input untouched
});
test("frequency parse and format", () => {
  assert.deepEqual(H.parseFrequency("weekly:3"), { kind: "weekly", times: 3 });
  assert.deepEqual(H.parseFrequency("weekly:0"), { kind: "weekly", times: 1 });
  assert.deepEqual(H.parseFrequency("weekly:99"), { kind: "weekly", times: 7 });
  for (const bad of ["daily", "", "weekly", "weekly:x", null, 5, undefined]) assert.deepEqual(H.parseFrequency(bad), { kind: "daily" });
  assert.equal(H.formatFrequency({ kind: "weekly", times: 3 }), "weekly:3");
  assert.equal(H.formatFrequency({ kind: "weekly", times: 12 }), "weekly:7");
  assert.equal(H.formatFrequency({ kind: "daily" }), "daily");
});
test("weekProgress and isDueOn: 3 times a week, Saturday week start", () => {
  // 2026-11-28 is a Saturday: week = 11-28 .. 12-04
  const h = { id: "h", frequency: "weekly:3" };
  const map = { h: { "2026-11-28": true, "2026-11-30": true, "2026-11-27": true } }; // 11-27 is the previous week
  assert.deepEqual(H.weekProgress(h, map, "2026-12-03"), { done: 2, goal: 3, met: false });
  assert.equal(H.isDueOn(h, map, "2026-12-03"), true);
  const map2 = { h: { ...map.h, "2026-12-01": true } };
  assert.equal(H.weekProgress(h, map2, "2026-12-03").met, true);
  assert.equal(H.isDueOn(h, map2, "2026-12-03"), false);
  assert.equal(H.isDueOn(h, map2, "2026-12-01"), true); // a checked day stays visible
  assert.equal(H.isDueOn({ id: "d" }, {}, "2026-12-03"), true);
  assert.equal(H.isDueOn({ id: "d", archived: true }, {}, "2026-12-03"), false);
  assert.equal(H.weekProgress({ id: "d" }, {}, "2026-12-03").goal, 7);
});
test("measured habit counts only at the target", () => {
  const h = { id: "w", target: 8, frequency: "weekly:2" };
  assert.equal(H.isChecked(7, 8), false);
  assert.equal(H.isChecked(8, 8), true);
  assert.equal(H.isChecked(true, 8), true);
  assert.equal(H.isChecked(0), false);
  assert.equal(H.isChecked(3), true);
  assert.equal(H.weekProgress(h, { w: { "2026-12-01": 7, "2026-12-02": 9 } }, "2026-12-03").done, 1);
});
test("check-in methods", () => {
  const plain = { id: "p" };
  assert.equal(H.applyCheckIn(plain, undefined, "auto"), true);
  assert.equal(H.applyCheckIn(plain, true, "auto"), null);
  assert.equal(H.applyCheckIn(plain, undefined, "all"), true);
  assert.equal(H.applyCheckIn(plain, undefined, "manual", 2), true);
  assert.equal(H.applyCheckIn(plain, true, "manual", 0), null);
  const m = { id: "m", target: 30 }; // step 3
  assert.equal(H.applyCheckIn(m, undefined, "auto"), 3);
  assert.equal(H.applyCheckIn(m, 29, "auto"), 30); // capped
  assert.equal(H.applyCheckIn(m, 30, "auto"), 30);
  assert.equal(H.applyCheckIn(m, true, "auto"), 30);
  assert.equal(H.applyCheckIn({ id: "s", target: 3 }, 1, "auto"), 2); // step floor of 1
  assert.equal(H.applyCheckIn(m, 5, "all"), 30);
  assert.equal(H.applyCheckIn(m, 5, "manual", 12.345), 12.35);
  assert.equal(H.applyCheckIn(m, 5, "manual", -1), null);
  assert.equal(H.applyCheckIn(m, 5, "manual", NaN), null);
});
test("setCheck copies, removes, and drops empty entries", () => {
  const a = { h: { d1: true } };
  const b = H.setCheck(a, "h", "d2", 5);
  assert.deepEqual(b, { h: { d1: true, d2: 5 } });
  assert.deepEqual(a, { h: { d1: true } });
  assert.deepEqual(H.setCheck(b, "h", "d1", null), { h: { d2: 5 } });
  assert.deepEqual(H.setCheck({ h: { d1: true } }, "h", "d1", null), {});
  assert.deepEqual(H.setCheck(undefined, "h", "d1", true), { h: { d1: true } });
});
test("reminder times", () => {
  assert.deepEqual(H.normalizeReminderTimes(["21:00", "08:30", "21:00", "24:00", "8:00", 5, "07:15", "12:00", "13:00", "14:00"]), ["07:15", "08:30", "12:00", "13:00", "14:00"]);
  assert.deepEqual(H.normalizeReminderTimes("x"), []);
});

// ---- tag drop
const tk = () => [{ id: "1", tags: [] }, { id: "2", tags: ["work"] }, { id: "3", tags: ["work/a", "work"], done: true }];
test("dropOnTag adds the tag and its parents, once, only to chosen tasks", () => {
  const src = tk();
  const r = T.dropOnTag(src, ["1", "2", "9"], "#Work/B", 77);
  assert.deepEqual(r.tasks[0].tags, ["work", "work/b"]);
  assert.deepEqual(r.tasks[1].tags, ["work", "work/b"]);
  assert.equal(r.tasks[0].modifiedAt, 77);
  assert.equal(r.tasks[2], src[2]);
  assert.deepEqual(r.changed, ["1", "2"]);
  assert.deepEqual(src[0].tags, []);
  const again = T.dropOnTag(r.tasks, ["1"], "work/b", 99);
  assert.deepEqual(again.changed, []);
  assert.equal(again.tasks[0].modifiedAt, 77);
  assert.deepEqual(T.dropOnTag(src, ["1"], "bad//tag", 1).changed, []);
  assert.deepEqual(T.dropOnTag(src, ["1"], "  ", 1).changed, []);
});
test("removeTagFrom removes only that tag", () => {
  const r = T.removeTagFrom(tk(), ["3", "1"], "work/a", 5);
  assert.deepEqual(r.tasks[2].tags, ["work"]);
  assert.deepEqual(r.changed, ["3"]);
});
test("renameTagOnTasks moves children, adds new parents, refuses bad moves", () => {
  const r = T.renameTagOnTasks(tk(), "work", "job/main", 8);
  assert.equal(r.ok, true);
  assert.deepEqual(r.tasks[1].tags, ["job/main", "job"]);
  assert.deepEqual(r.tasks[2].tags, ["job/main/a", "job/main", "job"]);
  assert.deepEqual(r.tasks[0].tags, []);
  assert.deepEqual(r.changed, ["2", "3"]);
  assert.equal(T.renameTagOnTasks(tk(), "work", "work", 1).ok, false);
  assert.equal(T.renameTagOnTasks(tk(), "work", "work/inner", 1).ok, false);
  assert.equal(T.renameTagOnTasks(tk(), "work", "a//b", 1).ok, false);
  assert.equal(T.renameTagOnTasks(tk(), "", "x", 1).ok, false);
  // merge into an existing tag does not duplicate
  const m = T.renameTagOnTasks([{ id: "x", tags: ["a", "b"] }], "a", "b", 1);
  assert.deepEqual(m.tasks[0].tags, ["b"]);
});
test("tagCounts and sort modes", () => {
  const tasks = [
    { id: "1", tags: ["a", "b"], modifiedAt: 10 },
    { id: "2", tags: ["a", "a"], modifiedAt: 30 },
    { id: "3", tags: ["c"], modifiedAt: 20, done: true },
  ];
  assert.deepEqual(T.tagCounts(tasks), { a: 2, b: 1 });
  assert.deepEqual(T.tagCounts(tasks, true), { a: 2, b: 1, c: 1 });
  assert.deepEqual(T.sortTagNames(["b", "c", "a", "b"], "name"), ["a", "b", "c"]);
  assert.deepEqual(T.sortTagNames(["c", "b", "a"], "count", tasks), ["a", "b", "c"]);
  assert.deepEqual(T.sortTagNames(["c", "b", "a"], "recent", tasks), ["a", "c", "b"]);
  assert.deepEqual(T.sortTagNames(["b", "a"], "recent"), ["a", "b"]);
});
