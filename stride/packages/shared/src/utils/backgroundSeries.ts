/** Background gallery by SERIES (S1b): Color, City, Season, Photo (procedural, no real photos), Doodle.
 *  Per-device UI preference under stride_background_v1: NOT synced, NOT in backups. Pure logic. Legacy bare doodle ids ("desk") migrate to "doodle:desk". */
import { BACKGROUNDS, BACKGROUND_TINTS, DEFAULT_TINT_ID, BACKGROUND_STORAGE_KEY, backgroundSvg, backgroundPlate, type BackgroundChoice } from './backgrounds';
import { COLOR_PLATES, CITIES, colorSvg, citySvg } from './backgroundScenes';
import { SEASONS, PHOTOS, seasonSvg, photoSvg } from './backgroundScenes2';
import { ELEMENTS, elementSvg } from './backgroundScenes3';
import { SKETCHES, sketchSvg } from './backgroundSketch';

export type SeriesId = 'color' | 'city' | 'season' | 'photo' | 'element' | 'sketch' | 'doodle';
export interface SeriesDef { id: SeriesId; en: string; ar: string }
export const BACKGROUND_SERIES: SeriesDef[] = [
  { id: 'color', en: 'Color', ar: 'الألوان' }, { id: 'city', en: 'City', ar: 'المدن' }, { id: 'season', en: 'Season', ar: 'المواسم' }, { id: 'photo', en: 'Photograph', ar: 'صور' }, { id: 'element', en: 'Elements', ar: 'الطبيعة' }, { id: 'sketch', en: 'Night Sketch', ar: 'رسم الليل' }, { id: 'doodle', en: 'Doodle', ar: 'رسومات' },
];
export interface SeriesItem { id: string; series: SeriesId; en: string; ar: string }
export const NONE_ID = 'none';
export const SERIES_ITEMS: SeriesItem[] = [
  ...COLOR_PLATES.map((c) => ({ id: `color:${c.id}`, series: 'color' as const, en: c.en, ar: c.ar })),
  ...CITIES.map((c) => ({ id: `city:${c.id}`, series: 'city' as const, en: c.en, ar: c.ar })), // Cairo first
  ...SEASONS.map((c) => ({ id: `season:${c.id}`, series: 'season' as const, en: c.en, ar: c.ar })),
  ...PHOTOS.map((c) => ({ id: `photo:${c.id}`, series: 'photo' as const, en: c.en, ar: c.ar })),
  ...ELEMENTS.map((c) => ({ id: `element:${c.id}`, series: 'element' as const, en: c.en, ar: c.ar })),
  ...SKETCHES.map((c) => ({ id: `sketch:${c.id}`, series: 'sketch' as const, en: c.en, ar: c.ar })),
  ...BACKGROUNDS.filter((b) => b.id !== 'none').map((b) => ({ id: `doodle:${b.id}`, series: 'doodle' as const, en: b.en, ar: b.ar })),
];
export const DEFAULT_SERIES_CHOICE: BackgroundChoice = { id: NONE_ID, tint: DEFAULT_TINT_ID, mode: 'auto', dim: 0 };
export const BACKGROUND_STORAGE_KEY_V1 = BACKGROUND_STORAGE_KEY;
export const seriesItems = (s: SeriesId): SeriesItem[] => SERIES_ITEMS.filter((i) => i.series === s);
export const seriesOf = (id: string): SeriesId | null => SERIES_ITEMS.find((i) => i.id === id)?.series ?? null;
export const isSeriesItemId = (id: unknown): id is string => typeof id === 'string' && SERIES_ITEMS.some((i) => i.id === id);
/** Series with their items, in gallery order, for a thumbnail grid per series. */
export const gallery = (): { series: SeriesDef; items: SeriesItem[] }[] => BACKGROUND_SERIES.map((series) => ({ series, items: seriesItems(series.id) }));
export const SERIES_COMBINATIONS = { color: COLOR_PLATES.length * 2, city: CITIES.length * 2, season: SEASONS.length * 2, photo: PHOTOS.length * 2, element: ELEMENTS.length * 2, sketch: SKETCHES.length * 2, doodle: (BACKGROUNDS.length - 1) * BACKGROUND_TINTS.length * 2 };

