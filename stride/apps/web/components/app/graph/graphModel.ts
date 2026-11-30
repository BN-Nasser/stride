/** Caps used by the graph page, and the "showing N of M" counts for each group. Pure so it can be tested. */
export const GRAPH_CAPS = { tasks: 40, habits: 20, courses: 10 } as const;

export type GroupInfo = { shown: number; total: number; capped: boolean };

export function groupInfo(total: number, cap: number): GroupInfo {
  const shown = Math.min(Math.max(total, 0), cap);
  return { shown, total, capped: total > cap };
}

export type GraphNode = { id: string; name: string; group: "tasks" | "habits" | "courses"; color: string; val: number };

export const GROUP_STYLE = {
  tasks: { color: "#6366f1", val: 4 },
  habits: { color: "#10b981", val: 3 },
  courses: { color: "#8b5cf6", val: 5 },
} as const;

/** Nodes in the same order and caps as before. Names are complete (no cutting); the page shortens only visible text. */
export function buildNodes(
  tasks: Array<{ id: string; title?: string }>,
  habits: Array<{ id: string }>,
  courses: Array<{ id: string; name?: string }>,
  habitName: (h: { id: string }) => string
): GraphNode[] {
  return [
    ...tasks.slice(0, GRAPH_CAPS.tasks).map((t) => ({ id: t.id, name: t.title || t.id, group: "tasks" as const, ...GROUP_STYLE.tasks })),
    ...habits.slice(0, GRAPH_CAPS.habits).map((h) => ({ id: h.id, name: habitName(h), group: "habits" as const, ...GROUP_STYLE.habits })),
    ...courses.slice(0, GRAPH_CAPS.courses).map((c) => ({ id: c.id, name: c.name || c.id, group: "courses" as const, ...GROUP_STYLE.courses })),
  ];
}
