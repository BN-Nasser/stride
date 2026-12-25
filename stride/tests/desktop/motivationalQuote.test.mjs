import test from "node:test";
import assert from "node:assert/strict";
import { progressQuote, autoQuoteFontSize, toggleSavedQuote } from "../../apps/desktop/src/utils/motivationalQuote.js";

test("quote follows progress", () => {
  assert.equal(progressQuote(0, 5, "en", "2026-12-25").bucket, "start");
  assert.equal(progressQuote(3, 5, "ar", "2026-12-25").bucket, "mid");
  assert.equal(progressQuote(5, 5, "en", "2026-12-25").bucket, "done");
});
test("long quote shrinks", () => {
  assert.ok(autoQuoteFontSize("x".repeat(200)) < autoQuoteFontSize("short"));
  assert.ok(autoQuoteFontSize("x".repeat(500)) >= 11);
});
test("heart toggles saved", () => {
  assert.deepEqual(toggleSavedQuote([], "a"), ["a"]);
  assert.deepEqual(toggleSavedQuote(["a"], "a"), []);
});
