"use client";

import type QuillType from "quill";
import type { StrideNote } from "@stride/shared";
import {
  filterSlashItems,
  matchMarkdownShortcut,
  SLASH_FORMATS,
  useNotesStore,
} from "@stride/shared";
import dynamic from "next/dynamic";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentClass,
} from "react";
import { useDebouncedCallback } from "use-debounce";
import { Check } from "lucide-react";
import { useLang, useT } from "@/lib/i18n";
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
) as unknown as ComponentClass<{
  theme?: string;
  value?: string;
  onChange?: (value: string) => void;
  modules?: unknown;
  formats?: string[];
  placeholder?: string;
}>;

// Formats the web editor accepts. B1-b adds size, color, background, indent,
// image and the check (to-do) list values of "list".
const NOTE_EDITOR_FORMATS = [
  "header",
  "size",
  "bold",
  "italic",
  "underline",
  "strike",
  "color",
  "background",
  "list",
  "bullet",
  "indent",
  "blockquote",
  "code-block",
  "link",
  "image",
  "align",
  "direction",
];

interface QuillEditorHandle {
  getEditor: () => QuillType;
}

interface SlashMenuState {
  left: number;
  top: number;
  filter: string;
  sel: number;
}

interface SlashRefState extends SlashMenuState {
  open: boolean;
  start: number | null;
}

const SLASH_IDLE: SlashRefState = { open: false, start: null, left: 0, top: 0, filter: "", sel: 0 };

