// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Run under TZ=America/Los_Angeles, Africa/Cairo, Pacific/Auckland (and UTC). Tests that name a timezone in settings must not depend on TZ; the "device zone" test follows TZ.
import test from "node:test";
import assert from "node:assert/strict";
import * as P from "./notificationPlan";
import { normalizeMobileSettings, shouldNotify } from "./mobileSettings";

const NOW = Date.UTC(2026, 10, 30, 8, 0); // 2026-11-30 10:00 Cairo = 00:00 Los Angeles (Mon) = 21:00 Auckland
const S = (n = {}, tz = "Africa/Cairo") => normalizeMobileSettings({ notifications: { enabled: true, ...n }, datetime: { timezone: tz } });
const task = (id, o = {}) => ({ id, title: id, ...o });
const ids = (p) => p.map((x) => x.id);
const inp = (tasks, settings, extra = {}) => ({ tasks, settings, nowMs: NOW, ...extra });

test("zonedToEpoch: known zones, DST gap and overlap", () => {
  assert.equal(P.zonedToEpoch("2026-12-01", 14 * 60, "Africa/Cairo"), Date.UTC(2026, 11, 1, 12, 0));
  assert.equal(P.zonedToEpoch("2026-12-01", 14 * 60, "America/Los_Angeles"), Date.UTC(2026, 11, 1, 22, 0));
  assert.equal(P.zonedToEpoch("2026-12-01", 14 * 60, "Pacific/Auckland"), Date.UTC(2026, 11, 1, 1, 0));
  assert.equal(P.zonedToEpoch("2026-03-08", 150, "America/Los_Angeles"), Date.UTC(2026, 2, 8, 10, 30)); // 02:30 does not exist: 03:30 PDT
  assert.equal(P.zonedToEpoch("2026-11-01", 90, "America/Los_Angeles"), Date.UTC(2026, 10, 1, 8, 30)); // 01:30 happens twice: the first (PDT)
  assert.equal(P.zonedToEpoch("2026-03-07", 150, "America/Los_Angeles"), Date.UTC(2026, 2, 7, 10, 30)); // normal day, PST
  const l = new Date(2026, 5, 15, 9, 30).getTime(); assert.equal(P.zonedToEpoch("2026-06-15", 570, null), l); // device zone follows TZ
});
test("task reminders: fire times per zone, offsets, aliases, date-only rules", () => {
  const t = task("a", { dueDate: "2026-12-01", dueTime: "14:00", reminder: "15m", reminderList: ["60m", "at_time", "1d", "bogus", "none"] });
  const exp = { "Africa/Cairo": Date.UTC(2026, 11, 1, 12, 0), "America/Los_Angeles": Date.UTC(2026, 11, 1, 22, 0), "Pacific/Auckland": Date.UTC(2026, 11, 1, 1, 0) };
  for (const tz of Object.keys(exp)) {
    const p = P.buildPlan(inp([t], S({ dueToday: false, overdue: false }, tz))).filter((x) => x.kind === "taskReminder");
    assert.deepEqual(p.map((x) => x.fireAt).sort((a, b) => a - b), [1440, 60, 15, 0].map((m) => exp[tz] - m * 60000).filter((t) => t > NOW).sort((a, b) => a - b), tz);
    assert.equal(new Set(ids(p)).size, tz === 'Pacific/Auckland' ? 3 : 4);
  }
  const alias = P.buildPlan(inp([task("b", { dueDate: "2026-12-01", dueTime: "14:00", reminderList: ["before15", "before60", "beforeDay"] })], S()));
  assert.equal(alias.filter((x) => x.kind === "taskReminder").length, 3);
  const dateOnly = P.buildPlan(inp([task("c", { dueDate: "2026-12-01", reminderList: ["at_time", "15m", "60m", "1d"] })], S({ dueToday: false })));
  assert.deepEqual(dateOnly.filter((x) => x.kind === "taskReminder").map((x) => x.fireAt).sort(), [Date.UTC(2026, 11, 1, 7, 0)]); // 09:00 Cairo, "at_time" and "1d" only
  assert.equal(P.reminderOffsetMinutes("x"), null); assert.equal(P.reminderOffsetMinutes("toString"), null);
});
test("what is skipped: done, trashed, past, no reminder, bad dates", () => {
  const mk = (o) => task("x", { dueDate: "2026-12-01", dueTime: "14:00", reminder: "at_time", ...o });
  for (const o of [{ done: true }, { status: "trash" }, { status: "wontdo" }, { dueDate: "2026-11-30", dueTime: "09:00" }, { reminder: "none" }, { dueDate: "bad" }, { dueDate: null }]) assert.equal(P.buildPlan(inp([mk(o)], S({ dueToday: false, overdue: false }))).filter((x) => x.kind === "taskReminder").length, 0, JSON.stringify(o));
  assert.equal(P.buildPlan(inp([mk({})], S({ dueToday: false, overdue: false }))).length, 1);
});
test("master switch and per-kind toggles (and agreement with shouldNotify)", () => {
  const tasks = [task("a", { dueDate: "2026-12-01", dueTime: "14:00", reminder: "at_time" }), task("o", { dueDate: "2026-11-20" })];
  const habits = [{ id: "h", nameEn: "Read", nameAr: "قراءة" }], courses = [{ id: "c", name: "Math", remaining: 3 }];
  const on = S({ dailyDigest: true }); const all = P.buildPlan(inp(tasks, on, { habits, courses }));
  assert.deepEqual([...new Set(all.map((x) => x.kind))].sort(), ["course", "digest", "dueToday", "habit", "overdue", "taskReminder"]);
  assert.deepEqual(P.buildPlan(inp(tasks, S({ enabled: false, dailyDigest: true }), { habits, courses })), []);
  const map = { taskReminders: "taskReminder", dueToday: "dueToday", overdue: "overdue", habits: "habit", courses: "course", dailyDigest: "digest" };
  for (const [flag, kind] of Object.entries(map)) {
    const p = P.buildPlan(inp(tasks, S({ dailyDigest: true, [flag]: false }), { habits, courses })); assert.ok(!p.some((x) => x.kind === kind), flag); assert.ok(p.length > 0);
    assert.equal(P.kindEnabled(S({ [flag]: false }), kind), shouldNotify(S({ [flag]: false }), kind, NOW)); assert.equal(P.kindEnabled(S({}), kind), shouldNotify(S({}), kind, NOW));
  }
  assert.equal(P.buildPlan(inp(tasks, S({ dailyDigest: false }), { habits, courses })).some((x) => x.kind === "digest"), false);
});
test("quiet hours: shift to the end of the window (default), drop on request, no reminder after due", () => {
  const q = { quietHours: true, quietStart: "22:00", quietEnd: "07:00", dueToday: false, overdue: false };
  const t = (time, code = "at_time") => task("q", { dueDate: "2026-12-01", dueTime: time, reminder: code });
  const p1 = P.buildPlan(inp([t("23:30")], S(q))); // due inside quiet time: shifted time would pass due, so dropped
  assert.equal(p1.length, 0);
  const p2 = P.buildPlan(inp([{ ...t("07:30", "1d"), dueDate: "2026-12-02" }], S(q))); // fire 2026-12-01 07:30 is fine (quiet ended 07:00)
  assert.equal(p2.length, 1); assert.equal(p2[0].fireAt, Date.UTC(2026, 11, 1, 5, 30));
  const p3 = P.buildPlan(inp([t("07:30", "60m")], S(q))); // fire 06:30 in quiet window, shifted to 07:00, before due 07:30
  assert.equal(p3.length, 1); assert.equal(p3[0].fireAt, Date.UTC(2026, 11, 1, 5, 0));
  assert.equal(P.buildPlan(inp([t("07:30", "60m")], S(q)), { quietPolicy: "drop" }).length, 0);
  const dig = P.buildPlan(inp([task("d", { dueDate: "2026-12-01" })], S({ ...q, dailyDigest: true, dailyDigestTime: "06:00", dueToday: false })));
  const d = dig.find((x) => x.kind === "digest"); assert.equal(d.fireAt, Date.UTC(2026, 11, 1, 5, 0)); // 06:00 shifted to 07:00 Cairo
  const none = P.buildPlan(inp([t("23:30")], S({ ...q, quietHours: false }))); assert.equal(none.length, 1);
  const eq = P.buildPlan(inp([t("23:30")], S({ ...q, quietStart: "08:00", quietEnd: "08:00" }))); assert.equal(eq.length, 1); // start == end: no quiet window
  const lat = P.buildPlan(inp([t("07:30", "60m")], S(q, "America/Los_Angeles"))); assert.equal(lat[0].fireAt, Date.UTC(2026, 11, 1, 15, 0)); // zone-specific quiet window uses the settings zone
});
test("grouped kinds: dueToday, overdue, digest content in EN and AR", () => {
  const tasks = ["a", "b", "c", "d"].map((i) => task(i, { dueDate: "2026-12-01", title: "Task " + i })).concat([task("old", { dueDate: "2026-11-25", title: "Old" })]);
  const p = P.buildPlan(inp(tasks, S({ dailyDigest: true })));
  const dt = p.find((x) => x.id === "dueToday:2026-12-01"); assert.equal(dt.fireAt, Date.UTC(2026, 11, 1, 6, 30)); assert.equal(dt.title.en, "4 tasks due today"); assert.equal(dt.title.ar, "٤ مهام مستحقة اليوم"); assert.equal(dt.body.en, "Task a, Task b, Task c +1"); assert.ok(dt.body.ar.includes("+١"));
  assert.deepEqual(p.filter((x) => x.kind === "overdue").map((x) => x.id), ["overdue:2026-12-01", "overdue:2026-12-02"]);
  const dg = p.find((x) => x.id === "digest:2026-12-01"); assert.equal(dg.body.en, "4 due"); const dg0 = p.find((x) => x.id === "digest:2026-11-30"); assert.equal(dg0, undefined); // 08:00 Cairo today is already past
  const l = P.localize(dt, "ar"); assert.equal(l.title, dt.title.ar); assert.equal(P.arNum(2026), "٢٠٢٦");
  assert.ok(dt.title.en && dt.title.ar && dt.body.en && dt.body.ar);
});
test("habits and courses", () => {
  const habits = [{ id: "h1", nameEn: "Read" }, { id: "h2", name: "Run" }, { id: "h3", nameEn: "Old", archived: true }];
  const p = P.buildPlan(inp([], S(), { habits, habitDone: (id, day) => id === "h1" && day === "2026-11-30" }));
  const h = p.filter((x) => x.kind === "habit"); assert.equal(h.length, 3); assert.equal(h[0].body.en, "Run"); assert.equal(h[1].body.en, "Read, Run"); assert.equal(h[0].fireAt, Date.UTC(2026, 10, 30, 18, 0));
  assert.equal(P.buildPlan(inp([], S(), { habits: [{ id: "h", name: "x" }], habitDone: () => true })).length, 0);
  const c = P.buildPlan(inp([], S(), { courses: [{ id: "a", name: "A", remaining: 2 }, { id: "b", name: "B", nameAr: "ب", remaining: 0 }] })).filter((x) => x.kind === "course");
  assert.equal(c.length, 3); assert.ok(c.every((x) => x.data.courseId === "a")); assert.equal(P.buildPlan(inp([], S(), { courses: [{ id: "b", name: "B", remaining: 0 }] })).length, 0);
});
test("cap at 64 keeps the soonest, ordered, unique ids; options respected", () => {
  const tasks = Array.from({ length: 200 }, (_, i) => task("t" + i, { dueDate: "2026-12-" + String((i % 25) + 1).padStart(2, "0"), dueTime: "10:00", reminder: "at_time" }));
  const p = P.buildPlan(inp(tasks, S({ dueToday: false, overdue: false })));
  assert.equal(p.length, 64); assert.equal(new Set(ids(p)).size, 64); for (let i = 1; i < p.length; i++) assert.ok(p[i - 1].fireAt <= p[i].fireAt);
  const all = P.buildPlan(inp(tasks, S({ dueToday: false, overdue: false })), { maxItems: 500, horizonDays: 60 }); assert.equal(all.length, 64);
  const soonest = all.slice(0, 64).map((x) => x.id); assert.deepEqual(ids(p), soonest);
  assert.equal(P.buildPlan(inp(tasks, S({ dueToday: false, overdue: false })), { maxItems: 0 }).length, 0); assert.equal(P.MAX_SCHEDULED, 64);
  const dup = P.buildPlan(inp([task("same", { dueDate: "2026-12-01", dueTime: "10:00", reminder: "at_time", reminderList: ["at_time"] })], S({ dueToday: false })));
  assert.equal(dup.filter((x) => x.kind === "taskReminder").length, 1);
  assert.deepEqual(ids(P.buildPlan(inp(tasks, S({ dueToday: false, overdue: false })))), ids(P.buildPlan(inp([...tasks].reverse(), S({ dueToday: false, overdue: false })))));
});
test("diff: new, kept, changed and removed ids", () => {
  const a = task("a", { dueDate: "2026-12-01", dueTime: "14:00", reminder: "at_time" }), b = task("b", { dueDate: "2026-12-02", dueTime: "09:00", reminder: "at_time" });
  const cfg = S({ dueToday: false, overdue: false }); const prev = P.buildPlan(inp([a, b], cfg));
  const same = P.diffPlans(P.planIndex(prev), prev); assert.deepEqual([same.cancel, same.schedule, same.changed], [[], [], []]); assert.equal(same.keep.length, 2);
  const next = P.buildPlan(inp([{ ...a, title: "A renamed" }, task("c", { dueDate: "2026-12-03", dueTime: "09:00", reminder: "at_time" })], cfg));
  const d = P.diffPlans(P.planIndex(prev), next);
  assert.deepEqual(d.changed, [prev[0].id]); assert.ok(d.cancel.includes(prev[0].id) && d.cancel.includes(prev[1].id)); assert.equal(d.schedule.length, 2); assert.deepEqual(d.keep, []);
  const first = P.diffPlans(null, prev); assert.equal(first.schedule.length, 2); assert.deepEqual(first.cancel, []);
  const off = P.diffPlans(P.planIndex(prev), []); assert.equal(off.cancel.length, 2);
  const moved = P.buildPlan(inp([{ ...a, dueTime: "15:00" }, b], cfg)); const dm = P.diffPlans(P.planIndex(prev), moved); assert.equal(dm.keep.length, 1); assert.equal(dm.schedule.length, 1);
});
test("plan is deterministic and does not mutate input", () => {
  const tasks = [task("a", { dueDate: "2026-12-01", dueTime: "14:00", reminder: "15m", reminderList: ["60m"] })]; const snap = JSON.stringify(tasks); const st = S({ dailyDigest: true }); const sn = JSON.stringify(st);
  const a = P.buildPlan(inp(tasks, st)), b = P.buildPlan(inp(tasks, st)); assert.deepEqual(a, b); assert.equal(JSON.stringify(tasks), snap); assert.equal(JSON.stringify(st), sn);
  const dev = normalizeMobileSettings({ notifications: { enabled: true, dueToday: false, overdue: false }, datetime: { timezone: null } });
  const p = P.buildPlan(inp([tasks[0]], dev)); const want = new Date(2026, 11, 1, 14, 0).getTime() - 15 * 60000; assert.ok(p.some((x) => x.fireAt === want)); // device zone follows TZ
});

