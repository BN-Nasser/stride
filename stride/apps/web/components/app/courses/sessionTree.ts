import { normalizeSubtasks } from "@stride/shared";
import type { CourseSession, SubtaskNode } from "@stride/shared";

/** The item tree of a session: `subtasks` (desktop) wins over legacy `subs`. Read only. */
export function sessionItems(session: CourseSession): SubtaskNode[] {
  const raw = session.subtasks ?? (session.subs as unknown[] | undefined) ?? [];
  return normalizeSubtasks(Array.isArray(raw) ? raw : []);
}

/** Depth-first rows with depth, for rendering an indented checklist. */
export function itemRows(nodes: SubtaskNode[], depth = 0, out: { node: SubtaskNode; depth: number }[] = []) {
  nodes.forEach((node) => {
    out.push({ node, depth });
    if (node.subtasks && node.subtasks.length) itemRows(node.subtasks, depth + 1, out);
  });
  return out;
}

/** Plain counts of all nodes and checked nodes in a tree, for display only. */
export function itemCounts(nodes: SubtaskNode[]): { done: number; total: number } {
  let done = 0;
  let total = 0;
  itemRows(nodes).forEach(({ node }) => {
    total += 1;
    if (node.done) done += 1;
  });
  return { done, total };
}
