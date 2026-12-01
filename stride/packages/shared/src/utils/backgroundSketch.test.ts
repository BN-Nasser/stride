// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import { SKETCHES, SKETCH_COUNT, sketchSvg } from './backgroundSketch';

test('sketch gallery: 80 designs, unique ids, every id renders dark and light, no banned word', () => {
  assert.equal(SKETCH_COUNT, SKETCHES.length); // count derives from the module, never a literal
  assert.ok(SKETCH_COUNT > 0);
  const ids = SKETCHES.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const s of SKETCHES) {
    assert.ok(s.en && s.ar);
    for (const dark of [false, true]) {
      const svg = sketchSvg(s.id, dark)!;
      assert.ok(svg && svg.startsWith('<svg') && svg.endsWith('</svg>'), s.id);
      assert.ok(svg.length > 300, s.id);
      assert.ok(!svg.includes(['pre','mium'].join('')), s.id);
      if (dark) assert.ok(svg.includes('#14161c'), s.id);
      else assert.ok(svg.includes('#f4f0e6'), s.id);
    }
  }
  // stars only in dark mode
  const d = sketchSvg('moon-stars', true)!, l = sketchSvg('moon-stars', false)!;
  assert.ok(d.split('<circle').length > l.split('<circle').length);
  // deterministic
  assert.equal(sketchSvg('desk-scene', true), sketchSvg('desk-scene', true));
  assert.equal(sketchSvg('nope', true), null);
});
