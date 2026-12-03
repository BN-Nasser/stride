/**
 * Notes as a board: each note folder is a column (plus "no folder"), cards move between columns by changing folderId.
 * Also the view type for a notes list (list, cards, board) and its sort. Pure; nothing is stored here.
 */
export interface BoardNote { id: string; title?: string; folderId?: string; pinned?: boolean; updatedAt?: number; createdAt?: number }
export interface BoardFolder { id: string; name: string; parentId?: string | null }

export const NO_FOLDER = "";
export const NOTE_VIEWS = ["list", "cards", "board"] as const;
export type NoteView = (typeof NOTE_VIEWS)[number];
export type NoteSort = "updated" | "created" | "title";
export interface NoteViewSettings { view: NoteView; sort: NoteSort; pinnedFirst: boolean }
export const DEFAULT_NOTE_VIEW: NoteViewSettings = { view: "list", sort: "updated", pinnedFirst: true };

export function normalizeNoteView(raw: unknown): NoteViewSettings {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_NOTE_VIEW;
  return {
    view: (NOTE_VIEWS as readonly unknown[]).includes(o.view) ? (o.view as NoteView) : d.view,
    sort: o.sort === "created" || o.sort === "title" || o.sort === "updated" ? o.sort : d.sort,
    pinnedFirst: typeof o.pinnedFirst === "boolean" ? o.pinnedFirst : d.pinnedFirst,
  };
}

const stamp = (n: BoardNote, sort: NoteSort): number => (sort === "created" ? n.createdAt || 0 : n.updatedAt || n.createdAt || 0);
export function sortNotes<T extends BoardNote>(notes: T[], s: Pick<NoteViewSettings, "sort" | "pinnedFirst">): T[] {
  return [...(notes || [])].sort((a, b) => {
    if (s.pinnedFirst && !!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    if (s.sort === "title") return String(a.title || "").localeCompare(String(b.title || "")) || (a.id < b.id ? -1 : 1);
    return stamp(b, s.sort) - stamp(a, s.sort) || (a.id < b.id ? -1 : 1);
  });
}

export interface NoteColumn<T extends BoardNote> { folderId: string; name: string | null; notes: T[] }
/** One column per top-level folder in folder order, then "no folder" first when it holds notes. Notes whose folder is gone fall into "no folder". */
export function noteColumns<T extends BoardNote>(notes: T[], folders: BoardFolder[], s: Pick<NoteViewSettings, "sort" | "pinnedFirst"> = DEFAULT_NOTE_VIEW): NoteColumn<T>[] {
  const known = new Set((folders || []).map((f) => f.id));
  const sorted = sortNotes(notes, s);
  const none = sorted.filter((n) => !n.folderId || !known.has(n.folderId));
  const cols: NoteColumn<T>[] = [];
  if (none.length) cols.push({ folderId: NO_FOLDER, name: null, notes: none });
  for (const f of folders || []) cols.push({ folderId: f.id, name: f.name, notes: sorted.filter((n) => n.folderId === f.id) });
  return cols;
}

/** Move a note to a folder (NO_FOLDER clears it). Unknown folder or note: no change. Returns the new list and whether it changed. */
export function moveNoteToFolder<T extends BoardNote>(notes: T[], id: string, folderId: string, folders: BoardFolder[], now: number): { notes: T[]; changed: boolean } {
  if (folderId !== NO_FOLDER && !(folders || []).some((f) => f.id === folderId)) return { notes, changed: false };
  const n = (notes || []).find((x) => x.id === id);
  if (!n || (n.folderId || NO_FOLDER) === folderId) return { notes, changed: false };
  return { notes: notes.map((x) => { if (x.id !== id) return x; const { folderId: _old, ...rest } = x; return (folderId === NO_FOLDER ? { ...rest, updatedAt: now } : { ...rest, folderId, updatedAt: now }) as T; }), changed: true };
}
