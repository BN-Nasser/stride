// Pure logic for the Kanban board (custom columns, drag between columns) and the Timeline (drag move, resize, unscheduled).
// No UI, no storage, no Date.now: callers pass `now`. Every function returns new objects and never mutates its input.
// Backward compatible: a task with no `columnId` and no `boardOrder` behaves exactly as today (column derived from `status`/`done`).
import { addDays, isDateKey } from "./repeat";
import { DEFAULT_WEEK_START } from "./weekStart";

export type BoardTask = {
  id: string; title?: string; done?: boolean; status?: string; priority?: string;
  startDate?: string; dueDate?: string; dueTime?: string;
  completedOn?: string | null; completedAt?: number | null;
  columnId?: string; boardOrder?: number;
  [k: string]: unknown;
};

/** Status values already used by the hosts (taskBoardHelpers.getTaskStatus): "open" | "in_progress" | "done" | "wontdo" | "trash". */
export type BoardStatus = "open" | "in_progress" | "done" | "wontdo";
export type BoardColumn = { id: string; title: string; titleAr?: string; kind: "status" | "custom"; status?: BoardStatus; order: number };
export type BoardConfig = { version: 1; columns: BoardColumn[] };

export const BUILTIN_COLUMN_IDS = ["todo", "in_progress", "done", "wontdo"] as const;
const STEP = 1000;

export function defaultBoardConfig(): BoardConfig {
  return { version: 1, columns: [
    { id: "todo", title: "To Do", titleAr: "قيد الانتظار", kind: "status", status: "open", order: 0 },
    { id: "in_progress", title: "In Progress", titleAr: "قيد التنفيذ", kind: "status", status: "in_progress", order: 1 },
    { id: "done", title: "Done", titleAr: "تم", kind: "status", status: "done", order: 2 },
    { id: "wontdo", title: "Won't Do", titleAr: "لن يتم", kind: "status", status: "wontdo", order: 3 },
  ] };
}

export function taskStatus(t: BoardTask): string { return t.status || (t.done ? "done" : "open"); }

/** Repairs a stored config: drops junk, restores any missing built-in column, de-duplicates ids, renumbers order. Never throws. */
export function normalizeBoardConfig(input: unknown): BoardConfig {
  const base = defaultBoardConfig();
  const raw = input && typeof input === "object" && Array.isArray((input as any).columns) ? (input as any).columns as unknown[] : [];
  const seen = new Set<string>(); const out: BoardColumn[] = [];
  for (const c of raw) {
    if (!c || typeof c !== "object") continue;
    const o = c as Record<string, unknown>;
    const id = typeof o.id === "string" ? o.id.trim() : "";
    if (!id || seen.has(id)) continue;
    const builtin = base.columns.find(b => b.id === id);
    const title = typeof o.title === "string" && o.title.trim() ? o.title.trim().slice(0, 60) : builtin?.title;
    if (!title) continue;
    seen.add(id);
    out.push(builtin
      ? { ...builtin, title, titleAr: typeof o.titleAr === "string" ? o.titleAr.slice(0, 60) : builtin.titleAr }
      : { id, title, titleAr: typeof o.titleAr === "string" ? o.titleAr.slice(0, 60) : undefined, kind: "custom", order: 0 });
  }
  for (const b of base.columns) if (!seen.has(b.id)) out.push({ ...b });
  // keep stored order where present; missing built-ins keep their default relative slot at the end
  const stored = new Map(raw.map((c: any, i) => [c?.id, typeof c?.order === "number" ? c.order : i] as const));
  out.sort((a, b) => (stored.get(a.id) ?? 1e6 + a.order) - (stored.get(b.id) ?? 1e6 + b.order));
  return { version: 1, columns: out.map((c, i) => ({ ...c, order: i })) };
}

export function newColumnId(cfg: BoardConfig, seed: string): string {
  const slug = seed.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 24) || "col";
  let id = `c_${slug}`; let n = 2;
  const ids = new Set(cfg.columns.map(c => c.id));
  while (ids.has(id)) id = `c_${slug}_${n++}`;
  return id;
}

export function addColumn(cfg: BoardConfig, title: string, opts: { id?: string; titleAr?: string; atIndex?: number } = {}): BoardConfig {
  const t = title.trim().slice(0, 60);
  if (!t) return cfg;
  const id = opts.id && !cfg.columns.some(c => c.id === opts.id) ? opts.id : newColumnId(cfg, t);
  const cols = cfg.columns.slice();
  // a custom column is never placed after the terminal Done / Won't Do columns by default
  const doneIdx = cols.findIndex(c => c.id === "done");
  const idx = Math.max(0, Math.min(opts.atIndex ?? (doneIdx >= 0 ? doneIdx : cols.length), cols.length));
  cols.splice(idx, 0, { id, title: t, titleAr: opts.titleAr, kind: "custom", order: 0 });
  return { version: 1, columns: cols.map((c, i) => ({ ...c, order: i })) };
}

