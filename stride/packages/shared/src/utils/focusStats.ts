/**
 * Focus statistics. Pure read-only numbers over the focus records the app already keeps:
 * trend by week, month or year, hour-of-day profile (most focused time), one-day timeline, and a year grid.
 * The host passes dayOf (local day key of a timestamp) and minuteOf (local minute of day 0..1439), so no time zone math lives here.
 */
import { addDaysKey, fromDayKey, toDayKey, weekStartOrSaturday } from "./dayKeys";

export interface StatFocusRec { startedAt: number; durationSec: number }
export interface FocusDayFns { dayOf: (ms: number) => string; minuteOf: (ms: number) => number }

const secs = (r: StatFocusRec): number => (r && Number.isFinite(r.durationSec) && r.durationSec > 0 ? Math.round(r.durationSec) : 0);

export type TrendUnit = "week" | "month" | "year";
export interface TrendBucket { key: string; from: string; to: string; sec: number; sessions: number }

/** First day of the bucket that holds day. Weeks start on weekStart (default Saturday). */
export function bucketStart(day: string, unit: TrendUnit, weekStart?: number): string {
  const ws = weekStartOrSaturday(weekStart);
  if (unit === "month") return `${day.slice(0, 7)}-01`;
  if (unit === "year") return `${day.slice(0, 4)}-01-01`;
  const dow = fromDayKey(day).getUTCDay();
  return addDaysKey(day, -((dow - ws + 7) % 7));
}
function bucketEnd(start: string, unit: TrendUnit): string {
  if (unit === "week") return addDaysKey(start, 6);
  if (unit === "month") {
    const d = fromDayKey(start);
    return toDayKey(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)));
  }
  return `${start.slice(0, 4)}-12-31`;
}
function nextStart(start: string, unit: TrendUnit): string {
  return addDaysKey(bucketEnd(start, unit), 1);
}

/** The last count buckets ending with the bucket that holds today (oldest first). Empty buckets are kept as 0. */
export function focusTrend(records: StatFocusRec[], unit: TrendUnit, count: number, today: string, fns: FocusDayFns, weekStart?: number): TrendBucket[] {
  const n = Math.max(1, Math.min(60, Math.floor(Number(count) || 1)));
  let start = bucketStart(today, unit, weekStart);
  for (let i = 1; i < n; i++) {
    const back = addDaysKey(start, -1);
    start = bucketStart(back, unit, weekStart);
  }
  const buckets: TrendBucket[] = [];
  let s = start;
  for (let i = 0; i < n; i++) {
    buckets.push({ key: s, from: s, to: bucketEnd(s, unit), sec: 0, sessions: 0 });
    s = nextStart(s, unit);
  }
  const first = buckets[0].from;
  const last = buckets[buckets.length - 1].to;
  for (const r of records || []) {
    const sec = secs(r);
    if (!sec) continue;
    const d = fns.dayOf(r.startedAt);
    if (d < first || d > last) continue;
    const b = buckets.find((x) => d >= x.from && d <= x.to);
    if (b) { b.sec += sec; b.sessions += 1; }
  }
  return buckets;
}

/** Seconds of focus per hour of the day (24 slots). A session is split across the hours it covers. */
export function hourProfile(records: StatFocusRec[], fns: FocusDayFns): number[] {
  const out = new Array<number>(24).fill(0);
  for (const r of records || []) {
    let left = secs(r);
    if (!left) continue;
    let minute = fns.minuteOf(r.startedAt);
    let offsetSec = 0;
    const startSecInMinute = Math.floor((r.startedAt % 60000) / 1000);
    offsetSec = startSecInMinute;
    while (left > 0) {
      const hour = Math.floor((minute % 1440) / 60);
      const untilHourEnd = (60 - (minute % 60)) * 60 - offsetSec;
      const take = Math.min(left, untilHourEnd);
      out[hour] += take;
      left -= take;
      minute = (Math.floor(minute / 60) + 1) * 60;
      offsetSec = 0;
    }
  }
  return out;
}

/** The hour with the most focus, or null when there is none. Ties go to the earlier hour. */
export function mostFocusedHour(profile: number[]): number | null {
  let best = -1;
  let bestSec = 0;
  for (let h = 0; h < 24; h++) if ((profile[h] || 0) > bestSec) { best = h; bestSec = profile[h]; }
  return best < 0 ? null : best;
}

export interface TimelineSeg { startMin: number; endMin: number; sec: number }
/** Sessions that touch one day, as minute ranges clipped to that day (a session across midnight shows on both days). */
export function dayTimeline(records: StatFocusRec[], day: string, fns: FocusDayFns): TimelineSeg[] {
  const out: TimelineSeg[] = [];
  for (const r of records || []) {
    const sec = secs(r);
    if (!sec) continue;
    const startDay = fns.dayOf(r.startedAt);
    const endMs = r.startedAt + sec * 1000;
    const endDay = fns.dayOf(endMs - 1);
    if (day < startDay || day > endDay) continue;
    const startMin = day === startDay ? fns.minuteOf(r.startedAt) : 0;
    const endMin = day === endDay ? Math.min(1440, fns.minuteOf(endMs - 1) + 1) : 1440;
    out.push({ startMin, endMin: Math.max(endMin, startMin + 1), sec: Math.round((Math.max(endMin, startMin + 1) - startMin) * 60) });
  }
  return out.sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin);
}

export interface GridCell { day: string; sec: number; level: 0 | 1 | 2 | 3 | 4 }
/** One cell per day of the year with a 0..4 level by share of the busiest day (empty = 0). */
export function yearGrid(records: StatFocusRec[], year: number, fns: FocusDayFns): GridCell[] {
  const y = Math.floor(Number(year));
  const first = `${String(y).padStart(4, "0")}-01-01`;
  const last = `${String(y).padStart(4, "0")}-12-31`;
  const byDay = new Map<string, number>();
  for (const r of records || []) {
    const sec = secs(r);
    if (!sec) continue;
    const d = fns.dayOf(r.startedAt);
    if (d >= first && d <= last) byDay.set(d, (byDay.get(d) || 0) + sec);
  }
  let max = 0;
  for (const v of byDay.values()) if (v > max) max = v;
  const cells: GridCell[] = [];
  for (let d = first; d <= last; d = addDaysKey(d, 1)) {
    const sec = byDay.get(d) || 0;
    const level = sec === 0 || max === 0 ? 0 : (Math.min(4, Math.max(1, Math.ceil((sec / max) * 4))) as 1 | 2 | 3 | 4);
    cells.push({ day: d, sec, level });
  }
  return cells;
}
