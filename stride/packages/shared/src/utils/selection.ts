/** Multi-select state (WP-V2). Pure, immutable. */
export interface SelectionState { active: boolean; ids: string[] }
export const EMPTY_SELECTION: SelectionState = { active: false, ids: [] };
export const startSelection = (id: string): SelectionState => ({ active: true, ids: [id] });
export function toggleSelection(s: SelectionState, id: string): SelectionState {
  const has = s.ids.includes(id); const ids = has ? s.ids.filter((x) => x !== id) : [...s.ids, id];
  return ids.length ? { active: true, ids } : EMPTY_SELECTION; // leaving selection when the last item is deselected
}
export const selectAll = (all: string[]): SelectionState => (all.length ? { active: true, ids: [...new Set(all)] } : EMPTY_SELECTION);
/** Range select (shift-style) between the anchor and target inside the visible order. */
export function selectRange(s: SelectionState, order: string[], target: string): SelectionState {
  const a = order.indexOf(s.ids[s.ids.length - 1]); const b = order.indexOf(target);
  if (a < 0 || b < 0) return toggleSelection(s, target);
  const [lo, hi] = a < b ? [a, b] : [b, a];
  return { active: true, ids: [...new Set([...s.ids, ...order.slice(lo, hi + 1)])] };
}
/** Drop ids that no longer exist (deleted or synced away) so bulk actions never touch missing items. */
export function pruneSelection(s: SelectionState, existing: string[]): SelectionState {
  const set = new Set(existing); const ids = s.ids.filter((x) => set.has(x)); return ids.length ? { active: true, ids } : EMPTY_SELECTION;
}
