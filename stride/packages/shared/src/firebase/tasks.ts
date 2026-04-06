import type { StrideTask, SubtaskNode } from "../types";
import { makeTaskId, toDateKey } from "../utils/dates";
import { addSubDeep, removeSubDeep, toggleSubDeep, normalizeSubtasks, calculateProgressDeep } from "../utils/subtasks";

export function createTask(partial: Partial<StrideTask> & { title: string }): StrideTask {
  const id = partial.id ?? makeTaskId();
  return {
    id,
    title: partial.title,
    folderId: partial.folderId,
    pageId: partial.pageId,
    priority: partial.priority ?? "medium",
    taskType: partial.taskType ?? "personal",
    startDate: partial.startDate,
    dueDate: partial.dueDate,
    dueTime: partial.dueTime ?? "",
    repeat: partial.repeat ?? "none",
    reminder: partial.reminder ?? "none",
    estimateMin: partial.estimateMin ?? 25,
    tags: partial.tags ?? [],
    subtasks: normalizeSubtasks(partial.subtasks ?? []),
    note: partial.note ?? "",
    location: partial.location ?? "",
    pinned: partial.pinned ?? false,
    done: partial.done ?? false,
    createdAt: partial.createdAt ?? Date.now(),
    iconKey: partial.iconKey,
  };
}

export function updateTask(tasks: StrideTask[], id: string, patch: Partial<StrideTask>): StrideTask[] {
  return tasks.map((t) => (t.id === id ? { ...t, ...patch } : t));
}

export function deleteTask(tasks: StrideTask[], id: string): StrideTask[] {
  return tasks.filter((t) => t.id !== id);
}

export function getTasks(tasks: StrideTask[]): StrideTask[] {
  return [...tasks];
}

export function addSubtaskToTaskTree(tasks: StrideTask[], taskId: string, title: string, parentSubId: string | null): StrideTask[] {
  const clean = title.trim();
  if (!clean) return tasks;
  const newSub: SubtaskNode = {
    id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: clean,
    done: false,
    subtasks: [],
  };
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    return { ...task, subtasks: addSubDeep(task.subtasks, parentSubId, newSub) };
  });
}

export function toggleSubtaskOnTask(tasks: StrideTask[], taskId: string, subId: string): StrideTask[] {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    return { ...task, subtasks: toggleSubDeep(task.subtasks, subId) };
  });
}

export function removeSubtaskFromTask(tasks: StrideTask[], taskId: string, subId: string): StrideTask[] {
  return tasks.map((task) => {
    if (task.id !== taskId) return task;
    return { ...task, subtasks: removeSubDeep(task.subtasks, subId) };
  });
}

/** When all leaf subtasks are done, mark the parent task complete (desktop parity). */
export function syncTaskCompletionFromSubtasks(tasks: StrideTask[], taskId: string): StrideTask[] {
  return tasks.map((t) => {
    if (t.id !== taskId) return t;
    const { done, total } = calculateProgressDeep(t.subtasks || []);
    if (total === 0) return t;
    if (done === total) {
      return { ...t, done: true, completedOn: toDateKey(), completedAt: Date.now() };
    }
    return { ...t, done: false, completedOn: null, completedAt: null };
  });
}

export function toggleSubtaskOnTaskWithSync(tasks: StrideTask[], taskId: string, subId: string): StrideTask[] {
  return syncTaskCompletionFromSubtasks(toggleSubtaskOnTask(tasks, taskId, subId), taskId);
}
