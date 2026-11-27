"use client";

import type { StrideNote } from "@stride/shared";
import { useNotesStore } from "@stride/shared";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import type QuillType from "quill";
import { useDebouncedCallback } from "use-debounce";
import { Check } from "lucide-react";
import { useT } from "@/lib/i18n";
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

type SaveState = "idle" | "pending" | "saved";

export function NoteEditor({ note }: { note: StrideNote }) {
  const { updateNote } = useNotesStore();
  const [html, setHtml] = useState(() => note.html ?? note.body ?? "");
  const t = useT();
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const quillModules = useMemo(() => buildNoteEditorModules(), []);

  useEffect(() => {
    setHtml(note.html ?? note.body ?? "");
    setSaveState("idle");
  }, [note.id, note.html, note.body]);

  const debouncedPersist = useDebouncedCallback(
    (id: string, nextHtml: string) => {
      const plain = stripHtmlToPlain(nextHtml);
      updateNote(id, {
        html: nextHtml,
        body: plain,
        updatedAt: Date.now(),
      });
      setSaveState("saved");
    },
    450
  );

  useEffect(() => {
    debouncedPersist.cancel();
  }, [note.id, debouncedPersist]);

  const onChange = useCallback(
    (value: string) => {
      setHtml(value);
      setSaveState("pending");
      debouncedPersist(note.id, value);
    },
    [note.id, debouncedPersist]
  );

  useEffect(() => {
    if (saveState !== "saved") return;
    const t = setTimeout(() => setSaveState("idle"), 2000);
    return () => clearTimeout(t);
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
      <div className="flex min-h-[1.25rem] justify-end text-xs text-slate-500" aria-live="polite">
        {saveState === "pending" && <span>{t("saving")}</span>}
        {saveState === "saved" && (
          <span className="inline-flex items-center gap-1 text-emerald-400/90">
            <Check className="h-3.5 w-3.5" aria-hidden />
            {t("savedState")}
          </span>
        )}
      </div>
    </div>
  );
}

