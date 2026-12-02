// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import { habitDoneAt, habitValueDone, habitAmountAt, habitDoneDays, markHabitAmount, markHabitDone, toggleHabitValue, toggleHabitInMap, habitDoneProjection, toggleHabitDone } from "./habits";
import { monthTable, habitStreaks, dayRecord, recentRate } from "../utils/habitReview";

// H05 measured habits (B1): one done-rule, legacy booleans unchanged. Synthetic data only.
const D1 = "2026-12-01";
const D2 = "2026-12-02";

test("legacy boolean day reads done (no target, either shape)", () => {
  assert.equal(habitDoneAt({ [D1]: { h: true } }, "h", D1), true);
  assert.equal(habitDoneAt({ [D1]: { h: false } }, "h", D1), false);
  assert.equal(habitDoneAt({ h: { [D1]: true } }, "h", D1), true);
  assert.equal(habitDoneAt({}, "h", D1), false);
});

test("target set + boolean true counts done; false does not", () => {
  assert.equal(habitDoneAt({ [D1]: { h: true } }, "h", D1, 8), true);
  assert.equal(habitDoneAt({ [D1]: { h: false } }, "h", D1, 8), false);
  assert.equal(habitAmountAt({ [D1]: { h: true } }, "h", D1), undefined);
});

test("amount >= target is done; amount < target is not", () => {
  const m = { [D1]: { h: 8 }, [D2]: { h: 5 } };
  assert.equal(habitDoneAt(m, "h", D1, 8), true);
  assert.equal(habitDoneAt(m, "h", D2, 8), false);
  assert.equal(habitDoneAt({ [D1]: { h: 9.5 } }, "h", D1, 8), true);
  assert.equal(habitAmountAt(m, "h", D2), 5);
  // a number with no target (def lost the target): any positive amount is done
  assert.equal(habitDoneAt(m, "h", D2), true);
});

test("malformed numbers are never done; non-number values read exactly as before", () => {
  for (const bad of [NaN, Infinity, -Infinity, -3, 0]) {
    assert.equal(habitValueDone(bad, 8), false, String(bad));
    assert.equal(habitValueDone(bad), false, String(bad));
    assert.equal(habitDoneAt({ [D1]: { h: bad } }, "h", D1, 8), false);
  }
  assert.equal(habitAmountAt({ [D1]: { h: 0 } }, "h", D1), 0);
  assert.equal(habitAmountAt({ [D1]: { h: NaN } }, "h", D1), undefined);
  assert.equal(habitAmountAt({ [D1]: { h: -2 } }, "h", D1), undefined);
  // legacy truthiness for non-numbers (review/desktop readers), with or without a target
  for (const v of [true, "true", "x", {}, []]) { assert.equal(habitValueDone(v), true, String(v)); assert.equal(habitValueDone(v, 8), true); }
  for (const v of [false, "", null, undefined]) { assert.equal(habitValueDone(v), false, String(v)); assert.equal(habitValueDone(v, 8), false); }
  // the shared readers that were strict stay strict: a string is not done there
  assert.equal(habitDoneAt({ [D1]: { h: "true" } }, "h", D1), false);
  assert.deepEqual(habitDoneDays({ [D1]: { h: "true" } }, "h"), []);
  assert.equal(habitValueDone("true", 8, true), false);
  assert.equal(habitValueDone(5, 0), true);
  assert.equal(habitValueDone(5, NaN), true);
  for (const bad of [null, undefined, 5, "x", []]) {
    assert.equal(habitDoneAt(bad, "h", D1, 8), false);
    assert.deepEqual(habitDoneDays(bad, "h"), []);
  }
});

test("toggleHab: boolean path is exactly !current; a number goes to target or clears to 0", () => {
  // legacy/boolean
  for (const cur of [true, false, undefined, null, "true", ""]) assert.equal(toggleHabitValue(cur), !cur);
  assert.equal(toggleHabitValue(false, 8), true);
  assert.equal(toggleHabitValue(true, 8), false);
  // numbers
  assert.equal(toggleHabitValue(5, 8), 8);      // below target -> target
  assert.equal(toggleHabitValue(8, 8), 0);      // meets target -> cleared
  assert.equal(toggleHabitValue(12, 8), 0);     // above target -> cleared
  assert.equal(toggleHabitValue(0, 8), 8);
  assert.equal(toggleHabitValue(0), 1);         // no target: 0 -> 1
  assert.equal(toggleHabitValue(3), 0);         // no target: any positive is done -> cleared
  assert.equal(toggleHabitValue(NaN, 8), 8);
});

test("toggleHab on habits AND habHist stays consistent; other entries untouched", () => {
  const base = { [D1]: { h: 5, o: true }, [D2]: { h: true } };
  const habits = toggleHabitInMap(base, "h", D1, 8);
  const habHist = toggleHabitInMap(base, "h", D1, 8);
  assert.deepEqual(habits, habHist);
  assert.equal(habits[D1].h, 8);
  assert.equal(habits[D1].o, true);
  assert.equal(habits[D2].h, true);
  assert.equal(toggleHabitInMap(habits, "h", D1, 8)[D1].h, 0);
  // boolean day, empty/garbage maps
  assert.equal(toggleHabitInMap({}, "h", D1)[D1].h, true);
  assert.equal(toggleHabitInMap(null, "h", D1)[D1].h, true);
  assert.equal(toggleHabitInMap([], "h", D1)[D1].h, true);
  assert.deepEqual(base[D1], { h: 5, o: true }); // input not mutated
});

