"use client";

import {
  getNotes,
  getNotesFolderList,
  notePreview,
  NOTES_ROOT_FOLDER_ID,
  useNotesStore,
} from "@stride/shared";
import { useState } from "react";
import { FileDown, FolderPlus, Pin, PinOff, Printer, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NoteEditor } from "@/components/app/notes/note-editor";
import { useT } from "@/lib/i18n";

const ROOT = NOTES_ROOT_FOLDER_ID;

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function noteDocument(title: string, html: string): string {
  return `<!doctype html><html dir="auto"><head><meta charset="utf-8"><title>${esc(title)}</title></head><body>${html}</body></html>`;
}

export default function NotesPage() {
  const t = useT();
  const { notes, createNote, updateNote, deleteNote, createFolder } = useNotesStore();
  const list = getNotes(notes);
  const folders = getNotesFolderList(notes);
  const [title, setTitle] = useState("");
  const [active, setActive] = useState<string | null>(list[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const [folderId, setFolderId] = useState<string>(ROOT);
  const [showFolderInput, setShowFolderInput] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");

  const selected = list.find((n) => n.id === active);

  const q = query.trim().toLowerCase();
  const visible = list
    .filter((n) => folderId === ROOT || n.folderId === folderId)
    .filter(
      (n) =>
        !q ||
        (n.title || "").toLowerCase().includes(q) ||
        (n.body || "").toLowerCase().includes(q)
    )
    .sort(
      (a, b) =>
        Number(b.pinned || false) - Number(a.pinned || false) ||
        (b.updatedAt || 0) - (a.updatedAt || 0)
    );

  const add = () => {
    const id = `note_${Date.now()}`;
    createNote({
      id,
      title: title || t("untitled"),
      body: "",
      folderId,
      updatedAt: Date.now(),
      createdAt: Date.now(),
    });
    setActive(id);
    setTitle("");
  };

  const addFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFolderName.trim();
    if (!name) return;
    const id = `nfold_${Date.now()}`;
    createFolder({ id, name, parentId: null, createdAt: new Date().toISOString() });
    setNewFolderName("");
    setShowFolderInput(false);
    setFolderId(id);
  };

  const exportHtml = () => {
    if (!selected) return;
    const name = (selected.title || "note").replace(/[\\/:*?"<>|]+/g, "_").slice(0, 40);
    const blob = new Blob([noteDocument(selected.title || t("untitled"), selected.html || "")], {
      type: "text/html",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const printNote = () => {
    if (!selected) return;
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(noteDocument(selected.title || t("untitled"), selected.html || ""));
    w.document.close();
    w.focus();
    w.print();
  };

  const chipStyle = (on: boolean) =>
    on
      ? { backgroundColor: "color-mix(in srgb, var(--stride-accent, #6366f1) 22%, transparent)" }
      : undefined;

  return (
    <div className="me-auto grid max-w-5xl gap-6 lg:grid-cols-[220px_1fr] pe-3">
      <div className="space-y-2">
        <Button variant="accent" className="w-full" type="button" onClick={add}>
          {t("newNote")}
        </Button>
        <div className="relative">
          <Search
            className="pointer-events-none absolute start-2 top-2.5 h-3.5 w-3.5 text-slate-500"
            aria-hidden
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("searchNotes")}
            aria-label={t("searchNotes")}
            className="w-full rounded-lg border border-white/10 bg-white/[0.03] py-2 pe-2 ps-7 text-sm text-slate-200 outline-none placeholder:text-slate-600 focus:border-indigo-500/50"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1" aria-label={t("folders")}>
          {folders.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFolderId(f.id)}
              className={`rounded-full px-2 py-0.5 text-xs transition-colors ${
                folderId === f.id ? "text-white" : "text-slate-400 hover:bg-white/5"
              }`}
              style={chipStyle(folderId === f.id)}
            >
              {f.id === ROOT ? t("allNotes") : f.name}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowFolderInput((v) => !v)}
            aria-label={t("newFolder")}
            className="rounded-full px-1.5 py-0.5 text-slate-500 transition-colors hover:bg-white/5 hover:text-slate-300"
          >
            <FolderPlus className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
        {showFolderInput && (
          <form onSubmit={addFolder} className="flex gap-1">
            <input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder={t("newFolder")}
              aria-label={t("newFolder")}
              className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-xs text-slate-200 outline-none placeholder:text-slate-600 focus:border-indigo-500/50"
            />
            <Button variant="accent" type="submit" className="px-2 py-1 text-xs">
              {t("add")}
            </Button>
          </form>
        )}
        <ul className="space-y-1" role="list">
          {visible.map((n) => (
            <li key={n.id} className="group relative">
              <button
                type="button"
                onClick={() => setActive(n.id)}
                className={`w-full rounded-lg px-2 py-2 text-start text-sm transition-colors ${
                  active === n.id ? "text-white" : "text-slate-400 hover:bg-white/5"
                }`}
                style={
                  active === n.id
                    ? {
                        backgroundColor:
                          "color-mix(in srgb, var(--stride-accent, #6366f1) 22%, transparent)",
                      }
                    : undefined
                }
              >
                <div className="truncate font-medium">
                  {n.pinned && (
                    <Pin className="me-1 inline h-3 w-3 text-amber-400" aria-hidden />
                  )}
                  {n.title || t("untitled")}
                </div>
                <div className="truncate text-xs text-slate-600">
                  {notePreview(n.body || n.html || "", 80)}
                </div>
              </button>
              <button
                type="button"
                onClick={() => updateNote(n.id, { pinned: !n.pinned })}
                aria-label={n.pinned ? t("unpinNote") : t("pinNote")}
                className={`absolute end-1 top-1.5 rounded p-1 text-slate-500 transition-opacity hover:text-amber-300 focus:opacity-100 ${
                  n.pinned ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                }`}
              >
                {n.pinned ? (
                  <PinOff className="h-3.5 w-3.5" aria-hidden />
                ) : (
                  <Pin className="h-3.5 w-3.5" aria-hidden />
                )}
              </button>
            </li>
          ))}
          {visible.length === 0 && (
            <li className="px-2 py-3 text-xs text-slate-600">{t("noNotesMatch")}</li>
          )}
        </ul>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        {selected ? (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <select
                value={selected.folderId || ROOT}
                onChange={(e) => updateNote(selected.id, { folderId: e.target.value })}
                aria-label={t("noteFolder")}
                className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1 text-xs text-slate-300 outline-none focus:border-indigo-500/50"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.id === ROOT ? t("allNotes") : f.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => updateNote(selected.id, { pinned: !selected.pinned })}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs transition-colors ${
                  selected.pinned
                    ? "text-amber-400 hover:text-amber-300"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                {selected.pinned ? (
                  <PinOff className="h-3.5 w-3.5" aria-hidden />
                ) : (
                  <Pin className="h-3.5 w-3.5" aria-hidden />
                )}
                {selected.pinned ? t("unpinNote") : t("pinNote")}
              </button>
              <span className="flex-1" />
              <button
                type="button"
                onClick={exportHtml}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200"
              >
                <FileDown className="h-3.5 w-3.5" aria-hidden />
                {t("exportHtml")}
              </button>
              <button
                type="button"
                onClick={printNote}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-slate-400 transition-colors hover:bg-white/5 hover:text-slate-200"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden />
                {t("printNote")}
              </button>
            </div>
            <input
              value={selected.title ?? ""}
              onChange={(e) => updateNote(selected.id, { title: e.target.value })}
              className="mb-3 w-full border-b border-white/10 bg-transparent py-2 text-xl font-semibold text-white outline-none focus:border-indigo-500/50"
              aria-label={t("noteTitle")}
            />
            <NoteEditor note={selected} />
            <div className="mt-4 flex justify-end border-t border-white/5 pt-3">
              <button
                type="button"
                className="text-sm text-red-400/90 hover:text-red-300 hover:underline"
                onClick={() => deleteNote(selected.id)}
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
