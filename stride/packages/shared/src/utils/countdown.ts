/**
 * Z02: countdown / important dates logic. Pure. A new stored list is NOT added here; this defines the shape and the math,
 * so storage waits for the sync gate (same rule as the journal).
 */
import { daysInMonthKey, diffDayKeys, isDayKey } from "./dayKeys";

export type CountdownType = "countdown" | "holiday" | "birthday" | "anniversary";
export type CountdownRepeat = "none" | "monthly" | "yearly";
export interface Countdown {
  id: string;
  title: string;
  /** target day, or the origin day for count-up */
  date: string;
  type: CountdownType;
  repeat: CountdownRepeat;
  /** count days since the date instead of until it */
  countUp?: boolean;
  /** day 1 calculation: when true the target day itself counts as day 1 */
  includeStartDay?: boolean;
  pinned?: boolean;
  archived?: boolean;
  /** show in Today: never, only on the day, 3 days early, 7 days early, always */
  showInToday?: "never" | "dayof" | "3" | "7" | "always";
}

/** Next date on or after `today` for a repeating countdown. Feb 29 and day 31 clamp to the month end. */
export function nextCountdownOccurrence(c: Countdown, today: string): string {
  if (!isDayKey(c.date)) throw new Error("Invalid date");
  if (c.repeat === "none" || c.countUp) return c.date;
  const [, m0, d0] = c.date.split("-").map(Number);
  const [ty, tm] = today.split("-").map(Number);
  const make = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}-${String(Math.min(d0, daysInMonthKey(y, m))).padStart(2, "0")}`;
  if (c.repeat === "yearly") {
    let cand = make(ty, m0);
    if (cand < today) cand = make(ty + 1, m0);
    return cand < c.date ? c.date : cand;
  }
  let y = ty, m = tm;
  let cand = make(y, m);
  if (cand < today) {
    m += 1;
    if (m > 12) { m = 1; y += 1; }
    cand = make(y, m);
  }
  return cand < c.date ? c.date : cand;
}

/** Signed day count shown to the user. Countdown: days left (0 on the day, negative after). Count-up: days since. */
export function dayCount(c: Countdown, today: string): number {
  const base = c.countUp ? diffDayKeys(c.date, today) : diffDayKeys(today, nextCountdownOccurrence(c, today));
  return c.includeStartDay ? base + 1 : base;
}

/** Age in whole years on the next birthday occurrence (for birthdays and anniversaries). */
export function turningAge(c: Countdown, today: string): number | null {
  if (c.type !== "birthday" && c.type !== "anniversary") return null;
  const next = nextCountdownOccurrence(c, today);
  return Number(next.slice(0, 4)) - Number(c.date.slice(0, 4));
}

export function shouldShowInToday(c: Countdown, today: string): boolean {
  if (c.archived) return false;
  const mode = c.showInToday ?? "never";
  if (mode === "never") return false;
  if (mode === "always") return true;
  const left = diffDayKeys(today, nextCountdownOccurrence(c, today));
  if (c.countUp) return mode === "dayof" ? left === 0 : true;
  const window = mode === "dayof" ? 0 : Number(mode);
  return left >= 0 && left <= window;
}

/** Order: pinned first, then soonest upcoming, then past ones (most recent first), archived last. */
export function sortCountdowns(list: Countdown[], today: string): Countdown[] {
  const rank = (c: Countdown) => {
    if (c.archived) return 3;
    if (c.pinned) return 0;
    return dayCount({ ...c, includeStartDay: false }, today) >= 0 || c.countUp ? 1 : 2;
  };
  return [...list].sort((a, b) => {
    const r = rank(a) - rank(b);
    if (r) return r;
    const da = dayCount({ ...a, includeStartDay: false }, today);
    const db = dayCount({ ...b, includeStartDay: false }, today);
    if (rank(a) === 2) return db - da;
    return da - db || a.title.localeCompare(b.title);
  });
}
