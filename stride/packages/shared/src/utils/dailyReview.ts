/**
 * Daily review and plan. Read-only helpers for a "plan your day" and "review your day" screen, plus the
 * rule for when the daily reminder is due. Nothing is changed here: the overdue carry-over stays as it is.
 */
import { diffDayKeys } from "./dayKeys";

export interface ReviewTask {
  id: string;
  title: string;
  done: boolean;
  dueDate?: string;
  priority?: "none" | "low" | "medium" | "high" | string;
  estimateMin?: number;
  completedOn?: string | null;
}

const PRI: Record<string, number> = { high: 3, medium: 2, low: 1, none: 0 };
const pri = (t: ReviewTask) => PRI[String(t.priority ?? "none")] ?? 0;
const byPriorityThenTitle = (a: ReviewTask, b: ReviewTask) => pri(b) - pri(a) || a.title.localeCompare(b.title) || (a.id < b.id ? -1 : 1);

export interface DayPlan {
  day: string;
  overdue: ReviewTask[];
  dueToday: ReviewTask[];
  /** open tasks with no date and a priority above none: offered as "maybe add to today" */
  candidates: ReviewTask[];
  plannedMin: number;
  /** how many tasks have no estimate (the total is a floor, not exact) */
  unestimated: number;
  capacityMin: number;
  overByMin: number;
}

export function planDay(tasks: ReviewTask[], day: string, capacityMin = 480, candidateLimit = 5): DayPlan {
  const open = tasks.filter((t) => !t.done);
  const overdue = open.filter((t) => t.dueDate && t.dueDate < day).sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : a.dueDate! > b.dueDate! ? 1 : byPriorityThenTitle(a, b)));
  const dueToday = open.filter((t) => t.dueDate === day).sort(byPriorityThenTitle);
  const candidates = open.filter((t) => !t.dueDate && pri(t) > 0).sort(byPriorityThenTitle).slice(0, Math.max(0, candidateLimit));
  const planned = [...overdue, ...dueToday];
  const plannedMin = planned.reduce((s, t) => s + (t.estimateMin && t.estimateMin > 0 ? Math.round(t.estimateMin) : 0), 0);
  const unestimated = planned.filter((t) => !(t.estimateMin && t.estimateMin > 0)).length;
  const cap = Math.max(0, Math.round(capacityMin));
  return { day, overdue, dueToday, candidates, plannedMin, unestimated, capacityMin: cap, overByMin: Math.max(0, plannedMin - cap) };
}

export interface DayReview {
  day: string;
  completed: ReviewTask[];
  stillOpen: ReviewTask[];
  /** open tasks due on the day: the host may offer to move them (see bulkPostpone), it never moves them itself */
  moveCandidates: ReviewTask[];
  completionPct: number;
}

export function reviewDay(tasks: ReviewTask[], day: string): DayReview {
  const completed = tasks.filter((t) => t.done && t.completedOn === day);
  const dueOpen = tasks.filter((t) => !t.done && t.dueDate === day).sort(byPriorityThenTitle);
  const total = completed.length + dueOpen.length;
  return { day, completed, stillOpen: dueOpen, moveCandidates: dueOpen, completionPct: total === 0 ? 0 : Math.round((completed.length / total) * 100) };
}

export interface ReviewReminder {
  enabled: boolean;
  /** minutes after local midnight, 0..1439 */
  timeMin: number;
  /** weekday numbers (0 = Sunday) it may fire on; empty = every day */
  weekdays: number[];
}
export const DEFAULT_REVIEW_REMINDER: ReviewReminder = { enabled: false, timeMin: 20 * 60, weekdays: [] };

export function normalizeReviewReminder(raw: unknown): ReviewReminder {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const t = typeof o.timeMin === "number" && Number.isFinite(o.timeMin) ? Math.max(0, Math.min(1439, Math.round(o.timeMin))) : DEFAULT_REVIEW_REMINDER.timeMin;
  const wd = Array.isArray(o.weekdays) ? [...new Set(o.weekdays.filter((n): n is number => Number.isInteger(n) && n >= 0 && n <= 6))].sort() : [];
  return { enabled: o.enabled === true, timeMin: t, weekdays: wd };
}

/** Due when enabled, the weekday matches, the time has passed, and it was not shown today. Late opens still fire once. */
export function reviewReminderDue(cfg: ReviewReminder, today: string, weekday: number, minuteOfDay: number, lastShownDay: string | null): boolean {
  if (!cfg.enabled) return false;
  if (lastShownDay === today) return false;
  if (cfg.weekdays.length > 0 && !cfg.weekdays.includes(weekday)) return false;
  return minuteOfDay >= cfg.timeMin;
}

/** Days since a day key, for "last reviewed N days ago" text. Never negative. */
export const daysSince = (day: string, today: string): number => Math.max(0, diffDayKeys(day, today));

/**
 * Weekdays the daily nudge may fire on by default. The week starts Saturday and
 * Friday is the weekend, so Friday stays off unless he turns it on.
 */
export const REVIEW_NUDGE_WEEKDAYS: readonly number[] = [0, 1, 2, 3, 4, 6];

/** Default nudge: off, 20:00, Saturday to Thursday. */
export const DEFAULT_REVIEW_NUDGE: ReviewReminder = { enabled: false, timeMin: 20 * 60, weekdays: [...REVIEW_NUDGE_WEEKDAYS] };

/** True when the nudge may fire now: on, right weekday, time passed, not shown today. Quiet hours are the caller's job. */
export function reviewNudgeDue(cfg: ReviewReminder, today: string, weekday: number, minuteOfDay: number, lastShownDay: string | null): boolean {
  return reviewReminderDue(normalizeReviewReminder(cfg), today, weekday, minuteOfDay, lastShownDay);
}
