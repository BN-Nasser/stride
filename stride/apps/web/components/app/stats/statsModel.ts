import type { HabitDefinition } from "@stride/shared";

/** Habit name in the UI language, falling back to the other languages and then the id (same order as the calendar page). */
export function habitLabel(h: Pick<HabitDefinition, "id" | "name" | "nameEn" | "nameAr">, lang: string): string {
  return (lang === "ar" ? h.nameAr || h.name || h.nameEn || h.id : h.nameEn || h.name || h.nameAr || h.id) as string;
}

/** Shortens a label for a chart axis by characters (not UTF-16 units), adding an ellipsis; the full name stays in the tooltip. */
export function shortLabel(s: string, max = 14): string {
  const chars = Array.from(s);
  return chars.length <= max ? s : chars.slice(0, max - 1).join("") + "…";
}

/**
 * Task counts by priority. Known buckets keep their old meaning (no priority counts as medium). A priority value that is
 * none of low, medium, high or urgent goes to a separate "other" bucket, so the total always equals the task count.
 */
export function priorityCounts(tasks: Array<{ priority?: string | null }>): { low: number; medium: number; high: number; urgent: number; other: number } {
  const c = { low: 0, medium: 0, high: 0, urgent: 0, other: 0 };
  for (const t of tasks) {
    const p = t.priority;
    if (!p || p === "medium") c.medium++;
    else if (p === "low") c.low++;
    else if (p === "high") c.high++;
    else if (p === "urgent") c.urgent++;
    else c.other++;
  }
  return c;
}
