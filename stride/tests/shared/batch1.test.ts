// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 1: progress, stats overview, daily review, bulk postpone, extra zones, hub search. Pure logic, REAL in Node.
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "../../packages/shared/src/utils/taskProgress";
import * as S from "../../packages/shared/src/utils/statsOverview";
import * as R from "../../packages/shared/src/utils/dailyReview";
import * as B from "../../packages/shared/src/utils/bulkPostpone";
import * as Z from "../../packages/shared/src/utils/extraTimezone";
import * as H from "../../packages/shared/src/utils/hubSearch";

// ---- progress
test("progress: auto from leaf check items, parents count through children", () => {
  const t = { done: false, subtasks: [{ done: true }, { done: false, subtasks: [{ done: true }, { done: false }] }] };
  assert.deepEqual(P.leafCounts(t.subtasks), { done: 2, total: 3 });
  assert.equal(P.progressOf(t), 67);
});
test("progress: no items is 0, done task is 100, manual wins and is clamped", () => {
  assert.equal(P.progressOf({ done: false }), 0);
  assert.equal(P.progressOf({ done: true, subtasks: [{ done: false }] }), 100);
  assert.equal(P.progressOf({ done: false, subtasks: [{ done: true }], progress: 30 }), 30);
  assert.equal(P.progressOf({ done: false, progress: 250 }), 100);
  assert.equal(P.progressOf({ done: false, progress: -5 }), 0);
  assert.equal(P.progressOf({ done: false, subtasks: [{ done: true }], progress: null }), 100);
});
test("progress: setManualProgress, step, group", () => {
  assert.deepEqual(P.setManualProgress(null), { progress: null });
  assert.deepEqual(P.setManualProgress(44.6), { progress: 45 });
  assert.deepEqual(P.setManualProgress(NaN), { progress: 0 });
  assert.deepEqual(P.stepProgress({ done: false, progress: 95 }, 1), { progress: 100 });
  assert.deepEqual(P.stepProgress({ done: false, progress: 5 }, -1), { progress: 0 });
  assert.equal(P.groupProgress([]), 0);
  assert.equal(P.groupProgress([{ done: true }, { done: false, progress: 50 }]), 75);
});

// ---- overview
const dayOfMs = (ms) => new Date(ms).toISOString().slice(0, 10); // UTC for a stable test
const at = (d, h = 12) => Date.parse(`${d}T${String(h).padStart(2, "0")}:00:00Z`);
test("overview: counts in range, series per day, best day", () => {
  const tasks = [
    { done: true, completedOn: "2026-12-01", createdAt: at("2026-11-30") },
    { done: true, completedAt: at("2026-12-02") },
    { done: true, completedAt: at("2026-12-02", 20) },
    { done: true, completedOn: "2026-11-20" }, // outside
    { done: false, createdAt: at("2026-12-02") },
  ];
  const focus = [{ startedAt: at("2026-12-01"), durationSec: 1500 }, { startedAt: at("2026-12-02"), durationSec: 600 }, { startedAt: at("2026-12-02"), durationSec: 0 }, { startedAt: at("2026-10-01"), durationSec: 999 }];
  const habits = { h1: { "2026-12-01": true, "2026-12-02": 0 }, h2: { "2026-12-01": 3, "2026-12-02": true }, h3: { "2026-12-01": false } };
  const o = S.overview(tasks, focus, habits, { from: "2026-11-30", to: "2026-12-02", dayOfMs });
  assert.equal(o.days, 3);
  assert.equal(o.completed, 3);
  assert.equal(o.created, 2);
  assert.equal(o.focusSec, 2100);
  assert.equal(o.focusSessions, 2);
  assert.equal(o.habitLogs, 3); // d1: h1,h2; d2: h2
  assert.equal(o.bestDay, "2026-12-02");
  assert.deepEqual(o.series.map((s) => s.day), ["2026-11-30", "2026-12-01", "2026-12-02"]);
});
test("overview: swapped range, empty data, span cap", () => {
  const o = S.overview([], [], {}, { from: "2026-12-05", to: "2026-12-01", dayOfMs });
  assert.equal(o.from, "2026-12-01");
  assert.equal(o.completed, 0);
  assert.equal(o.bestDay, null);
  const big = S.overview([], [], {}, { from: "2000-01-01", to: "2026-12-01", dayOfMs });
  assert.equal(big.days, 800);
  assert.equal(big.to, "2026-12-01");
});
test("overview: compare to previous range of equal length", () => {
  const tasks = [{ done: true, completedOn: "2026-12-02" }, { done: true, completedOn: "2026-12-02" }, { done: true, completedOn: "2026-11-30" }];
  const c = S.compareToPrevious(tasks, [], {}, { from: "2026-12-01", to: "2026-12-02", dayOfMs });
  assert.equal(c.current.completed, 2);
  assert.equal(c.previous.from, "2026-11-29");
  assert.equal(c.previous.completed, 1);
  assert.deepEqual(c.completedDelta, { abs: 1, pct: 100 });
  assert.deepEqual(c.focusDelta, { abs: 0, pct: null });
  assert.equal(S.formatFocus(59), "0m");
  assert.equal(S.formatFocus(3600 + 5 * 60), "1h 5m");
});

