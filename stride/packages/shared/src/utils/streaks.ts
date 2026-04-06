import { toDateKey } from "./dates";

/** Longest consecutive-day streak from a set of date keys (YYYY-MM-DD) */
export function longestStreakFromDates(dates: string[]): number {
  const uniq = Array.from(new Set(dates)).filter(Boolean).sort();
  if (uniq.length === 0) return 0;
  let best = 1;
  let cur = 1;
  for (let i = 1; i < uniq.length; i++) {
    const prev = new Date(`${uniq[i - 1]}T12:00:00`);
    const next = new Date(`${uniq[i]}T12:00:00`);
    const diff = (next.getTime() - prev.getTime()) / 86400000;
    if (diff === 1) {
      cur += 1;
      best = Math.max(best, cur);
    } else {
      cur = 1;
    }
  }
  return best;
}

export function isHabitDoneOnDay(habits: Record<string, Record<string, boolean>>, habitId: string, day: string): boolean {
  return Boolean(habits?.[habitId]?.[day]);
}

export function todayKey(): string {
  return toDateKey();
}
