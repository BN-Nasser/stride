/** V1: shared logic for the task list filters, Kanban columns and Timeline, mirroring the desktop hooks/useTaskFilters.js and utils/taskBoardHelpers.js (frozen base).
 *  Pure functions: "today" and "now" are injected. No stored fields are added: `status` is the optional field desktop already stores on tasks ("in_progress", "wontdo", "trash", "done"). */
import { addDaysKey, diffDayKeys } from "./dayKeys";

export type TaskStatusValue = "open" | "in_progress" | "done" | "wontdo" | "trash" | string;
export interface ViewTask {
  id: string; title: string; priority?: string; taskType?: string; folderId?: string;
  startDate?: string; dueDate?: string; dueTime?: string; estimateMin?: number;
  tags?: string[]; note?: string; location?: string; repeat?: string; pinned?: boolean;
  done?: boolean; status?: TaskStatusValue; order?: number; createdAt?: number;
  completedOn?: string | null; completedAt?: number | null;
}
export interface ViewEnv { today: string; nowMs: number }

/** Desktop getTaskStatus: explicit status wins, else done flag, else "open". */
export const getTaskStatus = (t: ViewTask | null | undefined): TaskStatusValue => t?.status || (t?.done ? "done" : "open");
export const isTaskDone = (t: ViewTask) => getTaskStatus(t) === "done";
export const isTaskOpen = (t: ViewTask) => getTaskStatus(t) === "open";
/** Desktop isOverdue: `(d || "") < today`, so a task with NO date counts as overdue for the "overdue" due filter. Kept as is for parity. */
export const isOverdueKey = (d: string | undefined, today: string) => (d || "") < today;
export const isTodayKey = (d: string | undefined, today: string) => d === today;
export const isUpcomingKey = (d: string | undefined, today: string) => (d || "") > today;
export const isWithinNext7 = (d: string | undefined, today: string) => Boolean(d) && (d as string) >= today && (d as string) <= addDaysKey(today, 7);
export function isDueSoon(t: ViewTask, env: ViewEnv): boolean {
  if (!t.dueDate || !isTaskOpen(t)) return false;
  const dueAt = new Date(`${t.dueDate}T${t.dueTime || "23:59"}:00`).getTime();
  return dueAt >= env.nowMs && dueAt - env.nowMs <= 24 * 60 * 60 * 1000;
}

export type SmartFilter = "all" | "tag" | "high" | "repeating" | "pinned" | "due_soon" | "next7" | "daily_focus" | "high_priority" | "no_date";
export type StatusFilter = "all" | "open" | "done" | "wontdo" | "trash";
export type DueFilter = "all" | "today" | "upcoming" | "overdue";
export type SortBy = "created_desc" | "due_asc" | "title_asc" | "priority_desc";
export interface TaskFilterOpts {
  search?: string; smartFilter?: SmartFilter; tagValue?: string; statusFilter?: StatusFilter;
  folderScope?: ReadonlySet<string | undefined> | null; priorityFilter?: string; taskTypeFilter?: string; dueFilter?: DueFilter; sortBy?: SortBy;
}

