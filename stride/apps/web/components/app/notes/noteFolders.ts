import type { NotesFolder, StrideNote } from "@stride/shared";

export type FolderRow = { folder: NotesFolder; depth: number };

/**
 * Depth-first folder list under the root folder. The root itself is not included (the UI shows it as "All Notes").
 * Folders whose parent is missing, null or the root hang directly under the root. Cycle safe.
 */
export function flattenFolders(folders: NotesFolder[], rootId: string): FolderRow[] {
  const ids = new Set(folders.map((f) => f.id));
  const children = new Map<string, NotesFolder[]>();
  folders.forEach((f) => {
    if (f.id === rootId) return;
    const parent = f.parentId && f.parentId !== rootId && ids.has(f.parentId) ? f.parentId : rootId;
    const arr = children.get(parent) ?? [];
    arr.push(f);
    children.set(parent, arr);
  });
  const out: FolderRow[] = [];
  const seen = new Set<string>([rootId]);
  const walk = (parent: string, depth: number) => {
    (children.get(parent) ?? []).forEach((f) => {
      if (seen.has(f.id)) return;
      seen.add(f.id);
      out.push({ folder: f, depth });
      walk(f.id, depth + 1);
    });
  };
  walk(rootId, 1);
  // Corrupted data (for example A -> B -> A) is never reached from the root. Show those folders at the
  // top level, one at a time, so they stay visible. Nothing is mutated and no loop can occur.
  folders.forEach((f) => {
    if (seen.has(f.id)) return;
    seen.add(f.id);
    out.push({ folder: f, depth: 1 });
    walk(f.id, 2);
  });
  return out;
}

/** The folder id of a note, treating a missing id as the root. */
export function noteFolderId(note: StrideNote, rootId: string): string {
  return note.folderId || rootId;
}

/** Ids of a folder and everything below it. */
export function folderAndDescendantIds(folders: NotesFolder[], id: string): Set<string> {
  const out = new Set<string>();
  const visit = (cur: string) => {
    if (out.has(cur)) return;
    out.add(cur);
    folders.forEach((f) => {
      if (f.parentId === cur) visit(f.id);
    });
  };
  visit(id);
  return out;
}

/** Notes shown for a selected folder: everything for the root ("All Notes"), otherwise that folder's own notes. */
export function notesForFolder(notes: StrideNote[], selectedId: string, rootId: string): StrideNote[] {
  if (selectedId === rootId) return notes;
  return notes.filter((n) => noteFolderId(n, rootId) === selectedId);
}

/** Direct note counts per folder id (notes without a folder count toward the root). */
export function noteCounts(notes: StrideNote[], rootId: string): Map<string, number> {
  const counts = new Map<string, number>();
  notes.forEach((n) => {
    const id = noteFolderId(n, rootId);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  });
  return counts;
}
