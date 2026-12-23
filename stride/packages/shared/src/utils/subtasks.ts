import type { SubtaskNode } from "../types";

export function normalizeSubtasks(items: unknown[] = []): SubtaskNode[] {
  if (!Array.isArray(items)) return [];
  return items.map((item: unknown) => {
    if (typeof item === "string") {
      return {
        id: `sub_${Math.random().toString(36).slice(2, 9)}`,
        title: item,
        done: false,
        subtasks: [],
      };
    }
    const o = item as Record<string, unknown>;
    const id = typeof o.id === "string" ? o.id : `sub_${Math.random().toString(36).slice(2, 9)}`;
    const title = typeof o.title === "string" ? o.title : "Untitled";
    const done = Boolean(o.done);
    const rawChild = o.subtasks ?? o.children ?? o.subs;
    const subtasks = normalizeSubtasks(Array.isArray(rawChild) ? rawChild : []);
    return { id, title, done, subtasks };
  });
}

export function flattenSubtasks(
  items: SubtaskNode[] = [],
  depth = 0,
  out: Array<SubtaskNode & { depth: number }> = []
): Array<SubtaskNode & { depth: number }> {
  if (!Array.isArray(items)) return out;
  const normalized = normalizeSubtasks(items);
  normalized.forEach((node) => {
    if (!node.subtasks || !node.subtasks.length) {
      out.push({ ...node, depth });
      return;
    }
    flattenSubtasks(node.subtasks, depth + 1, out);
  });
  return out;
}

