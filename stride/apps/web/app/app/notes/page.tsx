"use client";

import { getNotes, notePreview, useNotesStore } from "@stride/shared";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { NoteEditor } from "@/components/app/notes/note-editor";
import { useT } from "@/lib/i18n";

export default function NotesPage() {
  const t = useT();
  const { notes, createNote, updateNote, deleteNote } = useNotesStore();
  const list = getNotes(notes);
  const [title, setTitle] = useState("");
  const [active, setActive] = useState<string | null>(list[0]?.id ?? null);

  const selected = list.find((n) => n.id === active);

  const add = () => {
    const id = `note_${Date.now()}`;
    createNote({ id, title: title || t("untitled"), body: "", updatedAt: Date.now(), createdAt: Date.now() });
    setActive(id);
    setTitle("");
  };

  return (
    <div className="me-auto grid max-w-5xl gap-6 lg:grid-cols-[220px_1fr] pe-3">
      <div className="space-y-2">
        <Button variant="accent" className="w-full" type="button" onClick={add}>
          {t("newNote")}
        </Button>
        <ul className="space-y-1" role="list">
          {list.map((n) => (
            <li key={n.id}>
              <button
                type="button"
                onClick={() => setActive(n.id)}
                className={`w-full rounded-lg px-2 py-2 text-start text-sm transition-colors ${active === n.id ? "text-white" : "text-slate-400 hover:bg-white/5"}`}
                style={active === n.id ? { backgroundColor: "color-mix(in srgb, var(--stride-accent, #6366f1) 22%, transparent)" } : undefined}
              >
                <div className="truncate font-medium">{n.title || t("untitled")}</div>
                <div className="truncate text-xs text-slate-600">{notePreview(n.body || n.html || "", 80)}</div>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        {selected ? (
          <>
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

