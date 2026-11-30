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

export function useTaskFilters({
  tasks, search, smartFilter, tagValue, statusFilter, folderScopeSet, priorityFilter, taskTypeFilter, dueFilter, sortBy, t, savedFilterGroup
}) {
  const dayKey = toDateKey();
  const filtered = useMemo(() => {
    return (tasks || []).filter(task => {
      if (search) {
        const hay = [task.title, task.note, (task.tags || []).join(" "), task.location].join(" ").toLowerCase();
        if (!hay.includes(search.toLowerCase())) return false;
      }
      if (smartFilter === "tag" && tagValue) {
        if (!(task.tags || []).includes(tagValue)) return false;
      }
      if (smartFilter === "high" && task.priority !== "high") return false;
      if (smartFilter === "repeating" && (!task.repeat || task.repeat === "none")) return false;
      if (smartFilter === "pinned" && !task.pinned) return false;
      if (smartFilter === "due_soon" && !isDueSoon(task)) return false;
      if (smartFilter === "next7" && !isWithinNext7(task.dueDate)) return false;
      if (smartFilter === "daily_focus") {
        const isDailyRepeat = task.repeat === "daily" || task.repeat === "weekdays";
        const isTodayTask = isToday(task.dueDate);
        if (!isTaskOpen(task) || (!isDailyRepeat && !isTodayTask)) return false;
      }
      if (smartFilter === "high_priority" && task.priority !== "high") return false;
      if (smartFilter === "no_date" && task.dueDate) return false;
      if (statusFilter === "open" && !isTaskOpen(task)) return false;
      if (statusFilter === "done" && !isTaskDone(task)) return false;
      if (statusFilter === "wontdo" && getTaskStatus(task) !== "wontdo") return false;
      if (statusFilter === "trash" && getTaskStatus(task) !== "trash") return false;
      if (folderScopeSet && !folderScopeSet.has(task.folderId)) return false;
      if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
      if (taskTypeFilter !== "all" && task.taskType !== taskTypeFilter) return false;
      if (dueFilter === "today" && !isToday(task.dueDate)) return false;
      if (dueFilter === "upcoming" && !isUpcoming(task.dueDate)) return false;
      if (dueFilter === "overdue" && !isOverdue(task.dueDate)) return false;
      // Stage 7 Batch A: a selected saved filter's group applies on top of the
      // existing smart filters (AND).
      if (savedFilterGroup && !evaluateFilter(savedFilterGroup, toFilterTask(task), dayKey)) return false;
      return true;
    }).sort((a, b) => {
      if ((a.pinned ? 1 : 0) !== (b.pinned ? 1 : 0)) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
      if (sortBy === "created_desc" && (typeof a.order === "number" || typeof b.order === "number")) {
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
  }, [tasks, search, smartFilter, statusFilter, folderScopeSet, priorityFilter, taskTypeFilter, dueFilter, sortBy, t, dayKey, savedFilterGroup]);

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

  return { filtered, grouped, kanbanColumns, timelineItems };
}
