/** Z32: insert a task summary into a note (time range, filters, sort, items). Pure rendering to note lines. */

import type { FilterGroup, FilterTask } from './filters';
import { evaluateFilter } from './filters';
import { sortTasks, type SortKey, type GroupSortTask } from './taskGroupSort';

export interface SummaryTask extends FilterTask, GroupSortTask { id: string; title: string }
export interface SummaryOptions { from?: string; to?: string; filter?: FilterGroup; sort?: SortKey; maxItems?: number; lang?: 'ar' | 'en' }

export function buildTaskSummary(tasks: SummaryTask[], o: SummaryOptions, today: string): string[] {
  let list = tasks.filter((t) => {
    if (o.from && (t.dueDate ?? '9999') < o.from) return false;
    if (o.to && (t.dueDate ?? '0000') > o.to) return false;
    return o.filter ? evaluateFilter(o.filter, t, today) : true;
  });
  list = sortTasks(list, o.sort ?? 'dueDate');
  if (o.maxItems && o.maxItems > 0) list = list.slice(0, o.maxItems);
  const ar = o.lang === 'ar';
  if (!list.length) return [ar ? 'لا مهام في هذا النطاق' : 'No tasks in this range'];
  return list.map((t) => {
    const done = t.status === 'done';
    const box = done ? '[x]' : '[ ]';
    const date = t.dueDate ? ` (${t.dueDate})` : '';
    return `- ${box} ${t.title}${date}`;
  });
}
