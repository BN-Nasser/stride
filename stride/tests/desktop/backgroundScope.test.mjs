// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeSketchScope, sketchMasterOn, sketchExceptionCount,
  surfaceForTab, sketchVisibleOn, SKETCH_SURFACES,
} from "../../apps/desktop/src/hooks/backgroundScope.js";

const IDS = SKETCH_SURFACES.map((s) => s.id);

test("normalizer: default is everywhere ON", () => {
  const s = normalizeSketchScope(null);
  assert.deepEqual(Object.keys(s).sort(), IDS.slice().sort());
  for (const id of IDS) assert.equal(s[id], true);
});

test("normalizer: bad JSON never throws, falls back to everywhere ON", () => {
  for (const bad of ["{oops", "[]", "42", "\"x\"", "", null, undefined, 7]) {
    const s = normalizeSketchScope(bad);
    for (const id of IDS) assert.equal(s[id], true);
  }
});

test("normalizer: unknown ids ignored, missing filled true, explicit false kept", () => {
  const s = normalizeSketchScope(JSON.stringify({ notes: false, bogus: false, habits: true }));
  assert.equal(s.notes, false);
  assert.equal(s.habits, true);
  assert.equal(s.today, true);
  assert.equal("bogus" in s, false);
});

test("master derivation: on only when every surface is on; exceptions counted", () => {
  assert.equal(sketchMasterOn(null), true);
  assert.equal(sketchExceptionCount(null), 0);
  const one = { notes: false };
  assert.equal(sketchMasterOn(one), false);
  assert.equal(sketchExceptionCount(one), 1);
  const allOff = Object.fromEntries(IDS.map((id) => [id, false]));
  assert.equal(sketchMasterOn(allOff), false);
  assert.equal(sketchExceptionCount(allOff), IDS.length);
});

test("mount decision: per-surface on/off", () => {
  assert.equal(sketchVisibleOn(null, "notes"), true);
  assert.equal(sketchVisibleOn({ notes: false }, "notes"), false);
  assert.equal(sketchVisibleOn({ notes: false }, "habits"), true);
});

test("mount decision: next7 follows tasks; folder follows its pageType; more excluded", () => {
  assert.equal(surfaceForTab("next7"), "tasks");
  assert.equal(sketchVisibleOn({ tasks: false }, "next7"), false);
  assert.equal(surfaceForTab("folder", "notebook"), "notes");
  assert.equal(surfaceForTab("folder", "courses"), "courses");
  assert.equal(sketchVisibleOn({ notes: false }, "folder", "notebook"), false);
  assert.equal(sketchVisibleOn({ habits: false }, "folder", "habits"), false);
  assert.equal(surfaceForTab("folder", "goal"), null);
  assert.equal(sketchVisibleOn({ graph: false, stats: false }, "folder", "goal"), true);
  assert.equal(surfaceForTab("more"), null);
  assert.equal(sketchVisibleOn(Object.fromEntries(IDS.map((id) => [id, false])), "more"), true);
});
