/**
 * Multi-day and multi-week calendar ranges: show N days (2..14) or N weeks (1..6) starting at an anchor,
 * step by the same amount, and title the range. Pure; works on day keys. Weeks start Saturday unless told otherwise.
 */
import { addDaysKey, fromDayKey, weekStartOrSaturday } from "./dayKeys";

export type RangeSpec = { unit: "days"; count: number } | { unit: "weeks"; count: number };

export function clampSpec(s: RangeSpec): RangeSpec {
  const n = Math.floor(Number(s?.count));
  if (s?.unit === "weeks") return { unit: "weeks", count: Number.isFinite(n) ? Math.min(6, Math.max(1, n)) : 1 };
  return { unit: "days", count: Number.isFinite(n) ? Math.min(14, Math.max(2, n)) : 2 };
}

function weekStartOf(day: string, weekStart?: number): string {
  const ws = weekStartOrSaturday(weekStart);
  return addDaysKey(day, -((fromDayKey(day).getUTCDay() - ws + 7) % 7));
}

/** First and last day of the range that holds the anchor. Weeks ranges begin at the week start of the anchor. */
export function rangeBounds(anchor: string, spec: RangeSpec, weekStart?: number): { from: string; to: string; days: number } {
  const s = clampSpec(spec);
  if (s.unit === "weeks") {
    const from = weekStartOf(anchor, weekStart);
    const days = s.count * 7;
    return { from, to: addDaysKey(from, days - 1), days };
  }
  return { from: anchor, to: addDaysKey(anchor, s.count - 1), days: s.count };
}

export function rangeDays(anchor: string, spec: RangeSpec, weekStart?: number): string[] {
  const b = rangeBounds(anchor, spec, weekStart);
  return Array.from({ length: b.days }, (_, i) => addDaysKey(b.from, i));
}

/** Move the anchor one whole range back or forward. */
export function stepRange(anchor: string, spec: RangeSpec, dir: 1 | -1, weekStart?: number): string {
  const b = rangeBounds(anchor, spec, weekStart);
  return addDaysKey(b.from, dir * b.days);
}

/** For a multi-week range, the rows of 7 days (for a grid). */
export function weekRows(anchor: string, spec: RangeSpec, weekStart?: number): string[][] {
  const all = rangeDays(anchor, spec, weekStart);
  const rows: string[][] = [];
  for (let i = 0; i < all.length; i += 7) rows.push(all.slice(i, i + 7));
  return rows;
}

/** Items that touch the range (single day or spanning from date to endDate). */
export function itemsInRange<T extends { date: string; endDate?: string }>(items: T[], from: string, to: string): T[] {
  return (items || []).filter((i) => i.date <= to && (i.endDate && i.endDate >= i.date ? i.endDate : i.date) >= from);
}

/** Does the range include the given day? */
export const rangeHas = (anchor: string, spec: RangeSpec, day: string, weekStart?: number): boolean => {
  const b = rangeBounds(anchor, spec, weekStart);
  return day >= b.from && day <= b.to;
};
