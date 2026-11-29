"use client";

import type { StrideNote } from "@stride/shared";
import { useNotesStore, useStrideStore } from "@stride/shared";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type QuillType from "quill";
import { Check } from "lucide-react";
import { useT } from "@/lib/i18n";
import { useSyncUi } from "@/lib/sync-ui";
import { NoteDraftSaver, sharedNoteDrafts, shouldAdoptStoreHtml } from "./noteDraftSaver";
import { useNoteSaveText } from "./noteSaveText";
import "react-quill-new/dist/quill.snow.css";
import "./note-editor-quill.css";

const ReactQuill = dynamic(
  () =>
    import("react-quill-new").then((m) => {
      try {
        const { Quill } = m;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any -- Quill attributor typing
        const DirectionStyle = Quill.import("attributors/style/direction") as any;
        if (DirectionStyle) {
          DirectionStyle.whitelist = ["rtl", "ltr"];
          Quill.register(DirectionStyle, true);
        }
      } catch {
        /* Quill already configured */
      }
      return m.default;
    }),
  {
    ssr: false,
    loading: () => <div className="h-[min(420px,55vh)] animate-pulse rounded-xl bg-white/[0.04]" aria-hidden />,
  }
);

const NOTE_EDITOR_FORMATS = [
  "header",
  "bold",
  "italic",
  "underline",
  "strike",
  "list",
  "bullet",
  "blockquote",
  "code-block",
  "link",
  "align",
  "direction",
];

function buildNoteEditorModules() {
  return {
    toolbar: {
      container: [
        [{ header: [1, 2, 3, false] }],
        ["bold", "italic", "underline", "strike"],
        [{ list: "ordered" }, { list: "bullet" }],
        [{ align: [] }],
        [{ direction: "rtl" }, { direction: "ltr" }],
        ["blockquote", "code-block"],
        ["link"],
        ["clean"],
      ],
      handlers: {
        align(
          this: { quill: QuillType },
          value: string | null | undefined | false
        ) {
          const q = this.quill;
          const range = q.getSelection(true);
          if (!range) return;
          const len = Math.max(1, range.length);
          if (value === false || value == null || value === "") {
            q.formatLine(range.index, len, { align: false, direction: false }, "user");
            return;
          }
          if (value === "right") {
            q.formatLine(range.index, len, { align: "right", direction: "rtl" }, "user");
            return;
          }
          if (value === "left") {
            q.formatLine(range.index, len, { align: "left", direction: false }, "user");
            return;
          }
          if (value === "center") {
            q.formatLine(range.index, len, { align: "center", direction: false }, "user");
            return;
          }
          if (value === "justify") {
            q.formatLine(range.index, len, { align: "justify", direction: false }, "user");
          }
        },
      },
    },
  };
}

function stripHtmlToPlain(html: string): string {
  if (typeof document === "undefined") {
    return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  }
  const d = document.createElement("div");
  d.innerHTML = html;
  return (d.textContent || "").replace(/\s+/g, " ").trim();
}

type SaveState = "idle" | "pending" | "saved" | "error";

function noteExists(blob: unknown, id: string): boolean {
  const list = Array.isArray(blob) ? blob : (blob as { notes?: unknown[] } | null)?.notes;
  return Array.isArray(list) && list.some((n) => (n as { id?: string })?.id === id);
}

