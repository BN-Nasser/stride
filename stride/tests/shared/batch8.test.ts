// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 8: today vs yesterday numbers of the Statistics overview. Pure logic, REAL in Node. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as S from "../../packages/shared/src/utils/statsSummary";

const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
const at = (d, h = 12) => Date.parse(`${d}T${String(h).padStart(2, "0")}:00:00Z`);
const TODAY = "2026-12-03";

test("todayVsYesterday: completion, pomodoros and focus with deltas", () => {
  const tasks = [
    { done: true, completedOn: TODAY }, { done: true, completedAt: at(TODAY, 8) }, { done: true, completedOn: "2026-12-02" },
    { done: false, completedOn: TODAY }, { done: true, completedOn: "2026-11-30" },
  ];
  const records = [
    { startedAt: at(TODAY, 9), durationSec: 1500 }, { startedAt: at(TODAY, 10), durationSec: 600 },
    { startedAt: at("2026-12-02", 9), durationSec: 1500 }, { startedAt: at("2026-12-02", 10), durationSec: 1500 }, { startedAt: at("2026-12-02", 11), durationSec: 900 },
  ];
  const r = S.todayVsYesterday({ tasks, records, today: TODAY, dayOfMs: dayOf });
  assert.deepEqual(r.completion, { today: 2, yesterday: 1, delta: 1 });
  assert.deepEqual(r.pomo, { today: 2, yesterday: 3, delta: -1 });
  assert.deepEqual(r.focusSec, { today: 2100, yesterday: 3900, delta: -1800 });
});

test("todayVsYesterday: live today values win, empty input is all zero", () => {
  const r = S.todayVsYesterday({ tasks: [], records: [{ startedAt: at("2026-12-02"), durationSec: 60 }], today: TODAY, dayOfMs: dayOf, todayPomo: 4, todayFocusSecs: 5000 });
  assert.deepEqual(r.pomo, { today: 4, yesterday: 1, delta: 3 });
  assert.deepEqual(r.focusSec, { today: 5000, yesterday: 60, delta: 4940 });
  const z = S.todayVsYesterday({ tasks: undefined, records: null, today: TODAY, dayOfMs: dayOf });
  assert.deepEqual(z, { completion: { today: 0, yesterday: 0, delta: 0 }, pomo: { today: 0, yesterday: 0, delta: 0 }, focusSec: { today: 0, yesterday: 0, delta: 0 } });
});

test("todayVsYesterday: junk rows and bad live values are ignored", () => {
  const r = S.todayVsYesterday({ tasks: [null, 3, { done: true }], records: [null, { startedAt: NaN }, { startedAt: at(TODAY), durationSec: "x" }], today: TODAY, dayOfMs: dayOf, todayPomo: -2, todayFocusSecs: NaN });
  assert.deepEqual(r.completion, { today: 0, yesterday: 0, delta: 0 });
  assert.deepEqual(r.pomo, { today: 1, yesterday: 0, delta: 1 });
  assert.deepEqual(r.focusSec, { today: 0, yesterday: 0, delta: 0 });
});

test("todayVsYesterday: month boundary yesterday", () => {
  const r = S.todayVsYesterday({ tasks: [{ done: true, completedOn: "2026-11-30" }], records: [], today: "2026-12-01", dayOfMs: dayOf });
  assert.equal(r.completion.yesterday, 1);
});
