/**
 * Statistics screens: view models. Pure functions that turn the data the app already holds
 * (tasks, focus records, habit check-ins by day) into the numbers and bars the Statistics overview
 * and the Focus statistics screens draw. No time zone math beyond the local day functions below.
 * Weeks start on Saturday unless the caller passes another weekday number (0 = Sunday ... 6 = Saturday).
 */
import { addDaysKey, fromDayKey, weekStartOrSaturday } from "./dayKeys";
import { compareToPrevious, type Overview, type StatTask, type StatFocus } from "./statsOverview";
import {
  bucketStart, focusTrend, hourProfile, mostFocusedHour, dayTimeline, yearGrid,
  type FocusDayFns, type StatFocusRec, type TrendBucket, type TrendUnit, type TimelineSeg, type GridCell,
} from "./focusStats";

const p2 = (n: number): string => String(n).padStart(2, "0");

/** Local day key and local minute of day for a millisecond timestamp (the machine's zone). */
export const localDayFns: FocusDayFns = {
  dayOf: (ms: number): string => { const d = new Date(ms); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; },
  minuteOf: (ms: number): number => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); },
};

/** Habit history is stored day -> habit id -> done/amount. The overview wants habit id -> day -> done/amount. */
export function habitDaysToByHabit(days: Record<string, Record<string, boolean | number>> | null | undefined): Record<string, Record<string, boolean | number>> {
  const out: Record<string, Record<string, boolean | number>> = {};
  for (const day of Object.keys(days || {})) {
    const row = (days as any)[day];
    if (!row || typeof row !== "object") continue;
    for (const id of Object.keys(row)) (out[id] || (out[id] = {}))[day] = row[id];
  }
  return out;
}

export type StatsRange = "week" | "days30" | "year" | "custom";
export const STATS_RANGES: readonly StatsRange[] = ["week", "days30", "year", "custom"];

/** Inclusive day range for a tab. "week" is the current week from its first day to the sixth day after it; "year" is Jan 1 to today. */
export function rangeBounds(range: StatsRange, today: string, weekStart?: number, custom?: { from: string; to: string }): { from: string; to: string } {
  if (range === "custom" && custom && custom.from && custom.to) {
    return custom.from <= custom.to ? { from: custom.from, to: custom.to } : { from: custom.to, to: custom.from };
  }
  if (range === "days30") return { from: addDaysKey(today, -29), to: today };
  if (range === "year") return { from: `${today.slice(0, 4)}-01-01`, to: today };
  const from = bucketStart(today, "week", weekStartOrSaturday(weekStart));
  return { from, to: addDaysKey(from, 6) };
}

export interface StatsBar { key: string; label: string; completed: number; focusSec: number; habitLogs: number; weekday: number | null; best: boolean }
export interface PctDelta { abs: number; pct: number | null }
export interface StatsPanel {
  range: StatsRange;
  from: string;
  to: string;
  days: number;
  completed: number;
  created: number;
  focusSec: number;
  habitLogs: number;
  completedDelta: PctDelta;
  focusDelta: PctDelta;
  bestDay: string | null;
  bestDayCount: number;
  bars: StatsBar[];
  /** "day" bars carry weekday 0..6 (Sunday = 0); "month" bars (long ranges) do not. */
  barUnit: "day" | "month";
  empty: boolean;
}

export interface StatsPanelInput {
  tasks: StatTask[];
  records: StatFocus[];
  /** day -> habit id -> done or amount (how the app stores habit history). */
  habitDays: Record<string, Record<string, boolean | number>>;
  today: string;
  range: StatsRange;
  weekStart?: number;
  custom?: { from: string; to: string };
  dayOfMs?: (ms: number) => string;
}

