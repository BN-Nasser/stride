/**
 * Pure calendar helpers for the web Calendar page. No React, no store, no timezone math.
 *
 * Semantics follow the desktop CalendarView (apps/desktop/src/views/CalendarView.jsx):
 *  - dates are plain "YYYY-MM-DD" keys, compared as strings (lines 31-47)
 *  - a task shows on its dueDate (line 33-36)
 *  - a done task with completedOn shows on that day as "completed", unless dueDate is the same day (lines 37-46)
 *  - the month grid is Sunday-first, always 42 cells, with blank cells outside the month (lines 18-20, 218-228)
 */

export type CalTask = {
  id: string;
  title: string;
  priority?: string;
  done: boolean;
  dueDate?: string;
  dueTime?: string;
  completedOn?: string | null;
};

export type DayEvents<T extends CalTask = CalTask> = { due: T[]; completed: T[] };

export type MonthCell = { day: number; current: boolean; key: string | null };

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Same shape as toDateKey() in @stride/shared for a year, zero-based month and day. */
export function dayKey(year: number, month0: number, day: number): string {
  return `${year}-${pad2(month0 + 1)}-${pad2(day)}`;
}

export function monthPrefix(year: number, month0: number): string {
  return `${year}-${pad2(month0 + 1)}`;
}

/** Year and zero-based month after moving `delta` months. Keeps day out of it, so no end-of-month overflow. */
export function shiftMonth(year: number, month0: number, delta: number): { year: number; month0: number } {
  const d = new Date(year, month0 + delta, 1);
  return { year: d.getFullYear(), month0: d.getMonth() };
}

/** 42 cells, Sunday first. Days outside the month are blank (key null), as on desktop. */
export function buildMonthCells(year: number, month0: number): MonthCell[] {
  const first = new Date(year, month0, 1).getDay();
  const days = new Date(year, month0 + 1, 0).getDate();
  const prevDays = new Date(year, month0, 0).getDate();
  const cells: MonthCell[] = [];
  for (let i = first - 1; i >= 0; i--) cells.push({ day: prevDays - i, current: false, key: null });
  for (let d = 1; d <= days; d++) cells.push({ day: d, current: true, key: dayKey(year, month0, d) });
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) cells.push({ day: d, current: false, key: null });
  return cells;
}

const EMPTY: DayEvents<never> = { due: [], completed: [] };

export function emptyDay<T extends CalTask>(): DayEvents<T> {
  return { due: [], completed: [] };
}

/** Group tasks by date key. Tasks with no dueDate and no completedOn do not appear. */
export function buildEventMap<T extends CalTask>(tasks: readonly T[]): Map<string, DayEvents<T>> {
  const map = new Map<string, DayEvents<T>>();
  const ensure = (key: string) => {
    let b = map.get(key);
    if (!b) {
      b = { due: [], completed: [] };
      map.set(key, b);
    }
    return b;
  };
  for (const task of tasks) {
    if (task.dueDate) ensure(task.dueDate).due.push(task);
    if (task.done && task.completedOn && task.dueDate !== task.completedOn) {
      const b = ensure(task.completedOn);
      if (!b.completed.some((x) => x.id === task.id)) b.completed.push(task);
    }
  }
  return map;
}

export function eventsFor<T extends CalTask>(map: Map<string, DayEvents<T>>, key: string): DayEvents<T> {
  return map.get(key) ?? (EMPTY as DayEvents<T>);
}

export function dayCount<T extends CalTask>(ev: DayEvents<T>): number {
  return ev.due.length + ev.completed.length;
}

/** Month counts, using the same sums as desktop (lines 109-119): items = due tasks, done = done due tasks + completed elsewhere. */
export function monthStats<T extends CalTask>(map: Map<string, DayEvents<T>>, year: number, month0: number): { items: number; done: number } {
  const days = new Date(year, month0 + 1, 0).getDate();
  let items = 0;
  let done = 0;
  for (let d = 1; d <= days; d++) {
    const ev = eventsFor(map, dayKey(year, month0, d));
    items += ev.due.length;
    done += ev.due.filter((t) => t.done).length + ev.completed.length;
  }
  return { items, done };
}

/**
 * Priority colour: high and urgent red, medium amber, otherwise the accent. The web task form offers "urgent",
 * TaskPriority in shared types includes it, and mobile (tasks.tsx, today.tsx) and web stats draw it in the danger red,
 * so it must not fall back to the normal colour. Desktop line 91 and 140 only know high and medium.
 */
export function priorityTone(priority: string | undefined): "high" | "medium" | "normal" {
  return priority === "high" || priority === "urgent" ? "high" : priority === "medium" ? "medium" : "normal";
}

/**
 * Minutes after midnight for a stored dueTime, or null when it is missing or malformed.
 * Desktop writes "HH:MM" in 24h (TaskBoard.jsx line 153 moveTaskToDateTime, and the time input on lines 39/124,
 * TaskSidebar.jsx line 133). A time input can also yield "HH:MM:SS", and older values may be 12h ("h:mm AM/PM"),
 * so those shapes are read too. Anything else is ignored. No timezone is applied.
 */
export function dueMinutes(raw: unknown): number | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  const h12 = /^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AaPp])\.?[Mm]\.?$/.exec(s);
  if (h12) {
    const h = Number(h12[1]);
    const mi = Number(h12[2]);
    if (h < 1 || h > 12 || mi > 59) return null;
    const pm = h12[3].toLowerCase() === "p";
    return ((h % 12) + (pm ? 12 : 0)) * 60 + mi;
  }
  const h24 = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(s);
  if (h24) {
    const h = Number(h24[1]);
    const mi = Number(h24[2]);
    if (h > 23 || mi > 59) return null;
    return h * 60 + mi;
  }
  return null;
}

/** "2:05 PM" style label for a valid stored dueTime, otherwise null (omit it). */
export function formatDueTime(raw: unknown): string | null {
  const mins = dueMinutes(raw);
  if (mins === null) return null;
  const h = Math.floor(mins / 60);
  const mi = mins % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(mi).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** Due tasks first by valid time then title, so the day list is stable. Tasks without a valid time come last. */
export function sortDue<T extends CalTask>(list: readonly T[]): T[] {
  const key = (t: T) => dueMinutes(t.dueTime) ?? 24 * 60;
  return [...list].sort((a, b) => key(a) - key(b) || a.title.localeCompare(b.title));
}

export type HabitLike = { id: string };

/**
 * Habits completed on one day, in definition order. `doneAt` is the shared habitDoneAt (injected so this stays pure).
 * Only habits that still exist are listed. Habits are kept apart from tasks: they never add to task counts.
 */
export function habitsDoneOn<H extends HabitLike>(defs: readonly H[], doneAt: (habitId: string, key: string) => boolean, key: string): H[] {
  return defs.filter((h) => doneAt(h.id, key));
}

/** Total habit completions in a month (one per habit per day). */
export function monthHabitDone<H extends HabitLike>(defs: readonly H[], doneAt: (habitId: string, key: string) => boolean, year: number, month0: number): number {
  const days = new Date(year, month0 + 1, 0).getDate();
  let n = 0;
  for (let d = 1; d <= days; d++) n += habitsDoneOn(defs, doneAt, dayKey(year, month0, d)).length;
  return n;
}
