/** V2: multi-select state and bulk actions for the mobile task list. Pure and immutable. Desktop (frozen base) has no bulk panel (SelectionPanel is the single-item side panel router), so the bulk actions reuse the single-task desktop semantics:
 *  complete = mark done with completedOn/completedAt (as completeFiltered/toggleTaskDone), delete = remove from the list (as deleteTask; the caller pushes undo with `previous`), trash = status "trash" (as setTaskStatus).
 *  No new stored fields: `status` is only written to tasks that already carry one. */
export interface SelState { active: boolean; ids: string[]; anchor: string | null }
export const EMPTY_SELECTION: SelState = { active: false, ids: [], anchor: null };
export const isSelected = (s: SelState, id: string) => s.ids.includes(id);
export const selectionCount = (s: SelState) => s.ids.length;
/** Long press: enter selection mode with this task selected. */
export const enterSelection = (id: string): SelState => ({ active: true, ids: [id], anchor: id });
/** Tap in selection mode. Deselecting the last one leaves selection mode. */
export function toggleSelected(s: SelState, id: string): SelState {
  if (!s.active) return enterSelection(id);
  const ids = s.ids.includes(id) ? s.ids.filter((x) => x !== id) : [...s.ids, id];
  return ids.length ? { active: true, ids, anchor: id } : EMPTY_SELECTION;
}
export const exitSelection = (): SelState => EMPTY_SELECTION;
export const selectAll = (visibleIds: readonly string[]): SelState => (visibleIds.length ? { active: true, ids: [...visibleIds], anchor: visibleIds[0] } : EMPTY_SELECTION);
export function invertSelection(s: SelState, visibleIds: readonly string[]): SelState { const ids = visibleIds.filter((x) => !s.ids.includes(x)); return ids.length ? { active: true, ids, anchor: s.anchor } : EMPTY_SELECTION; }
/** Select from the anchor to `toId` in the visible order (inclusive), added to the current selection. */
export function selectRange(s: SelState, toId: string, visibleIds: readonly string[]): SelState {
  const a = s.anchor ? visibleIds.indexOf(s.anchor) : -1, b = visibleIds.indexOf(toId); if (b < 0) return s; if (a < 0) return toggleSelected(s, toId);
  const [lo, hi] = a <= b ? [a, b] : [b, a]; const ids = [...s.ids]; for (const id of visibleIds.slice(lo, hi + 1)) if (!ids.includes(id)) ids.push(id);
  return { active: true, ids, anchor: s.anchor };
}
/** Drop ids that no longer exist or are no longer visible (after a filter change or deletion). Leaves the mode if nothing remains. */
export function pruneSelection(s: SelState, existing: readonly string[]): SelState { const keep = new Set(existing); const ids = s.ids.filter((x) => keep.has(x)); if (!ids.length) return EMPTY_SELECTION; return ids.length === s.ids.length ? s : { active: true, ids, anchor: s.anchor && keep.has(s.anchor) ? s.anchor : ids[0] }; }
export const allSelected = (s: SelState, visibleIds: readonly string[]) => visibleIds.length > 0 && visibleIds.every((x) => s.ids.includes(x));

export interface BulkTask { id: string; title?: string; priority?: string; folderId?: string; pageId?: string; tags?: string[]; done?: boolean; status?: string; completedOn?: string | null; completedAt?: number | null }
export interface BulkEnv { today: string; nowMs: number }
export interface BulkResult<T> { tasks: T[]; changed: string[]; skipped: string[]; previous: T[]; info?: string }
function apply<T extends BulkTask>(tasks: readonly T[], ids: readonly string[], fn: (t: T) => T | null | "remove"): BulkResult<T> {
  const sel = new Set(ids), changed: string[] = [], out: T[] = [];
  for (const t of tasks) { if (!sel.has(t.id)) { out.push(t); continue; } const r = fn(t); if (r === "remove") { changed.push(t.id); continue; } if (r === null || r === t) { out.push(t); continue; } changed.push(t.id); out.push(r); }
  const found = new Set(tasks.map((t) => t.id));
  return { tasks: out, changed, skipped: [...sel].filter((id) => !changed.includes(id) && found.has(id)).concat([...sel].filter((id) => !found.has(id))), previous: [...tasks] };
}
const withStatus = <T extends BulkTask>(t: T, status: string): Partial<BulkTask> => (t.status !== undefined ? { status } : {});