export function renameColumn(cfg: BoardConfig, id: string, title: string, titleAr?: string): BoardConfig {
  const t = title.trim().slice(0, 60);
  if (!t || !cfg.columns.some(c => c.id === id)) return cfg;
  return { ...cfg, columns: cfg.columns.map(c => c.id === id ? { ...c, title: t, titleAr: titleAr === undefined ? c.titleAr : titleAr } : c) };
}

export function reorderColumns(cfg: BoardConfig, id: string, toIndex: number): BoardConfig {
  const from = cfg.columns.findIndex(c => c.id === id);
  if (from < 0) return cfg;
  const cols = cfg.columns.slice(); const [c] = cols.splice(from, 1);
  cols.splice(Math.max(0, Math.min(toIndex, cols.length)), 0, c);
  return { version: 1, columns: cols.map((x, i) => ({ ...x, order: i })) };
}

/** Built-in status columns cannot be deleted. Tasks of a deleted custom column fall back to To Do (columnId cleared, status untouched). */
export function deleteColumn(cfg: BoardConfig, tasks: BoardTask[], id: string): { config: BoardConfig; tasks: BoardTask[]; changedIds: string[] } {
  const col = cfg.columns.find(c => c.id === id);
  if (!col || col.kind !== "custom") return { config: cfg, tasks, changedIds: [] };
  const changedIds: string[] = [];
  const next = tasks.map(t => { if (t.columnId === id) { changedIds.push(t.id); const { columnId, ...rest } = t; return rest as BoardTask; } return t; });
  return { config: { version: 1, columns: cfg.columns.filter(c => c.id !== id).map((c, i) => ({ ...c, order: i })) }, tasks: next, changedIds };
}

/** Which column shows this task. A stale columnId (deleted column) or a columnId on a done/won't-do task resolves by status. */
export function resolveColumnId(t: BoardTask, cfg: BoardConfig): string {
  const st = taskStatus(t);
  if (st === "done") return "done";
  if (st === "wontdo") return "wontdo";
  if (st === "in_progress") return "in_progress";
  if (t.columnId && cfg.columns.some(c => c.id === t.columnId && c.kind === "custom")) return t.columnId;
  return "todo";
}

function byBoardOrder(a: BoardTask, b: BoardTask, orig: Map<string, number>): number {
  const ao = typeof a.boardOrder === "number", bo = typeof b.boardOrder === "number";
  if (ao && bo && a.boardOrder !== b.boardOrder) return a.boardOrder! - b.boardOrder!;
  if (ao !== bo) return ao ? -1 : 1; // ordered cards first, unordered keep their incoming (list) order after them
  return (orig.get(a.id) ?? 0) - (orig.get(b.id) ?? 0);
}

/** Groups the (already filtered) tasks into columns. Trashed tasks are excluded. Each task appears in exactly one column. */
export function groupByColumn(tasks: BoardTask[], cfg: BoardConfig): { column: BoardColumn; tasks: BoardTask[] }[] {
  const orig = new Map(tasks.map((t, i) => [t.id, i] as const));
  const buckets = new Map<string, BoardTask[]>(cfg.columns.map(c => [c.id, []] as const));
  for (const t of tasks) { if (taskStatus(t) === "trash") continue; buckets.get(resolveColumnId(t, cfg))!.push(t); }
  return cfg.columns.map(column => ({ column, tasks: buckets.get(column.id)!.slice().sort((a, b) => byBoardOrder(a, b, orig)) }));
}

export type MoveResult = { tasks: BoardTask[]; changedIds: string[]; ok: boolean };

/**
 * Drag a card into column `toColumnId` at position `index` (0 = top, clamped). Returns the new task list and the ids that changed
 * (so a host can write only those). Effects on the task:
 * - to "done": status "done", done true, completedOn/completedAt set (kept if already done); to "wontdo": status "wontdo", done false
 * - to "in_progress": status "in_progress", done false
 * - to "todo" or a custom column: status "open", done false, columnId cleared / set; completion fields cleared when leaving done
 * Only the destination column is renumbered (boardOrder spaced by 1000); a drop within the same column renumbers just that column.
 * `visibleTasks` is the filtered list the user is looking at, so `index` means "position among the cards shown". Hidden (filtered
 * out) tasks keep their order and sort after the visible ones in the same column.
 */