test("hard cap, zero, invalid options, aliases and impossible dates", () => {
  const tasks = Array.from({ length: 150 }, (_, i) => task("x" + String(i).padStart(3, "0"), { dueDate: "2026-12-01", dueTime: "14:00", reminder: "at_time" }));
  const cfg = S({ dueToday: false, overdue: false });
  const p = P.buildPlan(inp(tasks, cfg), { maxItems: 1000 });
  assert.equal(p.length, 64); assert.deepEqual(p.map((x) => x.data.taskId), tasks.slice(0, 64).map((t) => t.id));
  for (const maxItems of [0, -1, 0.5]) assert.equal(P.buildPlan(inp(tasks, cfg), { maxItems }).length, 0);
  assert.equal(P.buildPlan(inp(tasks, cfg), { maxItems: NaN }).length, 64);
  assert.equal(P.buildPlan(inp(tasks, cfg, { nowMs: NaN })).length, 0);
  const alias = task("alias", { dueDate: "2026-12-01", dueTime: "14:00", reminderList: ["15m", "before15", "60m", "before60", "at_time", "0"] });
  assert.equal(P.buildPlan(inp([alias], cfg)).length, 3);
  const bad = task("bad", { dueDate: "2026-02-30", dueTime: "14:00", reminder: "at_time" });
  assert.deepEqual(P.buildPlan(inp([bad], cfg, { nowMs: Date.UTC(2026, 1, 1) })), []);
});
test("horizon applies to reminders; grouped output ignores input order", () => {
  const cfg = S({ dailyDigest: true });
  const tasks = [task("b", { dueDate: "2026-12-01", reminder: "at_time" }), task("a", { dueDate: "2026-12-01", reminder: "at_time" })];
  assert.deepEqual(P.buildPlan(inp(tasks, cfg)), P.buildPlan(inp([...tasks].reverse(), cfg)));
  const far = task("far", { dueDate: "2027-02-01", dueTime: "14:00", reminder: "at_time" });
  assert.equal(P.buildPlan(inp([far], cfg)).length, 0);
  const habits = [{ id: "b", name: "B" }, { id: "a", name: "A" }];
  assert.deepEqual(P.buildPlan(inp([], cfg, { habits })), P.buildPlan(inp([], cfg, { habits: [...habits].reverse() })));
});
test("same-day quiet window, focus bypass via shouldNotify, and course payload changes", () => {
  const cfg = S({ quietHours: true, quietStart: "12:00", quietEnd: "15:00", dueToday: false, overdue: false });
  const t = task("a", { dueDate: "2026-12-01", dueTime: "16:00", reminder: "60m" });
  assert.equal(P.buildPlan(inp([t], cfg))[0].fireAt, Date.UTC(2026, 11, 1, 13));
  const quietNow = Date.UTC(2026, 11, 1, 11);
  assert.equal(shouldNotify(cfg, "focusEnd", quietNow), true);
  assert.equal(shouldNotify(cfg, "taskReminder", quietNow), false);
  const a = P.buildPlan(inp([], S(), { courses: [{ id: "a", name: "Same", remaining: 2 }] }));
  const b = P.buildPlan(inp([], S(), { courses: [{ id: "b", name: "Same", remaining: 2 }] }));
  assert.equal(P.diffPlans(P.planIndex(a), b).schedule.length, b.length);
});
