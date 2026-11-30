// Completion and read helpers for repeating tasks, shared by every host. Pure: no clock, callers pass `completedOn` and `now`.
// Understands the legacy `repeat` string and the rich `repeatRule` (see ./repeat). Overdue carry-over is NOT changed: the next date comes
// from the old due date (or the completion date in "completion" mode), as the existing nextDateFromRepeat does.
import { readTaskRepeat, advanceOnComplete, toTaskRepeatFields } from "./repeat";
import type { RepeatRule } from "./repeat";

type RepeatTask = { id?: string; dueDate?: string; repeat?: unknown; repeatRule?: unknown };

/**
 * The next open occurrence of a repeating task that is being completed, or null (not repeating, or the series ended).
 * The copy keeps every field of the task (startDate included, as before), gets `newId`, `createdAt: now`, status "open", done false,
 * the advanced dueDate and the updated repeat fields. A legacy-shaped rule keeps the legacy string and carries no repeatRule.
 */
export function nextOccurrence<T extends RepeatTask>(task: T, completedOn: string, newId: string, now: number): (T & { status: string; done: boolean; createdAt: number }) | null {
  const rule = readTaskRepeat(task);
  if (!rule) return null;
  const adv = advanceOnComplete(rule, task.dueDate, completedOn);
  if (!adv) return null;
  const fields = toTaskRepeatFields(adv.rule);
  const next: any = { ...task, id: newId, dueDate: adv.dueDate, status: "open", done: false, createdAt: now, ...fields };
  if (!fields.repeatRule) delete next.repeatRule;
  return next;
}

/** True when the task repeats, by legacy string or rich rule. */
export function isRepeating(task: RepeatTask | null | undefined): boolean {
  return !!readTaskRepeat(task);
}

/** The "every day" shapes a Daily Focus list counts: legacy daily/weekdays, a rich every-day rule, a rich weekly rule on 5+ weekdays. */
export function isDailyRepeat(task: RepeatTask | null | undefined): boolean {
  if (task && (task.repeat === "daily" || task.repeat === "weekdays")) return true;
  const r: RepeatRule | null = readTaskRepeat(task);
  if (!r) return false;
  if (r.freq === "daily") return (r.interval || 1) === 1;
  if (r.freq === "weekly") return (r.interval || 1) === 1 && Array.isArray(r.byWeekday) && new Set(r.byWeekday).size >= 5;
  return false;
}
