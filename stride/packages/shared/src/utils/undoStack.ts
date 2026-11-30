/** T21: undo stack for task mutations (mobile and web get what desktop has). Pure; the host applies and reverts ops. */

export interface UndoEntry<T> { label: string; undo: (state: T) => T }
export interface UndoStack<T> { entries: UndoEntry<T>[]; limit: number }

export const createUndoStack = <T>(limit = 20): UndoStack<T> => ({ entries: [], limit });
export function pushUndo<T>(s: UndoStack<T>, e: UndoEntry<T>): UndoStack<T> {
  return { entries: [...s.entries, e].slice(-s.limit), limit: s.limit };
}
export function canUndo<T>(s: UndoStack<T>): boolean { return s.entries.length > 0; }
/** Pops the newest entry and applies it; returns null when empty. One entry can invert a whole batch (T18 one undo). */
export function applyUndo<T>(s: UndoStack<T>, state: T): { stack: UndoStack<T>; state: T } | null {
  const e = s.entries[s.entries.length - 1];
  if (!e) return null;
  return { stack: { entries: s.entries.slice(0, -1), limit: s.limit }, state: e.undo(state) };
}
