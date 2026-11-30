/**
 * Week start. Default: the week starts on Saturday and ends on Friday, in every calendar, timeline and weekly-repeat view. It is a setting (settings.weekStart: "saturday" | "sunday" | "monday"); Saturday is the default.
 * Weekday numbers are 0 = Sunday ... 6 = Saturday, as everywhere else in shared.
 */
export const DEFAULT_WEEK_START = 6;

/** Accepts the settings string, a weekday number, or nothing. Anything unknown gives the default (Saturday). */
export function weekStartFromSetting(v: unknown): number {
  if (typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= 6) return v;
  if (v === "sunday") return 0;
  if (v === "monday") return 1;
  if (v === "saturday") return 6;
  return DEFAULT_WEEK_START;
}

/** Column index (0-6) of a weekday in a grid whose first column is `weekStart`. */
export function weekColumn(dayOfWeek: number, weekStart: number = DEFAULT_WEEK_START): number {
  return (((dayOfWeek - weekStart) % 7) + 7) % 7;
}

/** The seven weekday numbers in display order, starting at `weekStart`. */
export function orderedWeekdays(weekStart: number = DEFAULT_WEEK_START): number[] {
  const out: number[] = [];
  for (let i = 0; i < 7; i++) out.push((weekStart + i) % 7);
  return out;
}
