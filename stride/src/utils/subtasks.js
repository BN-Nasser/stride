export function normalizeSubtasks(items = []) {
  if (!Array.isArray(items)) return [];
  return items.map((item) => {
    if (typeof item === "string") {
      return { id: `sub_${Math.random().toString(36).slice(2, 9)}`, title: item, done: false, subtasks: [] };
    }
    const id = item?.id || `sub_${Math.random().toString(36).slice(2, 9)}`;
    const title = typeof item?.title === "string" ? item.title : "Untitled";
    const done = !!item?.done;
    const subtasks = normalizeSubtasks(item?.subtasks || item?.children || item?.subs || []);
    return { id, title, done, subtasks };
  });
}

// Flatten nested subtask tree to an ordered leaf list for auto-progress.
export function flattenSubtasks(items = [], depth = 0, out = []) {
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

// ═══════════════════════════════════════════════════════════════
// RECURSIVE SUBTASK HELPERS
// ═══════════════════════════════════════════════════════════════
export function toggleSubDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, done: !s.done };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function removeSubDeep(subs, subId) {
  return (subs || []).filter(s => s.id !== subId).map(s => {
    if (s.subtasks && s.subtasks.length) return { ...s, subtasks: removeSubDeep(s.subtasks, subId) };
    return s;
  });
}

export function addSubDeep(subs, parentId, newSub) {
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

export function countSubDeep(subs) {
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

export function toggleCollapseDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, collapsed: !s.collapsed };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleCollapseDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function findNextUndoneDeep(subs) {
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

export function completeSubDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, done: true };
    if (s.subtasks && s.subtasks.length) {
      const next = completeSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function flatSubsDeep(subs, depth = 0) {
  const out = [];
  (subs || []).forEach(s => {
    out.push({ ...s, _depth: depth });
    if (s.subtasks && s.subtasks.length) out.push(...flatSubsDeep(s.subtasks, depth + 1));
  });
  return out;
}

export function patchSubDeep(subs, subId, patch) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, ...patch };
    if (s.subtasks && s.subtasks.length) {
      const next = patchSubDeep(s.subtasks, subId, patch);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

export function findSubDeep(subs, subId) {
  for (const s of (subs || [])) {
    if (s.id === subId) return s;
    if (s.subtasks && s.subtasks.length) {
      const found = findSubDeep(s.subtasks, subId);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Calculates percentage completion for a node based on its subtasks.
 * If no subtasks, returns 100 if done, 0 if not.
 */
export function calculateProgressDeep(subs) {
  if (!subs || subs.length === 0) return { done: 0, total: 0, pct: 0 };
  
  let doneCount = 0;
  let totalCount = 0;

  const visit = (list) => {
    list.forEach(item => {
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