// Slash menu placement: keep the menu inside the viewport (flip above the
// caret near the bottom, clamp near the edges). 320 matches the CSS max-height.
const SLASH_MENU_MAX_H = 320;
const SLASH_MENU_W = 240;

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
  const lang = useLang();
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const quillRef = useRef<QuillEditorHandle | null>(null);
  // Bumps when the lazy ReactQuill instance arrives, so effects that need the
  // Quill object re-run once it exists (dynamic import resolves after mount).
  const [quillReady, setQuillReady] = useState(0);
  const slashRef = useRef<SlashRefState>({ ...SLASH_IDLE });
  const [slashMenu, setSlashMenu] = useState<SlashMenuState | null>(null);

  useEffect(() => {
    setHtml(note.html ?? note.body ?? "");
    setSaveState("idle");
  }, [note.id, note.html, note.body]);

  useEffect(() => {
    slashRef.current = { ...SLASH_IDLE };
    setSlashMenu(null);
  }, [note.id]);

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

  const handleQuillRef = useCallback((inst: unknown) => {
    const next = (inst as QuillEditorHandle | null) ?? null;
    if (next && next !== quillRef.current) setQuillReady((n) => n + 1);
    quillRef.current = next;
  }, []);

  const patchSlash = useCallback((patch: Partial<SlashRefState>) => {
    Object.assign(slashRef.current, patch);
    const s = slashRef.current;
    setSlashMenu(s.open ? { left: s.left, top: s.top, filter: s.filter, sel: s.sel } : null);
  }, []);

  const closeSlashMenu = useCallback(() => {
    patchSlash({ open: false, start: null, filter: "", sel: 0 });
  }, [patchSlash]);

  const openSlashMenu = useCallback(
    (quill: QuillType, start: number) => {
      // Anchor to the visible caret, not quill.getBounds: on bidi plaintext
      // lines getBounds can disagree with where the caret actually paints.
      // Rects read synchronously inside text-change are stale (pre-layout),
      // so the position is refined on the next animation frame.
      const computePos = (): { left: number; top: number } | null => {
        let caret: { left: number; top: number; bottom: number } | null = null;
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          const rects = sel.getRangeAt(0).getClientRects();
          if (rects.length > 0) {
            const r = rects[rects.length - 1];
            caret = { left: r.left, top: r.top, bottom: r.bottom };
          }
        }
        if (!caret) {
          const bounds = quill.getBounds(start, 1);
          if (!bounds) return null;
          const rect = quill.root.getBoundingClientRect();
          caret = {
            left: rect.left + bounds.left,
            top: rect.top + bounds.top,
            bottom: rect.top + bounds.bottom,
          };
        }
        const frame = quill.container.getBoundingClientRect();
        let top = caret.bottom + 6;
        if (top + SLASH_MENU_MAX_H > window.innerHeight) {
          top = Math.max(12, caret.top - SLASH_MENU_MAX_H - 6);
        }
        // Keep the menu inside the editor frame when it fits, else the viewport.
        const maxLeft =
          frame.width >= SLASH_MENU_W + 16
            ? frame.right - SLASH_MENU_W - 8
            : window.innerWidth - SLASH_MENU_W - 12;
        const minLeft = frame.width >= SLASH_MENU_W + 16 ? frame.left + 8 : 12;
        return { left: Math.max(minLeft, Math.min(caret.left, maxLeft)), top };
      };
      const pos = computePos();
      if (!pos) return;
      patchSlash({ open: true, start, left: pos.left, top: pos.top, filter: "", sel: 0 });
      requestAnimationFrame(() => {
        if (!slashRef.current.open || slashRef.current.start !== start) return;
        const refined = computePos();
        if (refined) patchSlash({ left: refined.left, top: refined.top });
      });
    },
    [patchSlash]
  );

  const applySlashItem = useCallback(
    (itemId: string) => {
      const quill = quillRef.current?.getEditor?.();
      const start = slashRef.current.start;
      if (!quill || start == null) {
        closeSlashMenu();
        return;
      }
      const formats = SLASH_FORMATS[itemId];
      if (!formats) {
        closeSlashMenu();
        return;
      }
      const range = quill.getSelection() || { index: start + 1, length: 0 };
      const len = Math.max(1, range.index - start);
      quill.deleteText(start, len, "user");
      quill.formatLine(start, 1, formats, "user");
      quill.setSelection(start, 0, "silent");
      closeSlashMenu();
    },
    [closeSlashMenu]
  );

  const moveSlashSel = useCallback(
    (dir: number) => {
      const items = filterSlashItems(slashRef.current.filter);
      if (!items.length) return;
      const sel = (slashRef.current.sel + dir + items.length) % items.length;
      patchSlash({ sel });
    },
    [patchSlash]
  );

  const enterSlashSel = useCallback(() => {
    const items = filterSlashItems(slashRef.current.filter);
    const it = items[slashRef.current.sel] || items[0];
    if (it) applySlashItem(it.id);
    else closeSlashMenu();
  }, [applySlashItem, closeSlashMenu]);

  // Markdown shortcuts ("- " -> bullet, "## " -> heading 2, ...) and the slash
  // menu ("/" on an empty line opens the block picker), same logic as desktop.
  useEffect(() => {
    const quill = quillRef.current?.getEditor?.();
    if (!quill) return;
    const onTc = (
      delta: { ops?: Array<{ insert?: unknown }> },
      _old: unknown,
      source: string
    ) => {
      if (source !== "user") return;
      const ops = delta?.ops || [];
      const ins = ops.find((o) => typeof o.insert === "string") as
        | { insert: string }
        | undefined;
      const range = quill.getSelection();
      if (slashRef.current.open && slashRef.current.start != null) {
        const start = slashRef.current.start;
        if (!range || range.index <= start) {
          closeSlashMenu();
          return;
        }
        const text = quill.getText(start, range.index - start);
        if (!text.startsWith("/") || text.includes("\n") || text.includes(" ")) {
          closeSlashMenu();
          return;
        }
        patchSlash({ filter: text.slice(1), sel: 0 });
        if (!ins) return;
      }
      if (!ins || !range) return;
      const ch = ins.insert;
      if (ch === "/") {
        const [line, offset] = quill.getLine(range.index);
        const before = (line?.domNode?.textContent || "").slice(0, Math.max(0, offset - 1));
        if (before.trim() === "") openSlashMenu(quill, Math.max(0, range.index - 1));
        return;
      }
      if (ch === " ") {
        const [line, offset] = quill.getLine(range.index);
        if (!line) return;
        const lf = line.formats ? line.formats() : {};
        if (lf.header || lf.list || lf.blockquote || lf["code-block"]) return;
        const before = (line.domNode?.textContent || "").slice(0, Math.max(0, offset - 1));
        const m = matchMarkdownShortcut(before);
        if (!m) return;
        const from = range.index - m.prefix.length - 1;
        quill.deleteText(from, m.prefix.length + 1, "user");
        quill.formatLine(from, 1, m.formats, "user");
      }
    };
    quill.on("text-change", onTc);
    return () => {
      quill.off("text-change", onTc);
    };
  }, [note.id, quillReady, closeSlashMenu, openSlashMenu, patchSlash]);

  const quillModules = useMemo(
    () => ({
      toolbar: {
        container: "#stride-note-toolbar",
        handlers: {
          undo(this: { quill: QuillType }) {
            this.quill.history.undo();
          },
          redo(this: { quill: QuillType }) {
            this.quill.history.redo();
          },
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
      keyboard: {
        bindings: {
          "slash-escape": {
            key: "Escape",
            handler() {
              if (!slashRef.current.open) return true;
              closeSlashMenu();
              return false;
            },
          },
          "slash-enter": {
            key: "Enter",
            collapsed: true,
            handler() {
              if (!slashRef.current.open) return true;
              enterSlashSel();
              return false;
            },
          },
          "slash-arrow-up": {
            key: "ArrowUp",
            collapsed: true,
            handler() {
              if (!slashRef.current.open) return true;
              moveSlashSel(-1);
              return false;
            },
          },
          "slash-arrow-down": {
            key: "ArrowDown",
            collapsed: true,
            handler() {
              if (!slashRef.current.open) return true;
              moveSlashSel(1);
              return false;
            },
          },
          // Enter inside a to-do item continues the to-do list (desktop parity).
          "notes-todo-enter": {
            key: "Enter",
            collapsed: true,
            format: { list: "unchecked" },
            handler(this: { quill: QuillType }, range: { index: number }) {
              if (slashRef.current.open) return true;
              const q = this.quill;
              q.insertText(range.index, "\n", "user");
              q.formatLine(range.index + 1, 1, { list: "unchecked" }, "user");
              q.setSelection(range.index + 1, 0, "silent");
              return false;
            },
          },
        },
      },
    }),
    [closeSlashMenu, enterSlashSel, moveSlashSel]
  );

  return (
    <div className="stride-note-quill space-y-3 [&_.ql-toolbar]:rounded-t-xl [&_.ql-toolbar]:border-white/10 [&_.ql-toolbar]:bg-[#12121c] [&_.ql-container]:rounded-b-xl [&_.ql-container]:border-white/10 [&_.ql-container]:bg-[#0c0c14] [&_.ql-container]:min-h-[min(420px,55vh)] [&_.ql-editor]:min-h-[min(400px,52vh)] [&_.ql-editor]:text-[15px] [&_.ql-editor]:leading-relaxed [&_.ql-editor]:text-slate-200">
      <div
        id="stride-note-toolbar"
        className="ql-toolbar ql-snow stride-note-toolbar"
        aria-label={t("noteToolbar")}
      >
        <span className="ql-formats">
          <select className="ql-header" defaultValue="">
            <option value="1" />
            <option value="2" />
            <option value="3" />
            <option value="" />
          </select>
          <select className="ql-size" defaultValue="">
            <option value="small" />
            <option value="" />
            <option value="large" />
            <option value="huge" />
          </select>
        </span>
        <span className="ql-formats">
          <button type="button" className="ql-bold" />
          <button type="button" className="ql-italic" />
          <button type="button" className="ql-underline" />
          <button type="button" className="ql-strike" />
        </span>
        <span className="ql-formats">
          <select className="ql-color" />
          <select className="ql-background" />
        </span>
        <span className="ql-formats">
          <button type="button" className="ql-list" value="ordered" />
          <button type="button" className="ql-list" value="bullet" />
          <button type="button" className="ql-list" value="unchecked" />
          <button type="button" className="ql-indent" value="-1" />
          <button type="button" className="ql-indent" value="+1" />
        </span>
        <span className="ql-formats">
          <select className="ql-align" defaultValue="">
            <option value="" />
            <option value="center" />
            <option value="right" />
            <option value="justify" />
          </select>
          <button type="button" className="ql-direction" value="rtl" />
          <button type="button" className="ql-direction" value="ltr" />
        </span>
        <span className="ql-formats">
          <button type="button" className="ql-blockquote" />
          <button type="button" className="ql-code-block" />
          <button type="button" className="ql-link" />
          <button type="button" className="ql-image" />
          <button type="button" className="ql-clean" />
        </span>
        <span className="ql-formats">
          <button type="button" className="ql-undo" aria-label={t("undo")}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path
                className="ql-stroke"
                d="M9 14 4 9l5-5"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                className="ql-stroke"
                d="M4 9h10a6 6 0 0 1 0 12h-3"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button type="button" className="ql-redo" aria-label={t("redo")}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path
                className="ql-stroke"
                d="m15 14 5-5-5-5"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                className="ql-stroke"
                d="M20 9H10a6 6 0 0 0 0 12h3"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </span>
      </div>
      <ReactQuill
        key={note.id}
        ref={handleQuillRef}
        theme="snow"
        value={html}
        onChange={onChange}
        modules={quillModules}
        formats={NOTE_EDITOR_FORMATS}
        placeholder={t("editorPlaceholder")}
      />
      {slashMenu && (
        <div
          data-testid="notes-slash-menu"
          className="stride-slash-menu"
          style={{ left: slashMenu.left, top: slashMenu.top }}
        >
          <div className="stride-slash-title">{t("insertBlock")}</div>
          {filterSlashItems(slashMenu.filter).map((it, i) => (
            <button
              key={it.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                applySlashItem(it.id);
              }}
              onMouseEnter={() => patchSlash({ sel: i })}
              className={`stride-slash-item${i === slashMenu.sel ? " is-sel" : ""}`}
            >
              <span>{lang === "ar" ? it.labelAr : it.labelEn}</span>
            </button>
          ))}
          {filterSlashItems(slashMenu.filter).length === 0 && (
            <div className="stride-slash-empty">{t("noMatches")}</div>
          )}
        </div>
      )}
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
