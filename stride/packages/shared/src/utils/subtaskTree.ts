/**
 * Z21: subtask tree operations up to 5 levels: indent, outdent, expand or collapse all, link a task under another, unlink, merge.
 * Pure and non-mutating. The base SubtaskNode type is used as is.
 */
import type { SubtaskNode } from "../types";

export const MAX_SUBTASK_DEPTH = 5;

export function treeDepth(nodes: SubtaskNode[] = []): number {
  let d = 0;
  for (const n of nodes) d = Math.max(d, 1 + treeDepth(n.subtasks || []));
  return d;
}

function mapTree(nodes: SubtaskNode[], f: (n: SubtaskNode) => SubtaskNode): SubtaskNode[] {
  return nodes.map((n) => {
    const m = f(n);
    return { ...m, subtasks: mapTree(m.subtasks || [], f) };
  });
}

export function setAllCollapsed(nodes: SubtaskNode[], collapsed: boolean): SubtaskNode[] {
  return mapTree(nodes, (n) => ({ ...n, collapsed: n.subtasks && n.subtasks.length ? collapsed : n.collapsed }));
}

function locate(nodes: SubtaskNode[], id: string, path: number[] = []): number[] | null {
  for (let i = 0; i < nodes.length; i++) {
    if (nodes[i].id === id) return [...path, i];
    const r = locate(nodes[i].subtasks || [], id, [...path, i]);
    if (r) return r;
  }
  return null;
}
function listAt(root: SubtaskNode[], path: number[]): SubtaskNode[] {
  let list = root;
  for (const i of path) list = list[i].subtasks;
  return list;
}
function clone(nodes: SubtaskNode[]): SubtaskNode[] {
  return nodes.map((n) => ({ ...n, subtasks: clone(n.subtasks || []) }));
}

/** Indent: the node becomes the last child of its previous sibling. Not allowed when it would pass MAX_SUBTASK_DEPTH. */
export function indentNode(nodes: SubtaskNode[], id: string): SubtaskNode[] | null {
  const root = clone(nodes);
  const p = locate(root, id);
  if (!p) return null;
  const idx = p[p.length - 1];
  if (idx === 0) return null;
  const sibs = listAt(root, p.slice(0, -1));
  const node = sibs[idx];
  if (p.length + treeDepth([node]) > MAX_SUBTASK_DEPTH) return null;
  sibs.splice(idx, 1);
  const prev = sibs[idx - 1];
  prev.subtasks = [...(prev.subtasks || []), node];
  prev.collapsed = false;
  return root;
}

/** Outdent: the node moves up one level, placed right after its parent. Children travel with it. */
export function outdentNode(nodes: SubtaskNode[], id: string): SubtaskNode[] | null {
  const root = clone(nodes);
  const p = locate(root, id);
  if (!p || p.length < 2) return null;
  const idx = p[p.length - 1];
  const parentPath = p.slice(0, -1);
  const parentList = listAt(root, parentPath.slice(0, -1));
  const parentIdx = parentPath[parentPath.length - 1];
  const parent = parentList[parentIdx];
  const [node] = parent.subtasks.splice(idx, 1);
  parentList.splice(parentIdx + 1, 0, node);
  return root;
}

/** Link: a whole task becomes a subtask node of a parent task. Returns the new tree, or null if the depth would pass the limit. */
export function linkAsSubtask(parentTree: SubtaskNode[], child: { id: string; title: string; done: boolean; subtasks: SubtaskNode[] }): SubtaskNode[] | null {
  const node: SubtaskNode = { id: child.id, title: child.title, done: child.done, subtasks: child.subtasks || [] };
  if (treeDepth([node]) > MAX_SUBTASK_DEPTH) return null; // a linked task becomes a top-level subtask, level 1
  return [...parentTree, node];
}

/** Unlink: take a node out of the tree and return it as a plain task draft plus the remaining tree. */
export function unlinkNode(nodes: SubtaskNode[], id: string): { tree: SubtaskNode[]; removed: SubtaskNode } | null {
  const root = clone(nodes);
  const p = locate(root, id);
  if (!p) return null;
  const list = listAt(root, p.slice(0, -1));
  const [removed] = list.splice(p[p.length - 1], 1);
  return { tree: root, removed };
}

export interface MergeTask {
  id: string;
  title: string;
  done: boolean;
  tags: string[];
  note?: string;
  dueDate?: string;
  subtasks: SubtaskNode[];
}

/** Merge: the first task keeps its id. The others become subtasks of it (their own subtasks travel along). Tags union; earliest due date; notes joined. */
export function mergeTasks<T extends MergeTask>(tasks: T[]): { merged: T; removedIds: string[] } | null {
  if (tasks.length < 2) return null;
  const [first, ...rest] = tasks;
  const nodes: SubtaskNode[] = rest.map((t) => ({ id: t.id, title: t.title, done: t.done, subtasks: t.subtasks || [] }));
  const subtasks = [...(first.subtasks || []), ...nodes];
  if (treeDepth(subtasks) + 0 > MAX_SUBTASK_DEPTH) return null;
  const due = tasks.map((t) => t.dueDate).filter(Boolean).sort()[0];
  const notes = tasks.map((t) => (t.note || "").trim()).filter(Boolean).join("\n\n");
  const tags = Array.from(new Set(tasks.flatMap((t) => t.tags || [])));
  return { merged: { ...first, subtasks, dueDate: due, note: notes || first.note, tags, done: false }, removedIds: rest.map((t) => t.id) };
}
