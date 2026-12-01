// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import * as F from "./editorFonts";
import { FONT_FAMILIES, DEFAULT_FONT_ID, fontCss } from "./editorToolbar";

test("map and picker options come straight from the Z14 whitelist", () => {
  assert.deepEqual(Object.keys(F.FONT_CSS_MAP), FONT_FAMILIES.map((f) => f.id));
  assert.equal(F.FONT_CSS_MAP.sans, fontCss("sans"));
  assert.deepEqual(F.fontPickerOptions().map((o) => o.id), FONT_FAMILIES.map((f) => f.id));
  assert.ok(F.fontPickerOptions().every((o) => o.label.length > 0));
});
test("resolveFontId: ids, legacy keys, css stacks, unknown values", () => {
  assert.equal(F.resolveFontId("cairo"), "cairo");
  assert.equal(F.resolveFontId("Tajawal"), "tajawal");
  assert.equal(F.resolveFontId("mono"), "mono");
  assert.equal(F.resolveFontId('"Cairo", system-ui, sans-serif'), "cairo"); // Z14 css stack
  assert.equal(F.resolveFontId("cairo , system-ui, sans-serif"), "cairo"); // first-family fuzzy
  assert.equal(F.resolveFontId("arial"), null); // desktop-only legacy key: left untouched
  assert.equal(F.resolveFontId("Georgia, serif"), "serif"); // first-family match onto the whitelist serif stack
  assert.equal(F.resolveFontId(""), null); assert.equal(F.resolveFontId(null), null); assert.equal(F.resolveFontId(42), null);
});
test("fontCssFor: ids, passthrough stacks, default fallback", () => {
  assert.equal(F.fontCssFor("serif"), fontCss("serif"));
  assert.equal(F.fontCssFor("tajawal"), fontCss("tajawal"));
  assert.equal(F.fontCssFor(""), fontCss(DEFAULT_FONT_ID));
  assert.equal(F.fontCssFor(null), fontCss(DEFAULT_FONT_ID));
  assert.equal(F.fontCssFor('"DM Sans", ui-sans-serif, sans-serif'), '"DM Sans", ui-sans-serif, sans-serif'); // passthrough
});
test("fontLabelFor: picker label or raw head", () => {
  assert.equal(F.fontLabelFor("amiri"), "Amiri");
  assert.equal(F.fontLabelFor("cairo"), "Cairo");
  assert.equal(F.fontLabelFor(null), null);
  assert.equal(F.fontLabelFor('"Playfair Display", Georgia, serif'), "Playfair Display");
});
