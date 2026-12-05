/**
 * Task progress percent. Pure functions, nothing stored here.
 * Auto mode: share of finished check items (leaf items of the subtask tree). A manual value, when set, wins.
 * A done task always reads 100. Setting 100 by hand does not complete the task; the caller decides.
 */
export interface ProgressNode { done: boolean; subtasks?: ProgressNode[] }
export interface ProgressTask { done: boolean; subtasks?: ProgressNode[]; progress?: number | null }

export const clampProgress = (n: unknown): number => {
  const v = typeof n === "number" && Number.isFinite(n) ? n : 0;
  return Math.max(0, Math.min(100, Math.round(v)));
};

/** Leaf counts of a subtask tree: a node with children counts through its children, not itself. */
export function leafCounts(nodes: ProgressNode[] = []): { done: number; total: number } {
  let done = 0;
  let total = 0;
  const walk = (list: ProgressNode[]) => {
    for (const n of list) {
      if (n.subtasks && n.subtasks.length > 0) walk(n.subtasks);
      else { total += 1; if (n.done) done += 1; }
    }
  };
  walk(nodes);
  return { done, total };
}

export function autoProgress(t: ProgressTask): number {
  if (t.done) return 100;
  const { done, total } = leafCounts(t.subtasks);
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

export const hasManualProgress = (t: ProgressTask): boolean => typeof t.progress === "number" && Number.isFinite(t.progress);

export function progressOf(t: ProgressTask): number {
  if (t.done) return 100;
  return hasManualProgress(t) ? clampProgress(t.progress) : autoProgress(t);
}

/** Patch for a manual value. null clears it and returns to auto mode. */
export function setManualProgress(value: number | null): { progress: number | null } {
  return { progress: value === null ? null : clampProgress(value) };
}

/** Step by 10 for a long-press style control. */
export function stepProgress(t: ProgressTask, dir: 1 | -1, step = 10): { progress: number } {
  return { progress: clampProgress(progressOf(t) + dir * step) };
}

/** Average progress of a task group (a list or a section), done tasks count 100. Empty group is 0. */
export function groupProgress(tasks: ProgressTask[]): number {
  if (tasks.length === 0) return 0;
  return Math.round(tasks.reduce((s, t) => s + progressOf(t), 0) / tasks.length);
}