// ---- daily review
const T = (id, o = {}) => ({ id, title: id, done: false, ...o });
test("planDay: buckets, sorting, estimate floor, capacity", () => {
  const tasks = [
    T("a", { dueDate: "2026-12-01", priority: "low", estimateMin: 30 }),
    T("b", { dueDate: "2026-11-28", priority: "high", estimateMin: 600 }),
    T("c", { dueDate: "2026-12-03", priority: "high" }),
    T("d", { dueDate: "2026-12-03", priority: "low", estimateMin: 15 }),
    T("e", { priority: "high" }),
    T("f", { priority: "none" }),
    T("g", { done: true, dueDate: "2026-12-03" }),
  ];
  const p = R.planDay(tasks, "2026-12-03", 480);
  assert.deepEqual(p.overdue.map((t) => t.id), ["b", "a"]);
  assert.deepEqual(p.dueToday.map((t) => t.id), ["c", "d"]);
  assert.deepEqual(p.candidates.map((t) => t.id), ["e"]);
  assert.equal(p.plannedMin, 645);
  assert.equal(p.unestimated, 1);
  assert.equal(p.overByMin, 165);
});
test("reviewDay: completed vs still open, percent", () => {
  const tasks = [T("a", { done: true, completedOn: "2026-12-03" }), T("b", { dueDate: "2026-12-03", priority: "high" }), T("c", { dueDate: "2026-12-03" }), T("d", { done: true, completedOn: "2026-12-02" })];
  const r = R.reviewDay(tasks, "2026-12-03");
  assert.equal(r.completed.length, 1);
  assert.deepEqual(r.stillOpen.map((t) => t.id), ["b", "c"]);
  assert.equal(r.completionPct, 33);
  assert.equal(R.reviewDay([], "2026-12-03").completionPct, 0);
});
test("review reminder: normalize and due rule", () => {
  assert.deepEqual(R.normalizeReviewReminder(null), { enabled: false, timeMin: 1200, weekdays: [] });
  const c = R.normalizeReviewReminder({ enabled: true, timeMin: 99999, weekdays: [6, 6, 9, 0, "x"] });
  assert.deepEqual(c, { enabled: true, timeMin: 1439, weekdays: [0, 6] });
  const on = { enabled: true, timeMin: 1200, weekdays: [] };
  assert.equal(R.reviewReminderDue(on, "2026-12-03", 4, 1199, null), false);
  assert.equal(R.reviewReminderDue(on, "2026-12-03", 4, 1200, null), true);
  assert.equal(R.reviewReminderDue(on, "2026-12-03", 4, 1400, "2026-12-03"), false); // once a day
  assert.equal(R.reviewReminderDue(on, "2026-12-03", 4, 1400, "2026-12-02"), true); // late open still fires
  assert.equal(R.reviewReminderDue({ ...on, weekdays: [6] }, "2026-12-03", 4, 1300, null), false);
  assert.equal(R.reviewReminderDue({ ...on, enabled: false }, "2026-12-03", 4, 1300, null), false);
  assert.equal(R.daysSince("2026-12-01", "2026-12-03"), 2);
  assert.equal(R.daysSince("2026-12-05", "2026-12-03"), 0);
});

