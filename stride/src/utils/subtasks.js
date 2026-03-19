function normalizeSubtasks(items = []) {
  return (items || []).map((item) => {
    if (typeof item === "string") {
      return { title: item, children: [] };
    }
    const title = typeof item?.title === "string" ? item.title : "Untitled";
    const children = normalizeSubtasks(item?.children || []);
    return { title, children };
  });
}

// Flatten nested subtask tree to an ordered leaf list for auto-progress.
function flattenSubtasks(items = [], depth = 0, out = []) {
  const normalized = normalizeSubtasks(items);
  normalized.forEach((node) => {
    if (!node.children.length) {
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
function toggleSubDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, done: !s.done };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

function removeSubDeep(subs, subId) {
  return (subs || []).filter(s => s.id !== subId).map(s => {
    if (s.subtasks && s.subtasks.length) return { ...s, subtasks: removeSubDeep(s.subtasks, subId) };
    return s;
  });
}

function addSubDeep(subs, parentId, newSub) {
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

function countSubDeep(subs) {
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

function toggleCollapseDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, collapsed: !s.collapsed };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleCollapseDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

function findNextUndoneDeep(subs) {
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

function completeSubDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, done: true };
    if (s.subtasks && s.subtasks.length) {
      const next = completeSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

function flatSubsDeep(subs, depth = 0) {
  const out = [];
  (subs || []).forEach(s => {
    out.push({ ...s, _depth: depth });
    if (s.subtasks && s.subtasks.length) out.push(...flatSubsDeep(s.subtasks, depth + 1));
  });
  return out;
}

function patchSubDeep(subs, subId, patch) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, ...patch };
    if (s.subtasks && s.subtasks.length) {
      const next = patchSubDeep(s.subtasks, subId, patch);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}

function findSubDeep(subs, subId) {
  for (const s of (subs || [])) {
    if (s.id === subId) return s;
    if (s.subtasks && s.subtasks.length) {
      const found = findSubDeep(s.subtasks, subId);
      if (found) return found;
    }
  }
  return null;
}

export {
  normalizeSubtasks,
  flattenSubtasks,
  toggleSubDeep,
  removeSubDeep,
  addSubDeep,
  countSubDeep,
  toggleCollapseDeep,
  findNextUndoneDeep,
  completeSubDeep,
  flatSubsDeep,
  patchSubDeep,
  findSubDeep,
};
