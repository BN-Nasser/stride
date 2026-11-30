// @ts-nocheck (test file: run with tsx; node:test types are not installed in this package)
import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from './backgroundSeries';
import * as B from './backgroundScenes';
import { SKETCHES } from './backgroundSketch';
test('gallery structure: Color, City (Cairo first), Doodle; unique ids; no lock/tier wording', () => {
  const g = S.gallery(); assert.deepEqual(g.map((x) => x.series.id), ['color', 'city', 'season', 'photo', 'element', 'sketch', 'doodle']);
  assert.equal(g[0].items.length, 12); assert.equal(g[1].items.length, 10); assert.equal(g[1].items[0].id, 'city:cairo'); assert.equal(g[2].items.length, 4); assert.equal(g[3].items.length, 6); assert.equal(g[4].items.length, 6); assert.equal(g[5].items.length, SKETCHES.length); assert.equal(g[6].items.length, 14);
  const ids = S.SERIES_ITEMS.map((i) => i.id); assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(g[1].items.map((i) => i.en).slice(0, 4), ['Cairo', 'London', 'Los Angeles', 'Moscow']);
  assert.ok(!new RegExp(['pre','mium'].join('') + '|lock|pro\\b', 'i').test(JSON.stringify(S.SERIES_ITEMS)));
});
test('every item renders well-formed svg in both modes, deterministic, distinct', () => {
  const seen = new Set();
  for (const i of S.SERIES_ITEMS) for (const dark of [false, true]) {
    const svg = S.seriesSvg({ id: i.id, tint: 'charcoal', mode: 'auto', dim: 0 }, dark);
    assert.ok(svg && svg.startsWith('<svg') && svg.endsWith('</svg>'), i.id); assert.ok(!/NaN|undefined/.test(svg), i.id);
    assert.equal(svg, S.seriesSvg({ id: i.id, tint: 'charcoal', mode: 'auto', dim: 0 }, dark)); seen.add(svg);
  }
  assert.equal(seen.size, S.SERIES_ITEMS.length * 2);
  assert.equal(S.seriesSvg(S.DEFAULT_SERIES_CHOICE, true), null);
});
test('mode, plate, text, normalization and legacy ids', () => {
  const c = { id: 'city:cairo', tint: 'charcoal', mode: 'auto', dim: 0 };
  assert.notEqual(S.seriesSvg(c, true), S.seriesSvg(c, false)); assert.equal(S.seriesSvg({ ...c, mode: 'dark' }, false), S.seriesSvg(c, true));
  assert.equal(S.seriesPlate(c, true), '#3b3a5c'); assert.equal(S.seriesPlate({ id: 'color:ocean', tint: 'x', mode: 'light', dim: 0 }, true), '#a9d3ea');
  assert.ok(S.seriesPlate({ id: 'doodle:desk', tint: 'plum', mode: 'dark', dim: 0 }, false));
  assert.equal(S.seriesPrefersLightText(c, true), true); assert.equal(S.seriesPrefersLightText(c, false), false);
  assert.equal(S.normalizeSeriesChoice({ id: 'desk' }).id, 'doodle:desk'); assert.equal(S.normalizeSeriesChoice({ id: 'zzz', dim: 99 }).id, 'none'); assert.equal(S.normalizeSeriesChoice({ id: 'color:sky', dim: 99 }).dim, 60);
  assert.deepEqual(S.parseSeriesChoice('{bad'), S.DEFAULT_SERIES_CHOICE); assert.equal(S.parseSeriesChoice(S.serializeSeriesChoice({ id: 'city:tokyo', tint: 'pine', mode: 'dark', dim: 20 })).id, 'city:tokyo');
  assert.equal(S.seriesDimAlpha({ id: 'none', dim: 30 }), 0.3); assert.equal(S.stepSeriesItem('none', -1), S.SERIES_ITEMS.at(-1).id); assert.equal(S.stepSeriesItem('none', 1), 'color:ocean');
  assert.equal(S.seriesLabel('city:cairo', 'ar'), 'القاهرة'); assert.equal(S.seriesLabel('none', 'en'), 'None');
});
test('size budget: city and color svg stay small', () => {
  for (const c of B.CITIES) for (const d of [false, true]) assert.ok(B.citySvg(c.id, d).length < 60000, c.id);
  for (const c of B.COLOR_PLATES) assert.ok(B.colorSvg(c.id, true).length < 3000, c.id);
});
test('season and photo series: ids, modes, size, no external references', () => {
  assert.deepEqual(S.seriesItems('season').map((i) => i.id), ['season:spring', 'season:summer', 'season:autumn', 'season:winter']);
  assert.equal(S.seriesOf('photo:aurora'), 'photo'); assert.equal(S.seriesLabel('photo:alpine', 'en'), 'Alpine dusk');
  assert.equal(S.normalizeSeriesChoice({ id: 'season:winter' }).id, 'season:winter');
  for (const i of [...S.seriesItems('season'), ...S.seriesItems('photo')]) for (const dark of [false, true]) {
    const v = S.seriesSvg({ id: i.id, tint: 'charcoal', mode: 'auto', dim: 0 }, dark); assert.ok(v.length < 60000, i.id);
    assert.ok(!/href|<image|http(?!:\/\/www\.w3\.org)/.test(v), i.id); assert.ok(S.seriesPlate({ id: i.id, tint: 'charcoal', mode: 'auto', dim: 0 }, dark));
  }
});
