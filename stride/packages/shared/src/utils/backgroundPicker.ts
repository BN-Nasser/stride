/** Mobile backgrounds picker (pure): gallery sections, selection moves, dim value, React Native gradient
 *  conversion and deterministic thumbnail/SVG cache keys with an LRU policy. No storage, no rendering:
 *  the app supplies the group definitions (desktop backgrounds.js shape) and owns the actual cache map. */

export interface BackgroundGroupDef { id: string; title: string; titleAr: string; ids: readonly string[] }
export interface BackgroundSection { id: string; title: string; titleAr: string; ids: string[] }

/** Sections for the gallery, in group order. Unknown/empty groups are dropped; ids are de-duplicated,
 *  first occurrence wins, so an id never appears in two sections. */
export function pickerSections(groups: readonly BackgroundGroupDef[], opts: { hideIds?: readonly string[] } = {}): BackgroundSection[] {
  const hide = new Set(opts.hideIds || []), seen = new Set<string>(), out: BackgroundSection[] = [];
  for (const g of groups || []) {
    if (!g || typeof g.id !== 'string') continue;
    const ids = (Array.isArray(g.ids) ? g.ids : []).filter((id) => typeof id === 'string' && id && !hide.has(id) && !seen.has(id));
    ids.forEach((id) => seen.add(id));
    if (ids.length) out.push({ id: g.id, title: g.title || g.id, titleAr: g.titleAr || g.title || g.id, ids });
  }
  return out;
}
/** All selectable ids in gallery order. */
export const flattenSections = (sections: readonly BackgroundSection[]): string[] => sections.flatMap((s) => s.ids);

/** A stored/requested selection that is missing or no longer exists falls back to `fallback`, then to
 *  the first available id, then to null (empty gallery). */
export function resolveSelection(requested: string | null | undefined, sections: readonly BackgroundSection[], fallback = 'solid'): string | null {
  const all = flattenSections(sections);
  if (requested && all.includes(requested)) return requested;
  if (all.includes(fallback)) return fallback;
  return all[0] ?? null;
}
/** Move the selection by `dir` steps through the flattened gallery (clamped at both ends, no wrap). An
 *  unknown current id starts from the resolved selection. */
export function moveSelection(current: string | null | undefined, dir: number, sections: readonly BackgroundSection[], fallback = 'solid'): string | null {
  const all = flattenSections(sections); if (!all.length) return null;
  const cur = resolveSelection(current, sections, fallback) as string;
  const i = all.indexOf(cur), step = Number.isFinite(dir) ? Math.trunc(dir) : 0;
  return all[Math.min(all.length - 1, Math.max(0, i + step))];
}

export const DIM_MAX = 0.6; // ASSUMED cap: heavier dimming hides the artwork
/** Dim amount 0..DIM_MAX for the readability overlay above the artwork. NaN and negatives become 0. */
export function clampDim(v: unknown): number {
  const n = typeof v === 'number' ? v : parseFloat(String(v));
  return !isFinite(n) || n <= 0 ? 0 : Math.min(DIM_MAX, Math.round(n * 100) / 100);
}
/** Overlay color for a dim amount. 0 gives a fully transparent overlay (render nothing). */
export const dimOverlayColor = (dim: number): string => `rgba(0,0,0,${clampDim(dim).toFixed(2)})`;

/* ---------- CSS linear-gradient -> React Native <LinearGradient> props ---------- */
export interface RnGradient { colors: string[]; locations: number[]; start: { x: number; y: number }; end: { x: number; y: number } }
const r4 = (v: number) => Math.round(v * 10000) / 10000;
/** Parse "linear-gradient(135deg, #f97316 0%, #ef4444 55%, #d97706 100%)" into RN props. Angles follow CSS
 *  (0deg = to top, clockwise). RN start/end are a unit-square approximation of the CSS gradient line
 *  (ASSUMED: exact for squares, a close match for tall screens). Returns null for anything else,
 *  including radial gradients and "to right" syntax: callers fall back to a solid color. */
