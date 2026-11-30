import type { HabitDefinition } from "../types";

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
  habits: Record<string, Record<string, boolean>>,
  habitId: string,
  dayKey: string,
  done: boolean
): Record<string, Record<string, boolean>> {
  const next: Record<string, Record<string, boolean>> = { ...(habits || {}) };
  next[dayKey] = { ...(next[dayKey] || {}), [habitId]: done };
  const legacy = next[habitId];
  if (legacy && typeof legacy === "object" && dayKey in legacy) {
    const rest = { ...legacy };
    delete rest[dayKey];
    if (Object.keys(rest).length) next[habitId] = rest;
    else delete next[habitId];
  }
  return next;
}

const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Tolerant done-state reader. Canonical shape is date-first (habits[dayKey][habitId], as the desktop
 * writes); the shared writer historically wrote habit-first (habits[habitId][dayKey]). During the
 * migration both shapes can be present, so readers must go through this helper until the map is
 * normalized. Canonical date-first wins when both exist.
 */
export function habitDoneAt(habits: unknown, habitId: string, dayKey: string): boolean {
  if (!habits || typeof habits !== "object" || Array.isArray(habits)) return false;
  const m = habits as Record<string, Record<string, unknown>>;
  const byDay = m[dayKey];
  if (byDay && typeof byDay === "object" && typeof byDay[habitId] === "boolean") return byDay[habitId] as boolean;
  const byHabit = m[habitId];
  if (byHabit && typeof byHabit === "object" && typeof byHabit[dayKey] === "boolean") return byHabit[dayKey] as boolean;
  return false;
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
export function habitDoneDays(habits: unknown, habitId: string): string[] {
  const m = normalizeHabitMap(habits);
  return Object.keys(m).filter((d) => DAY_KEY_RE.test(d) && m[d]?.[habitId] === true);
}
