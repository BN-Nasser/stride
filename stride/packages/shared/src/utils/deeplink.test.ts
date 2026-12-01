// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { parseDeepLink } from "./deeplink";

test("stride://add parses a full valid link", () => {
  const r = parseDeepLink("stride://add?title=Call%20mom&due=2026-12-05&time=17:30&priority=high&tags=family,%20home");
  assert.deepEqual(r, { type: "add", title: "Call mom", due: "2026-12-05", time: "17:30", priority: "high", tags: ["family", "home"] });
});

test("add rejects missing title", () => {
  assert.equal(parseDeepLink("stride://add?due=2026-12-05"), null);
});

test("add rejects bad date, bad time, unknown priority but keeps the task", () => {
  const r = parseDeepLink("stride://add?title=X&due=2026-13-99&time=9pm&priority=urgent!");
  assert.deepEqual(r, { type: "add", title: "X", due: undefined, time: undefined, priority: undefined, tags: [] });
});

test("control characters in title are stripped, not executed", () => {
  const r = parseDeepLink("stride://add?title=a%0A%0D b");
  assert.equal(r?.type, "add");
  if (r?.type === "add") assert.equal(r.title, "a b");
});

test("stride://search needs a non-empty q", () => {
  assert.deepEqual(parseDeepLink("stride://search?q=groceries"), { type: "search", q: "groceries" });
  assert.equal(parseDeepLink("stride://search?q="), null);
});

test("open links route through parseLink kinds", () => {
  const r = parseDeepLink("stride://task/task_123");
  assert.equal(r?.type, "open");
  if (r?.type === "open") assert.deepEqual(r.link.kind, "task");
});

test("unknown actions and junk return null", () => {
  assert.equal(parseDeepLink("stride://delete?id=1"), null);
  assert.equal(parseDeepLink("stride://"), null);
  assert.equal(parseDeepLink("https://evil.example/?x=stride://add?title=y"), null);
  assert.equal(parseDeepLink("javascript:alert(1)"), null);
  assert.equal(parseDeepLink(""), null);
});

test("oversized input rejected", () => {
  assert.equal(parseDeepLink("stride://search?q=" + "x".repeat(3000)), null);
});
