import { useMemo } from "react";
import { groupByColumn, defaultBoardConfig, evaluateFilter } from "@stride/shared";
import { toDateKey } from "../utils/helpers";
import { getTaskStatus, isTaskDone, isTaskOpen, isToday, isUpcoming, isOverdue, isDueSoon, isWithinNext7 } from "../utils/taskBoardHelpers";

// Stage 7 Batch A (O06): map an app task to the shared FilterTask shape so a
// saved FilterGroup can be evaluated against it. listId reads the folder id.
const toFilterTask = (task) => ({
  listId: task.folderId ?? null, tags: task.tags || [], priority: task.priority ?? null,
  dueDate: task.dueDate ?? null, status: getTaskStatus(task), reminders: task.reminderList || [], subtasks: task.subtasks || [],
});

// Stage 7b Batch 1 (O04): the smart-list predicate, shared by the filter
// chain below and by the toolbar's smartCounts so a chip's badge and its
// filtered list can never disagree. Returns true when the task matches the
// smart list; ids this app does not handle match everything.
export function matchesSmartList(task, smartFilter, tagValue, dayKey, tomorrowKey) {
  if (smartFilter === "tag") return !tagValue || (task.tags || []).includes(tagValue);
  if (smartFilter === "today") return task.dueDate === dayKey;
  if (smartFilter === "tomorrow") return task.dueDate === tomorrowKey;
  if (smartFilter === "high" || smartFilter === "high_priority") return task.priority === "high";
  if (smartFilter === "repeating") return !!task.repeat && task.repeat !== "none";
  if (smartFilter === "pinned") return !!task.pinned;
  if (smartFilter === "due_soon") return isDueSoon(task);
  if (smartFilter === "next7") return isWithinNext7(task.dueDate);
  if (smartFilter === "upcoming") return isUpcoming(task.dueDate);
  if (smartFilter === "overdue") return isOverdue(task.dueDate);
  if (smartFilter === "daily_focus") {
    const isDailyRepeat = task.repeat === "daily" || task.repeat === "weekdays";
    return isTaskOpen(task) && (isDailyRepeat || isToday(task.dueDate));
  }
  if (smartFilter === "no_date") return !task.dueDate;
  return true;
}

export function useTaskFilters({
  tasks, search, smartFilter, tagValue, statusFilter, folderScopeSet, priorityFilter, taskTypeFilter, dueFilter, sortBy, t, savedFilterGroup
}) {
  const dayKey = toDateKey();
  // Stage 7b Batch 1 (T-tomorrow / O04): the filter chain splits in two.
  // smartBase applies everything EXCEPT the smart-list chip; smartCounts in
  // the toolbar count over smartBase so a chip's badge never hides the chip's
  // own matches, and showIfNotEmpty visibility can count them too.
  const tomorrowKey = toDateKey(new Date(Date.now() + 86400000));
  const smartBase = useMemo(() => {
    return (tasks || []).filter(task => {
      if (search) {
        const hay = [task.title, task.note, (task.tags || []).join(" "), task.location].join(" ").toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      if (statusFilter === "open" && !isTaskOpen(task)) return false;
      if (statusFilter === "done" && !isTaskDone(task)) return false;
      if (statusFilter === "wontdo" && getTaskStatus(task) !== "wontdo") return false;
      if (statusFilter === "trash" && getTaskStatus(task) !== "trash") return false;
      if (folderScopeSet && !folderScopeSet.has(task.folderId || "my_life")) return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
      if (taskTypeFilter !== "all" && task.taskType !== taskTypeFilter) return false;
      if (dueFilter === "today" && !isToday(task.dueDate)) return false;
      if (dueFilter === "upcoming" && !isUpcoming(task.dueDate)) return false;
      if (dueFilter === "overdue" && !isOverdue(task.dueDate)) return false;
      // Stage 7 Batch A: a selected saved filter's group applies on top of the
      // existing smart filters (AND).
      if (savedFilterGroup && !evaluateFilter(savedFilterGroup, toFilterTask(task), dayKey)) return false;
      return true;
    });
  }, [tasks, search, statusFilter, folderScopeSet, priorityFilter, taskTypeFilter, dueFilter, dayKey, savedFilterGroup]);

  const filtered = useMemo(() => {
    return smartBase.filter(task => matchesSmartList(task, smartFilter, tagValue, dayKey, tomorrowKey)).sort((a, b) => {
      if ((a.pinned ? 1 : 0) !== (b.pinned ? 1 : 0)) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      if ((sortBy === "manual" || sortBy === "created_desc") && (typeof a.order === "number" || typeof b.order === "number")) {
        if (typeof a.order !== "number") return 1;
        if (typeof b.order !== "number") return -1;
        if (a.order !== b.order) return a.order - b.order;
      }
      if (sortBy === "due_asc") return String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
      if (sortBy === "title_asc") return String(a.title || "").localeCompare(String(b.title || ""));
      if (sortBy === "priority_desc") {
        const rank = { high: 3, medium: 2, low: 1 };
        return (rank[b.priority] || 0) - (rank[a.priority] || 0);
      }
      return (b.createdAt || 0) - (a.createdAt || 0);
    });
  }, [smartBase, smartFilter, tagValue, sortBy, t, dayKey, tomorrowKey]);

  // Each task lands in exactly one column. Before, an in_progress task also showed in To Do.
  const kanbanColumns = useMemo(() => {
    const titles = { todo: t.todo || "To Do", in_progress: t.inProgress || "In Progress", done: t.done || "Done", wontdo: "Won't Do" };
    return groupByColumn(filtered, defaultBoardConfig()).map(g => ({ id: g.column.id, title: titles[g.column.id] || g.column.title, tasks: g.tasks }));
  }, [filtered, t]);

  const timelineItems = useMemo(() => filtered.map(tk => {
    const s = new Date(`${tk.startDate || tk.dueDate || dayKey}T${tk.dueTime || "00:00"}:00`).getTime();
    const e = new Date(`${tk.dueDate || dayKey}T${tk.dueTime || "23:59"}:00`).getTime();
    return { ...tk, _startTs: s, _endTs: Math.max(s + 30 * 60000, e) };
  }), [filtered]);

  const grouped = useMemo(() => {
    return filtered.reduce((acc, task) => {
      const k = task.dueDate || t.noDate;
      if (!acc[k]) acc[k] = [];
      acc[k].push(task);
      return acc;
    }, {});
  }, [filtered, t]);

  return { filtered, grouped, kanbanColumns, timelineItems, smartBase };
}
