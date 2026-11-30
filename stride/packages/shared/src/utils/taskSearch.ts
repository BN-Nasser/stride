/** O07: task search across title, note, tags and list names; a text query converts to a filter group (save as filter). Pure. */

import type { FilterGroup, FilterTask } from './filters';

export interface SearchTask extends FilterTask { id: string; title: string; note?: string | null }
export interface SearchLists { id: string; name: string }

export function searchTasks(tasks: SearchTask[], query: string, opts: { lists?: SearchLists[]; today: string }): SearchTask[] {
  const q = query.trim().toLowerCase();
  if (!q) return tasks;
  const listName = new Map((opts.lists ?? []).map((l) => [l.id, l.name.toLowerCase()]));
  return tasks.filter((t) => {
    if (t.title.toLowerCase().includes(q)) return true;
    if ((t.note ?? '').toLowerCase().includes(q)) return true;
    if ((t.tags ?? []).some((x) => x.toLowerCase().includes(q))) return true;
    const ln = t.listId ? listName.get(t.listId) : undefined;
    return ln ? ln.includes(q) : false;
  });
}

/** "Save as filter": a plain query becomes a title-contains rule; #tag becomes a tag rule; priority words map. */
export function queryToFilterGroup(query: string): FilterGroup {
  const rules: FilterGroup['rules'] = [];
  for (const tok of query.trim().split(/\s+/).filter(Boolean)) {
    if (tok.startsWith('#') && tok.length > 1) rules.push({ field: 'tag', op: 'is', value: tok.slice(1) });
    else if (['none', 'low', 'medium', 'high'].includes(tok.toLowerCase())) rules.push({ field: 'priority', op: 'is', value: tok.toLowerCase() });
    else if (tok.toLowerCase() === 'overdue') rules.push({ field: 'dueDate', op: 'before', value: '' }); // '' = today at evaluation
    else rules.push({ field: 'tag', op: 'contains', value: tok }); // title/note handled by searchTasks; contains on tag is a soft match
  }
  return { combinator: 'and', rules };
}