// ---- bulk postpone
test("postpone: shift days, count and modifiedAt, start/end follow, inverse restores", () => {
  const tasks = [
    { id: "a", dueDate: "2026-12-03", startDate: "2026-12-02", endDate: "2026-12-04", dueChangeCount: 1 },
    { id: "b", dueDate: "2026-12-10" },
    { id: "x", dueDate: "2026-12-03" },
  ];
  const r = B.postponeTasks(tasks, ["a", "b"], { days: 2 }, 555);
  assert.equal(r.tasks[0].dueDate, "2026-12-05");
  assert.equal(r.tasks[0].startDate, "2026-12-04");
  assert.equal(r.tasks[0].endDate, "2026-12-06");
  assert.equal(r.tasks[0].dueChangeCount, 2);
  assert.equal(r.tasks[0].modifiedAt, 555);
  assert.equal(r.tasks[1].dueChangeCount, 1);
  assert.equal(r.tasks[2], tasks[2]); // untouched
  assert.deepEqual(B.undoPostpone(r.tasks, r.inverse), tasks);
});
test("postpone: skips done, no date, missing, unchanged; never mutates input", () => {
  const tasks = [{ id: "d", done: true, dueDate: "2026-12-03" }, { id: "n" }, { id: "k", dueDate: "2026-12-03" }];
  const copy = JSON.parse(JSON.stringify(tasks));
  const r = B.postponeTasks(tasks, ["d", "n", "k", "zz"], { days: 0 }, 1);
  assert.deepEqual(r.skipped.map((s) => `${s.id}:${s.reason}`).sort(), ["d:done", "k:unchanged", "n:no-date", "zz:missing"]);
  assert.equal(r.inverse.length, 0);
  assert.deepEqual(tasks, copy);
});
test("postpone: skips Friday (weekend) and moves to a chosen day", () => {
  // 2026-12-03 is a Thursday; +1 is Friday (5) -> next day Saturday
  assert.equal(B.shiftPostponeDay("2026-12-03", 1, [5]), "2026-12-05");
  assert.equal(B.shiftPostponeDay("2026-12-03", 1, []), "2026-12-04");
  assert.equal(B.shiftPostponeDay("2026-12-05", -1, [5]), "2026-12-03"); // backwards skips too
  assert.equal(B.shiftPostponeDay("bad", 1), "bad");
  const r = B.postponeTasks([{ id: "a", dueDate: "2026-12-01", endDate: "2026-12-02" }, { id: "b", dueDate: "2026-12-08" }], ["a", "b"], { toDay: "2026-12-04", skipWeekdays: [5] }, 9);
  assert.equal(r.tasks[0].dueDate, "2026-12-05");
  assert.equal(r.tasks[0].endDate, "2026-12-06");
  assert.equal(r.tasks[1].dueDate, "2026-12-05"); // moved earlier by 3 days
});

