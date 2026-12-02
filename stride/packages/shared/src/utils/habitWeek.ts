import { habitDoneDays } from "../firebase/habits";
import { startOfWeek } from "./calendarSpans";
import { addDaysKey } from "./dayKeys";

/** Days-per-week goal clamp, mirroring the desktop writer (useHabitActions.js):
 *  1-7, with empty/invalid input falling back to 7 (daily). */
export function clampTargetDays(n: unknown): number {
  return Math.max(1, Math.min(7, Number(n) || 7));
}

/** Done-day count this week vs the habit's days-per-week goal. Week starts on Saturday
 *  (the Stride default week start). Only fully done days count: a measured day below its
 *  target is not done (habitDoneDays applies the target rule). */
export function habitWeekProgress(
  habits: unknown,
  habitId: string,
  todayKey: string,
  opts: { target?: number; targetDays?: unknown; weekStart?: number } = {},
): { done: number; target: number } {
  const start = startOfWeek(todayKey, opts.weekStart);
  const end = addDaysKey(start, 6);
  const done = habitDoneDays(habits, habitId, opts.target).filter((d) => d >= start && d <= end).length;
  return { done, target: clampTargetDays(opts.targetDays) };
}