export function NoteEditor({ note }: { note: StrideNote }) {
  const { updateNote } = useNotesStore();
  const uid = useSyncUi((s) => s.uid);
  const [html, setHtml] = useState(() => note.html ?? note.body ?? "");
  const t = useT();
  const nt = useNoteSaveText();
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const quillModules = useMemo(() => buildNoteEditorModules(), []);
  const storeHtml = note.html ?? note.body ?? "";

  // Latest values for the saver's callbacks, which outlive a render.
  const updateRef = useRef(updateNote);
  updateRef.current = updateNote;
  const uidRef = useRef(uid);
  uidRef.current = uid;
  const idRef = useRef(note.id);
  idRef.current = note.id;

  // One saver per editor, drafts kept in a page-wide map. Each draft keeps its note id and its owner uid (null when nobody is
  // signed in), so a save after a switch or unmount goes to the note it was typed in, and a draft is only written, shown or
  // restored while its owner is current. Another owner's drafts are kept, never written or displayed under this one.
  const saverRef = useRef<NoteDraftSaver | null>(null);
  if (!saverRef.current) {
    saverRef.current = new NoteDraftSaver({
      save: (id, nextHtml) => updateRef.current(id, { html: nextHtml, body: stripHtmlToPlain(nextHtml), updatedAt: Date.now() }),
      exists: (id) => noteExists(useStrideStore.getState().notes, id),
      owner: () => uidRef.current,
      store: sharedNoteDrafts,
      onStatus: (id, status) => {
        if (id === idRef.current) setSaveState(status);
      },
    });
  }
  const saver = saverRef.current;

  // Switching notes or leaving the page writes the pending edit to its own note instead of dropping it.
  useEffect(() => {
    return () => saver.flush();
  }, [note.id, saver]);
  useEffect(() => {
    const onHide = () => saver.flush();
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [saver]);

  // Show the store value, except where this note has unsaved or held local text for the current owner: that text wins.
  // When the owner changes (account switch, sign-out, sign-in) the editor never keeps what the previous owner was typing:
  // it shows this owner's own retained draft if there is one (held until the user applies or drops it), else the store.
  const lastIdRef = useRef(note.id);
  const lastUidRef = useRef(uid);
  useEffect(() => {
    const switched = lastIdRef.current !== note.id;
    const ownerChanged = lastUidRef.current !== uid;
    lastIdRef.current = note.id;
    lastUidRef.current = uid;
    if (ownerChanged) saver.adoptOwner();
    const draft = saver.draft(note.id);
    if (draft !== undefined) {
      setHtml(draft);
      setSaveState(saver.holdReason(note.id) ? "error" : "pending");
      return;
    }
    if (switched || ownerChanged) setSaveState("idle");
    setHtml((prev) => (switched || ownerChanged || shouldAdoptStoreHtml({ hasUnsavedDraft: false, draftHtml: prev, storeHtml }) ? storeHtml : prev));
  }, [note.id, uid, storeHtml, saver]);

  const onChange = useCallback(
    (value: string) => {
      setHtml(value);
      // The editor also reports programmatic loads of the stored value: those are not edits.
      if (saver.draft(note.id) === undefined && value === storeHtml) return;
      saver.edit(note.id, value);
    },
    [note.id, saver, storeHtml]
  );

  useEffect(() => {
    if (saveState !== "saved") return;
    const timer = setTimeout(() => setSaveState("idle"), 2000);
    return () => clearTimeout(timer);
  }, [saveState]);

  return (
    <div className="space-y-3">
      <ReactQuill
        key={note.id}
        theme="snow"
        value={html}
        onChange={onChange}
        modules={quillModules}
        formats={NOTE_EDITOR_FORMATS}
        placeholder={t("editorPlaceholder")}
        className="stride-note-quill rounded-xl border border-white/10 bg-transparent [&_.ql-container]:min-h-[min(420px,55vh)] [&_.ql-editor]:min-h-[min(400px,52vh)] [&_.ql-editor]:text-[15px] [&_.ql-editor]:leading-relaxed [&_.ql-editor]:text-slate-200 [&_.ql-toolbar]:rounded-t-xl [&_.ql-toolbar]:border-white/10 [&_.ql-toolbar]:bg-[#12121c] [&_.ql-container]:rounded-b-xl [&_.ql-container]:border-white/10 [&_.ql-container]:bg-[#0c0c14]"
      />
      <div className="flex min-h-[1.25rem] flex-wrap items-center justify-end gap-2 text-xs text-slate-500" role="status" aria-live="polite">
        {saveState === "pending" && <span>{t("saving")}</span>}
        {saveState === "saved" && (
          <span className="inline-flex items-center gap-1 text-emerald-400/90">
            <Check className="h-3.5 w-3.5" aria-hidden />
            {nt("accepted")}
          </span>
        )}
        {saveState === "error" && (
          <>
            <span className="text-red-400">{saver.holdReason(note.id) === "restored" ? nt("restored") : nt("saveFailed")}</span>
            <button type="button" className="rounded border border-slate-600 px-2 py-1 text-slate-200 hover:bg-slate-800" onClick={() => saver.retry(note.id)}>
              {nt("retry")}
            </button>
            <button
              type="button"
              className="rounded border border-slate-600 px-2 py-1 text-slate-200 hover:bg-slate-800"
              onClick={() => {
                saver.discard(note.id);
                setHtml(storeHtml);
                setSaveState("idle");
              }}
            >
              {nt("useSaved")}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
