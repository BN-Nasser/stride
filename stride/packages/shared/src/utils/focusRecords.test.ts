// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
import { focusRecordLogKey, focusRecordLocalDay, focusFilter, focusManualRecord, focusApplyAdd, focusApplyDelete, FOCUS_RECORDS_CAP } from "./focusRecords";

const T = (y, m, d, h = 10, mi = 0) => new Date(y, m - 1, d, h, mi).getTime();
const rec = (id, started, min, label = "Focus session", note = "") => ({ id, mode: "work", label, startedAt: started, durationSec: min * 60, note });
const NOW = T(2026, 12, 2, 12, 0);

test("sync state: records and daily log ride the extras layer, totals and pomo counters are in no sync list", () => {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const sync = fs.readFileSync(path.join(here, "..", "firebase", "sync.ts"), "utf8");
  const list = (name) => { const m = new RegExp(`const ${name} = \\[([^\\]]*)\\]`).exec(sync); assert.ok(m, name); return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]); };
  const extras = list("EXTRAS_KEYS"), summary = list("SUMMARY_KEYS"), core = list("CORE_DOMAIN_KEYS");
  assert.ok(extras.includes("focusRecords") && extras.includes("focusDailyLog"));
  for (const k of ["focusRecords", "focusDailyLog"]) { assert.ok(!summary.includes(k)); assert.ok(!core.includes(k)); }
  for (const k of ["todayPomo", "totalPomo", "todayFocusSecs", "totalFocusSecs", "mlpv4_pomo_total_s", "mlpv4_pomo_today_s", "mlpv4_pomo_total_c", "mlpv4_pomo_today_c"]) {
    for (const l of [extras, summary, core]) assert.ok(!l.includes(k), k);
  }
});

test("log key is the UTC date of the session end, like the writer", () => {
  const r = { id: "a", startedAt: Date.UTC(2026, 11, 2, 23, 50), durationSec: 20 * 60 };
  assert.equal(focusRecordLogKey(r), "2026-12-03");
});

test("filter by text (label and note), date range, min minutes", () => {
  const L = [rec("a", T(2026, 12, 1), 25, "Math"), rec("b", T(2026, 12, 2), 10, "Essay", "chapter two"), rec("c", T(2026, 11, 20), 50, "Math")];
  assert.deepEqual(focusFilter(L, { text: "math" }).map((r) => r.id), ["a", "c"]);
  assert.deepEqual(focusFilter(L, { text: "chapter" }).map((r) => r.id), ["b"]);
  assert.deepEqual(focusFilter(L, { from: "2026-12-01" }).map((r) => r.id), ["a", "b"]);
  assert.deepEqual(focusFilter(L, { to: "2026-11-30" }).map((r) => r.id), ["c"]);
  assert.deepEqual(focusFilter(L, { minMinutes: 25 }).map((r) => r.id), ["a", "c"]);
  assert.equal(focusFilter(L, {}).length, 3);
  assert.equal(focusRecordLocalDay(L[0]), "2026-12-01");
});

test("manual entry validation", () => {
  const ok = focusManualRecord({ label: " Study ", date: "2026-12-02", time: "09:00", minutes: 45 }, NOW, () => "id1");
  assert.deepEqual(ok, { ok: true, rec: { id: "id1", mode: "work", label: "Study", startedAt: T(2026, 12, 2, 9, 0), durationSec: 2700, note: "" } });
  const bad = (i) => focusManualRecord({ label: "x", date: "2026-12-02", time: "09:00", minutes: 5, ...i }, NOW, () => "z").error;
  assert.equal(bad({ minutes: 0 }), "duration"); assert.equal(bad({ minutes: 721 }), "duration"); assert.equal(bad({ minutes: 1.5 }), "duration");
  assert.equal(bad({ date: "2026-13-40" }), "date"); assert.equal(bad({ date: "2026-02-30" }), "date"); assert.equal(bad({ time: "25:00" }), "date"); assert.equal(bad({ time: "" }), "date");
  assert.equal(bad({ date: "2026-12-02", time: "11:58", minutes: 5 }), "future");
  assert.equal(bad({ date: "2026-12-03" }), "future");
  assert.equal(bad({ label: "x".repeat(61) }), "label");
  assert.equal(focusManualRecord({ label: "", date: "2026-12-02", time: "09:00", minutes: 5 }, NOW, () => "q").ok, true);
});

test("add: total and daily log go up by the seconds, newest first, never counts as a pomodoro", () => {
  const s = { records: [rec("a", T(2026, 12, 1), 25)], totalFocusSecs: 1500, dailyLog: { "2026-12-01": 1500 } };
  const r = rec("m", T(2026, 12, 2, 9, 0), 30);
  const { state, kept } = focusApplyAdd(s, r);
  assert.equal(kept, true);
  assert.deepEqual(state.records.map((x) => x.id), ["m", "a"]);
  assert.equal(state.totalFocusSecs, 3300);
  assert.equal(state.dailyLog["2026-12-02"], 1800); assert.equal(state.dailyLog["2026-12-01"], 1500);
  assert.equal(Object.keys(state).sort().join(), "dailyLog,records,totalFocusSecs");
});

test("add: cap of 200 is kept; a record older than all 200 is refused and nothing changes", () => {
  const base = Array.from({ length: FOCUS_RECORDS_CAP }, (_, i) => rec("r" + i, T(2026, 12, 1, 0, 0) + (FOCUS_RECORDS_CAP - i) * 60000, 1));
  const s = { records: base, totalFocusSecs: 12000, dailyLog: {} };
  const old = focusApplyAdd(s, rec("old", T(2026, 1, 1), 30));
  assert.equal(old.kept, false); assert.equal(old.state, s);
  const fresh = focusApplyAdd(s, rec("new", T(2026, 12, 2, 9, 0), 30));
  assert.equal(fresh.kept, true); assert.equal(fresh.state.records.length, FOCUS_RECORDS_CAP); assert.equal(fresh.state.records[0].id, "new");
});

test("delete: seconds leave the total and the daily log, floors at 0, empty keys dropped", () => {
  const a = rec("a", T(2026, 12, 1, 10), 25), b = rec("b", T(2026, 12, 1, 11), 35), c = rec("c", T(2026, 12, 2, 10), 10);
  const s = { records: [c, b, a], totalFocusSecs: 4200, dailyLog: { "2026-12-01": 3600, "2026-12-02": 600 } };
  const r = focusApplyDelete(s, ["a", "c"]);
  assert.equal(r.removed, 2); assert.equal(r.secs, 2100);
  assert.deepEqual(r.state.records.map((x) => x.id), ["b"]);
  assert.equal(r.state.totalFocusSecs, 2100);
  assert.deepEqual(r.state.dailyLog, { "2026-12-01": 2100 });
  const floor = focusApplyDelete({ records: [a], totalFocusSecs: 100, dailyLog: { "2026-12-01": 50 } }, ["a"]);
  assert.equal(floor.state.totalFocusSecs, 0); assert.deepEqual(floor.state.dailyLog, {});
  const none = focusApplyDelete(s, ["zzz"]); assert.equal(none.state, s); assert.equal(none.removed, 0);
});
