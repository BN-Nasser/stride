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
