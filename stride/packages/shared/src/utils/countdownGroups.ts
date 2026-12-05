/**
 * Countdown list extras: sections for the list screen, pin and archive toggles, and a recommended list to add from.
 * Pure; builds on the Countdown shape and math in countdown.ts. Nothing is stored here.
 */
import { dayCount, nextCountdownOccurrence, sortCountdowns } from "./countdown";
import type { Countdown, CountdownType } from "./countdown";
import { isDayKey } from "./dayKeys";

export type CountdownSection = "pinned" | "upcoming" | "past" | "archived";
export interface CountdownGroup { section: CountdownSection; items: Countdown[] }

export function setPinned(list: Countdown[], id: string, pinned: boolean): Countdown[] {
  return (list || []).map((c) => (c.id === id ? { ...c, pinned } : c));
}
/** Archiving also unpins, so an archived item never sits in the pinned section when restored later by accident. */
export function setCountdownArchived(list: Countdown[], id: string, archived: boolean): Countdown[] {
  return (list || []).map((c) => (c.id === id ? { ...c, archived, pinned: archived ? false : c.pinned } : c));
}

const safeDays = (c: Countdown, today: string): number | null => {
  try { return dayCount({ ...c, includeStartDay: false }, today); } catch { return null; }
};

/** Split into sections in screen order. Items with an invalid date are skipped. Count-up items count as upcoming. */
export function groupCountdowns(list: Countdown[], today: string): CountdownGroup[] {
  const ok = (list || []).filter((c) => c && isDayKey(c.date));
  const sorted = sortCountdowns(ok, today);
  const pick = (f: (c: Countdown) => boolean) => sorted.filter(f);
  const pinned = pick((c) => !c.archived && !!c.pinned);
  const live = (c: Countdown) => !c.archived && !c.pinned;
  const upcoming = pick((c) => live(c) && (c.countUp || (safeDays(c, today) ?? -1) >= 0));
  const past = pick((c) => live(c) && !c.countUp && (safeDays(c, today) ?? 0) < 0);
  const archived = pick((c) => !!c.archived);
  return ([
    { section: "pinned", items: pinned },
    { section: "upcoming", items: upcoming },
    { section: "past", items: past },
    { section: "archived", items: archived },
  ] as CountdownGroup[]).filter((g) => g.items.length > 0);
}

/** Same list filtered to one type (or all). */
export const countdownsOfType = (list: Countdown[], type: CountdownType | "all"): Countdown[] => (list || []).filter((c) => type === "all" || c.type === type);

export interface RecommendedCountdown { key: string; titleEn: string; titleAr: string; month: number; day: number; type: CountdownType }
/** Fixed-date days only. Moving dates (Eid, Ramadan, Easter) are left out on purpose: they need a calendar source. ASSUMED: the list is a starting set the user can edit. */
export const RECOMMENDED_COUNTDOWNS: RecommendedCountdown[] = [
  { key: "new-year", titleEn: "New Year", titleAr: "رأس السنة", month: 1, day: 1, type: "holiday" },
  { key: "sinai", titleEn: "Sinai Liberation Day", titleAr: "عيد تحرير سيناء", month: 4, day: 25, type: "holiday" },
  { key: "labour", titleEn: "Labour Day", titleAr: "عيد العمال", month: 5, day: 1, type: "holiday" },
  { key: "revolution", titleEn: "July 23 Revolution Day", titleAr: "عيد ثورة 23 يوليو", month: 7, day: 23, type: "holiday" },
  { key: "armed-forces", titleEn: "Armed Forces Day", titleAr: "عيد القوات المسلحة", month: 10, day: 6, type: "holiday" },
];

/** Build a yearly countdown from a recommended entry: the next date on or after today. Skips keys already added (by title). */
export function addRecommended(list: Countdown[], key: string, today: string, newId: () => string, lang: "en" | "ar" = "en"): { list: Countdown[]; added: Countdown | null } {
  const r = RECOMMENDED_COUNTDOWNS.find((x) => x.key === key);
  if (!r || !isDayKey(today)) return { list, added: null };
  const title = lang === "ar" ? r.titleAr : r.titleEn;
  if ((list || []).some((c) => c.title === title)) return { list, added: null };
  const year = Number(today.slice(0, 4));
  const mk = (y: number) => `${String(y).padStart(4, "0")}-${String(r.month).padStart(2, "0")}-${String(r.day).padStart(2, "0")}`;
  const date = mk(mk(year) >= today ? year : year + 1);
  const c: Countdown = { id: newId(), title, date, type: r.type, repeat: "yearly" };
  nextCountdownOccurrence(c, today);
  return { list: [...(list || []), c], added: c };
}

/** "N days left", "today", "N days ago", or "day N" for count-up (start day counted when includeStartDay). Arabic uses the same numbers. */
export function countdownLabel(c: Countdown, today: string, lang: "en" | "ar" = "en"): string {
  const n = dayCount(c, today);
  const ar = lang === "ar";
  if (c.countUp) return ar ? `اليوم ${Math.max(0, n)}` : `Day ${Math.max(0, n)}`;
  if (n === 0) return ar ? "اليوم" : "Today";
  if (n > 0) return ar ? `باقي ${n} يوم` : `${n} day${n === 1 ? "" : "s"} left`;
  return ar ? `منذ ${-n} يوم` : `${-n} day${n === -1 ? "" : "s"} ago`;
}
