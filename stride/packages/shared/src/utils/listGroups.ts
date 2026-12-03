/**
 * Group lists into folders by dropping one list on another, ungroup, and reorder siblings.
 * Pure functions over the folder array (StrideFolder-like: id, parentId). Array order is the display order among siblings.
 * A "group" is a normal folder created for the drop, so nothing new is stored and older versions still read the data.
 */
export interface GroupNode { id: string; name?: string; parentId: string | null }

export const MAX_FOLDER_DEPTH = 5;

const byId = <T extends GroupNode>(list: T[], id: string): T | undefined => list.find((f) => f.id === id);

/** Depth of a node: a root node is 1. Cycles stop the walk. */
export function folderDepth<T extends GroupNode>(list: T[], id: string): number {
  let d = 0;
  let cur = byId(list, id);
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) { seen.add(cur.id); d += 1; cur = cur.parentId ? byId(list, cur.parentId) : undefined; }
  return d;
}
function subtreeHeight<T extends GroupNode>(list: T[], id: string): number {
  const kids = list.filter((f) => f.parentId === id && f.id !== id);
  return 1 + (kids.length ? Math.max(...kids.map((k) => subtreeHeight(list, k.id))) : 0);
}
function isInside<T extends GroupNode>(list: T[], id: string, ancestor: string): boolean {
  let cur = byId(list, id);
  const seen = new Set<string>();
  while (cur && !seen.has(cur.id)) { if (cur.id === ancestor) return true; seen.add(cur.id); cur = cur.parentId ? byId(list, cur.parentId) : undefined; }
  return false;
}

export type GroupError = "same" | "missing" | "cycle" | "depth" | "name";
/**
 * Drop `dragId` on `targetId`: make a new folder (id from newId, name given) where the target sits, and put both inside it.
 * The new folder takes the target's place in the order. Fails when either is missing, they are the same, the target sits inside the dragged list, or the depth would pass MAX_FOLDER_DEPTH.
 */
export function groupIntoFolder<T extends GroupNode>(list: T[], dragId: string, targetId: string, newId: string, name: string, make: (base: GroupNode) => T): { ok: true; list: T[] } | { ok: false; error: GroupError } {
  if (dragId === targetId) return { ok: false, error: "same" };
  const drag = byId(list, dragId);
  const target = byId(list, targetId);
  if (!drag || !target) return { ok: false, error: "missing" };
  if (isInside(list, targetId, dragId)) return { ok: false, error: "cycle" };
  const label = String(name || "").trim().slice(0, 60);
  if (!label || byId(list, newId)) return { ok: false, error: "name" };
  const deepest = Math.max(subtreeHeight(list, dragId), subtreeHeight(list, targetId));
  if (folderDepth(list, targetId) + deepest > MAX_FOLDER_DEPTH) return { ok: false, error: "depth" };
  const group = make({ id: newId, name: label, parentId: target.parentId });
  const out: T[] = [];
  for (const f of list) {
    if (f.id === dragId) continue;
    if (f.id === targetId) { out.push(group); out.push({ ...f, parentId: newId }); out.push({ ...drag, parentId: newId }); continue; }
    out.push(f);
  }
  return { ok: true, list: out };
}

/** Dissolve a folder: its children move up to its parent (in place), the folder itself is removed. */
export function ungroupFolder<T extends GroupNode>(list: T[], id: string): { list: T[]; moved: string[] } {
  const g = byId(list, id);
  if (!g) return { list, moved: [] };
  const moved = list.filter((f) => f.parentId === id).map((f) => f.id);
  return { list: list.filter((f) => f.id !== id).map((f) => (f.parentId === id ? { ...f, parentId: g.parentId } : f)), moved };
}

/** Move a node one step up or down among its siblings (same parent). No change at the ends. */
export function moveAmongSiblings<T extends GroupNode>(list: T[], id: string, dir: -1 | 1): T[] {
  const me = byId(list, id);
  if (!me) return list;
  const sibs = list.filter((f) => f.parentId === me.parentId);
  const i = sibs.findIndex((f) => f.id === id);
  const j = i + dir;
  if (j < 0 || j >= sibs.length) return list;
  const other = sibs[j];
  const a = list.indexOf(me);
  const b = list.indexOf(other);
  const out = [...list];
  out[a] = other;
  out[b] = me;
  return out;
}

/** Flat display rows for a sidebar: depth-first, hidden children of collapsed folders left out. */
export function sidebarRows<T extends GroupNode>(list: T[], collapsed: Set<string> = new Set()): Array<{ node: T; depth: number; hasChildren: boolean }> {
  const rows: Array<{ node: T; depth: number; hasChildren: boolean }> = [];
  const seen = new Set<string>();
  const walk = (parent: string | null, depth: number) => {
    for (const f of list) {
      if (f.parentId !== parent || seen.has(f.id)) continue;
      seen.add(f.id);
      const has = list.some((x) => x.parentId === f.id && x.id !== f.id);
      rows.push({ node: f, depth, hasChildren: has });
      if (has && !collapsed.has(f.id)) walk(f.id, depth + 1);
    }
  };
  walk(null, 0);
  return rows;
}
