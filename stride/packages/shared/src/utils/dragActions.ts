/** Z22: desktop drag gestures and key navigation. Pure: maps a drop target to a task patch. */
export type DropTarget =
  | { kind: "smartList"; id: "today" | "tomorrow" | "next7" | "someday" | "inbox" }
  | { kind: "tag"; tag: string }
  | { kind: "list"; listId: string };
export interface DragTask { id: string; dueDate?: string; tags?: string[]; listId?: string }
export interface DragResult { patch: Partial<DragTask>; duplicate: boolean }

export function applyDrop(t: DragTask, target: DropTarget, today: string, addDays: (k: string, n: number) => string, ctrl = false): DragResult | null {
  let patch: Partial<DragTask> | null = null;
  if (target.kind === "smartList") {
    if (target.id === "today") patch = { dueDate: today };
    else if (target.id === "tomorrow") patch = { dueDate: addDays(today, 1) };
    else if (target.id === "next7") patch = { dueDate: addDays(today, 7) };
    else if (target.id === "someday" || target.id === "inbox") patch = { dueDate: undefined };
  } else if (target.kind === "tag") {
    const tag = target.tag.replace(/^#/, "").trim();
    if (!tag) return null;
    const tags = t.tags || [];
    patch = { tags: tags.includes(tag) ? tags : [...tags, tag] };
  } else if (target.kind === "list") {
    if (!target.listId) return null;
    patch = { listId: target.listId };
  }
  return patch ? { patch, duplicate: ctrl } : null;
}
/** Arrow-key navigation inside a list of ids. Wraps off. Returns the new focused id. */
export function arrowNav(ids: string[], current: string | null, key: "ArrowUp" | "ArrowDown" | "Home" | "End"): string | null {
  if (!ids.length) return null;
  if (key === "Home") return ids[0];
  if (key === "End") return ids[ids.length - 1];
  const i = current ? ids.indexOf(current) : -1;
  if (i < 0) return key === "ArrowDown" ? ids[0] : ids[ids.length - 1];
  return ids[Math.min(ids.length - 1, Math.max(0, i + (key === "ArrowDown" ? 1 : -1)))];
}
