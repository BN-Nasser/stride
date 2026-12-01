// P01 palette i18n: the palette's create heading and priority values are localized for EN and AR (display only; the parser still emits raw enums).
import test from "node:test";
import assert from "node:assert/strict";
import { T } from "../../apps/desktop/src/config/appData.js";

const KEYS = ["paletteGroupCreate", "priorityUrgent", "priorityHigh", "priorityMedium", "priorityLow"];

test("palette i18n keys exist in EN and AR", () => {
  for (const lang of ["en", "ar"]) for (const k of KEYS) assert.ok(typeof T[lang][k] === "string" && T[lang][k].length > 0, `${lang}.${k}`);
});
test("EN priority values stay the raw enum words (summary output unchanged)", () => {
  assert.deepEqual([T.en.priorityUrgent, T.en.priorityHigh, T.en.priorityMedium, T.en.priorityLow], ["urgent", "high", "medium", "low"]);
});
test("AR priority values are the agreed Arabic words and differ from EN", () => {
  assert.equal(T.ar.priorityHigh, "عالية");
  assert.equal(T.ar.priorityMedium, "متوسطة");
  assert.equal(T.ar.priorityLow, "منخفضة");
  for (const k of KEYS) assert.notEqual(T.ar[k], T.en[k]);
});
