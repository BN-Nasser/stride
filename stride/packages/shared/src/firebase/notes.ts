import type { NotesBlob, StrideNote, NotesFolder, NotesStateV2 } from "../types";

function ensureV2(notes: NotesBlob): NotesStateV2 {
  if (Array.isArray(notes)) {
    return {
      version: 2,
      notes,
      folders: [{ id: "notes_root", name: "All Notes", parentId: null, createdAt: new Date().toISOString() }],
    };
  }
  if (notes && typeof notes === "object" && Array.isArray((notes as NotesStateV2).notes)) {
    const n = notes as NotesStateV2;
    return {
      version: 2,
      notes: n.notes,
      folders: n.folders?.length
        ? n.folders
        : [{ id: "notes_root", name: "All Notes", parentId: null, createdAt: new Date().toISOString() }],
    };
  }
  return {
    version: 2,
    notes: [],
    folders: [{ id: "notes_root", name: "All Notes", parentId: null, createdAt: new Date().toISOString() }],
  };
}

export function createNote(state: NotesBlob, note: StrideNote): NotesBlob {
  const v2 = ensureV2(state);
  return { ...v2, notes: [{ ...note, id: note.id || `note_${Date.now()}` }, ...v2.notes] };
}

export function updateNote(state: NotesBlob, id: string, patch: Partial<StrideNote>): NotesBlob {
  const v2 = ensureV2(state);
  return {
    ...v2,
    notes: v2.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n)),
  };
}

export function deleteNote(state: NotesBlob, id: string): NotesBlob {
  const v2 = ensureV2(state);
  return { ...v2, notes: v2.notes.filter((n) => n.id !== id) };
}

export function getNotes(state: NotesBlob): StrideNote[] {
  return ensureV2(state).notes;
}

export function getNotesFolderList(state: NotesBlob): NotesFolder[] {
  return ensureV2(state).folders;
}

export function createFolder(state: NotesBlob, folder: NotesFolder): NotesBlob {
  const v2 = ensureV2(state);
  return { ...v2, folders: [...v2.folders, folder] };
}

export function renameNotesFolder(state: NotesBlob, id: string, name: string): NotesBlob {
  const v2 = ensureV2(state);
  return { ...v2, folders: v2.folders.map((f) => (f.id === id ? { ...f, name } : f)) };
}

export function deleteFolder(state: NotesBlob, id: string): NotesBlob {
  const v2 = ensureV2(state);
  return {
    ...v2,
    folders: v2.folders.filter((f) => f.id !== id),
    notes: v2.notes.map((n) => (n.folderId === id ? { ...n, folderId: undefined } : n)),
  };
}