export function moveCard(allTasks: BoardTask[], cfg: BoardConfig, taskId: string, toColumnId: string, index: number, now: number, visibleTasks?: BoardTask[], todayKey?: string): MoveResult {
  const task = allTasks.find(t => t.id === taskId);
  const col = cfg.columns.find(c => c.id === toColumnId);
  if (!task || !col) return { tasks: allTasks, changedIds: [], ok: false };
  const orig = new Map(allTasks.map((t, i) => [t.id, i] as const));
  const visIds = new Set((visibleTasks || allTasks).map(t => t.id));
  const dest = allTasks.filter(t => t.id !== taskId && taskStatus(t) !== "trash" && resolveColumnId(t, cfg) === toColumnId).sort((a, b) => byBoardOrder(a, b, orig));
  const visDest = dest.filter(t => visIds.has(t.id));
  const hidDest = dest.filter(t => !visIds.has(t.id));
  const at = Math.max(0, Math.min(Math.floor(Number.isFinite(index) ? index : 0), visDest.length));
  const moved = applyColumnEffect(task, col, now, todayKey);
  const seq = [...visDest.slice(0, at), moved, ...visDest.slice(at), ...hidDest];
  const patch = new Map<string, BoardTask>();
  seq.forEach((t, i) => {
    const order = (i + 1) * STEP;
    const nt = t.id === taskId ? { ...moved, boardOrder: order } : (t.boardOrder === order ? t : { ...t, boardOrder: order });
    if (nt !== t) patch.set(t.id, nt);
  });
  const changedIds = Array.from(patch.keys()).filter(id => { const a = allTasks.find(t => t.id === id)!, b = patch.get(id)!; return JSON.stringify(a) !== JSON.stringify(b); });
  return { tasks: allTasks.map(t => patch.get(t.id) || t), changedIds, ok: true };
}

function applyColumnEffect(t: BoardTask, col: BoardColumn, now: number, todayKey?: string): BoardTask {
  const wasDone = taskStatus(t) === "done";
  const { columnId, ...rest } = t;
  const clearCompletion = (x: BoardTask): BoardTask => ({ ...x, completedOn: null, completedAt: null });
  if (col.id === "done") return { ...rest, status: "done", done: true, completedAt: wasDone && t.completedAt ? t.completedAt : now, completedOn: wasDone && t.completedOn ? t.completedOn : (todayKey ?? new Date(now).toISOString().slice(0, 10)) };
  if (col.id === "wontdo") return { ...(wasDone ? clearCompletion(rest) : rest), status: "wontdo", done: false };
  if (col.id === "in_progress") return { ...(wasDone ? clearCompletion(rest) : rest), status: "in_progress", done: false };
  const open: BoardTask = { ...(wasDone ? clearCompletion(rest) : rest), status: "open", done: false };
  return col.kind === "custom" ? { ...open, columnId: col.id } : open;
}

/** Move a column's cards by keyboard / menu (up or down one slot) without dragging. */
export function nudgeCard(allTasks: BoardTask[], cfg: BoardConfig, taskId: string, dir: -1 | 1, now: number, visibleTasks?: BoardTask[]): MoveResult {
  const t = allTasks.find(x => x.id === taskId); if (!t) return { tasks: allTasks, changedIds: [], ok: false };
  const colId = resolveColumnId(t, cfg);
  const list = groupByColumn(visibleTasks || allTasks, cfg).find(g => g.column.id === colId)!.tasks;
  const i = list.findIndex(x => x.id === taskId);
  if (i < 0) return { tasks: allTasks, changedIds: [], ok: false };
  const j = i + dir; if (j < 0 || j >= list.length) return { tasks: allTasks, changedIds: [], ok: true };
  return moveCard(allTasks, cfg, taskId, colId, j, now, visibleTasks);
}

// ---------------- Timeline ----------------
export type Zoom = "day" | "week" | "month";
export type ZoomView = { zoom: Zoom; startKey: string; endKey: string; days: number };

/** Visible window for a zoom level around `anchorKey`. week starts on `weekStart` (0=Sun; default Saturday). */
export function zoomWindow(zoom: Zoom, anchorKey: string, weekStart = DEFAULT_WEEK_START): ZoomView {
  if (!isDateKey(anchorKey)) throw new Error("bad date key");
  if (zoom === "day") return { zoom, startKey: anchorKey, endKey: anchorKey, days: 1 };
  if (zoom === "week") {
    const dow = new Date(anchorKey + "T00:00:00Z").getUTCDay();
    const start = addDays(anchorKey, -((dow - weekStart + 7) % 7));
    return { zoom, startKey: start, endKey: addDays(start, 6), days: 7 };
  }
  const [y, m] = anchorKey.split("-").map(Number);
  const first = `${y}-${String(m).padStart(2, "0")}-01`;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { zoom, startKey: first, endKey: addDays(first, days - 1), days };
}

