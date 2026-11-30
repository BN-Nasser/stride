// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { BACKGROUNDS, BACKGROUND_TINTS, BACKGROUND_COMBINATIONS, backgroundsByCategory, normalizeBackgroundChoice, parseBackgroundChoice, serializeBackgroundChoice, backgroundSvg, backgroundPlate, stepBackground, DEFAULT_BACKGROUND_CHOICE } from "./backgrounds";
test("every doodle composes for every tint and mode into well-formed svg, deterministic", () => {
  assert.equal(new Set(BACKGROUNDS.map((b) => b.id)).size, BACKGROUNDS.length);
  let n = 0;
  for (const b of BACKGROUNDS) { assert.ok(b.en && b.ar); if (b.id === "none") continue;
    for (const t of BACKGROUND_TINTS) for (const mode of ["dark", "light"]) { const c = { id: b.id, tint: t.id, mode, dim: 0 }; const s = backgroundSvg(c, true);
      assert.ok(s.startsWith("<svg") && s.endsWith("</svg>")); assert.ok(!s.includes("@S")); assert.equal(s, backgroundSvg(c, false)); n++; } }
  assert.equal(n, BACKGROUND_COMBINATIONS); assert.ok(BACKGROUND_COMBINATIONS >= 40);
});
test("normalize, parse, serialize", () => {
  assert.deepEqual(normalizeBackgroundChoice({ id: "nope", tint: "x", mode: "x", dim: 999 }), { id: "none", tint: "charcoal", mode: "auto", dim: 60 });
  assert.deepEqual(parseBackgroundChoice("{bad"), DEFAULT_BACKGROUND_CHOICE);
  const c = { id: "desk", tint: "plum", mode: "light", dim: 20 }; assert.deepEqual(parseBackgroundChoice(serializeBackgroundChoice(c)), c);
});
test("auto follows app theme; none gives null", () => {
  const c = { id: "desk", tint: "midnight", mode: "auto", dim: 0 };
  assert.equal(backgroundPlate(c, true), "#161c2b"); assert.equal(backgroundPlate(c, false), "#eaf1fa");
  assert.equal(backgroundPlate({ ...c, mode: "dark" }, false), "#161c2b");
  assert.equal(backgroundSvg(DEFAULT_BACKGROUND_CHOICE, true), null);
});
test("categories and stepping", () => {
  assert.ok(backgroundsByCategory().length >= 3); assert.equal(stepBackground("none", -1), BACKGROUNDS[BACKGROUNDS.length - 1].id); assert.equal(stepBackground(BACKGROUNDS[BACKGROUNDS.length - 1].id, 1), "none");
});
