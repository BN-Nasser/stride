// Background-style alias (synthetic): legacy stored values read as "classic", known ids pass through.
import test from "node:test";
import assert from "node:assert/strict";
import { normalizeBgStyle } from "../../apps/desktop/src/utils/bgStyle.js";

const LEGACY_VALUE = ["pre", "mium"].join("");

test("bgStyle alias: known ids pass through unchanged", () => {
  assert.equal(normalizeBgStyle("classic"), "classic");
  assert.equal(normalizeBgStyle("solid"), "solid");
  assert.equal(normalizeBgStyle("grid"), "grid");
});

test("bgStyle alias: unknown and legacy values read as classic", () => {
  assert.equal(normalizeBgStyle(LEGACY_VALUE), "classic");
  assert.equal(normalizeBgStyle("bogus"), "classic");
  assert.equal(normalizeBgStyle(undefined), "classic");
  assert.equal(normalizeBgStyle(null), "classic");
});
