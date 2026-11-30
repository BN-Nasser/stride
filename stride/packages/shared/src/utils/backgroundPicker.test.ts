// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from "node:test";
import assert from "node:assert/strict";
import * as B from "./backgroundPicker";

const GROUPS = [
  { id: "basic", title: "Basic", titleAr: "أساسي", ids: ["solid", "grid"] },
  { id: "city", title: "City Series", titleAr: "سلسلة المدن", ids: ["city_cairo", "city_tokyo", "solid"] }, // dup id ignored
  { id: "empty", title: "Empty", titleAr: "", ids: [] },
];

test("sections: order, de-dupe across groups, empty groups dropped, hide list", () => {
  const s = B.pickerSections(GROUPS);
  assert.deepEqual(s.map((x) => x.id), ["basic", "city"]);
  assert.deepEqual(s[1].ids, ["city_cairo", "city_tokyo"]);
  assert.deepEqual(B.pickerSections(GROUPS, { hideIds: ["grid"] })[0].ids, ["solid"]);
  assert.deepEqual(B.pickerSections([]), []);
  assert.deepEqual(B.flattenSections(s), ["solid", "grid", "city_cairo", "city_tokyo"]);
});
test("selection: resolve fallback chain and clamped moves", () => {
  const s = B.pickerSections(GROUPS);
  assert.equal(B.resolveSelection("grid", s), "grid");
  assert.equal(B.resolveSelection("gone", s), "solid");
  assert.equal(B.resolveSelection(null, s, "city_tokyo"), "city_tokyo");
  assert.equal(B.resolveSelection(null, []), null);
  assert.equal(B.moveSelection("solid", 1, s), "grid");
  assert.equal(B.moveSelection("grid", 2, s), "city_tokyo");
  assert.equal(B.moveSelection("solid", -5, s), "solid");
  assert.equal(B.moveSelection("city_tokyo", 99, s), "city_tokyo");
  assert.equal(B.moveSelection("gone", 1, s), "grid"); // unknown current starts from fallback
  assert.equal(B.moveSelection(null, 1, []), null);
});
test("dim: clamp, rounding, overlay color", () => {
  assert.equal(B.clampDim(0.345), 0.35); assert.equal(B.clampDim(2), B.DIM_MAX);
  assert.equal(B.clampDim(-1), 0); assert.equal(B.clampDim("nope"), 0);
  assert.equal(B.dimOverlayColor(0), "rgba(0,0,0,0.00)"); assert.equal(B.dimOverlayColor(0.3), "rgba(0,0,0,0.30)");
});
test("gradient: exact parse of the desktop 135deg format, defaults, clamping, rejection", () => {
  const g = B.parseLinearGradient("linear-gradient(135deg, #f97316 0%, #ef4444 55%, #d97706 100%)");
  assert.deepEqual(g.colors, ["#f97316", "#ef4444", "#d97706"]);
  assert.deepEqual(g.locations, [0, 0.55, 1]);
  assert.deepEqual(g.start, { x: 0.1464, y: 0.1464 }); assert.deepEqual(g.end, { x: 0.8536, y: 0.8536 });
  const two = B.parseLinearGradient("linear-gradient(90deg, #475569, #1e293b)"); // no percents
  assert.deepEqual(two.locations, [0, 1]); assert.deepEqual(two.start, { x: 0, y: 0.5 }); assert.deepEqual(two.end, { x: 1, y: 0.5 });
  const mid = B.parseLinearGradient("linear-gradient(0deg, #000 20%, #fff 80%, #111)");
  assert.deepEqual(mid.locations, [0.2, 0.8, 1]); assert.deepEqual(mid.start, { x: 0.5, y: 1 }); assert.deepEqual(mid.end, { x: 0.5, y: 0 });
  for (const bad of ["", "radial-gradient(circle, #fff, #000)", "linear-gradient(to right, #fff, #000)", "linear-gradient(45deg, #fff)", "url(x.png)", null, 42]) assert.equal(B.parseLinearGradient(bad), null, String(bad));
});
test("cache keys: deterministic, quantized dim, bucketed size, theme and ratio", () => {
  const a = B.thumbnailCacheKey("city_cairo", { dim: 0.3, width: 100, height: 200, pixelRatio: 2 });
  assert.equal(a, B.thumbnailCacheKey("city_cairo", { dim: 0.32, width: 120, height: 250, pixelRatio: 2 })); // same buckets
  assert.notEqual(a, B.thumbnailCacheKey("city_cairo", { dim: 0.35, width: 100, height: 200, pixelRatio: 2 }));
  assert.notEqual(a, B.thumbnailCacheKey("city_cairo", { dim: 0.3, width: 100, height: 200, pixelRatio: 2, dark: true }));
  assert.notEqual(a, B.thumbnailCacheKey("grid", { dim: 0.3, width: 100, height: 200, pixelRatio: 2 }));
  assert.match(a, /^bgthumb:light:city_cairo:d0\.30:128x256:r2$/);
  assert.equal(B.svgCacheKey("<svg>a</svg>"), B.svgCacheKey("<svg>a</svg>"));
  assert.notEqual(B.svgCacheKey("<svg>a</svg>"), B.svgCacheKey("<svg>b</svg>"));
  assert.match(B.svgCacheKey("<svg>a</svg>"), /^bgsvg:[a-z0-9]+$/);
});
test("lru: touch reorders, dedupes and evicts oldest beyond max", () => {
  let st = { order: [], evicted: [] };
  for (const k of ["a", "b", "c"]) st = B.lruTouch(st.order, k, 3);
  assert.deepEqual(st.order, ["a", "b", "c"]); assert.deepEqual(st.evicted, []);
  st = B.lruTouch(st.order, "a", 3); assert.deepEqual(st.order, ["b", "c", "a"]);
  st = B.lruTouch(st.order, "d", 3); assert.deepEqual(st.order, ["c", "a", "d"]); assert.deepEqual(st.evicted, ["b"]);
  st = B.lruTouch(st.order, "e", 1); assert.deepEqual(st.order, ["e"]); assert.deepEqual(st.evicted, ["c", "a", "d"]);
});
