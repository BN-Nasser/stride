/**
 * Bulk postpone. Shift the dates of selected tasks in one step, with an inverse for one undo.
 * User action only: it never runs by itself and the overdue carry-over is not touched.
 * Done tasks and tasks without a due date are skipped and reported. Inverse has the same shape as taskOps.applyBatchEdit.
 */
import { addDaysKey, isDayKey } from "./dayKeys";

export interface PostponeTask {
  id: string;
  done?: boolean;
  dueDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  dueChangeCount?: number;
  modifiedAt?: number;
}
export interface PostponeOpts {
  /** shift by this many days (negative moves earlier) */
  days?: number;
  /** or move every selected task to this day, keeping their order */
  toDay?: string;
  /** weekday numbers (0 = Sunday) the result may not land on; Stride's weekend is Friday (5) */
  skipWeekdays?: number[];
}

const weekdayOf = (key: string): number => new Date(`${key}T00:00:00Z`).getUTCDay();

function landing(day: string, skip: number[], dir: 1 | -1): string {
  let d = day;
  for (let i = 0; i < 7 && skip.includes(weekdayOf(d)); i++) d = addDaysKey(d, dir);
  return d;
}

export function shiftPostponeDay(day: string, days: number, skip: number[] = []): string {
  if (!isDayKey(day)) return day;
  const n = Math.trunc(days);
  return landing(addDaysKey(day, n), skip, n < 0 ? -1 : 1);
}

export function postponeTasks<T extends PostponeTask>(
  tasks: T[],
  ids: string[],
  o: PostponeOpts,
  now: number
): { tasks: T[]; inverse: { id: string; prev: T }[]; skipped: { id: string; reason: "done" | "no-date" | "missing" | "unchanged" }[] } {
  const want = new Set(ids);
  const skip = (o.skipWeekdays || []).filter((n) => Number.isInteger(n) && n >= 0 && n <= 6);
  const inverse: { id: string; prev: T }[] = [];
  const skipped: { id: string; reason: "done" | "no-date" | "missing" | "unchanged" }[] = [];
  const found = new Set<string>();
  const out = tasks.map((t) => {
    if (!want.has(t.id)) return t;
    found.add(t.id);
    if (t.done) { skipped.push({ id: t.id, reason: "done" }); return t; }
    if (!t.dueDate || !isDayKey(t.dueDate)) { skipped.push({ id: t.id, reason: "no-date" }); return t; }
    let delta: number;
    let newDue: string;
    if (o.toDay && isDayKey(o.toDay)) {
      newDue = landing(o.toDay, skip, 1);
      delta = Math.round((Date.parse(`${newDue}T00:00:00Z`) - Date.parse(`${t.dueDate}T00:00:00Z`)) / 86400000);
    } else {
      newDue = shiftPostponeDay(t.dueDate, o.days ?? 0, skip);
      delta = Math.round((Date.parse(`${newDue}T00:00:00Z`) - Date.parse(`${t.dueDate}T00:00:00Z`)) / 86400000);
    }
    if (newDue === t.dueDate) { skipped.push({ id: t.id, reason: "unchanged" }); return t; }
    inverse.push({ id: t.id, prev: t });
    const next: T = { ...t, dueDate: newDue, dueChangeCount: (t.dueChangeCount || 0) + 1, modifiedAt: now };
    if (t.startDate && isDayKey(t.startDate)) next.startDate = addDaysKey(t.startDate, delta);
    if (t.endDate && isDayKey(t.endDate)) next.endDate = addDaysKey(t.endDate, delta);
    return next;
  });
  for (const id of want) if (!found.has(id)) skipped.push({ id, reason: "missing" });
  return { tasks: out, inverse, skipped };
}

export function undoPostpone<T extends PostponeTask>(tasks: T[], inverse: { id: string; prev: T }[]): T[] {
  const prev = new Map(inverse.map((i) => [i.id, i.prev]));
  return tasks.map((t) => prev.get(t.id) ?? t);
}
