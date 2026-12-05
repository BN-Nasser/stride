/**
 * Statistics overview. Pure read-only numbers over data the app already holds:
 * tasks completed and created, focus time, habit check-ins, for an inclusive day range, plus a per-day series.
 * The host passes dayOfMs (local day of a timestamp) so the result does not depend on the machine zone here.
 */
import { addDaysKey, diffDayKeys } from "./dayKeys";

export interface StatTask { done: boolean; completedAt?: number | null; completedOn?: string | null; createdAt?: number }
export interface StatFocus { startedAt: number; durationSec: number }
/** habit id -> day -> done flag or measured amount: the same shape as habitReview's HabitCheckMap. */
export type HabitLogsByDay = Record<string, Record<string, boolean | number>>;

export interface OverviewOpts { from: string; to: string; dayOfMs: (ms: number) => string }
export interface DayStat { day: string; completed: number; created: number; focusSec: number; habitLogs: number }
export interface Overview {
  from: string;
  to: string;
  days: number;
  completed: number;
  created: number;
  focusSec: number;
  focusSessions: number;
  habitLogs: number;
  bestDay: string | null;
  series: DayStat[];
}

const MAX_SPAN = 800;
const logged = (v: boolean | number | undefined): boolean => v === true || (typeof v === "number" && v > 0);

/** Check-ins on one day across all habits (a measured habit counts when its amount is above 0). */
export function habitLogsOfDay(map: HabitLogsByDay, day: string): number {
  let n = 0;
  for (const id of Object.keys(map || {})) if (logged(map[id]?.[day])) n += 1;
  return n;
}

export function overview(tasks: StatTask[], focus: StatFocus[], habitsByDay: HabitLogsByDay, o: OverviewOpts): Overview {
  let { from, to } = o;
  if (from > to) [from, to] = [to, from];
  const span = Math.min(MAX_SPAN, diffDayKeys(from, to) + 1);
  if (span === MAX_SPAN) from = addDaysKey(to, -(MAX_SPAN - 1));
  const series: DayStat[] = [];
  const idx = new Map<string, DayStat>();
  for (let i = 0; i < span; i++) {
    const day = addDaysKey(from, i);
    const s = { day, completed: 0, created: 0, focusSec: 0, habitLogs: habitLogsOfDay(habitsByDay, day) };
    series.push(s);
    idx.set(day, s);
  }
  let focusSessions = 0;
  for (const t of tasks) {
    if (t.done) {
      const d = t.completedOn || (typeof t.completedAt === "number" ? o.dayOfMs(t.completedAt) : "");
      const s = d ? idx.get(d) : undefined;
      if (s) s.completed += 1;
    }
    if (typeof t.createdAt === "number") {
      const s = idx.get(o.dayOfMs(t.createdAt));
      if (s) s.created += 1;
    }
  }
  for (const f of focus) {
    const s = idx.get(o.dayOfMs(f.startedAt));
    if (s && f.durationSec > 0) { s.focusSec += Math.round(f.durationSec); focusSessions += 1; }
  }
  const sum = (k: "completed" | "created" | "focusSec" | "habitLogs") => series.reduce((a, s) => a + s[k], 0);
  let best: DayStat | null = null;
  for (const s of series) if (s.completed > 0 && (!best || s.completed > best.completed)) best = s;
  return {
    from, to, days: span,
    completed: sum("completed"), created: sum("created"), focusSec: sum("focusSec"), focusSessions, habitLogs: sum("habitLogs"),
    bestDay: best ? best.day : null,
    series,
  };
}

/** Compare a range with the range of equal length just before it. Percent is null when the earlier value is 0. */
export function compareToPrevious(
  tasks: StatTask[], focus: StatFocus[], habitsByDay: HabitLogsByDay, o: OverviewOpts
): { current: Overview; previous: Overview; completedDelta: { abs: number; pct: number | null }; focusDelta: { abs: number; pct: number | null } } {
  const current = overview(tasks, focus, habitsByDay, o);
  const prevTo = addDaysKey(current.from, -1);
  const previous = overview(tasks, focus, habitsByDay, { ...o, from: addDaysKey(prevTo, -(current.days - 1)), to: prevTo });
  const d = (a: number, b: number) => ({ abs: a - b, pct: b === 0 ? null : Math.round(((a - b) / b) * 100) });
  return { current, previous, completedDelta: d(current.completed, previous.completed), focusDelta: d(current.focusSec, previous.focusSec) };
}

export const formatFocus = (sec: number): string => {
  const m = Math.floor(Math.max(0, sec) / 60);
  return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${m % 60}m`;
};
