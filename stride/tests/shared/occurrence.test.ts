import test from "node:test";
import assert from "node:assert/strict";
import { nextOccurrence, isRepeating, isDailyRepeat } from "../../packages/shared/src/utils/occurrence.ts";

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
// Verbatim copy of the legacy mobile/desktop nextDateFromRepeat.
function legacy(dateStr: string, rule: string): string {
  const d = new Date(dateStr + "T00:00:00");
  if (rule === "daily") d.setDate(d.getDate() + 1);
  if (rule === "weekdays") { d.setDate(d.getDate() + 1); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); }
  if (rule === "weekly") d.setDate(d.getDate() + 7);
  if (rule === "monthly") d.setMonth(d.getMonth() + 1);
  return key(d);
}
const T = (o: any = {}) => ({ id: "t1", title: "x", done: true, dueDate: "2026-11-29", startDate: "2026-11-20", repeat: "daily", ...o });

test("legacy parity on 7 dates x 4 rules (monthly 29-31 excluded: clamped on purpose)", () => {
  for (const r of ["daily", "weekdays", "weekly", "monthly"]) for (const d of ["2026-11-29", "2026-12-04", "2026-12-31", "2027-02-27", "2028-02-28", "2026-03-07", "2026-10-31"]) {
    if (r === "monthly" && Number(d.slice(8)) > 28) continue;
    assert.equal(nextOccurrence(T({ repeat: r, dueDate: d }), "2026-11-29", "n", 1)!.dueDate, legacy(d, r), `${r} ${d}`);
  }
});
test("monthly end-of-month is clamped; legacy rolled into the next month", () => {
  assert.equal(nextOccurrence(T({ repeat: "monthly", dueDate: "2026-01-31" }), "2026-01-31", "n", 1)!.dueDate, "2026-02-28");
  assert.equal(legacy("2026-01-31", "monthly"), "2026-03-03");
});
test("copy keeps all fields incl. startDate; new id/createdAt; open; legacy shape has no repeatRule", () => {
  const n = nextOccurrence(T({ repeat: "weekly", tags: ["a"], note: "n", completedOn: "x" }), "2026-11-29", "new", 99)!;
  assert.deepEqual([n.id, n.createdAt, n.status, n.done, n.repeat, n.startDate, n.dueDate], ["new", 99, "open", false, "weekly", "2026-11-20", "2026-12-06"]);
  assert.ok(!("repeatRule" in n)); assert.deepEqual((n as any).tags, ["a"]);
});
test("not repeating -> null; junk strings -> null", () => {
  for (const r of ["none", undefined, "", "fortnightly-ish", null]) assert.equal(nextOccurrence(T({ repeat: r }), "2026-11-29", "n", 1), null);
});
test("rich rules: interval, completion mode, count, until; overdue carry-over unchanged", () => {
  assert.equal(nextOccurrence(T({ repeat: "none", repeatRule: { freq: "daily", interval: 3 } }), "2026-11-29", "n", 1)!.dueDate, "2026-12-02");
  assert.equal(nextOccurrence(T({ repeat: "none", repeatRule: { freq: "weekly", interval: 1, mode: "completion" }, dueDate: "2026-11-01" }), "2026-11-29", "n", 1)!.dueDate, "2026-12-06");
  const last = nextOccurrence(T({ repeat: "none", repeatRule: { freq: "daily", interval: 1, remaining: 1 } }), "2026-11-29", "n", 1)!;
  assert.equal((last as any).repeatRule.remaining, 0);
  assert.equal(nextOccurrence(last, "2026-11-30", "n2", 1), null);
  assert.equal(nextOccurrence(T({ repeat: "none", repeatRule: { freq: "daily", interval: 1, until: "2026-11-29" } }), "2026-11-29", "n", 1), null);
  assert.equal(nextOccurrence(T({ repeat: "daily", dueDate: "2026-11-01" }), "2026-11-29", "n", 1)!.dueDate, "2026-11-02");
});
test("isRepeating / isDailyRepeat", () => {
  for (const r of ["daily", "weekdays", "weekly", "monthly"]) assert.equal(isRepeating({ repeat: r }), true);
  for (const r of ["none", "", undefined, "junk"]) assert.equal(isRepeating({ repeat: r }), false);
  assert.equal(isRepeating(null), false);
  assert.deepEqual(["daily", "weekdays", "weekly", "monthly"].map(r => isDailyRepeat({ repeat: r })), [true, true, false, false]);
  assert.equal(isDailyRepeat({ repeat: "none", repeatRule: { freq: "daily", interval: 1 } }), true);
  assert.equal(isDailyRepeat({ repeat: "none", repeatRule: { freq: "daily", interval: 2 } }), false);
  assert.equal(isDailyRepeat({ repeat: "none", repeatRule: { freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] } }), true);
  assert.equal(isDailyRepeat({ repeat: "none", repeatRule: { freq: "weekly", interval: 1, byWeekday: [1, 3] } }), false);
});
