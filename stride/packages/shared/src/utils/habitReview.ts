/**
 * Z03: habit review statistics. Pure functions over the existing HabitDayMap shape: habitId -> day -> done.
 * Nothing is stored; every number is computed from the check-in map.
 */
import { habitValueDone } from "../firebase/habits";
import { addDaysKey, daysInMonthKey, diffDayKeys, weekStartOrSaturday } from "./dayKeys";

export type HabitCheckMap = Record<string, Record<string, boolean | number>>;
/** Optional measured-habit targets by habit id; a habit without one is a plain done/not-done habit. */
export type HabitTargets = Record<string, number | undefined>;

/** Monthly check-in table: one row per habit, one cell per day of the month. */
export function monthTable(days: HabitCheckMap, habitIds: string[], year: number, month1: number, targets?: HabitTargets) {
  const n = daysInMonthKey(year, month1);
  return habitIds.map((id) => {
    const cells: boolean[] = [];
    for (let d = 1; d <= n; d++) {
      const key = `${year}-${String(month1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      cells.push(habitValueDone(days?.[id]?.[key], targets?.[id]));
    }
    const done = cells.filter(Boolean).length;
    return { habitId: id, cells, done, rate: n ? done / n : 0 };
  });
}

/** Yearly heat map: for each day of the year, how many of the given habits were done, plus the max for scaling colors. */
export function yearHeat(days: HabitCheckMap, habitIds: string[], year: number, targets?: HabitTargets) {
  const out: { date: string; count: number }[] = [];
  let max = 0;
  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= daysInMonthKey(year, m); d++) {
      const key = `${year}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const count = habitIds.reduce((a, id) => a + (habitValueDone(days?.[id]?.[key], targets?.[id]) ? 1 : 0), 0);
      if (count > max) max = count;
      out.push({ date: key, count });
    }
  }
  return { cells: out, max };
}

/** Current and best streak of consecutive done days for one habit. Today not yet done does not break the current streak. */
export function habitStreaks(days: HabitCheckMap, habitId: string, today: string, target?: number) {
  const map = days?.[habitId] || {};
  const done = (k: string) => habitValueDone(map[k], target);
  const keys = Object.keys(map).filter((k) => done(k)).sort();
  let best = 0;
  let run = 0;
  let prev = "";
  for (const k of keys) {
    run = prev && diffDayKeys(prev, k) === 1 ? run + 1 : 1;
    if (run > best) best = run;
    prev = k;
  }
  let cur = done(today) ? today : addDaysKey(today, -1);
  let current = 0;
  while (done(cur)) {
    current += 1;
    cur = addDaysKey(cur, -1);
  }
  return { current, best };
}

/** Completion rate over the last `span` days ending today, for the given habits (all habits count equally). */
export function recentRate(days: HabitCheckMap, habitIds: string[], today: string, span: number, targets?: HabitTargets) {
  if (!habitIds.length || span <= 0) return { done: 0, possible: 0, rate: 0 };
  let done = 0;
  for (let i = 0; i < span; i++) {
    const k = addDaysKey(today, -i);
    for (const id of habitIds) if (habitValueDone(days?.[id]?.[k], targets?.[id])) done += 1;
  }
  const possible = habitIds.length * span;
  return { done, possible, rate: done / possible };
}

/** Weekly totals for the last `weeks` weeks (weeks start on `weekStart`, 0=Sunday..6=Saturday; Stride default is 6). */
export function weeklyTotals(days: HabitCheckMap, habitIds: string[], today: string, weeks: number, weekStart: number = 6, targets?: HabitTargets) {
  weekStart = weekStartOrSaturday(weekStart);
  const dow = new Date(today + "T00:00:00Z").getUTCDay();
  const back = (dow - weekStart + 7) % 7;
  const thisStart = addDaysKey(today, -back);
  const out: { start: string; done: number }[] = [];
  for (let w = weeks - 1; w >= 0; w--) {
    const start = addDaysKey(thisStart, -7 * w);
    let done = 0;
    for (let i = 0; i < 7; i++) {
      const k = addDaysKey(start, i);
      if (k > today) break;
      for (const id of habitIds) if (habitValueDone(days?.[id]?.[k], targets?.[id])) done += 1;
    }
    out.push({ start, done });
  }
  return out;
}

/** Daily record timeline for one day: which habits were done, in the order given. */
export function dayRecord(days: HabitCheckMap, habitIds: string[], day: string, targets?: HabitTargets) {
  return habitIds.filter((id) => habitValueDone(days?.[id]?.[day], targets?.[id]));
}
