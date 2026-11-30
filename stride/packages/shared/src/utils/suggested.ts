/**
 * Z01: Suggested tasks view. READ ONLY: it never changes a task and never touches the overdue carry-over.
 * Postponed needs a count of due-date changes per task, which is not stored today: the caller passes the counts in,
 * and the stored field is added only after the sync gate.
 */
import { diffDayKeys } from "./dayKeys";

export interface SuggestTask {
  id: string;
  title: string;
  done: boolean;
  dueDate?: string;
  createdAt?: number;
}
export interface SuggestOptions {
  /** local day of a ms timestamp, supplied by the host */
  dayOfMs: (ms: number) => string;
  /** how many times each task's due date was changed */
  dueChanges?: Record<string, number>;
  recentDays?: number; // default 3
  postponedAtLeast?: 2 | 3 | 5; // default 3
  longOverdueDays?: 7 | 14 | 30; // default 14
  upcomingDays?: number; // default 3
}

export function suggestedTasks(tasks: SuggestTask[], today: string, o: SuggestOptions) {
  const recentDays = o.recentDays ?? 3;
  const pmin = o.postponedAtLeast ?? 3;
  const lo = o.longOverdueDays ?? 14;
  const up = o.upcomingDays ?? 3;
  const open = tasks.filter((t) => !t.done);
  const recentlyAdded = open
    .filter((t) => !t.dueDate && t.createdAt && diffDayKeys(o.dayOfMs(t.createdAt), today) <= recentDays && diffDayKeys(o.dayOfMs(t.createdAt), today) >= 0)
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const postponed = open.filter((t) => (o.dueChanges?.[t.id] || 0) >= pmin).sort((a, b) => (o.dueChanges?.[b.id] || 0) - (o.dueChanges?.[a.id] || 0));
  const longOverdue = open.filter((t) => t.dueDate && diffDayKeys(t.dueDate, today) >= lo).sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1));
  const upcoming = open.filter((t) => t.dueDate && diffDayKeys(today, t.dueDate) >= 0 && diffDayKeys(today, t.dueDate) <= up).sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1));
  return { recentlyAdded, postponed, longOverdue, upcoming };
}
