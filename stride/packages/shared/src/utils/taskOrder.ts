/**
 * Z25: group and sort extras: sort by created or modified time, group by created day. Pure.
 * Group by assignee is NOT here: there is no assignee field until collaboration (Z31) exists.
 * Modified time is not stored today; the caller passes a map (the stored field comes after the sync gate).
 */
import { weekStartOrSaturday } from "./dayKeys";
export interface OrderTask {
  id: string;
  title: string;
  priority?: string;
  dueDate?: string;
  createdAt?: number;
}
export type TaskSortKey = "created" | "modified" | "due" | "title" | "priority";

const PRI = ["low", "medium", "high", "urgent"];

export function sortTasks<T extends OrderTask>(tasks: T[], key: TaskSortKey, dir: "asc" | "desc", modifiedAt: Record<string, number> = {}): T[] {
  const val = (t: T): number | string => {
    switch (key) {
      case "created": return t.createdAt ?? 0;
      case "modified": return modifiedAt[t.id] ?? t.createdAt ?? 0;
      case "due": return t.dueDate ?? "9999-99-99"; // no date goes last in ascending order
      case "priority": return PRI.indexOf(String(t.priority || "low"));
      case "title": return String(t.title || "").toLowerCase();
    }
  };
  const sign = dir === "asc" ? 1 : -1;
  return tasks
    .map((t, i) => ({ t, i }))
    .sort((a, b) => {
      const x = val(a.t), y = val(b.t);
      const c = x < y ? -1 : x > y ? 1 : 0;
      return c * sign || a.i - b.i; // stable
    })
    .map((x) => x.t);
}

export type CreatedBucket = "today" | "yesterday" | "thisWeek" | "earlier" | "unknown";

/** Group by the day a task was created. `weekStart` 0..6 (Stride default 6, Saturday). */
export function groupByCreated<T extends OrderTask>(tasks: T[], today: string, dayOfMs: (ms: number) => string, weekStart: number = 6): { bucket: CreatedBucket; items: T[] }[] {
  const day = (k: string) => new Date(k + "T00:00:00Z");
  const t0 = day(today).getTime();
  const dow = day(today).getUTCDay();
  weekStart = weekStartOrSaturday(weekStart);
  const weekFirst = t0 - ((dow - weekStart + 7) % 7) * 86400000;
  const buckets: Record<CreatedBucket, T[]> = { today: [], yesterday: [], thisWeek: [], earlier: [], unknown: [] };
  for (const t of tasks) {
    if (!t.createdAt) { buckets.unknown.push(t); continue; }
    const ms = day(dayOfMs(t.createdAt)).getTime();
    if (ms === t0) buckets.today.push(t);
    else if (ms === t0 - 86400000) buckets.yesterday.push(t);
    else if (ms >= weekFirst && ms < t0) buckets.thisWeek.push(t);
    else buckets.earlier.push(t);
  }
  return (["today", "yesterday", "thisWeek", "earlier", "unknown"] as CreatedBucket[]).filter((b) => buckets[b].length).map((b) => ({ bucket: b, items: buckets[b] }));
}