export function daysBetween(aKey: string, bKey: string): number {
  return Math.round((Date.parse(bKey + "T00:00:00Z") - Date.parse(aKey + "T00:00:00Z")) / 86400000);
}

/** Splits tasks into scheduled (has dueDate or startDate, valid) and unscheduled (neither). Done / won't-do / trashed tasks are left out. */
export function splitScheduled(tasks: BoardTask[]): { scheduled: BoardTask[]; unscheduled: BoardTask[] } {
  const scheduled: BoardTask[] = [], unscheduled: BoardTask[] = [];
  for (const t of tasks) {
    const st = taskStatus(t); if (st === "done" || st === "wontdo" || st === "trash") continue;
    (isDateKey(t.dueDate || "") || isDateKey(t.startDate || "") ? scheduled : unscheduled).push(t);
  }
  return { scheduled, unscheduled };
}

/** The bar's [start,end] date keys. A task with one date is a one-day bar. End is never before start. */
export function barSpan(t: BoardTask): { start: string; end: string } | null {
  const s = isDateKey(t.startDate || "") ? t.startDate! : "", d = isDateKey(t.dueDate || "") ? t.dueDate! : "";
  if (!s && !d) return null;
  const start = s || d, end = d || s;
  return end < start ? { start: end, end: start } : { start, end };
}

/** Bar geometry inside a window as fractions 0..1 of its width (day granularity), clipped to the window; null when fully outside. */
export function barRect(t: BoardTask, view: ZoomView): { left: number; width: number; clippedStart: boolean; clippedEnd: boolean } | null {
  const sp = barSpan(t); if (!sp) return null;
  if (sp.end < view.startKey || sp.start > view.endKey) return null;
  const s = Math.max(0, daysBetween(view.startKey, sp.start)), e = Math.min(view.days - 1, daysBetween(view.startKey, sp.end));
  return { left: s / view.days, width: (e - s + 1) / view.days, clippedStart: sp.start < view.startKey, clippedEnd: sp.end > view.endKey };
}

/** Converts a pointer x (px, 0 = window left) into a whole-day offset, snapped; RTL mirrors it. */
export function pxToDayOffset(px: number, widthPx: number, view: ZoomView, rtl = false): number {
  if (!(widthPx > 0)) return 0;
  const f = Math.max(0, Math.min(0.999999, (rtl ? widthPx - px : px) / widthPx));
  return Math.floor(f * view.days);
}

/** Drag the whole bar by `deltaDays`. Keeps duration and times of day. A due-only task moves dueDate only; start-only moves startDate. */
export function shiftTask<T extends BoardTask>(t: T, deltaDays: number): T {
  const d = Math.trunc(deltaDays); if (!d || !barSpan(t)) return t;
  const out: any = { ...t };
  if (isDateKey(t.startDate || "")) out.startDate = addDays(t.startDate!, d);
  if (isDateKey(t.dueDate || "")) out.dueDate = addDays(t.dueDate!, d);
  return out;
}

/** Drag the left or right edge. Start/due cannot cross (min one day). Resizing a due-only bar's left edge creates startDate. */
export function resizeTask<T extends BoardTask>(t: T, edge: "start" | "end", deltaDays: number): T {
  const sp = barSpan(t); const d = Math.trunc(deltaDays); if (!sp || !d) return t;
  const out: any = { ...t };
  if (edge === "start") {
    const ns = addDays(sp.start, d); out.startDate = ns > sp.end ? sp.end : ns;
    if (!isDateKey(t.dueDate || "")) out.dueDate = sp.end;
  } else {
    const ne = addDays(sp.end, d); out.dueDate = ne < sp.start ? sp.start : ne;
  }
  if (out.startDate && out.dueDate && out.startDate === out.dueDate) delete out.startDate; // collapse a one-day span to the plain due-date shape
  return out;
}

/** Drop an unscheduled task onto a day: sets dueDate only (the shape quick-add already produces). */
export function scheduleOnDay<T extends BoardTask>(t: T, dateKey: string): T {
  if (!isDateKey(dateKey)) return t;
  return { ...t, dueDate: dateKey };
}

/** Drag a bar off the timeline into the unscheduled panel: clears dates and times. */
export function unschedule<T extends BoardTask>(t: T): T {
  const { startDate, dueDate, dueTime, ...rest } = t as any;
  return rest as T;
}
