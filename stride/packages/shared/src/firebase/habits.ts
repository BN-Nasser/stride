import type { HabitDefinition, HabitDayMap } from "../types";

export function createHabit(partial: Partial<HabitDefinition> & { id: string }): HabitDefinition {
  return {
    id: partial.id,
    name: partial.name ?? partial.nameEn ?? "Habit",
    nameEn: partial.nameEn,
    nameAr: partial.nameAr,
    iconKey: partial.iconKey ?? "target",
    color: partial.color ?? "#10b981",
    folderId: partial.folderId,
    targetDays: partial.targetDays ?? 7,
    ...(partial.target !== undefined ? { target: partial.target } : {}),
    ...(partial.unit !== undefined ? { unit: partial.unit } : {}),
    frequency: partial.frequency ?? "daily",
    archived: partial.archived ?? false,
  };
}

export function updateHabit(list: HabitDefinition[], id: string, patch: Partial<HabitDefinition>): HabitDefinition[] {
  return list.map((h) => (h.id === id ? { ...h, ...patch } : h));
}

/**
 * Writes the canonical date-first shape habits[dayKey][habitId] (what the desktop writes). A legacy
 * habit-first entry habits[habitId][dayKey] for the same habit/day is removed so the two shapes
 * can never disagree. Everything else, including unknown keys, is preserved.
 */
export function markHabitDone(
  habits: HabitDayMap,
  habitId: string,
  dayKey: string,
  done: boolean
): HabitDayMap {
  return writeHabitValue(habits, habitId, dayKey, done);
}

/**
 * Toggle used by the shared store (mobile and web check buttons). `done` is what the caller displays.
 * Boolean/legacy day: exactly markHabitDone(!done), unchanged. A day holding an AMOUNT is never erased by a
 * tap: below target it goes to the target (1 with no target), at or above target it clears to 0.
 */
export function toggleHabitDone(habits: HabitDayMap, habitId: string, dayKey: string, done: boolean, target?: number): HabitDayMap {
  const raw = habitRawAt(habits, habitId, dayKey);
  if (typeof raw === "number") return writeHabitValue(habits, habitId, dayKey, toggleHabitValue(raw, target));
  return markHabitDone(habits, habitId, dayKey, !done);
}

/**
 * Measured habit (H05): writes the amount for a day in the same canonical date-first shape. A negative or
 * non-finite amount is stored as 0 (not done). Legacy habit-first entry for the same habit/day is removed.
 */
export function markHabitAmount(habits: HabitDayMap, habitId: string, dayKey: string, amount: number): HabitDayMap {
  const n = typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? amount : 0;
  return writeHabitValue(habits, habitId, dayKey, n);
}

function writeHabitValue(habits: HabitDayMap, habitId: string, dayKey: string, value: boolean | number): HabitDayMap {
  const next: Record<string, Record<string, any>> = { ...(habits || {}) };
  next[dayKey] = { ...(next[dayKey] || {}), [habitId]: value };
  const legacy = next[habitId];
  if (legacy && typeof legacy === "object" && dayKey in legacy) {
    const rest = { ...legacy };
    delete rest[dayKey];
    if (Object.keys(rest).length) next[habitId] = rest;
    else delete next[habitId];
  }
  return next as HabitDayMap;
}

const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Tolerant done-state reader. Canonical shape is date-first (habits[dayKey][habitId], as the desktop
 * writes); the shared writer historically wrote habit-first (habits[habitId][dayKey]). During the
 * migration both shapes can be present, so readers must go through this helper until the map is
 * normalized. Canonical date-first wins when both exist.
 */
export function habitDoneAt(habits: unknown, habitId: string, dayKey: string, target?: number): boolean {
  return habitValueDone(habitRawAt(habits, habitId, dayKey), target, true);
}

/**
 * THE one done-rule for a stored day value (every reader must go through it).
 * - number (new, measured habit): with a positive target, amount >= target; without a target, amount > 0.
 *   NaN, Infinity, negative and 0 are not done.
 * - anything that is not a number reads EXACTLY as before: by truthiness (true, "true", {} ... are done;
 *   false, null, undefined, "" are not). `strictBoolean` is for the readers that were already strict
 *   (habitDoneAt, habitDoneDays): they accept only a real boolean there.
 */
export function habitValueDone(value: unknown, target?: number, strictBoolean = false): boolean {
  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return false;
    return typeof target === "number" && Number.isFinite(target) && target > 0 ? value >= target : true;
  }
  return strictBoolean ? value === true : Boolean(value);
}

/**
 * Desktop toggle (the check circle). Boolean/legacy path is exactly `!current`. A number toggles to the target
 * (or 1 when the habit has no target) and clears to 0 when it already meets the target.
 */
export function toggleHabitValue(current: unknown, target?: number): boolean | number {
  if (typeof current === "number") {
    if (habitValueDone(current, target)) return 0;
    return typeof target === "number" && Number.isFinite(target) && target > 0 ? target : 1;
  }
  return !current;
}

