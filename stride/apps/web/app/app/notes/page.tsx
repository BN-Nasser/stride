"use client";

import { NOTES_ROOT_FOLDER_ID, getNotes, getNotesFolderList, notePreview, useNotesStore } from "@stride/shared";
import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { NoteEditor } from "@/components/app/notes/note-editor";
import { FolderToolbar, NotesFolderTree } from "@/components/app/notes/NotesFolderTree";
import { flattenFolders, noteCounts, noteFolderId, notesForFolder } from "@/components/app/notes/noteFolders";
import { useNoteFolderText } from "@/components/app/notes/noteFolderText";
import { useT } from "@/lib/i18n";

export default function NotesPage() {
  const t = useT();
  const ft = useNoteFolderText();
  const { notes, createNote, updateNote, deleteNote, createFolder, renameFolder, moveFolder, deleteFolder } = useNotesStore();
  const all = getNotes(notes);
  const folders = useMemo(() => getNotesFolderList(notes), [notes]);
  const counts = useMemo(() => noteCounts(all, NOTES_ROOT_FOLDER_ID), [all]);
  const [title, setTitle] = useState("");
  const [folderId, setFolderId] = useState<string>(NOTES_ROOT_FOLDER_ID);
  const [active, setActive] = useState<string | null>(all[0]?.id ?? null);
  const editorRef = useRef<HTMLDivElement | null>(null);

  // On narrow screens the editor sits below the list, so bring it into view after a note is picked or created.
  const showEditor = () => {
    if (typeof window !== "undefined" && window.matchMedia("(max-width: 1023px)").matches) {
      window.setTimeout(() => editorRef.current?.scrollIntoView?.({ block: "start", behavior: "smooth" }), 0);
    }
  };

  // A deleted folder falls back to the root.
  const currentFolder = folderId === NOTES_ROOT_FOLDER_ID || folders.some((f) => f.id === folderId) ? folderId : NOTES_ROOT_FOLDER_ID;
  const list = notesForFolder(all, currentFolder, NOTES_ROOT_FOLDER_ID);
  const selected = all.find((n) => n.id === active);
  const folderChoices = flattenFolders(folders, NOTES_ROOT_FOLDER_ID);

  const selectFolder = (id: string) => {
    setFolderId(id);
    const next = notesForFolder(all, id, NOTES_ROOT_FOLDER_ID);
    if (!next.some((n) => n.id === active)) setActive(next[0]?.id ?? null);
  };

  const add = () => {
    const id = `note_${Date.now()}`;
    createNote({
      id,
      title: title || t("untitled"),
      body: "",
      folderId: currentFolder,
      updatedAt: Date.now(),
      createdAt: Date.now(),
    });
    setActive(id);
    setTitle("");
    showEditor();
  };

  const addFolder = (name: string) => {
    const id = `folder_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    createFolder({ id, name, parentId: currentFolder, createdAt: new Date().toISOString() });
    setFolderId(id);
    setActive(null);
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[240px_1fr]">
      <div className="space-y-3">
        <NotesFolderTree folders={folders} selectedId={currentFolder} counts={counts} onSelect={selectFolder} />
        <FolderToolbar
          folders={folders}
          selectedId={currentFolder}
          onCreate={addFolder}
          onRename={renameFolder}
          onMove={moveFolder}
          onDelete={(id) => {
            deleteFolder(id);
            setFolderId(NOTES_ROOT_FOLDER_ID);
          }}
        />
        <Button variant="accent" className="w-full" type="button" onClick={add}>
          {t("newNote")}
        </Button>
        <ul className="space-y-1" role="list">
          {list.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => {
                  setActive(n.id);
                  showEditor();
                }}
                aria-current={active === n.id ? "true" : undefined}
                className={`w-full rounded-lg px-2 py-2 text-start text-sm transition-colors ${active === n.id ? "text-white" : "text-slate-400 hover:bg-white/5"}`}
                style={active === n.id ? { backgroundColor: "color-mix(in srgb, var(--stride-accent, #6366f1) 22%, transparent)" } : undefined}
              >
                <div className="truncate font-medium">{n.title || t("untitled")}</div>
                <div className="truncate text-xs text-slate-600">{notePreview(n.body || n.html || "", 80)}</div>
              </button>
            </li>
          ))}
        </ul>
        {list.length === 0 && <p className="text-xs text-slate-500">{ft("noNotesHere")}</p>}
      </div>
      <div ref={editorRef} className="scroll-mt-16 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        {selected ? (
          <>
            <input
              value={selected.title ?? ""}
              onChange={(e) => updateNote(selected.id, { title: e.target.value })}
              className="mb-3 w-full border-b border-white/10 bg-transparent py-2 text-xl font-semibold text-white outline-none focus:border-indigo-500/50"
              aria-label={t("noteTitle")}
            />
            <label className="mb-3 flex items-center gap-2 text-xs text-slate-400">
              <span>{ft("noteFolder")}</span>
              <select
                className="rounded-lg border border-white/10 bg-black/30 px-2 py-1 text-xs text-white"
                value={noteFolderId(selected, NOTES_ROOT_FOLDER_ID)}
                onChange={(e) => updateNote(selected.id, { folderId: e.target.value })}
              >
                <option value={NOTES_ROOT_FOLDER_ID}>{ft("allNotes")}</option>
                {folderChoices.map((r) => (
                  <option key={r.folder.id} value={r.folder.id}>
                    {`${"– ".repeat(r.depth - 1)}${r.folder.name || r.folder.id}`}
                  </option>
                ))}
              </select>
            </label>
            <NoteEditor note={selected} />
            <div className="mt-4 flex justify-end border-t border-white/5 pt-3">
              <button
                type="button"
                className="text-sm text-red-400/90 hover:text-red-300 hover:underline"
                onClick={() => {
                  if (window.confirm(ft("confirmDeleteNote"))) deleteNote(selected.id);
                }}
              >
                {t("deleteNote")}
              </button>
            </div>
          </>
        ) : (
          <p className="py-8 text-center text-slate-500">{t("selectNote")}</p>
        )}
      </div>
    </div>
  );
}
