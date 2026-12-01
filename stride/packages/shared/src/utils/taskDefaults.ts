/** T03: task defaults (date, list, priority, reminder), app-wide plus per-list override. Pure. */

export interface TaskDefaults { date: 'none' | 'today' | 'tomorrow'; listId: string | null; priority: 'none' | 'low' | 'medium' | 'high'; reminderMinutes: number | null }
export const DEFAULT_TASK_DEFAULTS: TaskDefaults = { date: 'none', listId: null, priority: 'none', reminderMinutes: null };

export function normalizeTaskDefaults(v: unknown): TaskDefaults {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return {
    date: o.date === 'today' || o.date === 'tomorrow' ? o.date : 'none',
    listId: typeof o.listId === 'string' && o.listId ? o.listId : null,
    priority: o.priority === 'low' || o.priority === 'medium' || o.priority === 'high' ? o.priority : 'none',
    reminderMinutes: typeof o.reminderMinutes === 'number' && Number.isFinite(o.reminderMinutes) && o.reminderMinutes >= 0 ? Math.round(o.reminderMinutes) : null,
  };
}

/** Resolve effective defaults: per-list override wins over the app-wide defaults. */
export function resolveTaskDefaults(app: TaskDefaults, perList: Record<string, TaskDefaults> | null | undefined, listId: string | null): TaskDefaults {
  const base = normalizeTaskDefaults(app);
  const o = listId && perList ? perList[listId] : undefined;
  if (!o) return base;
  const over = normalizeTaskDefaults(o);
  return {
    date: over.date !== 'none' ? over.date : base.date,
    listId: over.listId ?? base.listId,
    priority: over.priority !== 'none' ? over.priority : base.priority,
    reminderMinutes: over.reminderMinutes ?? base.reminderMinutes,
  };
}

const DAY = 86400000;
export interface TaskDraft { dueDate?: string | null; dueTime?: string | null; listId?: string | null; priority?: string | null; reminders?: number[] }
/** Apply defaults to a new-task draft; explicit draft values always win. `today` is YYYY-MM-DD. */
export function applyTaskDefaults(draft: TaskDraft, defaults: TaskDefaults, today: string): Required<Pick<TaskDraft, 'listId' | 'priority'>> & TaskDraft {
  const d = normalizeTaskDefaults(defaults);
  const out: TaskDraft = { ...draft };
  if (!out.listId && d.listId) out.listId = d.listId;
  if (!out.priority && d.priority !== 'none') out.priority = d.priority;
  if (!out.dueDate && d.date !== 'none') {
    const t = new Date(today + 'T00:00:00');
    if (d.date === 'tomorrow') t.setTime(t.getTime() + DAY);
    out.dueDate = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  }
  if (!out.reminders && d.reminderMinutes != null && out.dueDate) out.reminders = [d.reminderMinutes];
  return out as Required<Pick<TaskDraft, 'listId' | 'priority'>> & TaskDraft;
}