/** Same toggle applied to one day of a date-first map (what desktop toggleHab does to both habits and habHist). */
export function toggleHabitInMap(map: unknown, habitId: string, dayKey: string, target?: number): Record<string, Record<string, any>> {
  const prev = (map && typeof map === "object" && !Array.isArray(map) ? map : {}) as Record<string, Record<string, any>>;
  const dayMap = { ...(prev[dayKey] || {}) };
  dayMap[habitId] = toggleHabitValue(dayMap[habitId], target);
  return { ...prev, [dayKey]: dayMap };
}

/**
 * Boolean view of one day's entries for readers that test truthiness (today lists, graph, quick panel).
 * Returns the SAME object when the day holds no number, so legacy data is untouched byte for byte.
 */
export function habitDoneProjection(dayMap: unknown, defs?: Array<{ id: string; target?: number }>): Record<string, any> {
  const m = (dayMap && typeof dayMap === "object" && !Array.isArray(dayMap) ? dayMap : {}) as Record<string, any>;
  if (!Object.values(m).some((v) => typeof v === "number")) return m;
  const targets: Record<string, number | undefined> = {};
  for (const d of defs || []) targets[d.id] = d.target;
  const out: Record<string, any> = {};
  for (const [id, v] of Object.entries(m)) out[id] = typeof v === "number" ? habitValueDone(v, targets[id]) : v;
  return out;
}

/** The logged amount for a measured habit day, or undefined when the stored value is not a usable number. */
export function habitAmountAt(habits: unknown, habitId: string, dayKey: string): number | undefined {
  const v = habitRawAt(habits, habitId, dayKey);
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined;
}

function habitRawAt(habits: unknown, habitId: string, dayKey: string): unknown {
  if (!habits || typeof habits !== "object" || Array.isArray(habits)) return undefined;
  const m = habits as Record<string, Record<string, unknown>>;
  const byDay = m[dayKey];
  if (byDay && typeof byDay === "object" && (typeof byDay[habitId] === "boolean" || typeof byDay[habitId] === "number")) return byDay[habitId];
  const byHabit = m[habitId];
  if (byHabit && typeof byHabit === "object" && (typeof byHabit[dayKey] === "boolean" || typeof byHabit[dayKey] === "number")) return byHabit[dayKey];
  return undefined;
}

/** True when a top-level key is a date-first day bucket rather than a habit id. */
export function isHabitDayKey(key: string): boolean {
  return DAY_KEY_RE.test(key);
}

/**
 * Removes a habit from a day map in BOTH shapes (desktop deleteHabit semantics): drops the legacy
 * habit-first bucket habits[habitId] and the id inside every date-first bucket habits[day][habitId].
 * Unknown keys and their contents are preserved.
 */
export function deleteHabitFromMaps(map: unknown, habitId: string): Record<string, Record<string, boolean>> {
  const src = (map && typeof map === "object" && !Array.isArray(map) ? map : {}) as Record<string, unknown>;
  const next: Record<string, Record<string, boolean>> = {};
  for (const [k, inner] of Object.entries(src)) {
    if (k === habitId) continue;
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      const n = { ...(inner as Record<string, boolean>) };
      delete n[habitId];
      next[k] = n;
    }
  }
  return next;
}

export function getHabits(list: HabitDefinition[]): HabitDefinition[] {
  return list.filter((h) => !h.archived);
}

/**
 * Pure transpose-migration: moves legacy habit-first entries habits[habitId][dayKey] (dayKey matches
 * YYYY-MM-DD) into date-first habits[dayKey][habitId]. Existing date-first values win on conflict.
 * Buckets whose inner keys are not day keys (unknown data) are left untouched; mixed buckets only
 * lose the day-key entries that moved. Never throws on malformed input.
 */
export function normalizeHabitMap(map: unknown): Record<string, Record<string, boolean>> {
  const src = (map && typeof map === "object" && !Array.isArray(map) ? map : {}) as Record<string, unknown>;
  const out: Record<string, Record<string, unknown>> = {};
  const moved: Array<[string, string, unknown]> = [];
  for (const [k, inner] of Object.entries(src)) {
    if (!inner || typeof inner !== "object" || Array.isArray(inner)) { out[k] = inner as any; continue; }
    if (DAY_KEY_RE.test(k)) { out[k] = { ...(inner as Record<string, unknown>) }; continue; }
    const keep: Record<string, unknown> = {};
    for (const [d, v] of Object.entries(inner as Record<string, unknown>)) {
      if (DAY_KEY_RE.test(d) && typeof v === "boolean") moved.push([d, k, v]);
      else keep[d] = v;
    }
    if (Object.keys(keep).length || !Object.keys(inner as object).length) out[k] = keep;
  }
  for (const [d, id, v] of moved) {
    const bucket = (out[d] && typeof out[d] === "object" ? out[d] : (out[d] = {})) as Record<string, unknown>;
    if (!(id in bucket)) bucket[id] = v;
  }
  return out as Record<string, Record<string, boolean>>;
}

/** All dayKeys on which the habit is done (either shape). */
export function habitDoneDays(habits: unknown, habitId: string, target?: number): string[] {
  const m = normalizeHabitMap(habits);
  return Object.keys(m).filter((d) => DAY_KEY_RE.test(d) && habitValueDone(m[d]?.[habitId], target, true));
}
