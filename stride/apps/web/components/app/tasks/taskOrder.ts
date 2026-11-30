import type { StrideTask } from "@stride/shared";

/**
 * Display order for the web task list.
 * Tasks without an `order` come first (newest first, same as before),
 * then tasks with an `order` ascending. Ties fall back to createdAt desc, then id.
 */
export function compareTasks(a: StrideTask, b: StrideTask): number {
  const ao = typeof a.order === "number" ? a.order : null;
  const bo = typeof b.order === "number" ? b.order : null;
  if (ao === null && bo !== null) return -1;
  if (ao !== null && bo === null) return 1;
  if (ao !== null && bo !== null && ao !== bo) return ao - bo;
  const byCreated = (b.createdAt ?? 0) - (a.createdAt ?? 0);
  if (byCreated !== 0) return byCreated;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

export function sortTasks(tasks: StrideTask[]): StrideTask[] {
  return [...tasks].sort(compareTasks);
}

/**
 * Move `activeId` onto `overId` inside the VISIBLE (filtered) list without disturbing
 * hidden tasks. Only the slots that visible tasks occupy in the full ordering are permuted,
 * so a filter never causes collisions or reorders tasks the user cannot see.
 * Returns a map id -> new order (1-based) for tasks whose order value must change.
 */
export function reorderWithinVisible(
  allTasks: StrideTask[],
  visibleIds: string[],
  activeId: string,
  overId: string
): Map<string, number> {
  const from = visibleIds.indexOf(activeId);
  const to = visibleIds.indexOf(overId);
  const changes = new Map<string, number>();
  if (from < 0 || to < 0 || from === to) return changes;

  const moved = [...visibleIds];
  const [item] = moved.splice(from, 1);
  moved.splice(to, 0, item);

  const visibleSet = new Set(visibleIds);
  const full = sortTasks(allTasks).map((t) => t.id);
  const slots: number[] = [];
  full.forEach((id, i) => {
    if (visibleSet.has(id)) slots.push(i);
  });
  if (slots.length !== moved.length) return changes;
  slots.forEach((slot, k) => {
    full[slot] = moved[k];
  });

  const current = new Map(allTasks.map((t) => [t.id, t.order]));
  full.forEach((id, i) => {
    const next = i + 1;
    if (current.get(id) !== next) changes.set(id, next);
  });
  return changes;
}