export function parseLinearGradient(css: unknown): RnGradient | null {
  if (typeof css !== 'string') return null;
  const m = css.trim().match(/^linear-gradient\(\s*(-?\d+(?:\.\d+)?)deg\s*,\s*(.+)\)\s*$/i);
  if (!m) return null;
  const parts = m[2].split(',').map((s) => s.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const colors: string[] = [], raw: (number | null)[] = [];
  for (const p of parts) {
    const sm = p.match(/^(#[0-9a-f]{3,8}|rgba?\([^()]+\)|[a-zA-Z]+)\s*(?:(\d+(?:\.\d+)?)\s*%)?$/i);
    if (!sm) return null;
    colors.push(sm[1]);
    raw.push(sm[2] === undefined ? null : Math.min(100, Math.max(0, parseFloat(sm[2]))) / 100);
  }
  // CSS stop fixing: first defaults to 0, last to 1, missing runs interpolate, stops never decrease.
  const loc = raw.slice() as (number | null)[];
  if (loc[0] === null) loc[0] = 0;
  if (loc[loc.length - 1] === null) loc[loc.length - 1] = 1;
  let i = 0;
  while (i < loc.length) {
    if (loc[i] !== null) { i++; continue; }
    let j = i; while (loc[j] === null) j++;
    const a = loc[i - 1] as number, b = loc[j] as number;
    for (let k = i; k < j; k++) loc[k] = a + ((b - a) * (k - i + 1)) / (j - i + 1);
    i = j;
  }
  for (let k = 1; k < loc.length; k++) if ((loc[k] as number) < (loc[k - 1] as number)) loc[k] = loc[k - 1];
  const rad = (parseFloat(m[1]) * Math.PI) / 180, dx = Math.sin(rad), dy = -Math.cos(rad);
  return {
    colors,
    locations: loc.map((v) => r4(v as number)),
    start: { x: r4(0.5 - dx / 2), y: r4(0.5 - dy / 2) },
    end: { x: r4(0.5 + dx / 2), y: r4(0.5 + dy / 2) },
  };
}

/* ---------- cache keys + LRU policy ---------- */
const fnv = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
export const THUMB_DIM_STEP = 0.05;  // dim values quantize to 20 steps so the cache stays small
export const THUMB_WIDTH_STEP = 64;  // px buckets for rendered thumbnails
/** Deterministic thumbnail key: theme + id + quantized dim + bucketed size + pixel ratio. */
export function thumbnailCacheKey(id: string, opts: { dim?: number; width: number; height?: number; pixelRatio?: number; dark?: boolean }): string {
  const d = (Math.round(clampDim(opts.dim ?? 0) / THUMB_DIM_STEP) * THUMB_DIM_STEP).toFixed(2);
  const w = Math.max(THUMB_WIDTH_STEP, Math.ceil(numPos(opts.width) / THUMB_WIDTH_STEP) * THUMB_WIDTH_STEP);
  const h = Math.max(THUMB_WIDTH_STEP, Math.ceil(numPos(opts.height ?? opts.width) / THUMB_WIDTH_STEP) * THUMB_WIDTH_STEP);
  const r = Math.max(1, Math.round(numPos(opts.pixelRatio ?? 1) * 10) / 10);
  return `bgthumb:${opts.dark ? 'dark' : 'light'}:${id}:d${d}:${w}x${h}:r${r}`;
}
const numPos = (v: unknown) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 1);
/** Cache key for a rendered SVG string (scenic backgrounds). Same artwork always maps to the same key. */
export const svgCacheKey = (svg: string): string => `bgsvg:${fnv(String(svg))}`;

/** LRU policy on a plain key array (oldest first). touch moves/inserts the key as most-recent and reports
 *  the keys that must be evicted to stay within `max`. The app applies the result to its own cache map. */
export function lruTouch(order: readonly string[], key: string, max: number): { order: string[]; evicted: string[] } {
  const limit = Math.max(1, Math.floor(numPos(max)));
  const next = order.filter((k) => k !== key);
  next.push(key);
  const evicted = next.length > limit ? next.splice(0, next.length - limit) : [];
  return { order: next, evicted };
}
export const DEFAULT_THUMB_CACHE_SIZE = 48; // ASSUMED: ~one screen of thumbnails per group, small in memory
