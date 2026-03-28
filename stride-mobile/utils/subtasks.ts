export function normalizeSubtasks(items: any[] = []): any[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    if (typeof item === "string") {
      return { title: item, children: [] };
    }
    const title = typeof item?.title === "string" ? item.title : "Untitled";
    const children = normalizeSubtasks(item?.children || []);
    return { title, children };
  });
}

// Flatten nested subtask tree to an ordered leaf list for auto-progress.
export function flattenSubtasks(items: any[] = [], depth: number = 0, out: any[] = []): any[] {
  if (!Array.isArray(items)) return out;
  const normalized = normalizeSubtasks(items);
  normalized.forEach((node) => {
    if (!node.children || !node.children.length) {
      out.push({ title: node.title, depth });
      return;
    }
    flattenSubtasks(node.children, depth + 1, out);
  });
  return out;
}

// ═══════════════════════════════════════════════════════════════
// RECURSIVE SUBTASK HELPERS
// ═══════════════════════════════════════════════════════════════
export function toggleSubDeep(subs: any[], subId: string): any[] {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, done: !s.done };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function removeSubDeep(subs: any[], subId: string): any[] {
  return (subs || []).filter(s => s.id !== subId).map(s => {
    if (s.subtasks && s.subtasks.length) return { ...s, subtasks: removeSubDeep(s.subtasks, subId) };
    return s;
  });
}

export function addSubDeep(subs: any[], parentId: string | null, newSub: any): any[] {
  if (!parentId) return [...(subs || []), newSub];
  return (subs || []).map(s => {
    if (s.id === parentId) return { ...s, subtasks: [...(s.subtasks || []), newSub] };
    if (s.subtasks && s.subtasks.length) {
      const next = addSubDeep(s.subtasks, parentId, newSub);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function countSubDeep(subs: any[]): { done: number, total: number } {
  let done = 0, total = 0;
  (subs || []).forEach(s => {
    total++; if (s.done) done++;
    if (s.subtasks && s.subtasks.length) {
      const c = countSubDeep(s.subtasks);
      done += c.done; total += c.total;
    }
  });
  return { done, total };
}

export function toggleCollapseDeep(subs: any[], subId: string): any[] {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, collapsed: !s.collapsed };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleCollapseDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function findNextUndoneDeep(subs: any[]): any | null {
  for (const s of (subs || [])) {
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

export function completeSubDeep(subs: any[], subId: string): any[] {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, done: true };
    if (s.subtasks && s.subtasks.length) {
      const next = completeSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function flatSubsDeep(subs: any[], depth: number = 0): any[] {
  const out: any[] = [];
  (subs || []).forEach(s => {
    out.push({ ...s, _depth: depth });
    if (s.subtasks && s.subtasks.length) out.push(...flatSubsDeep(s.subtasks, depth + 1));
  });
  return out;
}

export function patchSubDeep(subs: any[], subId: string, patch: any): any[] {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, ...patch };
    if (s.subtasks && s.subtasks.length) {
      const next = patchSubDeep(s.subtasks, subId, patch);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function findSubDeep(subs: any[], subId: string): any | null {
  for (const s of (subs || [])) {
    if (s.id === subId) return s;
    if (s.subtasks && s.subtasks.length) {
      const found = findSubDeep(s.subtasks, subId);
      if (found) return found;
    }
  }
  return null;
}
