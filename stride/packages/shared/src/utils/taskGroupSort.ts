/** Z25: group and sort extras (group by assignee or created time; sort by created and modified time). Pure. */

export type GroupKey = 'list' | 'tag' | 'priority' | 'dueDate' | 'assignee' | 'created' | 'none';
export type SortKey = 'order' | 'dueDate' | 'priority' | 'title' | 'created' | 'modified';
export interface GroupSortTask { id: string; title: string; listId?: string | null; tags?: string[]; priority?: string | null; dueDate?: string | null; assigneeId?: string | null; createdAt?: number | null; modifiedAt?: number | null; order?: number | null }

const PRIORITY_RANK: Record<string, number> = { high: 0, medium: 1, low: 2, none: 3 };

export function groupKeyOf(t: GroupSortTask, key: GroupKey): string {
  switch (key) {
    case 'list': return t.listId ?? '(none)';
    case 'tag': return t.tags?.[0] ?? '(none)';
    case 'priority': return t.priority ?? 'none';
    case 'dueDate': return t.dueDate ?? '(none)';
    case 'assignee': return t.assigneeId ?? '(none)';
    case 'created': { const d = t.createdAt ? new Date(t.createdAt) : null; return d ? d.toISOString().slice(0, 10) : '(none)'; }
    case 'none': return '(all)';
  }
}

export function groupTasks(tasks: GroupSortTask[], key: GroupKey): { key: string; tasks: GroupSortTask[] }[] {
  const m = new Map<string, GroupSortTask[]>();
  for (const t of tasks) { const k = groupKeyOf(t, key); (m.get(k) ?? m.set(k, []).get(k)!).push(t); }
  return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, ts]) => ({ key: k, tasks: ts }));
}

export function sortTasks(tasks: GroupSortTask[], key: SortKey): GroupSortTask[] {
  const t = [...tasks];
  switch (key) {
    case 'order': return t.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    case 'dueDate': return t.sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'));
    case 'priority': return t.sort((a, b) => (PRIORITY_RANK[a.priority ?? 'none'] ?? 3) - (PRIORITY_RANK[b.priority ?? 'none'] ?? 3));
    case 'title': return t.sort((a, b) => a.title.localeCompare(b.title));
    case 'created': return t.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    case 'modified': return t.sort((a, b) => (b.modifiedAt ?? 0) - (a.modifiedAt ?? 0));
  }
}
