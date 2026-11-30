/** Sticky note settings (Z29). Per-device UI prefs: not synced, not in backups. Pure logic. */
export interface StickySettings {
  defaultColor: string;
  fontSize: number; // px
  gridSpacing: number; // px, 0 = off
  alwaysOnTop: boolean;
  collapseSingleLine: boolean;
}
export const STICKY_COLORS = ["#fde68a", "#fecaca", "#bbf7d0", "#bfdbfe", "#e9d5ff", "#fbcfe8"] as const;
export const DEFAULT_STICKY: StickySettings = { defaultColor: STICKY_COLORS[0], fontSize: 14, gridSpacing: 0, alwaysOnTop: false, collapseSingleLine: false };
const clamp = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d);

export function normalizeSticky(v: unknown): StickySettings {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return {
    defaultColor: typeof o.defaultColor === "string" && /^#[0-9a-fA-F]{6}$/.test(o.defaultColor) ? o.defaultColor.toLowerCase() : DEFAULT_STICKY.defaultColor,
    fontSize: clamp(o.fontSize, 10, 32, DEFAULT_STICKY.fontSize),
    gridSpacing: clamp(o.gridSpacing, 0, 120, DEFAULT_STICKY.gridSpacing),
    alwaysOnTop: o.alwaysOnTop === true,
    collapseSingleLine: o.collapseSingleLine === true,
  };
}
export interface StickyBox { id: string; x: number; y: number; w: number; h: number }
export function snapToGrid(n: number, spacing: number): number { return spacing > 0 ? Math.round(n / spacing) * spacing : n; }
/** One-click arrangement: left-to-right rows inside a width, in id order of input. */
export function arrangeStickies<T extends StickyBox>(items: T[], width: number, gap = 12, margin = 12): T[] {
  let x = margin, y = margin, rowH = 0;
  return items.map((s) => {
    if (x > margin && x + s.w > width - margin) { x = margin; y += rowH + gap; rowH = 0; }
    const out = { ...s, x, y };
    x += s.w + gap; rowH = Math.max(rowH, s.h);
    return out;
  });
}
export function firstLine(text: string): string { return (text || "").split(/\r?\n/).find((l) => l.trim()) || ""; }
