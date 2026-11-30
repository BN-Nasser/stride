/** V1: calendar span modes (month, week, day, agenda, multi-day, multi-week) with a configurable week start and weekend.
 *  Mirrors desktop TaskCalendarView.jsx / TaskBoard.jsx (frozen base) with ONE deliberate product change: the week starts on Saturday by default (relayed rule) instead of Sunday/RTL-adjusted, and the weekend is Friday only by default (setting, [5]).
 *  Keys only (YYYY-MM-DD), no time zones. No stored fields: spanDays is UI state. */
import { addDaysKey, fromDayKey, toDayKey, daysInMonthKey, isDayKey, weekStartOrSaturday } from "./dayKeys";

export type CalendarMode = "month" | "week" | "day" | "agenda" | "multi-day" | "multi-week";
export const CALENDAR_MODES: CalendarMode[] = ["month", "week", "day", "agenda", "multi-day", "multi-week"];
export const DEFAULT_WEEKEND: number[] = [5];
export const MAX_SPAN = { "multi-day": 14, "multi-week": 6 } as const;

export function normalizeCalendarMode(m: unknown): CalendarMode { return CALENDAR_MODES.includes(m as CalendarMode) ? (m as CalendarMode) : "month"; }
export function normalizeWeekend(w: unknown): number[] {
  if (!Array.isArray(w)) return [...DEFAULT_WEEKEND];
  const s = Array.from(new Set(w.filter((n) => Number.isInteger(n) && n >= 0 && n <= 6))) as number[]; return s.length ? s.sort((a, b) => a - b) : [...DEFAULT_WEEKEND];
}
/** Span in days (multi-day) or weeks (multi-week). Desktop shares one state (default 3) and falls back to 3 / 2 when empty; here each mode clamps to 1..max with those fallbacks. */
export function clampSpan(mode: CalendarMode, n: unknown): number {
  const fb = mode === "multi-week" ? 2 : 3; const max = mode === "multi-week" ? MAX_SPAN["multi-week"] : MAX_SPAN["multi-day"];
  const v = typeof n === "number" && Number.isFinite(n) ? Math.round(n) : fb; return Math.max(1, Math.min(max, v || fb));
}
export const dayOfWeek = (key: string): number => fromDayKey(key).getUTCDay();
/** First day of the week containing `key`, with the grid starting at `weekStart`. */
export function startOfWeek(key: string, weekStart: unknown): string { const ws = weekStartOrSaturday(weekStart); return addDaysKey(key, -(((dayOfWeek(key) - ws) % 7) + 7) % 7); }

export interface CalDay { iso: string; dow: number; dayOfMonth: number; isWeekend: boolean }
function mk(iso: string, weekend: number[]): CalDay { const dow = dayOfWeek(iso); return { iso, dow, dayOfMonth: Number(iso.slice(8)), isWeekend: weekend.includes(dow) }; }
/** Days shown by a non-month mode around `anchor`. day and agenda show one day (desktop daysCount 1). Month returns the days of the anchor's month. */
export function calendarDays(mode: CalendarMode, anchor: string, o: { weekStart?: unknown; weekend?: unknown; span?: unknown } = {}): CalDay[] {
  if (!isDayKey(anchor)) return [];
  const weekend = normalizeWeekend(o.weekend), ws = weekStartOrSaturday(o.weekStart);
  if (mode === "month") { const y = Number(anchor.slice(0, 4)), m = Number(anchor.slice(5, 7)); return Array.from({ length: daysInMonthKey(y, m) }, (_, i) => mk(`${anchor.slice(0, 8)}${String(i + 1).padStart(2, "0")}`, weekend)); }
  let first = anchor, n = 1;
  if (mode === "week") { first = startOfWeek(anchor, ws); n = 7; }
  else if (mode === "multi-week") { first = startOfWeek(anchor, ws); n = clampSpan(mode, o.span) * 7; }
  else if (mode === "multi-day") n = clampSpan(mode, o.span);
  return Array.from({ length: n }, (_, i) => mk(addDaysKey(first, i), weekend));
}
/** Month grid: null padding so the first column is `weekStart`; rows padded to full weeks. */
export function monthCells(year: number, month0: number, weekStart: unknown): (string | null)[] {
  const ws = weekStartOrSaturday(weekStart), first = toDayKey(new Date(Date.UTC(year, month0, 1)));
  const lead = (((dayOfWeek(first) - ws) % 7) + 7) % 7, cells: (string | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= daysInMonthKey(year, month0 + 1); d++) cells.push(toDayKey(new Date(Date.UTC(year, month0, d))));
  while (cells.length % 7 !== 0) cells.push(null); return cells;
}
export function monthRows(year: number, month0: number, weekStart: unknown): (string | null)[][] { const c = monthCells(year, month0, weekStart), r: (string | null)[][] = []; for (let i = 0; i < c.length; i += 7) r.push(c.slice(i, i + 7)); return r; }
export function shiftMonth(year: number, month0: number, delta: number): { year: number; month0: number } { const t = year * 12 + month0 + delta; return { year: Math.floor(t / 12), month0: ((t % 12) + 12) % 12 }; }
/** Prev/next. Month steps one month (anchor moves to the 1st). Other modes step by what they show (week 7, multi-day span, multi-week span*7, day and agenda 1).
 *  Desktop steps EVERY non-month mode by calendarSpanDays (so Week jumps 3 days at the default span); pass desktopCompat to reproduce that exactly. */
