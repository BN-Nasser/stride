import assert from "node:assert/strict";
import { makeRecord, addRecord, bumpDaily, migrateLegacy, readableRecords, utcDayKey, MAX_RECORDS } from "../lib/pomoRecords.ts";

const t0 = Date.UTC(2026, 10, 28, 10, 0, 0);
// record shape + meaning
const r = makeRecord("work", t0, 1500, "Focus session");
assert.equal(r.mode, "work"); assert.equal(r.durationSec, 1500); assert.equal(r.startedAt, t0 - 1500000); assert.equal(r.id, `pomo_${t0}_m`);
// dedupe by id, newest first
let a = addRecord([], r); assert.ok(a.added);
let b = addRecord(a.list, r); assert.ok(!b.added); assert.equal(b.list.length, 1);
const r2 = makeRecord("stopwatch", t0 + 5000, 60, "x"); a = addRecord(a.list, r2); assert.equal((a.list[0] as any).id, r2.id);
// cap
let big: unknown[] = []; for (let i = 0; i < 230; i++) big = addRecord(big, makeRecord("work", t0 + i * 1000, 60, "l")).list;
assert.equal(big.length, MAX_RECORDS); assert.equal((big[0] as any).id, `pomo_${t0 + 229000}_m`);
// unknown fields and foreign rows survive add
const foreign = { id: "pomo_1_abcd", mode: "work", label: "L", startedAt: 5, durationSec: 7, note: "n", extraField: { keep: 1 } };
const kept = addRecord([foreign], r).list as any[]; assert.deepEqual(kept[1], foreign);
// migration: mapping, idempotence, existing preserved
const legacy = [{ at: t0, mode: "focus", secs: 1500 }, { at: t0 + 1000, mode: "stopwatch", secs: 90 }, { at: "x", mode: "focus", secs: 5 }, { at: t0, mode: "focus", secs: 0 }];
const m1 = migrateLegacy(legacy, [foreign]); assert.ok(m1.changed); assert.equal(m1.list.length, 3);
assert.deepEqual((m1.list as any[]).find((x) => x.id === "pomo_1_abcd"), foreign);
const w = (m1.list as any[]).find((x) => x.id === `pomo_${t0}_m`); assert.equal(w.mode, "work"); assert.equal(w.durationSec, 1500);
const s = (m1.list as any[]).find((x) => x.id === `pomo_${t0 + 1000}_s`); assert.equal(s.mode, "stopwatch");
const m2 = migrateLegacy(legacy, m1.list); assert.ok(!m2.changed); assert.deepEqual(m2.list, m1.list);
assert.equal(migrateLegacy(undefined, [foreign]).changed, false);
assert.deepEqual(migrateLegacy([], undefined).list, []);
// a migrated record equals the one a live finish would make with the same end time (no double entry)
assert.ok(!addRecord(m1.list, makeRecord("work", t0, 1500, "Focus session")).added);
// daily log: UTC key, preserves other days and unknown values
assert.equal(utcDayKey(Date.UTC(2026, 10, 28, 23, 59, 59)), "2026-11-28");
const d = bumpDaily({ "2026-11-27": 100, weird: "keep" }, t0, 60) as any; assert.equal(d["2026-11-28"], 60); assert.equal(d["2026-11-27"], 100); assert.equal(d.weird, "keep");
assert.equal((bumpDaily(d, t0, 40) as any)["2026-11-28"], 100);
assert.deepEqual(bumpDaily(undefined, t0, 5), { "2026-11-28": 5 });
// malformed cloud value never throws, never mutates
const bad: unknown = [1, null, { mode: 3 }, foreign]; assert.equal(readableRecords(bad).length, 1); assert.equal(readableRecords("x").length, 0);
assert.equal((bad as any[]).length, 4);
console.log("pomoRecords checks passed");