/** Complete: if every selected task is already done this REOPENS them (toggle), else completes the open ones and skips trashed ones. */
export function bulkComplete<T extends BulkTask>(tasks: readonly T[], ids: readonly string[], env: BulkEnv): BulkResult<T> {
  const sel = tasks.filter((t) => ids.includes(t.id)); const isDone = (t: T) => (t.status || (t.done ? "done" : "open")) === "done";
  const reopen = sel.length > 0 && sel.every(isDone);
  const r = apply(tasks, ids, (t) => {
    if (t.status === "trash") return null;
    if (reopen) return { ...t, done: false, completedOn: null, completedAt: null, ...withStatus(t, "open") };
    if (isDone(t)) return null;
    return { ...t, done: true, completedOn: env.today, completedAt: env.nowMs, ...withStatus(t, "done") };
  });
  return { ...r, info: reopen ? "reopened" : "completed" };
}
/** Delete from the list. Caller keeps `previous` for undo (desktop pushes a tasks snapshot). */
export const bulkDelete = <T extends BulkTask>(tasks: readonly T[], ids: readonly string[]): BulkResult<T> => ({ ...apply(tasks, ids, () => "remove"), info: "deleted" });
/** Soft delete: status "trash", as desktop setTaskStatus(id, "trash"). Only for lists that use status; done is cleared. */
export const bulkTrash = <T extends BulkTask>(tasks: readonly T[], ids: readonly string[]): BulkResult<T> => ({ ...apply(tasks, ids, (t) => (t.status === "trash" ? null : { ...t, status: "trash", done: false, completedOn: null, completedAt: null })), info: "trashed" });
export const PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export function bulkSetPriority<T extends BulkTask>(tasks: readonly T[], ids: readonly string[], priority: string): BulkResult<T> {
  if (!(PRIORITIES as readonly string[]).includes(priority)) return { tasks: [...tasks], changed: [], skipped: [...ids], previous: [...tasks], info: "invalid" };
  return { ...apply(tasks, ids, (t) => (t.priority === priority ? null : { ...t, priority })), info: "priority" };
}
/** Move to a folder (null/undefined = no folder). pageId is cleared unless the target page is given, since a page belongs to one folder. */
export function bulkMove<T extends BulkTask>(tasks: readonly T[], ids: readonly string[], target: { folderId?: string | null; pageId?: string | null }): BulkResult<T> {
  const fid = target.folderId || undefined, pid = target.pageId || undefined;
  return { ...apply(tasks, ids, (t) => { if (t.folderId === fid && t.pageId === pid) return null; const n: T = { ...t, folderId: fid, pageId: pid }; if (fid === undefined) delete n.folderId; if (pid === undefined) delete n.pageId; return n; }), info: "moved" };
}
export function normalizeTag(raw: string): string { return String(raw || "").trim().replace(/^#+/, "").trim().replace(/\s+/g, "-").slice(0, 40); }
export function bulkAddTag<T extends BulkTask>(tasks: readonly T[], ids: readonly string[], tag: string): BulkResult<T> {
  const g = normalizeTag(tag); if (!g) return { tasks: [...tasks], changed: [], skipped: [...ids], previous: [...tasks], info: "invalid" };
  return { ...apply(tasks, ids, (t) => ((t.tags || []).includes(g) ? null : { ...t, tags: [...(t.tags || []), g] })), info: "tag-added" };
}
export function bulkRemoveTag<T extends BulkTask>(tasks: readonly T[], ids: readonly string[], tag: string): BulkResult<T> {
  const g = normalizeTag(tag); return { ...apply(tasks, ids, (t) => ((t.tags || []).includes(g) ? { ...t, tags: (t.tags || []).filter((x) => x !== g) } : null)), info: "tag-removed" };
}
/** Toggle: remove the tag when every selected task has it, else add it to those missing it. */
export function bulkToggleTag<T extends BulkTask>(tasks: readonly T[], ids: readonly string[], tag: string): BulkResult<T> {
  const g = normalizeTag(tag), sel = tasks.filter((t) => ids.includes(t.id)); return sel.length && sel.every((t) => (t.tags || []).includes(g)) ? bulkRemoveTag(tasks, ids, tag) : bulkAddTag(tasks, ids, tag);
}
/** Tags used by the selected tasks, most shared first (for the tag picker): [{tag, count}]. */
export function tagsInSelection(tasks: readonly BulkTask[], ids: readonly string[]): { tag: string; count: number }[] {
  const c = new Map<string, number>(); for (const t of tasks) if (ids.includes(t.id)) for (const g of new Set(t.tags || [])) c.set(g, (c.get(g) || 0) + 1);
  return [...c].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
