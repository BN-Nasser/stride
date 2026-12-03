/**
 * Tag actions for drag and drop and the tag list: drop tasks onto a tag, rename a tag across tasks (children follow),
 * count tasks per tag including nested children, and extra sort modes. Pure; builds on the nested "a/b" tag names.
 */
import { normalizeTagName, isValidTagName, tagAncestors, isDescendant } from "./tags";

export interface TagTask { id: string; tags: string[]; modifiedAt?: number }

/** Give tasks a tag (and its parent chain, like typing #a/b). Returns new tasks and the ids that changed. Done tasks are tagged too. */
export function dropOnTag<T extends TagTask>(tasks: T[], ids: string[], tag: string, now: number): { tasks: T[]; changed: string[] } {
  const name = normalizeTagName(tag || "");
  if (!isValidTagName(name)) return { tasks, changed: [] };
  const want = new Set(ids);
  const add = [...tagAncestors(name), name];
  const changed: string[] = [];
  const out = tasks.map((t) => {
    if (!want.has(t.id)) return t;
    const have = new Set(t.tags || []);
    const missing = add.filter((x) => !have.has(x));
    if (!missing.length) return t;
    changed.push(t.id);
    return { ...t, tags: [...(t.tags || []), ...missing], modifiedAt: now };
  });
  return { tasks: out, changed };
}

/** Take a tag off tasks (only that tag, parents stay). */
export function removeTagFrom<T extends TagTask>(tasks: T[], ids: string[], tag: string, now: number): { tasks: T[]; changed: string[] } {
  const name = normalizeTagName(tag || "");
  const want = new Set(ids);
  const changed: string[] = [];
  const out = tasks.map((t) => {
    if (!want.has(t.id) || !(t.tags || []).includes(name)) return t;
    changed.push(t.id);
    return { ...t, tags: t.tags.filter((x) => x !== name), modifiedAt: now };
  });
  return { tasks: out, changed };
}

/** Rename a tag and everything under it on every task ("a" -> "b" turns "a/x" into "b/x"). Refuses invalid names, the same name, and moving into itself. */
export function renameTagOnTasks<T extends TagTask>(tasks: T[], from: string, to: string, now: number): { tasks: T[]; changed: string[]; ok: boolean } {
  const a = normalizeTagName(from || "");
  const b = normalizeTagName(to || "");
  if (!a || !isValidTagName(b) || a === b || isDescendant(b, a)) return { tasks, changed: [], ok: false };
  const changed: string[] = [];
  const out = tasks.map((t) => {
    if (!(t.tags || []).some((x) => isDescendant(x, a))) return t;
    const next: string[] = [];
    for (const x of t.tags) {
      const y = isDescendant(x, a) ? b + x.slice(a.length) : x;
      if (!next.includes(y)) next.push(y);
    }
    for (const anc of tagAncestors(b)) if (!next.includes(anc)) next.push(anc);
    changed.push(t.id);
    return { ...t, tags: next, modifiedAt: now };
  });
  return { tasks: out, changed, ok: true };
}

/** Open task counts per tag. A task counts once for a tag and for each ancestor it also carries. */
export function tagCounts(tasks: Array<TagTask & { done?: boolean }>, includeDone = false): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of tasks || []) {
    if (t.done && !includeDone) continue;
    for (const x of new Set(t.tags || [])) out[x] = (out[x] || 0) + 1;
  }
  return out;
}

export type TagSortMode = "name" | "count" | "recent";
/** Sort tag names: name (A-Z, parents before children), count (most tasks first), recent (most recently touched task first). Ties fall back to name. */
export function sortTagNames(names: string[], mode: TagSortMode, tasks: Array<TagTask & { done?: boolean }> = []): string[] {
  const byName = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const uniq = [...new Set(names || [])];
  if (mode === "count") {
    const c = tagCounts(tasks);
    return uniq.sort((a, b) => (c[b] || 0) - (c[a] || 0) || byName(a, b));
  }
  if (mode === "recent") {
    const last: Record<string, number> = {};
    for (const t of tasks || []) for (const x of t.tags || []) last[x] = Math.max(last[x] || 0, t.modifiedAt || 0);
    return uniq.sort((a, b) => (last[b] || 0) - (last[a] || 0) || byName(a, b));
  }
  return uniq.sort(byName);
}