test("projection: same object for legacy days; numbers become booleans by target", () => {
  const legacy = { a: true, b: false };
  assert.equal(habitDoneProjection(legacy, [{ id: "a" }]), legacy);
  const p = habitDoneProjection({ a: 8, b: 3, c: true, d: "x" }, [{ id: "a", target: 8 }, { id: "b", target: 8 }]);
  assert.deepEqual(p, { a: true, b: false, c: true, d: "x" });
  assert.deepEqual(habitDoneProjection(undefined, []), {});
});

test("writer: amount stored date-first, legacy habit-first entry removed, others kept", () => {
  const start = { h: { [D1]: true, "2026-11-30": true }, [D2]: { other: true } };
  const a = markHabitAmount(start, "h", D1, 6);
  assert.equal(a[D1].h, 6);
  assert.equal(a.h["2026-11-30"], true);
  assert.equal(a.h[D1], undefined);
  assert.equal(a[D2].other, true);
  assert.equal(markHabitAmount({}, "h", D1, -4)[D1].h, 0);
  assert.equal(markHabitAmount({}, "h", D1, NaN)[D1].h, 0);
  assert.equal(markHabitDone({}, "h", D1, true)[D1].h, true);
});

test("habitDoneDays and review stats use the same rule", () => {
  const m = { [D1]: { h: 8 }, [D2]: { h: 3 }, "2026-11-30": { h: true } };
  assert.deepEqual(habitDoneDays(m, "h", 8).sort(), ["2026-11-30", D1]);
  const byHabit = { h: { [D1]: 8, [D2]: 3, "2026-11-30": true } };
  assert.deepEqual(dayRecord(byHabit, ["h"], D1, { h: 8 }), ["h"]);
  assert.deepEqual(dayRecord(byHabit, ["h"], D2, { h: 8 }), []);
  assert.equal(habitStreaks(byHabit, "h", D1, 8).current, 2);
  assert.equal(habitStreaks(byHabit, "h", D2, 8).current, 2);
  assert.equal(monthTable(byHabit, ["h"], 2026, 12, { h: 8 })[0].done, 1);
  assert.equal(recentRate(byHabit, ["h"], D2, 2, { h: 8 }).done, 1);
  // legacy boolean maps give the same answers without targets
  assert.equal(monthTable({ h: { [D1]: true } }, ["h"], 2026, 12)[0].done, 1);
});

test("store toggle (mobile habits.tsx, web habits page, store): an amount is never erased; boolean path unchanged", () => {
  const D = "2026-12-03";
  // how each call path computes `done` today
  const mobileDone = (m, id) => habitDoneAt(m, id, D);                       // mobile: habitDoneAt(map, id, today)
  const webDone = (m, id) => Boolean(m?.[id]?.[D]);                          // web: Boolean(habitMap[id][today]) (habit-first read)
  const storeDone = (m, id) => habitDoneAt(m, id, D, 8);                     // store callers with the target
  const paths = { mobile: mobileDone, web: webDone, store: storeDone };
  for (const [name, doneOf] of Object.entries(paths)) {
    // amount below target: tap goes to target, never to false/erased
    const partial = { [D]: { h: 5 } };
    const t1 = toggleHabitDone(partial, "h", D, doneOf(partial, "h"), 8);
    assert.equal(t1[D].h, 8, name + " partial -> target");
    // amount meeting target: tap clears to 0 (a number, not a boolean false)
    const t2 = toggleHabitDone(t1, "h", D, doneOf(t1, "h"), 8);
    assert.equal(t2[D].h, 0, name + " done -> 0");
    assert.equal(typeof t2[D].h, "number");
    // no target in the def: a positive amount clears to 0, 0 goes to 1
    assert.equal(toggleHabitDone({ [D]: { h: 3 } }, "h", D, true)[D].h, 0);
    assert.equal(toggleHabitDone({ [D]: { h: 0 } }, "h", D, false)[D].h, 1);
    // amount in the legacy habit-first shape is moved, not lost
    const legacy = { h: { [D]: 5 } };
    const t3 = toggleHabitDone(legacy, "h", D, doneOf(legacy, "h"), 8);
    assert.equal(t3[D].h, 8, name + " legacy shape");
    assert.equal(t3.h, undefined);
  }
  // plain boolean path is byte-same as markHabitDone(!done)
  for (const start of [{}, { [D]: { h: true } }, { [D]: { h: false } }, { h: { [D]: true } }, { [D]: { h: true, o: 1 } }]) {
    const done = habitDoneAt(start, "h", D);
    assert.deepEqual(toggleHabitDone(start, "h", D, done, 8), markHabitDone(start, "h", D, !done));
  }
});