export function buildStatsPanel(i: StatsPanelInput): StatsPanel {
  const dayOfMs = i.dayOfMs || localDayFns.dayOf;
  const { from, to } = rangeBounds(i.range, i.today, i.weekStart, i.custom);
  const cmp = compareToPrevious(i.tasks || [], i.records || [], habitDaysToByHabit(i.habitDays), { from, to, dayOfMs });
  const cur: Overview = cmp.current;
  const monthly = cur.days > 62;
  let bars: StatsBar[];
  if (!monthly) {
    bars = cur.series.map((s) => ({
      key: s.day, label: s.day, completed: s.completed, focusSec: s.focusSec, habitLogs: s.habitLogs,
      weekday: fromDayKey(s.day).getUTCDay(), best: false,
    }));
  } else {
    const m = new Map<string, StatsBar>();
    for (const s of cur.series) {
      const k = s.day.slice(0, 7);
      const b = m.get(k) || { key: k, label: k, completed: 0, focusSec: 0, habitLogs: 0, weekday: null, best: false };
      b.completed += s.completed; b.focusSec += s.focusSec; b.habitLogs += s.habitLogs;
      m.set(k, b);
    }
    bars = [...m.values()];
  }
  let top = 0;
  for (const b of bars) if (b.completed > top) top = b.completed;
  if (top > 0) { const first = bars.find((b) => b.completed === top); if (first) first.best = true; }
  const bestSeries = cur.bestDay ? cur.series.find((s) => s.day === cur.bestDay) : undefined;
  return {
    range: i.range, from: cur.from, to: cur.to, days: cur.days,
    completed: cur.completed, created: cur.created, focusSec: cur.focusSec, habitLogs: cur.habitLogs,
    completedDelta: cmp.completedDelta, focusDelta: cmp.focusDelta,
    bestDay: cur.bestDay, bestDayCount: bestSeries ? bestSeries.completed : 0,
    bars, barUnit: monthly ? "month" : "day",
    empty: cur.completed + cur.created + cur.focusSec + cur.habitLogs === 0,
  };
}

export const TREND_COUNTS: Record<TrendUnit, number> = { week: 8, month: 6, year: 4 };

export interface FocusPanel {
  unit: TrendUnit;
  trend: TrendBucket[];
  trendMaxSec: number;
  /** seconds of focus per local hour over the last 90 days */
  hours: number[];
  hoursMax: number;
  peakHour: number | null;
  yesterday: string;
  timeline: TimelineSeg[];
  year: number;
  grid: GridCell[];
  /** grid cell index (0 = Jan 1) -> column offset so the first column starts on weekStart */
  gridLeadBlanks: number;
  totalSec: number;
  sessions: number;
  empty: boolean;
}

export function buildFocusPanel(i: { records: StatFocusRec[]; today: string; unit: TrendUnit; weekStart?: number; fns?: FocusDayFns }): FocusPanel {
  const fns = i.fns || localDayFns;
  const ws = weekStartOrSaturday(i.weekStart);
  const recs = (i.records || []).filter((r) => r && Number.isFinite(r.startedAt) && r.durationSec > 0);
  const trend = focusTrend(recs, i.unit, TREND_COUNTS[i.unit] || 8, i.today, fns, ws);
  const since = addDaysKey(i.today, -89);
  const hours = hourProfile(recs.filter((r) => { const d = fns.dayOf(r.startedAt); return d >= since && d <= i.today; }), fns);
  const yesterday = addDaysKey(i.today, -1);
  const year = Number(i.today.slice(0, 4));
  const grid = yearGrid(recs, year, fns);
  const jan1Dow = fromDayKey(`${year}-01-01`).getUTCDay();
  const gridLeadBlanks = (((jan1Dow - ws) % 7) + 7) % 7;
  let trendMaxSec = 0;
  for (const b of trend) if (b.sec > trendMaxSec) trendMaxSec = b.sec;
  let hoursMax = 0;
  for (const h of hours) if (h > hoursMax) hoursMax = h;
  const totalSec = trend.reduce((a, b) => a + b.sec, 0);
  const sessions = trend.reduce((a, b) => a + b.sessions, 0);
  return {
    unit: i.unit, trend, trendMaxSec, hours, hoursMax, peakHour: mostFocusedHour(hours),
    yesterday, timeline: dayTimeline(recs, yesterday, fns), year, grid, gridLeadBlanks,
    totalSec, sessions, empty: recs.length === 0,
  };
}

