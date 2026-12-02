/** Pure helpers for moving a list (folder) under another parent without creating a cycle. */

export interface ListMoveNode { id: string; parentId?: string | null }

/** All descendant ids of `id` (children, grandchildren, ...). Safe against bad data that already has a cycle. */
export function listMoveDescendantIds(folders: ListMoveNode[], id: string): Set<string> {
  const out = new Set<string>();
  const stack = [id];
  while (stack.length) {
    const cur = stack.pop() as string;
    for (const f of folders || []) {
      if (f.parentId === cur && !out.has(f.id) && f.id !== id) { out.add(f.id); stack.push(f.id); }
    }
  }
  return out;
}

/** True when `id` may be moved under `newParentId`: the target exists, is not the list itself and is not one of its descendants. */
export function listMoveAllowed(folders: ListMoveNode[], id: string, newParentId: string, rootId?: string): boolean {
  if (!id || !newParentId || id === newParentId) return false;
  if (rootId && id === rootId) return false;
  const list = folders || [];
  if (!list.some((f) => f.id === id) || !list.some((f) => f.id === newParentId)) return false;
  return !listMoveDescendantIds(list, id).has(newParentId);
}

/** Valid target parents for `id`, in the original list order. Excludes the current parent only when `skipCurrent` is true. */
export function listMoveTargets<T extends ListMoveNode>(folders: T[], id: string, rootId?: string, skipCurrent = false): T[] {
  const cur = (folders || []).find((f) => f.id === id);
  return (folders || []).filter((f) => listMoveAllowed(folders, id, f.id, rootId) && !(skipCurrent && cur && cur.parentId === f.id));
}

/** Returns a new list with `id` re-parented. Returns the same array when the move is not allowed, so callers can compare by reference. */
export function listMoveApply<T extends ListMoveNode>(folders: T[], id: string, newParentId: string, rootId?: string): T[] {
  if (!listMoveAllowed(folders, id, newParentId, rootId)) return folders;
  return folders.map((f) => (f.id === id ? { ...f, parentId: newParentId } : f));
}