// ---- extra zones
test("zones: validation and normalization", () => {
  assert.equal(Z.isValidZone("Africa/Cairo"), true);
  assert.equal(Z.isValidZone("Nope/Zone"), false);
  assert.equal(Z.isValidZone(5), false);
  assert.deepEqual(Z.normalizeExtraZones(["Europe/London", "Europe/London", "Africa/Cairo", "Bad/Zone", "Asia/Tokyo", "America/New_York"], "Africa/Cairo"), ["Europe/London", "Asia/Tokyo"]);
  assert.deepEqual(Z.normalizeExtraZones("x", "UTC"), []);
});
test("zones: columns with day offsets (Cairo base, winter)", () => {
  // 2026-01-15: Cairo UTC+2, Tokyo UTC+9 (+7h), London UTC+0 (-2h)
  const cols = Z.extraZoneColumns("2026-01-15", "Africa/Cairo", ["Asia/Tokyo", "Europe/London"], [0, 9, 20]);
  assert.equal(cols.length, 2);
  assert.deepEqual(cols[0].hours, [{ time: "07:00", dayOffset: 0 }, { time: "16:00", dayOffset: 0 }, { time: "03:00", dayOffset: 1 }]);
  assert.deepEqual(cols[1].hours, [{ time: "22:00", dayOffset: -1 }, { time: "07:00", dayOffset: 0 }, { time: "18:00", dayOffset: 0 }]);
});
test("zones: DST gap hour is skipped in the base zone; 24 hours otherwise", () => {
  // America/New_York 2026-03-08: 02:00 does not exist
  const c = Z.extraZoneColumns("2026-03-08", "America/New_York", ["Europe/London"]);
  assert.equal(c[0].hours.length, 23);
  const n = Z.extraZoneColumns("2026-06-01", "America/New_York", ["Europe/London"]);
  assert.equal(n[0].hours.length, 24);
  assert.deepEqual(Z.extraZoneColumns("2026-06-01", "UTC", []), []);
  assert.equal(Z.zoneOffsetMinutes("Asia/Tokyo", Date.parse("2026-01-15T00:00:00Z")), 540);
  assert.equal(Z.zoneOffsetMinutes("America/New_York", Date.parse("2026-07-15T12:00:00Z")), -240);
});

// ---- hub search
const items = [
  { kind: "task", id: "t1", title: "Buy milk" },
  { kind: "note", id: "n1", title: "Milk recipes", body: "Use two cups of milk and one egg for the batter." },
  { kind: "course", id: "c1", title: "Dairy basics", body: "" },
  { kind: "journal", id: "j1", title: "2026-12-01", body: "Bought some milk, felt good." },
  { kind: "task", id: "t2", title: "milk", archived: true },
  { kind: "task", id: "t3", title: "اشتري حليب" },
  { kind: "note", id: "n2", title: "ملاحظات", body: "الحَليب مهم" },
];
test("hub: ranks exact, prefix, word, contains, then body; order by kind within a rank", () => {
  const h = H.searchHub("milk", items);
  assert.deepEqual(h.map((x) => x.id), ["n1", "t1", "j1"]); // n1 prefix(1), t1 word(2), j1 body(4); archived t2 hidden
  assert.equal(h[2].snippet.includes("milk"), true);
  assert.equal(H.searchHub("milk", items, { includeArchived: true })[0].id, "t2"); // exact first
});
test("hub: Arabic diacritics and alef variants match", () => {
  const h = H.searchHub("حليب", items);
  assert.deepEqual(h.map((x) => x.id), ["t3", "n2"]);
});
test("hub: empty query, kinds filter, limits, grouping", () => {
  assert.deepEqual(H.searchHub("  ", items), []);
  assert.deepEqual(H.searchHub("milk", items, { kinds: ["task"] }).map((x) => x.id), ["t1"]);
  assert.equal(H.searchHub("milk", items, { limit: 1 }).length, 1);
  assert.equal(H.searchHub("milk", items, { perKind: 1, includeArchived: true }).filter((x) => x.kind === "task").length, 1);
  const g = H.groupHits(H.searchHub("milk", items));
  assert.deepEqual(g.map((x) => x.kind), ["task", "note", "journal"]);
});
test("hub: result is a valid link target", async () => {
  const L = await import("../../packages/shared/src/utils/links");
  const h = H.searchHub("buy", items)[0];
  assert.equal(L.formatLink(h.kind, h.id).length > 0, true);
  assert.deepEqual(L.parseLink(L.formatLink(h.kind, h.id)), { kind: "task", id: "t1" });
});
