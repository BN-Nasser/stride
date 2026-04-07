import { useStrideStore } from "./useStrideStore";
import type { NotesBlob, StrideNote, NotesFolder } from "../types";
import * as noteOps from "../firebase/notes";

export function useNotesStore() {
  const notes = useStrideStore((s) => s.notes);
  return {
    notes,
    setNotes: (up: NotesBlob | ((p: NotesBlob) => NotesBlob)) =>
      useStrideStore.setState((st) => ({
        notes: typeof up === "function" ? (up as (p: NotesBlob) => NotesBlob)(st.notes) : up,
      })),
    createNote: (n: StrideNote) =>
      useStrideStore.setState((st) => ({ notes: noteOps.createNote(st.notes, n) })),
    updateNote: (id: string, patch: Partial<StrideNote>) =>
      useStrideStore.setState((st) => ({ notes: noteOps.updateNote(st.notes, id, patch) })),
    deleteNote: (id: string) =>
      useStrideStore.setState((st) => ({ notes: noteOps.deleteNote(st.notes, id) })),
    createFolder: (f: NotesFolder) =>
      useStrideStore.setState((st) => ({ notes: noteOps.createFolder(st.notes, f) })),
    renameFolder: (id: string, name: string) =>
      useStrideStore.setState((st) => ({ notes: noteOps.renameNotesFolder(st.notes, id, name) })),
    moveFolder: (id: string, parentId: string | null) =>
      useStrideStore.setState((st) => ({ notes: noteOps.moveNotesFolder(st.notes, id, parentId) })),
    deleteFolder: (id: string) =>
      useStrideStore.setState((st) => ({ notes: noteOps.deleteFolder(st.notes, id) })),
  };
}
