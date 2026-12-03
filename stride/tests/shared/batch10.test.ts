// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// Batch 10: agenda grouping plus the existing week layout helpers the new calendar views rely on. Synthetic data only.
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildAgenda, agendaRange, stepAgenda, AGENDA_SPAN } from "../../packages/shared/src/utils/agenda";
import { visibleDays, stepAnchor } from "../../packages/shared/src/utils/weekLayout";

const it = (id, date, extra = {}) => ({ id, date, title: id, kind: "task", ...extra });

test("range starts at the anchor and covers the span", () => {
  const r = agendaRange("2026-12-03");
  assert.equal(r.length, AGENDA_SPAN); assert.equal(r[0], "2026-12-03"); assert.equal(r[13], "2026-12-16");
  assert.deepEqual(agendaRange("nope"), []);
  assert.equal(agendaRange("2026-12-30", 3).join(), "2026-12-30,2026-12-31,2027-01-01");
});
test("bad span falls back to the default", () => {
  assert.equal(agendaRange("2026-12-03", 0).length, AGENDA_SPAN);
  assert.equal(agendaRange("2026-12-03", 500).length, AGENDA_SPAN);
  assert.equal(agendaRange("2026-12-03", NaN).length, AGENDA_SPAN);
});
test("groups by day, drops empty days, sorts by date", () => {
  const g = buildAgenda([it("b", "2026-12-05"), it("a", "2026-12-03"), it("c", "2026-12-05")], "2026-12-03");
  assert.deepEqual(g.map((x) => x.date), ["2026-12-03", "2026-12-05"]);
  assert.deepEqual(g[1].items.map((x) => x.id), ["b", "c"]);
});
test("open items come before done ones, stable otherwise", () => {
  const g = buildAgenda([it("d1", "2026-12-04", { done: true }), it("o1", "2026-12-04"), it("o2", "2026-12-04")], "2026-12-03");
  assert.deepEqual(g[0].items.map((x) => x.id), ["o1", "o2", "d1"]);
});
test("items outside the range or with bad dates are ignored, and the past is not shown", () => {
  const g = buildAgenda([it("past", "2026-12-02"), it("far", "2026-12-17"), it("bad", "12/05"), it("ok", "2026-12-16"), null], "2026-12-03");
  assert.deepEqual(g.map((x) => x.date), ["2026-12-16"]);
});
test("step moves by one span in either direction, across a year end", () => {
  assert.equal(stepAgenda("2026-12-03", 1), "2026-12-17");
  assert.equal(stepAgenda("2026-12-03", -1), "2026-11-19");
  assert.equal(stepAgenda("2026-12-25", 1), "2027-01-08");
});
test("input array is not mutated", () => {
  const input = [it("d", "2026-12-04", { done: true }), it("o", "2026-12-04")];
  buildAgenda(input, "2026-12-03"); assert.equal(input[0].id, "d");
});
test("week view starts on Saturday by default and day/3-day step correctly", () => {
  const w = visibleDays("week", "2026-12-03", 6);
  assert.equal(w[0], "2026-11-28"); assert.equal(w.length, 7); assert.equal(w[6], "2026-12-04");
  assert.deepEqual(visibleDays("threeDay", "2026-12-03"), ["2026-12-03", "2026-12-04", "2026-12-05"]);
  assert.equal(visibleDays("day", "2026-12-03").length, 1);
  assert.equal(stepAnchor("threeDay", "2026-12-03", 1), "2026-12-06");
  assert.equal(stepAnchor("week", "2026-12-03", -1), "2026-11-26");
});