function matches(t: ViewTask, o: TaskFilterOpts, env: ViewEnv): boolean {
  if (o.search) {
    const hay = [t.title, t.note, (t.tags || []).join(" "), t.location].join(" ").toLowerCase();
    if (!hay.includes(o.search.toLowerCase())) return false;
  }
  const sf = o.smartFilter;
  if (sf === "tag" && o.tagValue && !(t.tags || []).includes(o.tagValue)) return false;
  if (sf === "high" && t.priority !== "high") return false;
  if (sf === "repeating" && (!t.repeat || t.repeat === "none")) return false;
  if (sf === "pinned" && !t.pinned) return false;
  if (sf === "due_soon" && !isDueSoon(t, env)) return false;
  if (sf === "next7" && !isWithinNext7(t.dueDate, env.today)) return false;
  if (sf === "daily_focus") {
    const dailyRepeat = t.repeat === "daily" || t.repeat === "weekdays";
    if (!isTaskOpen(t) || (!dailyRepeat && !isTodayKey(t.dueDate, env.today))) return false;
  }
  if (sf === "high_priority" && t.priority !== "high") return false;
  if (sf === "no_date" && t.dueDate) return false;
  const st = o.statusFilter;
  if (st === "open" && !isTaskOpen(t)) return false;
  if (st === "done" && !isTaskDone(t)) return false;
  if (st === "wontdo" && getTaskStatus(t) !== "wontdo") return false;
  if (st === "trash" && getTaskStatus(t) !== "trash") return false;
  if (o.folderScope && !o.folderScope.has(t.folderId)) return false;
  if (o.priorityFilter && o.priorityFilter !== "all" && t.priority !== o.priorityFilter) return false;
  if (o.taskTypeFilter && o.taskTypeFilter !== "all" && t.taskType !== o.taskTypeFilter) return false;
  const d = o.dueFilter;
  if (d === "today" && !isTodayKey(t.dueDate, env.today)) return false;
  if (d === "upcoming" && !isUpcomingKey(t.dueDate, env.today)) return false;
  if (d === "overdue" && !isOverdueKey(t.dueDate, env.today)) return false;
  return true;
}
const PRIORITY_RANK: Record<string, number> = { high: 3, medium: 2, low: 1 };
/** Filter then sort exactly like desktop: pinned first; manual `order` only for sortBy "created_desc"; then the chosen sort; default newest first. */
export function filterAndSortTasks<T extends ViewTask>(tasks: readonly T[] | null | undefined, o: TaskFilterOpts, env: ViewEnv): T[] {
  const sortBy = o.sortBy || "created_desc";
  return (tasks || []).filter((t) => matches(t, o, env)).sort((a, b) => {
    if ((a.pinned ? 1 : 0) !== (b.pinned ? 1 : 0)) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
    if (sortBy === "created_desc" && (typeof a.order === "number" || typeof b.order === "number")) {
      if (typeof a.order !== "number") return 1;
      if (typeof b.order !== "number") return -1;
      if (a.order !== b.order) return a.order - b.order;
    }
    if (sortBy === "due_asc") return String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
    if (sortBy === "title_asc") return String(a.title || "").localeCompare(String(b.title || ""));
    if (sortBy === "priority_desc") return (PRIORITY_RANK[b.priority || ""] || 0) - (PRIORITY_RANK[a.priority || ""] || 0);
    return (b.createdAt || 0) - (a.createdAt || 0);
  });
}

/* ---------- Kanban ---------- */
export type KanbanColumnId = "todo" | "in_progress" | "done" | "wontdo";
export const KANBAN_COLUMN_IDS: KanbanColumnId[] = ["todo", "in_progress", "done", "wontdo"];
export interface KanbanColumn<T> { id: KanbanColumnId; title: string; tasks: T[] }
const KANBAN_TITLES = { en: { todo: "To Do", in_progress: "In Progress", done: "Done", wontdo: "Won't Do" }, ar: { todo: "للتنفيذ", in_progress: "قيد التنفيذ", done: "منجز", wontdo: "لن يُنفَّذ" } };
/** Desktop columns. "todo" holds every task that is not done, not wontdo and not trash, and that INCLUDES in_progress tasks (they also appear in "in_progress"), exactly as desktop does. */
export function kanbanColumns<T extends ViewTask>(filtered: readonly T[], lang: "en" | "ar" = "en"): KanbanColumn<T>[] {
  const T = KANBAN_TITLES[lang] || KANBAN_TITLES.en;
  return [
    { id: "todo", title: T.todo, tasks: filtered.filter((x) => !isTaskDone(x) && x.status !== "wontdo" && x.status !== "trash") },
    { id: "in_progress", title: T.in_progress, tasks: filtered.filter((x) => x.status === "in_progress") },
    { id: "done", title: T.done, tasks: filtered.filter((x) => isTaskDone(x)) },
    { id: "wontdo", title: T.wontdo, tasks: filtered.filter((x) => x.status === "wontdo") },
  ];
}
/** Patch to apply when a card is moved to a column. "done" mirrors desktop completeFiltered ({status:"done", done:true, completedOn, completedAt}). Other columns clear the completion fields. */
export function kanbanMovePatch(col: KanbanColumnId, env: ViewEnv): Partial<ViewTask> | null {
  switch (col) {
    case "done": return { status: "done", done: true, completedOn: env.today, completedAt: env.nowMs };
    case "todo": return { status: "open", done: false, completedOn: null, completedAt: null };
    case "in_progress": return { status: "in_progress", done: false, completedOn: null, completedAt: null };
    case "wontdo": return { status: "wontdo", done: false, completedOn: null, completedAt: null };
    default: return null;
  }
}
/** Column a task sits in as its PRIMARY column (in_progress wins over todo for display of a single card). */
export function primaryColumn(t: ViewTask): KanbanColumnId {
  const s = getTaskStatus(t);
  if (s === "done") return "done"; if (s === "wontdo") return "wontdo"; if (s === "in_progress") return "in_progress"; return "todo";
}

