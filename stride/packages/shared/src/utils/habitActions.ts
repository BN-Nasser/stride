/**
 * Habit actions: archive and restore, "N times a week" frequency, and the three check-in methods
 * (auto step, manual amount, complete all). Pure functions over the habit definition and its day map; nothing is stored here.
 * Check-in maps use the same shape as habitReview: habitId -> day -> boolean | number.
 */
import { addDaysKey, fromDayKey, weekStartOrSaturday } from "./dayKeys";

export interface ActionHabit { id: string; archived?: boolean; target?: number; unit?: string; frequency?: string; targetDays?: number }
export type CheckMap = Record<string, Record<string, boolean | number>>;

const MAX_PER_WEEK = 7;

export function setArchived<T extends ActionHabit>(habits: T[], id: string, archived: boolean): T[] {
  return (habits || []).map((h) => (h.id === id ? { ...h, archived } : h));
}
export const activeHabits = <T extends ActionHabit>(habits: T[]): T[] => (habits || []).filter((h) => !h.archived);
export const archivedHabits = <T extends ActionHabit>(habits: T[]): T[] => (habits || []).filter((h) => h.archived === true);

export type Freq = { kind: "daily" } | { kind: "weekly"; times: number };
/** Read the frequency string: "daily" (or anything unknown) or "weekly:3" for three times a week. Times is clamped 1..7. */
export function parseFrequency(raw: unknown): Freq {
  const m = typeof raw === "string" ? /^weekly:(\d{1,2})$/.exec(raw.trim()) : null;
  if (!m) return { kind: "daily" };
  const n = Math.min(MAX_PER_WEEK, Math.max(1, parseInt(m[1], 10)));
  return { kind: "weekly", times: n };
}
export function formatFrequency(f: Freq): string {
  return f.kind === "weekly" ? `weekly:${Math.min(MAX_PER_WEEK, Math.max(1, Math.floor(f.times) || 1))}` : "daily";
}

/** A check-in counts when it is true or an amount above 0. With a target, the amount must reach it. */
export function isChecked(v: boolean | number | undefined, target?: number): boolean {
  if (v === true) return true;
  if (typeof v !== "number" || !(v > 0)) return false;
  return target && target > 0 ? v >= target : true;
}

export function weekStartOf(day: string, weekStart?: number): string {
  const ws = weekStartOrSaturday(weekStart);
  return addDaysKey(day, -((fromDayKey(day).getUTCDay() - ws + 7) % 7));
}

/** Progress inside the week that holds `day`: checked days, goal (times a week, or 7 for daily) and whether it is met. */
export function weekProgress(h: ActionHabit, map: CheckMap, day: string, weekStart?: number): { done: number; goal: number; met: boolean } {
  const f = parseFrequency(h.frequency);
  const goal = f.kind === "weekly" ? f.times : 7;
  const start = weekStartOf(day, weekStart);
  let done = 0;
  for (let i = 0; i < 7; i++) if (isChecked(map?.[h.id]?.[addDaysKey(start, i)], h.target)) done += 1;
  return { done, goal, met: done >= goal };
}

/** A habit is due on a day when it is daily, or it is weekly and the week's goal is not yet met (or this day is already checked). */
export function isDueOn(h: ActionHabit, map: CheckMap, day: string, weekStart?: number): boolean {
  if (h.archived) return false;
  if (parseFrequency(h.frequency).kind === "daily") return true;
  return isChecked(map?.[h.id]?.[day], h.target) || !weekProgress(h, map, day, weekStart).met;
}

export type CheckMethod = "auto" | "manual" | "all";
/**
 * Apply a check-in and return the new value for that day (or null to clear it).
 * auto: each tap adds one step (step = target/10 rounded up, at least 1; a plain habit toggles), capped at the target.
 * manual: set the amount typed by the user (>= 0; 0 clears).
 * all: complete the day (the full target, or true for a plain habit).
 */
export function applyCheckIn(h: ActionHabit, current: boolean | number | undefined, method: CheckMethod, amount?: number): boolean | number | null {
  const target = h.target && h.target > 0 ? h.target : 0;
  if (!target) {
    if (method === "manual") return Number(amount) > 0 ? true : null;
    if (method === "all") return true;
    return current === true || (typeof current === "number" && current > 0) ? null : true;
  }
  if (method === "all") return target;
  if (method === "manual") {
    const a = Number(amount);
    if (!Number.isFinite(a) || a <= 0) return null;
    return Math.round(a * 100) / 100;
  }
  const step = Math.max(1, Math.ceil(target / 10));
  const base = typeof current === "number" ? current : current === true ? target : 0;
  const next = Math.min(target, base + step);
  return next;
}

/** Write one day's value into a copy of the map (null removes the key and drops an empty habit entry). */
export function setCheck(map: CheckMap, habitId: string, day: string, value: boolean | number | null): CheckMap {
  const out: CheckMap = { ...(map || {}) };
  const inner = { ...(out[habitId] || {}) };
  if (value === null) delete inner[day];
  else inner[day] = value;
  if (Object.keys(inner).length) out[habitId] = inner;
  else delete out[habitId];
  return out;
}

/** Reminder times for a habit: unique valid HH:MM, sorted, at most 5. */
export function normalizeReminderTimes(raw: unknown): string[] {
  const out = new Set<string>();
  if (Array.isArray(raw)) for (const t of raw) if (typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t)) out.add(t);
  return [...out].sort().slice(0, 5);
}
