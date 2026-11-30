/** Work week helpers. Default: weekend is Friday only, work week Saturday to Thursday. Day numbers follow Date.getDay(): 0 Sun ... 5 Fri, 6 Sat. */
export const DEFAULT_WEEKEND: readonly number[] = [5];

export function weekendOrDefault(v: unknown): number[] {
  if (!Array.isArray(v)) return [...DEFAULT_WEEKEND];
  const out = Array.from(new Set(v.filter((x) => Number.isInteger(x) && x >= 0 && x <= 6))) as number[];
  return out.length > 0 && out.length < 7 ? out.sort((a, b) => a - b) : [...DEFAULT_WEEKEND];
}

export function isWeekendDay(dow: number, weekend?: unknown): boolean {
  return weekendOrDefault(weekend).includes(dow);
}

/** Work days in week order starting Saturday. */
export function workDays(weekend?: unknown): number[] {
  const w = weekendOrDefault(weekend);
  return [6, 0, 1, 2, 3, 4, 5].filter((d) => !w.includes(d));
}

/** Next date key (YYYY-MM-DD) after dateKey that is a work day. Pure calendar math (UTC), no timezone drift. */
export function nextWorkdayKey(dateKey: string, weekend?: unknown): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!m) return dateKey;
  const t = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  do t.setUTCDate(t.getUTCDate() + 1); while (isWeekendDay(t.getUTCDay(), weekend));
  return t.toISOString().slice(0, 10);
}