/* ---------- Timeline ---------- */
export interface TimelineItem<T> { task: T; startTs: number; endTs: number }
/** Desktop timeline: start = (startDate||dueDate||today)+(dueTime||"00:00"), end = (dueDate||today)+(dueTime||"23:59"), at least 30 minutes long. Local time, like desktop. */
export function timelineItems<T extends ViewTask>(filtered: readonly T[], today: string): TimelineItem<T>[] {
  return filtered.map((t) => {
    const s = new Date(`${t.startDate || t.dueDate || today}T${t.dueTime || "00:00"}:00`).getTime();
    const e = new Date(`${t.dueDate || today}T${t.dueTime || "23:59"}:00`).getTime();
    return { task: t, startTs: s, endTs: Math.max(s + 30 * 60000, e) };
  });
}
export interface TimelineScale { min: number; max: number; range: number }
export function timelineScale<T>(items: readonly TimelineItem<T>[], nowMs: number): TimelineScale {
  const valid = items.filter((i) => Number.isFinite(i.startTs) && Number.isFinite(i.endTs));
  const min = valid.length ? Math.min(...valid.map((i) => i.startTs)) : nowMs;
  const max = valid.length ? Math.max(...valid.map((i) => i.endTs)) : nowMs + 86400000;
  return { min, max, range: Math.max(1, max - min) };
}
/** Bar placement in percent. Desktop: left = (start-min)/range, width = max(4, (end-start+1 day)/range), clipped so left+width <= 100. */
export function timelineBar(i: { startTs: number; endTs: number }, s: TimelineScale): { leftPct: number; widthPct: number } {
  const left = ((i.startTs - s.min) / s.range) * 100;
  const w = Math.max(4, ((i.endTs - i.startTs + 86400000) / s.range) * 100);
  const leftPct = Number.isFinite(left) ? Math.max(0, Math.min(100, left)) : 0;
  return { leftPct: Math.round(leftPct * 100) / 100, widthPct: Math.round(Math.min(100 - leftPct, Number.isFinite(w) ? w : 4) * 100) / 100 };
}
/** Whole days a task spans (inclusive), 1 for a single day or bad data. */
export function spanDays(t: ViewTask): number {
  if (!t.dueDate) return 1; const s = t.startDate || t.dueDate; const n = diffDayKeys(s, t.dueDate) + 1; return Number.isFinite(n) && n > 0 ? n : 1;
}

/* ---------- Grouping by due date ---------- */
/** Desktop `grouped`: key = dueDate or the "no date" label, groups keep first-seen order, tasks keep the filtered order. Returned as an array so key order is explicit. */
export function groupByDue<T extends ViewTask>(filtered: readonly T[], noDateLabel: string): { key: string; tasks: T[] }[] {
  const out: { key: string; tasks: T[] }[] = []; const at = new Map<string, number>();
  for (const t of filtered) { const k = t.dueDate || noDateLabel; if (!at.has(k)) { at.set(k, out.length); out.push({ key: k, tasks: [] }); } out[at.get(k) as number].tasks.push(t); }
  return out;
}
