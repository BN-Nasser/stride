/** Z16: week/day/3-day layouts: visible day keys, all-day bar split, multi-day drag range, timeline overlap columns. Pure. */
import { addDaysKey, diffDayKeys, fromDayKey, weekStartOrSaturday } from "./dayKeys";
export type CalView = "day" | "threeDay" | "week" | "month";

/** First day of the week containing `key`. weekStart 0..6 (Sun=0). Stride default 6 (Saturday). */
export function weekStartKey(key: string, weekStart: number = 6): string {
  weekStart = weekStartOrSaturday(weekStart);
  const dow = fromDayKey(key).getUTCDay(); // fromDayKey is UTC midnight: read it with UTC getters (local getDay is a day off west of UTC)
  return addDaysKey(key, -((dow - weekStart + 7) % 7));
}
export function visibleDays(view: CalView, anchor: string, weekStart: number = 6): string[] {
  weekStart = weekStartOrSaturday(weekStart);
  if (view === "day") return [anchor];
  if (view === "threeDay") return [0, 1, 2].map((i) => addDaysKey(anchor, i));
  if (view === "week") { const s = weekStartKey(anchor, weekStart); return [0, 1, 2, 3, 4, 5, 6].map((i) => addDaysKey(s, i)); }
  const first = anchor.slice(0, 8) + "01";
  const s = weekStartKey(first, weekStart);
  const f = fromDayKey(first), next = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + 1, 1));
  const lastKey = addDaysKey(`${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}-01`, -1);
  const n = Math.ceil((diffDayKeys(s, lastKey) + 1) / 7) * 7;
  return Array.from({ length: n }, (_, i) => addDaysKey(s, i));
}
export function stepAnchor(view: CalView, anchor: string, dir: 1 | -1): string {
  if (view === "day") return addDaysKey(anchor, dir);
  if (view === "threeDay") return addDaysKey(anchor, 3 * dir);
  if (view === "week") return addDaysKey(anchor, 7 * dir);
  const d = fromDayKey(anchor); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + dir, 1));
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-01`;
}
export interface TimedItem { id: string; date: string; endDate?: string; startMin?: number; endMin?: number }
/** All-day bar: items with no time. Timeline: items with a start time. */
export function splitAllDay<T extends TimedItem>(items: T[]): { allDay: T[]; timed: T[] } {
  const allDay: T[] = [], timed: T[] = [];
  for (const i of items) (typeof i.startMin === "number" ? timed : allDay).push(i);
  return { allDay, timed };
}
/** Drag across days in month view: inclusive date range, ordered. */
export function dragRange(a: string, b: string): { start: string; end: string; days: number } {
  const [s, e] = a <= b ? [a, b] : [b, a];
  return { start: s, end: e, days: diffDayKeys(s, e) + 1 };
}
export function coversDay(i: TimedItem, day: string): boolean { return i.date <= day && day <= (i.endDate || i.date); }
/** Side-by-side columns for overlapping timed items in one day. Default duration 30 min. */
export function layoutColumns<T extends TimedItem>(items: T[]): { item: T; col: number; cols: number }[] {
  const arr = items.filter((i) => typeof i.startMin === "number").map((i) => ({ item: i, s: i.startMin as number, e: Math.max((i.endMin ?? (i.startMin as number) + 30), (i.startMin as number) + 1), col: 0, cols: 1 }))
    .sort((a, b) => a.s - b.s || a.e - b.e);
  let group: typeof arr = []; let gEnd = -1;
  const flush = () => { const c = Math.max(1, ...group.map((g) => g.col + 1)); group.forEach((g) => (g.cols = c)); group = []; };
  for (const it of arr) {
    if (group.length && it.s >= gEnd) { flush(); gEnd = -1; }
    const used = new Set(group.filter((g) => g.e > it.s).map((g) => g.col));
    let c = 0; while (used.has(c)) c++;
    it.col = c; group.push(it); gEnd = Math.max(gEnd, it.e);
  }
  flush();
  return arr.map((a) => ({ item: a.item, col: a.col, cols: a.cols }));
}
