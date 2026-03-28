import { useCallback } from "react";
import * as Haptics from "expo-haptics";

export function useNoteActions(S: any) {
  const {
    notes,
    setNotes,
    activeFolderId,
    setActiveNoteId,
    activeNoteId,
    t,
  } = S;

  const notesList = notes?.notes || [];
  const folders = notes?.folders || [];

  const updateStore = useCallback((updater: any) => {
    setNotes((prev: any) => {
      const current = prev || { notes: [], folders: [], version: 2 };
      return updater(current);
    });
  }, [setNotes]);

  const patchNote = useCallback((id: string, updates: any) => {
    updateStore((s: any) => ({
      ...s,
      notes: s.notes.map((n: any) =>
        n.id === id ? { ...n, ...updates, updatedAt: Date.now() } : n
      ),
    }));
  }, [updateStore]);

  const createNote = useCallback(() => {
    const id = `note_${Date.now()}`;
    const folderId = activeFolderId || "notes_root";
    const newNote = {
      id,
      title: t.newNote || "New Note",
      html: "",
      folderId,
      created: new Date().toISOString().slice(0, 10),
      updatedAt: Date.now(),
      tags: [],
      attachments: [],
      icon: "📄",
      images: [],
    };

    updateStore((s: any) => ({
      ...s,
      notes: [newNote, ...s.notes],
    }));
    setActiveNoteId(id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [activeFolderId, updateStore, setActiveNoteId, t]);

  const deleteNote = useCallback((id: string) => {
    updateStore((s: any) => ({
      ...s,
      notes: s.notes.filter((n: any) => n.id !== id),
    }));
    if (activeNoteId === id) setActiveNoteId(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [updateStore, activeNoteId, setActiveNoteId]);

  const addImageToNote = useCallback((noteId: string, src: string) => {
    const imgObj = {
      id: `img_${Date.now()}`,
      type: "image",
      src,
      x: 40,
      y: 40,
      width: 300,
      height: "auto",
    };
    patchNote(noteId, {
      images: [...(notesList.find((n: any) => n.id === noteId)?.images || []), imgObj],
    });
  }, [notesList, patchNote]);

  const updateImageInNote = useCallback((noteId: string, imgId: string, updates: any) => {
    const note = notesList.find((n: any) => n.id === noteId);
    if (!note) return;
    const newImages = (note.images || []).map((img: any) =>
      img.id === imgId ? { ...img, ...updates } : img
    );
    patchNote(noteId, { images: newImages });
  }, [notesList, patchNote]);

  const createNoteFolder = useCallback((name: string, parentId: string | null = null) => {
    const id = `fld_${Date.now()}`;
    updateStore((s: any) => ({
      ...s,
      folders: [...s.folders, { id, name, parentId, createdAt: Date.now() }],
    }));
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, [updateStore]);

  return {
    createNote,
    deleteNote,
    patchNote,
    addImageToNote,
    updateImageInNote,
    createNoteFolder,
  };
}
