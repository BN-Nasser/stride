/** O06: filters (AND/OR builder). Pure evaluation; saved-filter persistence is a storage decision on the line. */

export type FilterOp = 'is' | 'isNot' | 'contains' | 'before' | 'onOrBefore' | 'after' | 'onOrAfter' | 'any';
export interface FilterRule { field: 'listId' | 'tag' | 'priority' | 'dueDate' | 'status' | 'hasReminder' | 'hasSubtasks'; op: FilterOp; value?: string }
export interface FilterGroup { combinator: 'and' | 'or'; rules: FilterRule[] }
export interface FilterTask { listId?: string | null; tags?: string[]; priority?: string | null; dueDate?: string | null; status?: string | null; reminders?: unknown[]; subtasks?: unknown[] }

const PRIORITY_RANK: Record<string, number> = { none: 0, low: 1, medium: 2, high: 3 };

function matchRule(r: FilterRule, t: FilterTask, today: string): boolean {
  const v = r.value ?? '';
  switch (r.field) {
    case 'listId': return r.op === 'isNot' ? t.listId !== v : r.op === 'any' ? t.listId != null : t.listId === v;
    case 'tag': { const has = (t.tags ?? []).includes(v); return r.op === 'isNot' ? !has : r.op === 'any' ? (t.tags ?? []).length > 0 : has; }
    case 'priority': {
      const p = t.priority ?? 'none';
      if (r.op === 'any') return p !== 'none';
      if (r.op === 'isNot') return p !== v;
      return p === v;
    }
    case 'dueDate': {
      const d = t.dueDate ?? null;
      if (r.op === 'any') return d != null;
      if (d == null) return false;
      if (r.op === 'before') return d < v;
      if (r.op === 'after') return d > v;
      if (r.op === 'onOrBefore') return d <= v;
      if (r.op === 'onOrAfter') return d >= v;
      return d === (v || today);
    }
    case 'status': { const s = t.status ?? 'open'; return r.op === 'isNot' ? s !== v : s === v; }
    case 'hasReminder': return (t.reminders ?? []).length > 0 === (r.op !== 'isNot');
    case 'hasSubtasks': return (t.subtasks ?? []).length > 0 === (r.op !== 'isNot');
    default: return false;
  }
}

export function evaluateFilter(g: FilterGroup, t: FilterTask, today: string): boolean {
  if (!g.rules.length) return true;
  return g.combinator === 'and' ? g.rules.every((r) => matchRule(r, t, today)) : g.rules.some((r) => matchRule(r, t, today));
}

export function normalizeFilterGroup(v: unknown): FilterGroup {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const fields: FilterRule['field'][] = ['listId', 'tag', 'priority', 'dueDate', 'status', 'hasReminder', 'hasSubtasks'];
  const ops: FilterOp[] = ['is', 'isNot', 'contains', 'before', 'onOrBefore', 'after', 'onOrAfter', 'any'];
  const rules = Array.isArray(o.rules)
    ? o.rules.filter((r) => r && typeof r === 'object' && fields.includes((r as FilterRule).field) && ops.includes((r as FilterRule).op))
        .map((r) => ({ field: (r as FilterRule).field, op: (r as FilterRule).op, value: typeof (r as FilterRule).value === 'string' ? (r as FilterRule).value : undefined }))
    : [];
  return { combinator: o.combinator === 'or' ? 'or' : 'and', rules };
}

export const priorityRank = (p: string | null | undefined): number => PRIORITY_RANK[p ?? 'none'] ?? 0;
