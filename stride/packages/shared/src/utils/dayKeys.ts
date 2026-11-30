/** Small date-key helpers (local day keys YYYY-MM-DD) shared by the Z2 logic files. No time zone math: keys only. */
export function isDayKey(s: string): boolean {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
export function toDayKey(t: Date): string {
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, "0")}-${String(t.getUTCDate()).padStart(2, "0")}`;
}
export function fromDayKey(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function addDaysKey(s: string, n: number): string {
  const t = fromDayKey(s);
  t.setUTCDate(t.getUTCDate() + n);
  return toDayKey(t);
}
export function diffDayKeys(a: string, b: string): number {
  return Math.round((fromDayKey(b).getTime() - fromDayKey(a).getTime()) / 86400000);
}
export function daysInMonthKey(y: number, m1: number): number {
  return new Date(Date.UTC(y, m1, 0)).getUTCDate();
}

/** Week start used by every Z-row helper: Saturday (6) unless the caller passes a valid 0..6 value. Anything else (undefined, NaN, 7, "1") becomes Saturday, never Sunday or Monday. */
export const SATURDAY = 6;
export function weekStartOrSaturday(n: unknown): number {
  return typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= 6 ? n : SATURDAY;
}
