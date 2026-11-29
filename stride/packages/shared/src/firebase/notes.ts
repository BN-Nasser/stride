import type { NotesBlob, StrideNote, NotesFolder, NotesStateV2 } from "../types";

/** Id of the root "All Notes" folder (desktop ROOT_NOTES_FOLDER_ID, mobile notes tab). Notes without a folderId live here. */
export const NOTES_ROOT_FOLDER_ID = "notes_root";
const ROOT_ID = NOTES_ROOT_FOLDER_ID;
const DEFAULT_FOLDER_COLOR = "#3b82f6";

function ensureV2(notes: NotesBlob): NotesStateV2 {
  if (Array.isArray(notes)) {
    return {
      version: 2,
      notes: notes.map((n) => ({ ...n, folderId: n.folderId || ROOT_ID })),
      folders: [{ id: ROOT_ID, name: "All Notes", parentId: null, createdAt: new Date().toISOString(), color: DEFAULT_FOLDER_COLOR }],
    };
  }
  if (notes && typeof notes === "object" && Array.isArray((notes as NotesStateV2).notes)) {
    const n = notes as NotesStateV2;
    return {
      version: 2,
      notes: n.notes.map((x) => ({ ...x, folderId: x.folderId || ROOT_ID })),
      folders: n.folders?.length
        ? n.folders.map((f) => ({ ...f, color: f.color || DEFAULT_FOLDER_COLOR }))
        : [{ id: ROOT_ID, name: "All Notes", parentId: null, createdAt: new Date().toISOString(), color: DEFAULT_FOLDER_COLOR }],
    };
  }
  return {
    version: 2,
    notes: [],
    folders: [{ id: ROOT_ID, name: "All Notes", parentId: null, createdAt: new Date().toISOString(), color: DEFAULT_FOLDER_COLOR }],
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

function collectDescendantFolderIds(folders: NotesFolder[], rootId: string): Set<string> {
  const ids = new Set<string>();
  const visit = (id: string) => {
    if (ids.has(id)) return; // guard against parentId cycles in imported/synced data
    ids.add(id);
    for (const f of folders) {
      if (f.parentId === id) visit(f.id);
    }
  };
  visit(rootId);
  return ids;
}

export function moveNotesFolder(state: NotesBlob, id: string, newParentId: string | null): NotesBlob {
  const v2 = ensureV2(state);
  if (id === ROOT_ID) return v2;
  if (id === newParentId) return v2;

  const descendantIds = collectDescendantFolderIds(v2.folders, id);
  if (newParentId && descendantIds.has(newParentId)) return v2; // prevent cycles

  return {
    ...v2,
    folders: v2.folders.map((f) => (f.id === id ? { ...f, parentId: newParentId } : f)),
  };
}

export function deleteFolder(state: NotesBlob, id: string): NotesBlob {
  const v2 = ensureV2(state);
  if (id === ROOT_ID) return v2;
  const ids = collectDescendantFolderIds(v2.folders, id);
  return {
    ...v2,
    folders: v2.folders.filter((f) => !ids.has(f.id)),
    notes: v2.notes.map((n) => (n.folderId && ids.has(n.folderId) ? { ...n, folderId: ROOT_ID } : n)),
  };
}
