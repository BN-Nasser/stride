import test from "node:test";
import assert from "node:assert/strict";
import * as W from "../../packages/shared/src/utils/weekStart.ts";
import * as R from "../../packages/shared/src/utils/repeat.ts";
import * as B from "../../packages/shared/src/utils/board.ts";

test("week start defaults to Saturday and reads the setting strings", () => {
  assert.equal(W.DEFAULT_WEEK_START, 6);
  assert.equal(W.weekStartFromSetting(undefined), 6);
  assert.equal(W.weekStartFromSetting("junk"), 6);
  assert.equal(W.weekStartFromSetting("saturday"), 6);
  assert.equal(W.weekStartFromSetting("sunday"), 0);
  assert.equal(W.weekStartFromSetting("monday"), 1);
  assert.equal(W.weekStartFromSetting(3), 3);
  assert.equal(W.weekStartFromSetting(9), 6);
});

test("weekColumn and orderedWeekdays", () => {
  assert.deepEqual(W.orderedWeekdays(), [6, 0, 1, 2, 3, 4, 5]); // Sat ... Fri
  assert.deepEqual(W.orderedWeekdays(0), [0, 1, 2, 3, 4, 5, 6]);
  assert.equal(W.weekColumn(6), 0); assert.equal(W.weekColumn(5), 6); assert.equal(W.weekColumn(0), 1);
  assert.equal(W.weekColumn(1, 1), 0); assert.equal(W.weekColumn(0, 1), 6);
});

test("zoomWindow week runs Saturday to Friday by default", () => {
  const w = B.zoomWindow("week", "2026-12-02"); // Wednesday
  assert.deepEqual([w.startKey, w.endKey], ["2026-11-28", "2026-12-04"]);
  const s = B.zoomWindow("week", "2026-11-28"); // a Saturday starts its own week
  assert.deepEqual([s.startKey, s.endKey], ["2026-11-28", "2026-12-04"]);
});

test("every-2-weeks repeat blocks use Saturday as the first day by default", () => {
  const rule = R.normalizeRule({ freq: "weekly", interval: 2, byWeekday: [5, 6] } as any)!; // Fri, Sat
  // base Fri 2026-11-27 sits in the block that starts Sat 21 Nov, so Sat 28 Nov and Fri 4 Dec are in the skipped block.
  assert.equal(R.nextDateAfter(rule, "2026-11-27"), "2026-12-05");
  // with a Monday week start the same Saturday is still in the base block
  assert.equal(R.nextDateAfter(rule, "2026-11-27", { weekStart: 1 }), "2026-11-28");
});