export function normalizeSeriesChoice(v: unknown): BackgroundChoice {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  let id = typeof o.id === 'string' ? o.id : NONE_ID;
  if (id !== NONE_ID && !isSeriesItemId(id)) { const legacy = `doodle:${id}`; id = isSeriesItemId(legacy) ? legacy : NONE_ID; }
  const dim = typeof o.dim === 'number' && Number.isFinite(o.dim) ? Math.min(60, Math.max(0, Math.round(o.dim))) : 0;
  const tint = typeof o.tint === 'string' && BACKGROUND_TINTS.some((t) => t.id === o.tint) ? (o.tint as string) : DEFAULT_TINT_ID;
  return { id, tint, mode: o.mode === 'dark' || o.mode === 'light' ? o.mode : 'auto', dim };
}
export function parseSeriesChoice(raw: string | null | undefined): BackgroundChoice { try { return normalizeSeriesChoice(raw ? JSON.parse(raw) : null); } catch { return { ...DEFAULT_SERIES_CHOICE }; } }
export const serializeSeriesChoice = (c: BackgroundChoice): string => JSON.stringify(normalizeSeriesChoice(c));
const isDark = (c: BackgroundChoice, appIsDark: boolean) => (c.mode === 'auto' ? appIsDark : c.mode === 'dark');

/** SVG string for the choice, or null for none. Color and City follow dark/light (City = night/day); tint applies to Doodle only. */
export function seriesSvg(choice: BackgroundChoice, appIsDark: boolean): string | null {
  const c = normalizeSeriesChoice(choice); if (c.id === NONE_ID) return null;
  const [s, key] = c.id.split(':'); const dark = isDark(c, appIsDark);
  if (s === 'color') return colorSvg(key, dark);
  if (s === 'city') return citySvg(key, dark);
  if (s === 'season') return seasonSvg(key, dark);
  if (s === 'photo') return photoSvg(key, dark);
  if (s === 'element') return elementSvg(key, dark);
  if (s === 'sketch') return sketchSvg(key, appIsDark); // Night Sketch follows the app's resolved theme, never the stored mode
  return backgroundSvg({ ...c, id: key }, appIsDark);
}
/** Plate color behind the art (for letterboxing and status bars). */
export function seriesPlate(choice: BackgroundChoice, appIsDark: boolean): string | null {
  const c = normalizeSeriesChoice(choice); if (c.id === NONE_ID) return null;
  const [s, key] = c.id.split(':'); const dark = isDark(c, appIsDark);
  if (s === 'color') { const p = COLOR_PLATES.find((x) => x.id === key); return p ? (dark ? p.db : p.lb) : null; }
  if (s === 'city') { const p = CITIES.find((x) => x.id === key); return p ? (dark ? p.nightBot : p.dayBot) : null; }
  if (s === 'season') return dark ? '#1d2a4f' : '#a9d8f0'; // sky top, approximate letterbox color
  if (s === 'photo') return dark ? '#05061a' : '#26406b';
  if (s === 'element') return dark ? '#0b1424' : '#9cc7e0'; // approximate sky top
  if (s === 'sketch') return appIsDark ? '#14161c' : '#f4f0e6'; // charcoal / paper, resolved theme
  return backgroundPlate({ ...c, id: key }, appIsDark);
}
/** Dim overlay alpha (0..0.6) the wiring should draw above the art so text stays readable. */
export const seriesDimAlpha = (c: BackgroundChoice): number => normalizeSeriesChoice(c).dim / 100;
/** Light text on this art? Dark-mode art yes; light-mode art no (dimming only darkens, so the rule is unchanged by dim up to 60%). */
export function seriesPrefersLightText(choice: BackgroundChoice, appIsDark: boolean): boolean {
  const c = normalizeSeriesChoice(choice); return c.id === NONE_ID ? appIsDark : isDark(c, appIsDark);
}
export function stepSeriesItem(id: string, delta: 1 | -1): string {
  const ids = [NONE_ID, ...SERIES_ITEMS.map((i) => i.id)]; const i = Math.max(0, ids.indexOf(id)); return ids[(i + delta + ids.length) % ids.length];
}
export function seriesLabel(id: string, lang: 'ar' | 'en'): string { if (id === NONE_ID) return lang === 'ar' ? 'بدون' : 'None'; const b = SERIES_ITEMS.find((x) => x.id === id); return b ? b[lang] : id; }
