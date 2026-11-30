/**
 * Z13: calendar display options. Pure settings logic: defaults, validation of stored values, zoom steps, and the filter
 * that decides which items a calendar draws. This is a per-device view setting, not account data (never in backups).
 */
export interface CalendarOptions {
  showDetails: boolean;
  showCompleted: boolean;
  showCheckItems: boolean;
  showAllRepeatCycles: boolean;
  showCountdowns: boolean;
  showIcons: boolean;
  style: "modern" | "classic";
  /** timeline zoom: pixels per hour */
  hourHeight: number;
  /** interface font scale, 0.85 to 1.4 */
  fontScale: number;
}

export const DEFAULT_CALENDAR_OPTIONS: CalendarOptions = {
  showDetails: true,
  showCompleted: true,
  showCheckItems: false,
  showAllRepeatCycles: true,
  showCountdowns: true,
  showIcons: true,
  style: "modern",
  hourHeight: 56,
  fontScale: 1,
};

export const HOUR_HEIGHT_MIN = 32;
export const HOUR_HEIGHT_MAX = 160;
export const FONT_SCALE_MIN = 0.85;
export const FONT_SCALE_MAX = 1.4;

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Reads stored (possibly old or damaged) options and returns a complete valid object. Unknown keys are dropped. */
export function normalizeCalendarOptions(raw: unknown): CalendarOptions {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_CALENDAR_OPTIONS;
  const b = (k: keyof CalendarOptions) => (typeof o[k] === "boolean" ? (o[k] as boolean) : (d[k] as boolean));
  const num = (k: keyof CalendarOptions, lo: number, hi: number) => (typeof o[k] === "number" && Number.isFinite(o[k] as number) ? clamp(o[k] as number, lo, hi) : (d[k] as number));
  return {
    showDetails: b("showDetails"),
    showCompleted: b("showCompleted"),
    showCheckItems: b("showCheckItems"),
    showAllRepeatCycles: b("showAllRepeatCycles"),
    showCountdowns: b("showCountdowns"),
    showIcons: b("showIcons"),
    style: o.style === "classic" ? "classic" : "modern",
    hourHeight: num("hourHeight", HOUR_HEIGHT_MIN, HOUR_HEIGHT_MAX),
    fontScale: num("fontScale", FONT_SCALE_MIN, FONT_SCALE_MAX),
  };
}

/** Ctrl+wheel zoom: deltaY < 0 zooms in. 8 percent per notch, clamped. */
export function zoomHourHeight(current: number, deltaY: number): number {
  const next = deltaY < 0 ? current * 1.08 : current / 1.08;
  return Math.round(clamp(next, HOUR_HEIGHT_MIN, HOUR_HEIGHT_MAX));
}

export interface CalendarItemLike {
  kind: "task" | "countdown" | "event";
  done?: boolean;
  /** true for repeat copies after the first one */
  isRepeatCycle?: boolean;
}

export function visibleItems<T extends CalendarItemLike>(items: T[], o: CalendarOptions): T[] {
  return items.filter((i) => {
    if (i.kind === "countdown" && !o.showCountdowns) return false;
    if (i.kind === "task" && i.done && !o.showCompleted) return false;
    if (i.isRepeatCycle && !o.showAllRepeatCycles) return false;
    return true;
  });
}