export function stepCalendarAnchor(mode: CalendarMode, anchor: string, dir: 1 | -1, o: { span?: unknown; desktopCompat?: boolean } = {}): string {
  if (!isDayKey(anchor)) return anchor;
  if (mode === "month") { const s = shiftMonth(Number(anchor.slice(0, 4)), Number(anchor.slice(5, 7)) - 1, dir); return `${s.year}-${String(s.month0 + 1).padStart(2, "0")}-01`; }
  if (o.desktopCompat) { const sp = typeof o.span === "number" && o.span >= 1 ? Math.round(o.span) : 1; return addDaysKey(anchor, dir * sp); }
  const step = mode === "week" ? 7 : mode === "multi-week" ? clampSpan(mode, o.span) * 7 : mode === "multi-day" ? clampSpan(mode, o.span) : 1; return addDaysKey(anchor, dir * step);
}
/** Weekday header labels in grid order for a week start. */
const EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], AR = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
export function weekdayLabels(weekStart: unknown, lang: "en" | "ar" = "en"): string[] { const ws = weekStartOrSaturday(weekStart); return Array.from({ length: 7 }, (_, i) => (lang === "ar" ? AR : EN)[(ws + i) % 7]); }
/** Header text like "Sat 28" for a day. */
export const dayLabel = (d: CalDay, lang: "en" | "ar" = "en") => `${(lang === "ar" ? AR : EN)[d.dow]} ${d.dayOfMonth}`;
/** Counts of open / done tasks (by dueDate) inside the visible window, mirroring calendarVisibleOpen / calendarVisibleDone. Month counts the anchor's month. */
export function visibleCounts(tasks: readonly { dueDate?: string; done?: boolean; status?: string }[], mode: CalendarMode, anchor: string, o: { weekStart?: unknown; span?: unknown } = {}): { open: number; done: number } {
  const days = new Set(calendarDays(mode, anchor, o).map((d) => d.iso)); let open = 0, done = 0;
  for (const t of tasks) { if (!t.dueDate || !days.has(t.dueDate)) continue; const st = t.status || (t.done ? "done" : "open"); if (st === "open") open++; else if (st === "done") done++; }
  return { open, done };
}
/** Tasks grouped by due date key for the visible days. Multi-day tasks (startDate..dueDate) appear on every day they cover when spanAcross is true; desktop buckets by dueDate only (default false). */
export function tasksByDay<T extends { dueDate?: string; startDate?: string }>(tasks: readonly T[], days: readonly string[], spanAcross = false): Record<string, T[]> {
  const out: Record<string, T[]> = {}; for (const d of days) out[d] = [];
  for (const t of tasks) { if (!t.dueDate) continue; if (!spanAcross) { if (out[t.dueDate]) out[t.dueDate].push(t); continue; } const s = t.startDate && t.startDate <= t.dueDate ? t.startDate : t.dueDate; for (const d of days) if (d >= s && d <= t.dueDate) out[d].push(t); }
  return out;
}
