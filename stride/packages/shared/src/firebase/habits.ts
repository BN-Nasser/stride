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

export function markHabitDone(
  habits: Record<string, Record<string, boolean>>,
  habitId: string,
  dayKey: string,
  done: boolean
): Record<string, Record<string, boolean>> {
  const next = { ...habits };
  const inner = { ...(next[habitId] || {}) };
  inner[dayKey] = done;
  next[habitId] = inner;
  return next;
}

export function getHabits(list: HabitDefinition[]): HabitDefinition[] {
  return list.filter((h) => !h.archived);
}
