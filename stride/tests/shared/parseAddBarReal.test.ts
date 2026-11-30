// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
// REAL parseQuickAdd driven through parseAddBar. "today" is injected (2026-11-30, a Monday); no clock or timezone is read.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseQuickAdd } from "../../packages/shared/src/utils/quickAdd";
import { parseAddBar } from "../../packages/shared/src/utils/mobileAddBar";

const TODAY = "2026-11-30";
const run = (s: string) => parseAddBar(s, parseQuickAdd as any, TODAY, { enabled: true });

test("add bar with the real parser: date, time, priority, tag, repeat", () => {
  const r = run("buy milk tomorrow 5pm !high #home every day");
  assert.equal(r.title, "buy milk");
  assert.equal(r.dueDate, "2026-12-01");
  assert.equal(r.dueTime, "17:00");
  assert.deepEqual(r.repeatRule, { freq: "daily", interval: 1 });
  assert.equal(r.priority, "high");
  assert.deepEqual(r.tags, ["home"]);
  assert.deepEqual(r.matches.map((m) => m.kind), ["date", "time", "priority", "tag", "repeat"]);
  assert.equal(r.smart, true);
});

test("add bar with the real parser: weekday names resolve from the injected day", () => {
  const a = run("call mom every monday");
  assert.equal(a.title, "call mom");
  assert.equal(a.dueDate, "2026-11-30");
  assert.deepEqual(a.repeatRule, { freq: "weekly", interval: 1, byWeekday: [1] });
  const b = run("report friday");
  assert.equal(b.title, "report");
  assert.equal(b.dueDate, "2026-12-04");
});

test("add bar with the real parser: Arabic date word", () => {
  const r = run("اشتري لبن بكرة");
  assert.equal(r.title, "اشتري لبن");
  assert.equal(r.dueDate, "2026-12-01");
});

test("add bar with the real parser: gated off keeps the text as the title", () => {
  const r = parseAddBar("buy milk tomorrow", parseQuickAdd as any, TODAY, { enabled: false });
  assert.equal(r.title, "buy milk tomorrow");
  assert.equal(r.smart, false);
});