export function toggleSubDeep(subs: SubtaskNode[], subId: string): SubtaskNode[] {
  return (subs || []).map((s) => {
    if (s.id === subId) return { ...s, done: !s.done };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function removeSubDeep(subs: SubtaskNode[], subId: string): SubtaskNode[] {
  return (subs || [])
    .filter((s) => s.id !== subId)
    .map((s) => {
      if (s.subtasks && s.subtasks.length)
        return { ...s, subtasks: removeSubDeep(s.subtasks, subId) };
      return s;
    });
}

export function addSubDeep(subs: SubtaskNode[], parentId: string | null, newSub: SubtaskNode): SubtaskNode[] {
  if (!parentId) return [...(subs || []), newSub];
  return (subs || []).map((s) => {
    if (s.id === parentId) return { ...s, subtasks: [...(s.subtasks || []), newSub] };
    if (s.subtasks && s.subtasks.length) {
      const next = addSubDeep(s.subtasks, parentId, newSub);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function countSubDeep(subs: SubtaskNode[]): { done: number; total: number } {
  let done = 0;
  let total = 0;
  (subs || []).forEach((s) => {
    total++;
    if (s.done) done++;
    if (s.subtasks && s.subtasks.length) {
      const c = countSubDeep(s.subtasks);
      done += c.done;
      total += c.total;
    }
  });
  return { done, total };
}

export function toggleCollapseDeep(subs: SubtaskNode[], subId: string): SubtaskNode[] {
  return (subs || []).map((s) => {
    if (s.id === subId) return { ...s, collapsed: !s.collapsed };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleCollapseDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function findNextUndoneDeep(subs: SubtaskNode[]): SubtaskNode | null {
  for (const s of subs || []) {
    if (!s.done) {
      if (s.subtasks && s.subtasks.length) {
        const child = findNextUndoneDeep(s.subtasks);
        if (child) return child;
      }
      return s;
    }
  }
  return null;
}

export function completeSubDeep(subs: SubtaskNode[], subId: string): SubtaskNode[] {
  return (subs || []).map((s) => {
    if (s.id === subId) return { ...s, done: true };
    if (s.subtasks && s.subtasks.length) {
      const next = completeSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function flatSubsDeep(subs: SubtaskNode[], depth = 0): Array<SubtaskNode & { _depth: number }> {
  const out: Array<SubtaskNode & { _depth: number }> = [];
  (subs || []).forEach((s) => {
    out.push({ ...s, _depth: depth });
    if (s.subtasks && s.subtasks.length) out.push(...flatSubsDeep(s.subtasks, depth + 1));
  });
  return out;
}

export function patchSubDeep(subs: SubtaskNode[], subId: string, patch: Partial<SubtaskNode>): SubtaskNode[] {
  return (subs || []).map((s) => {
    if (s.id === subId) return { ...s, ...patch };
    if (s.subtasks && s.subtasks.length) {
      const next = patchSubDeep(s.subtasks, subId, patch);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function findSubDeep(subs: SubtaskNode[], subId: string): SubtaskNode | null {
  for (const s of subs || []) {
    if (s.id === subId) return s;
    if (s.subtasks && s.subtasks.length) {
      const found = findSubDeep(s.subtasks, subId);
      if (found) return found;
    }
  }
  return null;
}

export function calculateProgressDeep(subs: SubtaskNode[]): { done: number; total: number; pct: number } {
  if (!subs || subs.length === 0) return { done: 0, total: 0, pct: 0 };

  let doneCount = 0;
  let totalCount = 0;

  const visit = (list: SubtaskNode[]) => {
    list.forEach((item) => {
      if (!item.subtasks || item.subtasks.length === 0) {
        totalCount++;
        if (item.done) doneCount++;
      } else {
        visit(item.subtasks);
      }
    });
  };

  visit(subs);
  const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);
  return { done: doneCount, total: totalCount, pct };
}

export function subtaskProgress(subs: SubtaskNode[]): { done: number; total: number; pct: number } {
  if (!subs || subs.length === 0) return { done: 0, total: 0, pct: 0 };

  let doneCount = 0;
  let totalCount = 0;

  const visit = (list: SubtaskNode[]) => {
    list.forEach((item) => {
      totalCount++;
      if (item.done) doneCount++;
      if (item.subtasks && item.subtasks.length) visit(item.subtasks);
    });
  };

  visit(subs);
  const pct = totalCount === 0 ? 0 : Math.round((doneCount / totalCount) * 100);
  return { done: doneCount, total: totalCount, pct };
}

/**
 * Move a subtask one step up (dir -1) or down (dir 1) among its siblings.
 * With sameDone, it swaps with the nearest sibling in that direction that has
 * the same done state, so the move is visible in lists that show open items first.
 * Returns the same array when nothing can move.
 */
export function moveSubDeep(subs: SubtaskNode[], subId: string, dir: -1 | 1, sameDone = false): SubtaskNode[] {
  const list = subs || [];
  const idx = list.findIndex((s) => s.id === subId);
  if (idx >= 0) {
    let j = idx + dir;
    if (sameDone) {
      while (j >= 0 && j < list.length && Boolean(list[j].done) !== Boolean(list[idx].done)) j += dir;
    }
    if (j < 0 || j >= list.length) return subs;
    const next = list.slice();
    const tmp = next[idx];
    next[idx] = next[j];
    next[j] = tmp;
    return next;
  }
  let changed = false;
  const out = list.map((s) => {
    if (s.subtasks && s.subtasks.length) {
      const next = moveSubDeep(s.subtasks, subId, dir, sameDone);
      if (next !== s.subtasks) {
        changed = true;
        return { ...s, subtasks: next };
      }
    }
    return s;
  });
  return changed ? out : subs;
}

/** Outline text for a subtask tree: two spaces per level, "- [ ]" or "- [x]" markers. */
export function subtasksToText(subs: SubtaskNode[], depth = 0): string {
  const lines: string[] = [];
  (subs || []).forEach((s) => {
    lines.push(`${"  ".repeat(depth)}- [${s.done ? "x" : " "}] ${s.title || ""}`);
    if (s.subtasks && s.subtasks.length) lines.push(subtasksToText(s.subtasks, depth + 1));
  });
  return lines.join("\n");
}

/**
 * Parse outline text back into a subtask tree. Accepts "- [ ] title", "- [x] title",
 * "- title" or a bare title. Indent (2 spaces or a tab per level) sets nesting; a line
 * can nest at most one level below the line above it. Existing nodes keep their id,
 * note and other fields when a title matches, so editing text does not drop data.
 */
export function textToSubtasks(text: string, prev: SubtaskNode[] = [], makeId?: () => string): SubtaskNode[] {
  const pool: SubtaskNode[] = [];
  const collect = (list: SubtaskNode[]) =>
    (list || []).forEach((s) => {
      pool.push(s);
      if (s.subtasks && s.subtasks.length) collect(s.subtasks);
    });
  collect(prev);
  const used = new Set<string>();
  let counter = 0;
  const newId = makeId || (() => `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${counter++}`);

  const root: SubtaskNode[] = [];
  const stack: Array<{ depth: number; list: SubtaskNode[] }> = [{ depth: -1, list: root }];
  String(text || "")
    .split(/\r?\n/)
    .forEach((raw) => {
      if (!raw.trim()) return;
      const lead = (raw.match(/^[ \t]*/) as RegExpMatchArray)[0];
      let level = Math.floor(lead.replace(/\t/g, "  ").length / 2);
      let body = raw.slice(lead.length);
      let marker: boolean | null = null;
      const m = body.match(/^(?:[-*]\s+)?\[( |x|X)\]\s*(.*)$/);
      if (m) {
        marker = m[1] !== " ";
        body = m[2];
      } else {
        body = body.replace(/^[-*]\s+/, "");
      }
      const title = body.trim();
      if (!title) return;
      const maxLevel = stack.length - 1;
      if (level > maxLevel) level = maxLevel;
      while (stack.length - 1 > level) stack.pop();
      const old = pool.find((p) => !used.has(p.id) && p.title === title);
      if (old) used.add(old.id);
      const node: SubtaskNode = {
        ...(old || {}),
        id: old ? old.id : newId(),
        title,
        done: marker === null ? (old ? Boolean(old.done) : false) : marker,
        subtasks: [],
      };
      stack[stack.length - 1].list.push(node);
      stack.push({ depth: level, list: node.subtasks });
    });
  return root;
}

/** Deepest level the app draws: level 1 is a direct subtask of the task. */
export const SUBTASK_MAX_DEPTH = 5;

function subHeight(node: SubtaskNode): number {
  const kids = node.subtasks || [];
  return 1 + kids.reduce((max, kid) => Math.max(max, subHeight(kid)), 0);
}

function subDepthOf(subs: SubtaskNode[], id: string, level = 1): number | null {
  for (const s of subs || []) {
    if (s.id === id) return level;
    const found = subDepthOf(s.subtasks || [], id, level + 1);
    if (found !== null) return found;
  }
  return null;
}

function subHasInside(node: SubtaskNode | null, id: string): boolean {
  if (!node) return false;
  for (const kid of node.subtasks || []) {
    if (kid.id === id || subHasInside(kid, id)) return true;
  }
  return false;
}

/**
 * Drop a subtask onto another: it becomes the last child of parentId, or returns to the top
 * level when parentId is null, and everything under it comes along. The array comes back
 * unchanged when the drop is refused - onto itself, inside its own subtree, or past the
 * level cap - so a caller can rely on identity to know nothing moved.
 */
export function reparentSubDeep(subs: SubtaskNode[], subId: string, parentId: string | null, maxDepth = SUBTASK_MAX_DEPTH): SubtaskNode[] {
  const list = subs || [];
  if (!subId || subId === parentId) return subs;
  const node = findSubDeep(list, subId);
  if (!node) return subs;
  if (parentId) {
    if (!findSubDeep(list, parentId)) return subs;
    if (subHasInside(node, parentId)) return subs;
    const parentDepth = subDepthOf(list, parentId) ?? 1;
    if (parentDepth + subHeight(node) > Math.max(1, maxDepth)) return subs;
  }
  const without = removeSubDeep(list, subId);
  return addSubDeep(without, parentId, node);
}
