/** V05: calendar color by list, then tag, then priority (first match wins), with the calendar list filter. Pure. */

export interface ColorRule { kind: 'list' | 'tag' | 'priority'; key: string; color: string }
export interface ColoredTask { listId?: string | null; tags?: string[]; priority?: string | null }

export function colorForTask(t: ColoredTask, rules: ColorRule[], fallback: string): string {
  for (const r of rules) {
    if (r.kind === 'list' && t.listId === r.key) return r.color;
    if (r.kind === 'tag' && (t.tags ?? []).includes(r.key)) return r.color;
    if (r.kind === 'priority' && (t.priority ?? 'none') === r.key) return r.color;
  }
  return fallback;
}
export function normalizeColorRules(v: unknown): ColorRule[] {
  if (!Array.isArray(v)) return [];
  return v.filter((r) => r && typeof r === 'object' && ['list', 'tag', 'priority'].includes((r as ColorRule).kind) && typeof (r as ColorRule).key === 'string' && typeof (r as ColorRule).color === 'string' && /^#[0-9a-fA-F]{6}$/.test((r as ColorRule).color)) as ColorRule[];
}
/** Calendar list filter: hidden lists remove their tasks; empty filter shows all. */
export function filterByLists<T extends { listId?: string | null }>(tasks: T[], visible: string[] | null): T[] {
  if (!visible) return tasks;
  const s = new Set(visible);
  return tasks.filter((t) => (t.listId ? s.has(t.listId) : visible.length === 0));
}
