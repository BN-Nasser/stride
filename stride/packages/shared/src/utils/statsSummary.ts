/**
 * Statistics summary bar and the weekly habit strip. Pure functions over data the app already holds:
 * tasks, focus records and habit check-ins by day. Keys are local day keys (YYYY-MM-DD).
 * Weeks start on Saturday unless the caller passes another weekday number (0 = Sunday ... 6 = Saturday).
 */
import { addDaysKey, fromDayKey, weekStartOrSaturday } from "./dayKeys";

export interface StatsSummaryTask {
  done?: boolean;
  completedAt?: number | null;
  completedOn?: string | null;
  folderId?: string | null;
  listId?: string | null;
}
export interface SummaryCounts { tasks: number; completed: number; lists: number; activeDays: number }

const logged = (v: unknown): boolean => v === true || (typeof v === "number" && v > 0);

/**
 * Tasks: every task. Completed: tasks marked done. Lists: distinct list ids the tasks sit in.
 * Active days: distinct days with a completed task, a focus session or a habit check-in.
 */
export function statsSummaryCounts(
  tasks: StatsSummaryTask[] | null | undefined,
  records: { startedAt: number }[] | null | undefined,
  habitDays: Record<string, Record<string, boolean | number>> | null | undefined,
  dayOfMs: (ms: number) => string,
): SummaryCounts {
  const lists = new Set<string>();
  const days = new Set<string>();
  let completed = 0;
  const all = Array.isArray(tasks) ? tasks : [];
  for (const t of all) {
    if (!t || typeof t !== "object") continue;
    const list = t.folderId || t.listId;
    if (list) lists.add(String(list));
    if (t.done) {
      completed += 1;
      if (typeof t.completedOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.completedOn)) days.add(t.completedOn);
      else if (typeof t.completedAt === "number" && Number.isFinite(t.completedAt)) days.add(dayOfMs(t.completedAt));
    }
  }
  for (const r of Array.isArray(records) ? records : []) {
    if (r && typeof r.startedAt === "number" && Number.isFinite(r.startedAt)) days.add(dayOfMs(r.startedAt));
  }
  const hd = habitDays || {};
  for (const day of Object.keys(hd)) {
    const row = hd[day];
    if (!row || typeof row !== "object") continue;
    if (Object.keys(row).some((id) => logged(row[id]))) days.add(day);
  }
  return { tasks: all.filter((t) => t && typeof t === "object").length, completed, lists: lists.size, activeDays: days.size };
}

export type HabitDayState = "future" | "none" | "some" | "all";
export interface HabitStripDay { day: string; weekday: number; done: number; total: number; state: HabitDayState; isToday: boolean }

/** The seven days of the week that holds `today`, first day = weekStart. Future days have no state yet. */
export function weeklyHabitStrip(
  habitIds: string[] | null | undefined,
  habitDays: Record<string, Record<string, boolean | number>> | null | undefined,
  today: string,
  weekStart?: number,
): HabitStripDay[] {
  const ws = weekStartOrSaturday(weekStart);
  const ids = Array.from(new Set((habitIds || []).filter((x) => typeof x === "string" && x)));
  const back = (((fromDayKey(today).getUTCDay() - ws) % 7) + 7) % 7;
  const first = addDaysKey(today, -back);
  const out: HabitStripDay[] = [];
  for (let i = 0; i < 7; i++) {
    const day = addDaysKey(first, i);
    const row = (habitDays || {})[day];
    let done = 0;
    if (row && typeof row === "object") for (const id of ids) if (logged(row[id])) done += 1;
    const total = ids.length;
    const state: HabitDayState = day > today ? "future" : total > 0 && done >= total ? "all" : done > 0 ? "some" : "none";
    out.push({ day, weekday: fromDayKey(day).getUTCDay(), done, total, state, isToday: day === today });
  }
  return out;
}

export interface DayCompare { today: number; yesterday: number; delta: number }
export interface TodayVsYesterday { completion: DayCompare; pomo: DayCompare; focusSec: DayCompare }

const cmp = (today: number, yesterday: number): DayCompare => ({ today, yesterday, delta: today - yesterday });

/**
 * The three "today" numbers of the Statistics overview, each with the change from yesterday.
 * Completion comes from the tasks, pomodoros and focus seconds from the focus records.
 * When the caller already holds today's live pomodoro count or focus seconds, pass them and they win for "today".
 */
export function todayVsYesterday(i: {
  tasks: StatsSummaryTask[] | null | undefined;
  records: { startedAt: number; durationSec?: number }[] | null | undefined;
  today: string;
  dayOfMs: (ms: number) => string;
  todayPomo?: number;
  todayFocusSecs?: number;
}): TodayVsYesterday {
  const y = addDaysKey(i.today, -1);
  const doneOn = (day: string): number => {
    let n = 0;
    for (const t of Array.isArray(i.tasks) ? i.tasks : []) {
      if (!t || typeof t !== "object" || !t.done) continue;
      const d = typeof t.completedOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.completedOn)
        ? t.completedOn
        : typeof t.completedAt === "number" && Number.isFinite(t.completedAt) ? i.dayOfMs(t.completedAt) : "";
      if (d === day) n += 1;
    }
    return n;
  };
  const rec = (day: string): { n: number; sec: number } => {
    let n = 0, sec = 0;
    for (const r of Array.isArray(i.records) ? i.records : []) {
      if (!r || typeof r.startedAt !== "number" || !Number.isFinite(r.startedAt) || i.dayOfMs(r.startedAt) !== day) continue;
      n += 1;
      const s = Number(r.durationSec);
      if (Number.isFinite(s) && s > 0) sec += s;
    }
    return { n, sec };
  };
  const t = rec(i.today), p = rec(y);
  const num = (v: unknown, fb: number): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : fb);
  return {
    completion: cmp(doneOn(i.today), doneOn(y)),
    pomo: cmp(num(i.todayPomo, t.n), p.n),
    focusSec: cmp(Math.floor(num(i.todayFocusSecs, t.sec)), Math.floor(p.sec)),
  };
}
