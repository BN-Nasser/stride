/** T18/T19: batch edit and duplicate. Pure ops over plain task records; the host stores results and the undo entry. */

export interface BatchTask { id: string; listId?: string | null; priority?: string | null; dueDate?: string | null; tags?: string[]; status?: string | null; deletedAt?: number | null }
export interface BatchEdit { listId?: string | null; priority?: string | null; dueDate?: string | null; addTags?: string[]; removeTags?: string[]; markDone?: boolean; markDeleted?: boolean }

/** Apply one batch edit; returns the new array plus a single inverse for one-undo. */
export function applyBatchEdit(tasks: BatchTask[], ids: string[], edit: BatchEdit, now: number): { tasks: BatchTask[]; inverse: { id: string; prev: BatchTask }[] } {
  const idSet = new Set(ids);
  const inverse: { id: string; prev: BatchTask }[] = [];
  const out = tasks.map((t) => {
    if (!idSet.has(t.id)) return t;
    inverse.push({ id: t.id, prev: { ...t, tags: t.tags ? [...t.tags] : undefined } });
    const n: BatchTask = { ...t };
    if ('listId' in edit) n.listId = edit.listId ?? null;
    if ('priority' in edit) n.priority = edit.priority ?? null;
    if ('dueDate' in edit) n.dueDate = edit.dueDate ?? null;
    if (edit.addTags?.length) n.tags = [...new Set([...(n.tags ?? []), ...edit.addTags])];
    if (edit.removeTags?.length) n.tags = (n.tags ?? []).filter((x) => !edit.removeTags!.includes(x));
    if (edit.markDone) n.status = 'done';
    if (edit.markDeleted) n.deletedAt = now;
    return n;
  });
  return { tasks: out, inverse };
}
export function applyInverse(tasks: BatchTask[], inverse: { id: string; prev: BatchTask }[]): BatchTask[] {
  const m = new Map(inverse.map((i) => [i.id, i.prev]));
  return tasks.map((t) => m.get(t.id) ?? t);
}

export interface DupTask { id: string; title: string; subtasks?: { id: string; title: string; done: boolean }[]; status?: string | null; completedAt?: number | null; [k: string]: unknown }
/** Duplicate a task and its subtasks with fresh ids; the copy starts open. */
export function duplicateTask(t: DupTask, newId: () => string): DupTask {
  return {
    ...t,
    id: newId(),
    title: t.title,
    status: 'open',
    completedAt: null,
    subtasks: t.subtasks?.map((s) => ({ ...s, id: newId(), done: false })),
  };
}
