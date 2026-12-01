// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test"; import assert from "node:assert/strict";
import { ELEMENTS, elementSvg, SCENE_COUNT_3 } from "./backgroundScenes3";
test("every element renders in both modes into well-formed deterministic svg", () => {
  assert.equal(new Set(ELEMENTS.map((e) => e.id)).size, ELEMENTS.length);
  assert.equal(SCENE_COUNT_3.element, ELEMENTS.length * 2);
  for (const e of ELEMENTS) {
    assert.ok(e.en && e.ar);
    for (const mode of [false, true]) {
      const a = elementSvg(e.id, mode), b = elementSvg(e.id, mode);
      assert.ok(a && a.startsWith("<svg") && a.includes("</svg>"));
      assert.equal(a, b);
      assert.ok(a!.length > 800);
    }
    assert.notEqual(elementSvg(e.id, false), elementSvg(e.id, true));
  }
  assert.equal(elementSvg("nope", false), null);
});
