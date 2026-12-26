import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import { fmtDateTime } from "../../utils/timeDisplay";
import { buildTaskSummary, toDateKey } from "@stride/shared";
import ReactQuill, { Quill } from "react-quill-new";
import Delta from "quill-delta";
import "react-quill-new/dist/quill.snow.css";
import "../../notesQuillLists.css";
import { GlassPanel, FolderIcon } from "./Shared.jsx";
import { LucideIcon } from "../icons/Icons.jsx";
import { ResizableImage } from "../ResizableImage.jsx";
import DrawingCanvas from "./DrawingCanvas.jsx";
import { formatTime } from "./utils.js";
import ListDropdown from './ListDropdown';
import { matchMarkdownShortcut, filterSlashItems, SLASH_FORMATS } from "../../utils/notesMarkdown.js";
import { isDarkHex } from "../../utils/helpers";
import {
  NOTES_FONT_OPTIONS,
  NOTES_SIZE_PRESETS,
  NOTES_SIZE_MIN,
  NOTES_SIZE_MAX,
  fontLabelForStored,
  resolveFontValue,
} from "./notesToolbarFonts.js";

// --- CORE TABLE REGISTRATION (v21 Final) ---
// Modules are now registered in main.jsx via setupQuill()

/** First strong letter in line → rtl/ltr; otherwise fallback (e.g. UI locale for empty lines). */
function inferLineDirectionFromText(text, fallbackRtl) {
  const t = String(text || "").replace(/\uFEFF/g, "");
  const m = t.match(/[\u0600-\u06FFa-zA-Z]/);
  if (m) return /[\u0600-\u06FF]/.test(m[0]) ? "rtl" : "ltr";
  return fallbackRtl ? "rtl" : "ltr";
}

/** حجم النقطة/الترقيم/مربع التودو يتبع أكبر خط داخل سطر القائمة (Quill يضع الحجم على span داخل السطر وليس على li). */
function syncStrideListMarkerFontSizes(quill) {
  const root = quill?.root;
  if (!root) return;
  const editorDefaultFs = getComputedStyle(root).fontSize || "16px";
  root.querySelectorAll("li[data-list]").forEach((li) => {
    let maxPx = 0;
    for (const child of li.children) {
      if (child.classList?.contains("ql-ui")) continue;
      const walk = (el) => {
        if (!el || el.nodeType !== Node.ELEMENT_NODE) return;
        const n = parseFloat(getComputedStyle(el).fontSize);
        if (!Number.isNaN(n) && n > maxPx) maxPx = n;
        for (const c of el.children) walk(c);
      };
      walk(child);
    }
    const fs = maxPx > 0 ? `${Math.round(maxPx * 1000) / 1000}px` : editorDefaultFs;
    li.style.setProperty("--stride-list-marker-fs", fs);
  });
}

/** Todo + bullet: علامة على بداية السطر المنطقية (inset-inline-start) حسب أول حرف عربي/لاتيني. */
function syncListMarkerSideByText(quill, lineIndex, isAr) {
  const [line] = quill.getLine(lineIndex);
  if (!line?.domNode) return;
  const fmt = quill.getFormat(lineIndex, 1);
  // Whole-note RTL (Gemini): align-right blocks must keep rtl; do not flip markers from English-first char.
  if (fmt.align === "right") return;
  const L = fmt.list;
  if (L !== "checked" && L !== "unchecked" && L !== "bullet") return;
  const text = line.domNode.innerText || "";
  const targetDir = inferLineDirectionFromText(text, isAr);
  const targetAlign = targetDir === "rtl" ? "right" : "left";
  const curAlign = fmt.align && fmt.align !== "" ? fmt.align : "left";
  if (fmt.direction === targetDir && curAlign === targetAlign) return;
  quill.formatLine(lineIndex, 1, {
    direction: targetDir,
    align: targetAlign === "left" ? false : targetAlign,
  }, "silent");
}

const ARABIC_RE =
  /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\ufb50-\ufdff\ufe70-\ufefc]/;

/** Pasted HTML from ChatGPT/Gemini: centered LTR blocks → RTL + align right for Quill. */
function normalizePastedHtmlForRtlGemini(root) {
  const blocks = root.querySelectorAll("p, h1, h2, h3, h4, h5, h6, li");
  blocks.forEach((el) => {
    if (el.closest("pre")) return;
    el.setAttribute("dir", "rtl");
    const cls = new Set((el.getAttribute("class") || "").split(/\s+/).filter(Boolean));
    cls.add("ql-direction-rtl");
    cls.add("ql-align-right");
    el.setAttribute("class", [...cls].join(" "));
    const st = el.getAttribute("style");
    if (st) {
      const next = st
        .replace(/text-align\s*:\s*center\s*;?/gi, "")
        .replace(/text-align\s*:\s*left\s*;?/gi, "")
        .replace(/;\s*;/g, ";")
        .trim();
      if (next) el.setAttribute("style", next);
      else el.removeAttribute("style");
    }
  });
  root.querySelectorAll("ol, ul").forEach((el) => {
    if (el.closest("pre")) return;
    el.setAttribute("dir", "rtl");
  });
}

export default function EditorArea({
  activeNote, localContent, isRecording, recordingTime, showRecordingMenu,
  setShowRecordingMenu, folders, active, editorRef,
  isAr, bg, accent, settings, ROOT_NOTES_FOLDER_ID,
  patchNote, stopRecording, startRecording, exportToPDF, exportToPDFDirect, exportToPDFPreview, exportToWord,
  deleteAttachment, handleEditorChange, updateStore, editorSession, tasks = [], summaryMenuDefaultOpen = false,
  recentNotes = [], onCreateNote, onOpenNote
}) {

  const PROFESSIONAL_COLORS = [
    "#000000", "#434343", "#666666", "#999999", "#b7b7b7", "#cccccc", "#d9d9d9", "#efefef", "#f3f3f3", "#ffffff",
    "#980000", "#ff0000", "#ff9900", "#ffff00", "#00ff00", "#00ffff", "#4a86e8", "#0000ff", "#9900ff", "#ff00ff",
    "#e6b8af", "#f4cccc", "#fce5cd", "#fff2cc", "#d9ead3", "#d0e0e3", "#c9daf8", "#cfe2f3", "#d9d2e9", "#ead1dc",
    "#dd7e6b", "#ea9999", "#f9cb9c", "#ffe599", "#b6d7a8", "#a2c4c9", "#a4c2f4", "#9fc5e8", "#b4a7d6", "#d5a6bd",
    "#cc4125", "#e06666", "#f6b26b", "#ffd966", "#93c47d", "#76a5af", "#6d9eeb", "#6fa8dc", "#8e7cc3", "#c27ba0",
    "#a61c00", "#cc0000", "#e69138", "#f1c232", "#6aa84f", "#45818e", "#3c78d8", "#3d85c6", "#674ea7", "#a64d79",
    "#85200c", "#990000", "#b45f06", "#bf9000", "#38761d", "#134f5c", "#1155cc", "#0b5394", "#351c75", "#741b47",
    "#5b0f00", "#660000", "#783f04", "#7f6000", "#274e13", "#0c343d", "#1c4587", "#073763", "#20124d", "#4c1130"
  ];

  // --- IMAGE & METADATA HANDLERS ---
  const handleImageInsert = (blob) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const src = e.target.result;
      let x = 40;
      let y = 40;
      try {
        const quill = editorRef.current?.getEditor?.();
        const range = quill?.getSelection?.(true);
        if (quill && range) {
          const b = quill.getBounds(range.index);
          const scrollTop = scrollRef.current?.scrollTop || 0;
          x = Math.max(12, Math.round((b?.left || 12) + 8));
          y = Math.max(12, Math.round((b?.top || 12) + scrollTop + 28));
        }
      } catch (err) {
        console.error("Failed to resolve image paste position:", err);
      }
      const imgObj = {
        id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type: "image",
        src,
        x,
        y,
        width: 320,
        height: "auto",
        resizeMode: "both"
      };
      updateStore(s => ({
        ...s,
        notes: s.notes.map(n => n.id === activeNote.id ? { ...n, images: [...(n.images || []), imgObj] } : n)
      }));
    };
    reader.readAsDataURL(blob);
  };

  const patchSlash = useCallback((patch) => {
    Object.assign(slashRef.current, patch);
    const s2 = slashRef.current;
    setSlashMenu(s2.open ? { left: s2.left, top: s2.top, filter: s2.filter, sel: s2.sel } : null);
  }, []);

  const closeSlashMenu = useCallback(() => {
    patchSlash({ open: false, start: null, filter: "", sel: 0 });
  }, [patchSlash]);

  const openSlashMenu = useCallback((quill, start) => {
    const bounds = quill.getBounds(start, 1);
    const rect = quill.root.getBoundingClientRect();
    patchSlash({ open: true, start, left: rect.left + bounds.left, top: rect.top + bounds.bottom + 6, filter: "", sel: 0 });
  }, [patchSlash]);

  const applySlashItem = useCallback((itemId) => {
    const quill = editorRef.current?.getEditor?.();
    const start = slashRef.current.start;
    if (!quill || start == null) { closeSlashMenu(); return; }
    const formats = SLASH_FORMATS[itemId];
    if (!formats) { closeSlashMenu(); return; }
    const range = quill.getSelection() || { index: start + 1, length: 0 };
    const len = Math.max(1, range.index - start);
    quill.deleteText(start, len, 'user');
    quill.formatLine(start, 1, formats, 'user');
    quill.setSelection(start, 0, 'silent');
    closeSlashMenu();
  }, [editorRef, closeSlashMenu]);

  const moveSlashSel = useCallback((dir) => {
    const items = filterSlashItems(slashRef.current.filter);
    if (!items.length) return;
    const sel = (slashRef.current.sel + dir + items.length) % items.length;
    patchSlash({ sel });
  }, [patchSlash]);

  const enterSlashSel = useCallback(() => {
    const items = filterSlashItems(slashRef.current.filter);
    const it = items[slashRef.current.sel] || items[0];
    if (it) applySlashItem(it.id); else closeSlashMenu();
  }, [applySlashItem, closeSlashMenu]);

  // N02: markdown shortcuts ("- " -> bullet, "## " -> heading 2, ...) and the
  // slash menu ("/" on an empty line opens the block picker).
  useEffect(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const onTc = (delta, _old, source) => {
      if (source !== 'user') return;
      const ops = delta?.ops || [];
      const ins = ops.find((o) => typeof o.insert === 'string');
      const range = quill.getSelection();
      if (slashRef.current.open && slashRef.current.start != null) {
        const start = slashRef.current.start;
        if (!range || range.index <= start) { closeSlashMenu(); return; }
        const text = quill.getText(start, range.index - start);
        if (!text.startsWith('/') || text.includes('\n') || text.includes(' ')) { closeSlashMenu(); return; }
        patchSlash({ filter: text.slice(1), sel: 0 });
        if (!ins) return;
      }
      if (!ins || !range) return;
      const ch = ins.insert;
      if (ch === '/') {
        const [line, offset] = quill.getLine(range.index);
        const before = (line?.domNode?.textContent || '').slice(0, Math.max(0, offset - 1));
        if (before.trim() === '') openSlashMenu(quill, Math.max(0, range.index - 1));
        return;
      }
      if (ch === ' ') {
        const [line, offset] = quill.getLine(range.index);
        if (!line) return;
        const lf = line.formats ? line.formats() : {};
        if (lf.header || lf.list || lf.blockquote || lf['code-block']) return;
        const before = (line.domNode?.textContent || '').slice(0, Math.max(0, offset - 1));
        const m = matchMarkdownShortcut(before);
        if (!m) return;
        const from = range.index - m.prefix.length - 1;
        quill.deleteText(from, m.prefix.length + 1, 'user');
        quill.formatLine(from, 1, m.formats, 'user');
      }
    };
    quill.on('text-change', onTc);
    return () => quill.off('text-change', onTc);
  }, [activeNote?.id, editorRef, closeSlashMenu, openSlashMenu, patchSlash]);

  const editorModules = useMemo(() => ({
    toolbar: "#notes-toolbar",
    clipboard: {
      matchVisual: false,
      // Quill convert() لا يقرأ data-list-style من <li> — بدونه كل القوائم المرقّمة تُعرض كأرقام غربية فقط بعد التحميل.
      matchers: [
        [
          "li",
          (node, delta) => {
            const style = node.getAttribute?.("data-list-style");
            if (!style || !delta?.ops?.length) return delta;
            const ops = delta.ops.map((op) => {
              if (
                typeof op.insert === "string" &&
                op.insert === "\n" &&
                op.attributes &&
                op.attributes.list != null &&
                op.attributes["list-style"] == null
              ) {
                return {
                  ...op,
                  attributes: { ...op.attributes, "list-style": style },
                };
              }
              return op;
            });
            return new Delta(ops);
          },
        ],
      ],
    },
    table: true,
    keyboard: {
      bindings: {
        'table-enter': {
          key: 'Enter',
          format: ['table'],
          handler: function (range, context) {
            this.quill.insertText(range.index, '\n', 'user');
            this.quill.setSelection(range.index + 1, 'silent');
            return false;
          }
        },
        'slash-escape': {
          key: 'Escape',
          handler: function () {
            if (!slashRef.current.open) return true;
            closeSlashMenu();
            return false;
          }
        },
        'slash-enter': {
          key: 'Enter',
          collapsed: true,
          handler: function () {
            if (!slashRef.current.open) return true;
            enterSlashSel();
            return false;
          }
        },
        'slash-arrow-up': {
          key: 'ArrowUp',
          collapsed: true,
          handler: function () {
            if (!slashRef.current.open) return true;
            moveSlashSel(-1);
            return false;
          }
        },
        'slash-arrow-down': {
          key: 'ArrowDown',
          collapsed: true,
          handler: function () {
            if (!slashRef.current.open) return true;
            moveSlashSel(1);
            return false;
          }
        },
        'notes-todo-enter': {
          key: 'Enter',
          collapsed: true,
          format: { list: 'unchecked' },
          handler: function (range) {
            const [line, offset] = this.quill.getLine(range.index);
            const formats = { ...line.formats(), list: 'unchecked' };
            const delta = new Delta().retain(range.index).insert('\n', formats)
              .retain(line.length() - offset - 1).retain(1, { list: 'unchecked' });
            this.quill.updateContents(delta, 'user');
            this.quill.setSelection(range.index + 1, 'silent');
            this.quill.scrollSelectionIntoView();
            return false;
          }
        },
        'notes-todo-enter-checked': {
          key: 'Enter',
          collapsed: true,
          format: { list: 'checked' },
          handler: function (range) {
            const [line, offset] = this.quill.getLine(range.index);
            const formats = { ...line.formats(), list: 'unchecked' };
            const delta = new Delta().retain(range.index).insert('\n', formats)
              .retain(line.length() - offset - 1).retain(1, { list: 'unchecked' });
            this.quill.updateContents(delta, 'user');
            this.quill.setSelection(range.index + 1, 'silent');
            this.quill.scrollSelectionIntoView();
            return false;
          }
        },
        'notes-todo-backspace-empty': {
          key: 'Backspace',
          collapsed: true,
          offset: 0,
          empty: true,
          format: { list: 'unchecked' },
          handler: function (range) {
            const [line] = this.quill.getLine(range.index);
            const idx = this.quill.getIndex(line);
            this.quill.formatLine(range.index, 1, { list: false, 'list-style': false }, 'user');
            if (idx > 0) {
              this.quill.deleteText(idx - 1, 1, 'user');
              this.quill.setSelection(Math.max(0, idx - 1), 'silent');
            }
            return false;
          }
        },
        'notes-todo-backspace-empty-checked': {
          key: 'Backspace',
          collapsed: true,
          offset: 0,
          empty: true,
          format: { list: 'checked' },
          handler: function (range) {
            const [line] = this.quill.getLine(range.index);
            const idx = this.quill.getIndex(line);
            this.quill.formatLine(range.index, 1, { list: false, 'list-style': false }, 'user');
            if (idx > 0) {
              this.quill.deleteText(idx - 1, 1, 'user');
              this.quill.setSelection(Math.max(0, idx - 1), 'silent');
            }
            return false;
          }
        },
      }
    },
    imageDropAndPaste: {
      handler: (dataUrl, type, imageData) => {
        try {
          const maybeBlob = imageData?.toBlob?.();
          if (maybeBlob && typeof maybeBlob.then === "function") {
            maybeBlob.then((blob) => {
              if (blob) handleImageInsert(blob);
            }).catch((err) => {
              console.error("Image paste failed (async toBlob):", err);
            });
            return false;
          }
          if (maybeBlob) {
            handleImageInsert(maybeBlob);
            return false;
          }

          const fallbackFile = imageData?.toFile?.();
          if (fallbackFile) {
            handleImageInsert(fallbackFile);
            return false;
          }
        } catch (err) {
          console.error("Image paste failed:", err);
        }
        return false;
      }
    },
    history: { delay: 500, maxStack: 500, userOnly: true }
  }), [activeNote?.id, closeSlashMenu, enterSlashSel, moveSlashSel]);

  const editorFormats = [
    'header', 'font', 'size', 'bold', 'italic', 'underline', 'strike', 'blockquote',
    'list', 'indent', 'link', 'image', 'color', 'background', 'align', 'direction', 'code-block',
    'table', 'table-container', 'table-row', 'cell-background', 'cell-width', 'cell-border-color', 'cell-border-width',
    'list-style', 'note-attachment'
  ];

  const [drawingActive, setDrawingActive] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFormatOpen, setMobileFormatOpen] = useState(false);
  const [showGridPicker, setShowGridPicker] = useState(false);
  const [showPdfMenu, setShowPdfMenu] = useState(false);
  // Stage 7 Batch C (Z32): insert a task summary into the note.
  const [showSummaryMenu, setShowSummaryMenu] = useState(summaryMenuDefaultOpen);
  const [summaryRange, setSummaryRange] = useState("next7");
  const [summarySort, setSummarySort] = useState("dueDate");
  const [summaryMax, setSummaryMax] = useState(25);

  const insertTaskSummary = () => {
    const quill = editorRef.current?.getEditor?.();
    if (!quill) return;
    const dayKey = toDateKey();
    const opts = { sort: summarySort, maxItems: summaryMax, lang: isAr ? "ar" : "en" };
    if (summaryRange === "today") { opts.from = dayKey; opts.to = dayKey; }
    if (summaryRange === "next7") { opts.from = dayKey; opts.to = toDateKey(new Date(Date.now() + 6 * 86400000)); }
    const summaryTasks = (tasks || []).map((tk) => ({
      id: tk.id, title: tk.title, listId: tk.folderId ?? null, tags: tk.tags || [],
      priority: tk.priority ?? null, dueDate: tk.dueDate ?? null,
      status: (tk.done || tk.status === "done") ? "done" : "open",
      createdAt: tk.createdAt ?? null, order: tk.order ?? null,
    }));
    const lines = buildTaskSummary(summaryTasks, opts, dayKey);
    const range = quill.getSelection(true) || { index: quill.getLength() - 1 };
    quill.insertText(range.index, lines.join("\n") + "\n", "user");
    setShowSummaryMenu(false);
  };
  const [hoverGrid, setHoverGrid] = useState({ r: 0, c: 0 });

  // Word-style Professional Palette
  const WORD_PALETTE = [
    { name: 'None', color: 'transparent' },
    { name: 'Dark', color: '#1e293b' },
    { name: 'Slate', color: '#334155' },
    { name: 'Office Blue', color: '#1e40af' },
    { name: 'Soft Blue', color: '#3b82f6' },
    { name: 'Office Green', color: '#065f46' },
    { name: 'Soft Green', color: '#10b981' },
    { name: 'Office Red', color: '#991b1b' },
    { name: 'Soft Red', color: '#ef4444' },
    { name: 'Amber', color: '#b45309' },
    { name: 'Purple', color: '#6d28d9' },
    { name: 'Pink', color: '#be185d' }
  ];


  // --- LIST SYSTEM STATE ---
  const [bulletMenuOpen, setBulletMenuOpen] = useState(false);
  const [numberMenuOpen, setNumberMenuOpen] = useState(false);
  const [activeBulletStyle, setActiveBulletStyle] = useState('circle');
  const [activeNumberStyle, setActiveNumberStyle] = useState('english-numbers');
  const [alignMenuOpen, setAlignMenuOpen] = useState(false);
  const [fontMenuOpen, setFontMenuOpen] = useState(false);
  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);
  const defaultToolbarFont = NOTES_FONT_OPTIONS.find((o) => o.label === "Inter")?.value ?? NOTES_FONT_OPTIONS[0]?.value ?? "";
  const [toolbarFontLabel, setToolbarFontLabel] = useState(() => (isAr ? "الخط" : "Inter"));
  const [toolbarFontValue, setToolbarFontValue] = useState(defaultToolbarFont);
  const [toolbarSizeLabel, setToolbarSizeLabel] = useState("16px");
  const [sizeCustomDraft, setSizeCustomDraft] = useState("16");

  // N02: markdown shortcuts + slash menu state. slashRef is the mutable truth
  // the Quill bindings read; slashMenu is its render mirror.
  const slashRef = useRef({ open: false, start: null, left: 0, top: 0, filter: "", sel: 0 });
  const [slashMenu, setSlashMenu] = useState(null);
  const listPreviewBaselineRef = useRef(null);
  const attachInputRef = useRef(null);

  const captureListPreviewBaseline = useCallback(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const range = quill.getSelection(true);
    if (!range) return;
    const fmt = quill.getFormat(range);
    listPreviewBaselineRef.current = {
      listStyle: fmt['list-style'],
      direction: fmt.direction,
      align: fmt.align,
    };
  }, []);

  const endListPreview = useCallback(() => {
    const b = listPreviewBaselineRef.current;
    if (!b || !editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const range = quill.getSelection(true);
    if (!range) return;
    const payload = {};
    if (b.listStyle) payload['list-style'] = b.listStyle;
    else payload['list-style'] = false;
    payload.direction = b.direction || 'ltr';
    payload.align = b.align || false;
    quill.formatLine(range.index, Math.max(1, range.length), payload, 'silent');
  }, []);

  // --- SMART BIDI & LIST HELPERS ---
  const applyListStyle = useCallback((mode, styleItem) => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const range = quill.getSelection(true);
    if (!range) return;

    const len = Math.max(1, range.length);
    const [line] = quill.getLine(range.index);
    const lineText = line?.domNode ? (line.domNode.innerText || "") : "";
    const dir =
      mode === "bullet"
        ? inferLineDirectionFromText(lineText, isAr)
        : styleItem.rtl
          ? "rtl"
          : "ltr";
    quill.formatLine(range.index, len, {
      list: mode,
      'list-style': styleItem.id,
      direction: dir,
      align: dir === "rtl" ? "right" : false,
    }, 'user');

    listPreviewBaselineRef.current = null;
    if (mode === 'bullet') {
      setActiveBulletStyle(styleItem.id);
      setBulletMenuOpen(false);
    } else {
      setActiveNumberStyle(styleItem.id);
      setNumberMenuOpen(false);
    }
  }, [activeNote?.id, isAr]);

  const previewListStyle = useCallback((mode, styleItem) => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const range = quill.getSelection(true);
    if (!range) return;
    if (!styleItem) {
      endListPreview();
      return;
    }
    const [line] = quill.getLine(range.index);
    const lineText = line?.domNode ? (line.domNode.innerText || "") : "";
    const dir =
      mode === "bullet"
        ? inferLineDirectionFromText(lineText, isAr)
        : styleItem.rtl
          ? "rtl"
          : "ltr";
    quill.formatLine(range.index, Math.max(1, range.length), 'list-style', styleItem.id, 'silent');
    quill.formatLine(range.index, Math.max(1, range.length), 'direction', dir, 'silent');
    quill.formatLine(range.index, Math.max(1, range.length), 'align', dir === "rtl" ? "right" : false, 'silent');
  }, [endListPreview, isAr]);

  const insertTodoList = useCallback(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const range = quill.getSelection(true);
    if (!range) return;
    const [line] = quill.getLine(range.index);
    const lineText = line?.domNode ? (line.domNode.innerText || "") : "";
    const dir = inferLineDirectionFromText(lineText, isAr);
    quill.formatLine(range.index, Math.max(1, range.length), {
      list: "unchecked",
      direction: dir,
      align: dir === "rtl" ? "right" : false,
      "list-style": false,
    }, "user");
  }, [isAr]);

  // Helper to apply the Gemini-style manual DOM alignment that the user liked
  const applyManualDOMAlignment = useCallback((val, quillInstance = null) => {
    const quill = quillInstance || editorRef.current?.getEditor();
    if (!quill) return;
    const editor = quill.root;
    const ALL_BLOCKS = "p, h1, h2, h3, h4, h5, h6, blockquote, li[data-list]";

    requestAnimationFrame(() => {
      editor.querySelectorAll(ALL_BLOCKS).forEach((el) => {
        if (val === "right") {
          el.classList.add("ql-direction-rtl", "ql-align-right");
          el.style.direction = "rtl";
          el.style.textAlign = "right";
          el.style.unicodeBidi = "embed";
        } else if (val === "left") {
          el.classList.remove("ql-direction-rtl", "ql-align-right", "ql-align-center", "ql-align-justify");
          el.style.direction = "ltr";
          el.style.textAlign = "left";
          el.style.unicodeBidi = "";
        } else if (val === "center") {
          el.classList.remove("ql-direction-rtl", "ql-align-right", "ql-align-justify");
          el.classList.add("ql-align-center");
          el.style.direction = "";
          el.style.textAlign = "center";
          el.style.unicodeBidi = "";
        } else if (val === "justify") {
          el.classList.remove("ql-direction-rtl", "ql-align-right", "ql-align-center");
          el.classList.add("ql-align-justify");
          el.style.direction = "";
          el.style.textAlign = "justify";
          el.style.unicodeBidi = "";
        }
      });
      // Flip list containers
      editor.querySelectorAll("ol, ul").forEach((list) => {
        list.style.direction = (val === "right") ? "rtl" : (val === "left" ? "ltr" : "");
      });
    });
  }, []);

  const getWholeNoteFormats = useCallback((val) => {
    return val === "right" ? { align: "right", direction: "rtl" } :
      val === "center" ? { align: "center", direction: false } :
      val === "justify" ? { align: "justify", direction: false } :
      { align: false, direction: "ltr" };
  }, []);

  const applyWholeNoteAlignment = useCallback((quill, val, source = "silent") => {
    if (!quill) return;
    const docLen = Math.max(1, quill.getLength() - 1);
    const allLines = quill.getLines(0, docLen);
    const formats = getWholeNoteFormats(val || "left");
    allLines.forEach((line) => {
      const idx = quill.getIndex(line);
      quill.formatLine(idx, 1, formats, source);
    });
  }, [getWholeNoteFormats]);

  const applyAlign = useCallback((val) => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    applyWholeNoteAlignment(quill, val, "user");

    // Apply the visual "Gemini-style" manual DOM fix
    applyManualDOMAlignment(val, quill);
    
    // Save preference and HTML
    if (activeNote) {
      patchNote(activeNote.id, { noteAlign: val });
      setTimeout(() => {
        handleEditorChange(quill.root.innerHTML);
      }, 50);
    }

    setAlignMenuOpen(false);
  }, [activeNote, patchNote, handleEditorChange, applyManualDOMAlignment, applyWholeNoteAlignment]);

  // Apply note alignment immediately on open to avoid default-then-switch flicker.
  useLayoutEffect(() => {
    if (!editorRef.current || !activeNote?.id) return;
    const quill = editorRef.current.getEditor();
    const alignVal = activeNote.noteAlign || "left";
    quill.root.style.direction = alignVal === "right" ? "rtl" : "ltr";
    quill.root.style.textAlign = alignVal === "right" ? "right" : alignVal === "center" ? "center" : alignVal === "justify" ? "justify" : "left";
    applyWholeNoteAlignment(quill, alignVal, "silent");
    applyManualDOMAlignment(alignVal, quill);
  }, [activeNote?.id, activeNote?.noteAlign, applyManualDOMAlignment, applyWholeNoteAlignment]);

  const applyToolbarFont = useCallback((value) => {
    if (!editorRef.current || !value) return;
    const quill = editorRef.current.getEditor();
    const range = quill.getSelection(true);
    if (!range) return;
    quill.format("font", value, "user");
    setToolbarFontValue(value);
    const lbl = NOTES_FONT_OPTIONS.find((o) => o.value === value)?.label;
    if (lbl) setToolbarFontLabel(lbl);
    setFontMenuOpen(false);
  }, []);

  const applyToolbarSize = useCallback((px) => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const range = quill.getSelection(true);
    if (!range) return;
    let n = Math.round(Number(px));
    if (Number.isNaN(n)) return;
    n = Math.min(NOTES_SIZE_MAX, Math.max(NOTES_SIZE_MIN, n));
    const v = `${n}px`;
    quill.format("size", v, "user");
    setToolbarSizeLabel(v);
    setSizeCustomDraft(String(n));
    setSizeMenuOpen(false);
  }, []);

  useEffect(() => {
    if (!sizeMenuOpen) return;
    const m = /^(\d+)px$/.exec(toolbarSizeLabel);
    if (!m) return;
    const n = parseInt(m[1], 10);
    if (n > NOTES_SIZE_MAX) setSizeCustomDraft(String(NOTES_SIZE_MAX));
  }, [sizeMenuOpen, toolbarSizeLabel]);

  const clearFormatting = useCallback(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const range = quill.getSelection(true);
    if (!range) return;
    quill.removeFormat(range.index, range.length, 'user');
  }, []);

  const insertAttachmentsFromFiles = useCallback((fileList) => {
    if (!editorRef.current || !fileList?.length) return;
    const quill = editorRef.current.getEditor();
    let range = quill.getSelection(true);
    if (!range) {
      const len = quill.getLength();
      range = { index: Math.max(0, len - 1), length: 0 };
      quill.setSelection(range.index, 'silent');
    }
    const files = Array.from(fileList);
    (async () => {
      let idx = range.index;
      for (const file of files) {
        const src = await new Promise((resolve, reject) => {
          const r = new FileReader();
          r.onload = () => resolve(r.result);
          r.onerror = reject;
          r.readAsDataURL(file);
        });
        const q = editorRef.current?.getEditor();
        if (!q) break;
        q.insertEmbed(idx, 'note-attachment', {
          name: file.name,
          size: file.size,
          src,
          mime: file.type || '',
        }, 'user');
        idx += 1;
        q.setSelection(idx, 'silent');
      }
    })().catch(() => { });
  }, []);

  // --- SMART BIDI AUTO-DETECTION ---
  useEffect(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();

    const handleTextChange = (delta, oldDelta, source) => {
      if (source !== 'user') return;
      // Selection is often not updated until after this callback; defer so getLine uses the right caret.
      queueMicrotask(() => {
        const range = quill.getSelection();
        if (!range) return;

        const [line] = quill.getLine(range.index);
        if (!line || !line.domNode) return;

        const text = line.domNode.innerText || "";
        const currentFormats = quill.getFormat(range.index, 1);
        const listFmt = currentFormats.list;

        // Todo + bullet: نفس منطق inset-inline-start — except explicit whole-note RTL (align right).
        if (listFmt === 'checked' || listFmt === 'unchecked' || listFmt === 'bullet') {
          if (currentFormats.align !== "right") {
            syncListMarkerSideByText(quill, range.index, isAr);
          }
          return;
        }

        if (text.length === 0) return;

        // Whole-note alignment is an explicit user choice; don't auto-flip direction/alignment.
        if (activeNote?.noteAlign) return;

        // Right-aligned blocks are explicit RTL authoring; do not flip to LTR when English is typed.
        if (currentFormats.align === "right") return;

        const firstStrong = text.match(/[\u0600-\u06FFa-zA-Z]/);
        if (firstStrong) {
          const isArabicChar = /[\u0600-\u06FF]/.test(firstStrong[0]);
          if (currentFormats['list-style']) return;

          const targetDir = isArabicChar ? 'rtl' : 'ltr';
          const targetAlign = isArabicChar ? 'right' : 'left';

          if (currentFormats.direction !== targetDir) {
            quill.formatLine(range.index, 1, {
              direction: targetDir,
              align: targetAlign === 'left' ? false : targetAlign,
            }, 'silent');

            if (currentFormats.list) {
              const currentStyle = currentFormats['list-style'];
              const isSpecialized = currentStyle && currentStyle !== 'english-numbers' && currentStyle !== 'arabic-indic-numbers' && currentStyle !== 'circle';

              if (!isSpecialized) {
                const defaultStyle = isArabicChar ?
                  (currentFormats.list === 'ordered' ? 'arabic-indic-numbers' : 'circle') :
                  (currentFormats.list === 'ordered' ? 'english-numbers' : 'circle');

                if (currentStyle !== defaultStyle) {
                  quill.formatLine(range.index, 1, 'list-style', defaultStyle, 'silent');
                }
              }
            }
          }
        }
      });
    };

    quill.on('text-change', handleTextChange);
    return () => quill.off('text-change', handleTextChange);
  }, [activeNote?.id, activeNote?.noteAlign, isAr]);

  useEffect(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    let timeoutId = null;
    const onAnyTextChange = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        syncStrideListMarkerFontSizes(quill);
      }, 300);
    };
    quill.on("text-change", onAnyTextChange);
    queueMicrotask(() => syncStrideListMarkerFontSizes(quill));
    return () => {
      quill.off("text-change", onAnyTextChange);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [activeNote?.id]);

  useEffect(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const onSel = (range) => {
      if (!range) return;
      const fmt = quill.getFormat(range);
      if (fmt.list === 'bullet' && fmt['list-style']) setActiveBulletStyle(fmt['list-style']);
      if (fmt.list === 'ordered' && fmt['list-style']) setActiveNumberStyle(fmt['list-style']);
      queueMicrotask(() => {
        if ((fmt.list === 'checked' || fmt.list === 'unchecked' || fmt.list === 'bullet') && fmt.align !== "right") {
          syncListMarkerSideByText(quill, range.index, isAr);
        }
      });
      if (fmt.font != null && fmt.font !== "") {
        const resolved = resolveFontValue(fmt.font);
        setToolbarFontValue(resolved);
        const lbl = fontLabelForStored(fmt.font);
        if (lbl) setToolbarFontLabel(lbl);
      }
      if (fmt.size && typeof fmt.size === "string") {
        setToolbarSizeLabel(fmt.size);
        const m = /^(\d+)px$/.exec(fmt.size);
        if (m) setSizeCustomDraft(m[1]);
      }
    };
    quill.on('selection-change', onSel);
    return () => quill.off('selection-change', onSel);
  }, [activeNote?.id, isAr]);

  // إغلاق قوائم الأنماط/المحاذاة/الخط/الحجم عند النقر خارجها (مع استثناء زر الفتح حتى يعمل التبديل)
  useEffect(() => {
    if (!numberMenuOpen && !bulletMenuOpen && !alignMenuOpen && !fontMenuOpen && !sizeMenuOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setNumberMenuOpen(false);
        setBulletMenuOpen(false);
        setAlignMenuOpen(false);
        setFontMenuOpen(false);
        setSizeMenuOpen(false);
      }
    };
    const onDocDown = (e) => {
      const t = e.target;
      if (t.closest?.(".list-dropdown-menu")) return;
      if (t.closest?.(".notes-align-menu")) return;
      if (t.closest?.(".notes-toolbar-flyout")) return;
      if (t.closest?.("[data-notes-popover-trigger]")) return;
      setNumberMenuOpen(false);
      setBulletMenuOpen(false);
      setAlignMenuOpen(false);
      setFontMenuOpen(false);
      setSizeMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDocDown, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDocDown, true);
    };
  }, [numberMenuOpen, bulletMenuOpen, alignMenuOpen, fontMenuOpen, sizeMenuOpen]);

  // Table Context UI State (Quill 2.0 Native)
  const [tableContext, setTableContext] = useState({ visible: false, x: 0, y: 0, node: null, container: null, fullRect: null });
  const [resizing, setResizing] = useState(null); // {type: 'col' | 'table', node, startX, startY, ...}
  const [showTableMenu, setShowTableMenu] = useState(false);

  useEffect(() => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();

    // --- SELECTION CHANGE LISTENER (DISCOVER TOOLS) ---
    const checkSelection = (range) => {
      if (!range) {
        setTableContext(prev => ({ ...prev, visible: false }));
        return;
      }
      const [line] = quill.getLine(range.index);
      if (line && line.domNode) {
        const cell = line.domNode.closest('td, th');
        const container = line.domNode.closest('.ql-table-container');

        if (container && cell) {
          const scrollContainer = scrollRef.current;
          const containerRect = container.getBoundingClientRect();
          const scrollRect = scrollContainer.getBoundingClientRect();

          setTableContext({
            visible: true,
            x: containerRect.right - scrollRect.left + scrollContainer.scrollLeft - 35,
            y: containerRect.top - scrollRect.top + scrollContainer.scrollTop - 20,
            node: cell,
            container: container,
            fullRect: {
              left: containerRect.left - scrollRect.left + scrollContainer.scrollLeft,
              top: containerRect.top - scrollRect.top + scrollContainer.scrollTop,
              width: containerRect.width,
              height: containerRect.height,
              right: containerRect.right - scrollRect.left + scrollContainer.scrollLeft,
              bottom: containerRect.bottom - scrollRect.top + scrollContainer.scrollTop
            }
          });
        } else {
          setTableContext(prev => ({ ...prev, visible: false }));
        }
      }
    };

    const handlePaste = (e) => {
      const range = quill.getSelection();
      if (!range) return;

      const [line] = quill.getLine(range.index);
      if (!line || !line.domNode) return;

      const cell = line.domNode.closest('td, th');
      if (!cell) return;

      const clipboardData = e.clipboardData || window.clipboardData;
      const pastedText = clipboardData.getData('text');

      if (!pastedText || pastedText.trim().length < 2) return;

      // --- ADVANCED SMART PASTE LOGIC (v2.6 REDUX) ---
      // Use a universal regex for any space-like character (Unicode + Tabs)
      const universalSeparator = /[\s\t\n\u00A0\u1680​\u180e\u2000-\u200a\u202f\u205f\u3000\ufeff]+/;

      // 1. Initial split by structural delimiters (Tabs, Double Spaces, Newlines)
      let parts = pastedText.split(/\t|\r?\n| {2,}/).map(p => p.trim()).filter(p => p !== "");

      // 2. Aggressive split for Arabic headers and single spaces
      if (parts.length <= 1) {
        const words = pastedText.trim().split(universalSeparator).filter(w => w.length > 0);
        const row = cell.parentElement;
        const totalCols = row ? row.cells.length : 0;
        const currentIdx = cell.cellIndex;
        const remaining = totalCols - currentIdx;

        // If words count fits anywhere from 2 to the remaining columns
        if (words.length > 1 && words.length <= remaining && words.length <= 10) {
          parts = words;
        }
      }

      if (parts.length > 1) {
        e.preventDefault();
        e.stopPropagation();

        let i = 0;
        let currentNode = cell;
        while (i < parts.length && currentNode) {
          const blot = Quill.find(currentNode);
          if (blot) {
            const index = quill.getIndex(blot);
            // Deep clear of cell content
            quill.deleteText(index, currentNode.innerText.length + 2, 'user');
            // Force insert text as a new block to ensure proper rendering
            quill.insertText(index, parts[i], 'user');
          }
          currentNode = currentNode.nextElementSibling;
          i++;
        }
        // Force selection update to refresh UI
        quill.setSelection(quill.getIndex(Quill.find(cell)), 0);
        console.log("Stride: Auto-distributed " + parts.length + " items across table columns.");
      }
    };

    quill.root.addEventListener('paste', handlePaste, true);
    quill.on('selection-change', checkSelection);

    return () => {
      quill.off('selection-change', checkSelection);
      quill.root.removeEventListener('paste', handlePaste, true);
    };
  }, [active, showTableMenu]);

  // Gemini/ChatGPT HTML paste → RTL blocks (when Arabic in clipboard or Arabic UI).
  useEffect(() => {
    if (!editorRef?.current) return;
    const quill = editorRef.current.getEditor();
    if (!quill?.root) return;

    const onPaste = (e) => {
      if (e.defaultPrevented) return;
      const target = e.target;
      if (!target || !quill.root.contains(target)) return;
      if (target.closest?.("td, th")) return;

      const cd = e.clipboardData || window.clipboardData;
      const html = cd?.getData("text/html") || "";
      const plain = cd?.getData("text/plain") || "";
      if (!html || html.length < 10) return;
      if (/<table[\s>]/i.test(html)) return;
      if (!ARABIC_RE.test(html) && !ARABIC_RE.test(plain) && !isAr) return;

      e.preventDefault();
      e.stopPropagation();

      let body;
      try {
        body = new DOMParser().parseFromString(html, "text/html").body;
      } catch {
        const range = quill.getSelection(true);
        if (range) quill.insertText(range.index, plain, "user");
        return;
      }

      normalizePastedHtmlForRtlGemini(body);
      const out = body.innerHTML;
      const range = quill.getSelection(true);
      if (!range) return;

      let delta;
      try {
        delta = quill.clipboard.convert({ html: out });
      } catch {
        quill.insertText(range.index, plain, "user");
        return;
      }

      quill.updateContents(new Delta().retain(range.index).delete(range.length).concat(delta), "user");
      if (activeNote?.noteAlign) {
        applyWholeNoteAlignment(quill, activeNote.noteAlign, "silent");
        applyManualDOMAlignment(activeNote.noteAlign, quill);
      }
      const end = range.index + delta.length();
      quill.setSelection(end, "silent");
      queueMicrotask(() => syncStrideListMarkerFontSizes(quill));
    };

    quill.root.addEventListener("paste", onPaste, true);
    return () => quill.root.removeEventListener("paste", onPaste, true);
  }, [activeNote?.id, activeNote?.noteAlign, isAr, active, applyWholeNoteAlignment, applyManualDOMAlignment]);

  // --- MOUSE TRACKING FOR TOOLS & RESIZING ---
  const handleEditorMouseMove = (e) => {
    if (resizing) {
      const deltaX = e.clientX - resizing.startX;
      const deltaY = e.clientY - (resizing.startY || 0);

      if (resizing.type === 'col') {
        const newWidth = Math.max(40, resizing.startWidth + deltaX);
        resizing.node.style.width = newWidth + 'px';
      } else if (resizing.type === 'total') {
        const newWidth = Math.max(100, resizing.startWidth + deltaX);
        const newHeight = Math.max(40, resizing.startHeight + deltaY);
        resizing.container.style.width = newWidth + 'px';
        resizing.container.style.height = newHeight + 'px';
      } else if (resizing.type === 'move') {
        // Absolute movement logic
        const currentTop = tableContext.fullRect.top;
        const currentLeft = tableContext.fullRect.left;
        resizing.container.style.position = 'relative';
        resizing.container.style.top = deltaY + 'px';
        resizing.container.style.left = deltaX + 'px';
      }
      return;
    }

    // --- HOVER-BASED TOOLS (Reliable) ---
    const target = e.target;
    // Enhanced detection for Quill 2.0
    const cell = target.closest('td, th');
    const container = target.closest('.ql-table-container, table');

    if (container) {
      const actualContainer = container.classList.contains('ql-table-container') ? container : container.closest('.ql-table-container');
      if (!actualContainer) return;

      const scrollContainer = scrollRef.current;
      const containerRect = actualContainer.getBoundingClientRect();
      const scrollRect = scrollContainer.getBoundingClientRect();

      setTableContext({
        visible: true,
        x: containerRect.right - scrollRect.left + scrollContainer.scrollLeft - 35,
        y: containerRect.top - scrollRect.top + scrollContainer.scrollTop - 20,
        node: cell || actualContainer.querySelector('td'),
        container: actualContainer,
        fullRect: {
          left: containerRect.left - scrollRect.left + scrollContainer.scrollLeft,
          top: containerRect.top - scrollRect.top + scrollContainer.scrollTop,
          width: containerRect.width,
          height: containerRect.height,
          right: containerRect.right - scrollRect.left + scrollContainer.scrollLeft,
          bottom: containerRect.bottom - scrollRect.top + scrollContainer.scrollTop
        }
      });
    } else {
      if (!showTableMenu && !resizing) {
        setTableContext(prev => ({ ...prev, visible: false }));
      }
    }
  };


  const handleEditorMouseUp = () => {
    if (resizing) {
      const quill = editorRef.current.getEditor();
      if (resizing.type === 'col') {
        const finalWidth = parseInt(resizing.node.style.width);
        const blot = Quill.find(resizing.node);
        if (blot) {
          quill.setSelection(quill.getIndex(blot), 1);
          quill.format('cell-width', finalWidth + 'px');
        }
      } else if (resizing.type === 'total') {
        // Persistent sizing could be added here
      }
      setResizing(null);
    }
  };


  const handleEditorMouseDown = (e) => {
    // Check if clicking near right border of a cell
    if (e.target.tagName === 'TD' || e.target.tagName === 'TH') {
      const rect = e.target.getBoundingClientRect();
      const isNearRight = (rect.right - e.clientX) < 10;
      if (isNearRight) {
        setResizing({
          type: 'col',
          node: e.target,
          startX: e.clientX,
          startWidth: rect.width
        });
        e.preventDefault();
      }
    }
  };

  const startTotalResize = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setResizing({
      type: 'total',
      container: tableContext.container,
      startX: e.clientX,
      startY: e.clientY,
      startWidth: tableContext.fullRect.width,
      startHeight: tableContext.fullRect.height
    });
  };

  const startTableMove = (e) => {
    e.stopPropagation();
    e.preventDefault();
    setResizing({
      type: 'move',
      container: tableContext.container,
      startX: e.clientX,
      startY: e.clientY
    });
  };



  // Native Table operations for Quill 2.0
  const tableOp = (type) => {
    if (!editorRef.current) return;
    const quill = editorRef.current.getEditor();
    const table = quill.getModule('table');
    if (!table) return;

    switch (type) {
      case 'insert-row-above': table.insertRowAbove(); break;
      case 'insert-row-below': table.insertRowBelow(); break;
      case 'insert-col-left': table.insertColumnLeft(); break;
      case 'insert-col-right': table.insertColumnRight(); break;
      case 'delete-row': table.deleteRow(); break;
      case 'delete-col': table.deleteColumn(); break;
      case 'delete-table': table.deleteTable(); break;
      case 'set-bg':
        quill.format('cell-background', arguments[1]);
        break;
      case 'set-border-color':
        quill.format('cell-border-color', arguments[1]);
        break;
      case 'set-border-width':
        quill.format('cell-border-width', arguments[1]);
        break;
      case 'resize-col':
        const currentWidth = parseInt(tableContext.node?.style.width || '100');
        const newWidth = arguments[1] === 'grow' ? currentWidth + 20 : Math.max(40, currentWidth - 20);
        quill.format('cell-width', newWidth + 'px');
        break;
      case 'distribute-headers':
        const currentText = tableContext.node?.innerText || '';
        // Split by spaces, tabs, or newlines
        const parts = currentText.split(/[\s\t\n]+/).filter(p => p.trim() !== "");
        if (parts.length > 1) {
          // Clear current cell
          quill.deleteText(quill.getIndex(Quill.find(tableContext.node)), currentText.length);
          // Insert parts into subsequent cells
          let i = 0;
          let node = tableContext.node;
          while (i < parts.length && node) {
            const nodeBlot = Quill.find(node);
            if (nodeBlot) {
              const idx = quill.getIndex(nodeBlot);
              quill.insertText(idx, parts[i], 'user');
            }
            // Move to next cell in row
            node = node.nextElementSibling;
            i++;
          }
        }
        break;
    }

    // Refresh UI
    setTimeout(() => {
      const range = quill.getSelection();
      if (range) quill.setSelection(range.index, range.length);
    }, 100);
  };


  const scrollRef = useRef(null);

  // --- UNIFIED HISTORY (METADATA) ---
  const [metadataHist, setMetadataHist] = useState([]);
  const [metadataRedoHist, setMetadataRedoHist] = useState([]);

  // Snapshots images and drawing only
  const pushMetadataHistory = () => {
    const snap = {
      images: JSON.parse(JSON.stringify(activeNote.images || [])),
      drawing: JSON.parse(JSON.stringify(activeNote.drawing || null))
    };
    setMetadataHist(h => [...h, snap]);
    setMetadataRedoHist([]);
  };

  const undoMetadata = () => {
    if (metadataHist.length === 0) return false;
    const current = {
      images: JSON.parse(JSON.stringify(activeNote.images || [])),
      drawing: JSON.parse(JSON.stringify(activeNote.drawing || null))
    };
    const prev = metadataHist[metadataHist.length - 1];
    setMetadataRedoHist(r => [...r, current]);
    setMetadataHist(h => h.slice(0, -1));
    patchNote(activeNote.id, { images: prev.images, drawing: prev.drawing });
    return true;
  };

  const redoMetadata = () => {
    if (metadataRedoHist.length === 0) return false;
    const current = {
      images: JSON.parse(JSON.stringify(activeNote.images || [])),
      drawing: JSON.parse(JSON.stringify(activeNote.drawing || null))
    };
    const next = metadataRedoHist[metadataRedoHist.length - 1];
    setMetadataHist(h => [...h, current]);
    setMetadataRedoHist(r => r.slice(0, -1));
    patchNote(activeNote.id, { images: next.images, drawing: next.drawing });
    return true;
  };

  // Global Keyboard listener for unified Undo/Redo
  useEffect(() => {
    const handleGlobalKey = (e) => {
      const inEditor = e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable;
      if (!(e.ctrlKey || e.metaKey)) return;

      if (e.key.toLowerCase() === 'z') {
        // Priority: Drawing Mode is ON? -> Drawing Undo
        if (drawingActive && metadataHist.length > 0) {
          e.preventDefault();
          undoMetadata();
        } else if (!inEditor && metadataHist.length > 0) {
          // Priority: Not in editor -> Metadata Undo
          e.preventDefault();
          undoMetadata();
        }
        // Else: Bubble to Quill Editor
      } else if (e.key.toLowerCase() === 'm') {
        // Redo Priority
        if (metadataRedoHist.length > 0) {
          e.preventDefault();
          redoMetadata();
        } else if (inEditor && editorRef.current) {
          // If in editor but no metadata redo, try Quill redo
          e.preventDefault();
          editorRef.current.getEditor().history.redo();
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [activeNote, metadataHist, metadataRedoHist, drawingActive]);


  // Smart Document Direction NO LONGER NEEDED due to CSS plaintext fix 

  if (!activeNote) {
    return (
      <GlassPanel style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden", height: "100%", padding: 12 }}>
        <div data-testid="notes-editor-empty" style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 48, padding: "8px 10px", border: `1px solid ${bg.border}`, borderRadius: 10, marginBottom: 10 }}>
          <LucideIcon name="file-text" size={18} color={accent} />
          <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: bg.text }}>{isAr ? "اختر ملاحظة للبدء" : "Select a note to begin"}</span>
          <span style={{ fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{(recentNotes || []).length} / {(recentNotes || []).length}</span>
          {onCreateNote && <button type="button" onClick={onCreateNote} style={{ padding: "6px 10px", borderRadius: 8, border: "none", background: accent, color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{isAr ? "ملاحظة جديدة" : "New note"}</button>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: 8, alignContent: "start" }}>
          {(recentNotes || []).map(n => (
            <button key={n.id} type="button" onClick={() => onOpenNote && onOpenNote(n.id)}
              style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, padding: "8px 10px", background: "transparent", border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.text, cursor: "pointer", textAlign: "start", fontFamily: "inherit" }}>
              <LucideIcon name={n.icon || "file-text"} size={15} color={accent} />
              <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, fontWeight: 600 }}>{n.title || (isAr ? "بدون عنوان" : "Untitled")}</span>
              <span style={{ fontSize: 11, color: bg.muted }}>{n.created || ""}</span>
            </button>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 8, marginTop: 10 }}>
          {[
            { label: isAr ? "ملاحظات" : "Notes", value: (recentNotes || []).length },
            { label: isAr ? "مجلدات" : "Folders", value: (folders || []).length },
            { label: isAr ? "مهام" : "Tasks", value: (tasks || []).length },
            { label: isAr ? "مهام مفتوحة" : "Open tasks", value: (tasks || []).filter(x => !x.done).length },
          ].map(item => (
            <div key={item.label} style={{ background: "transparent", border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px 11px" }}>
              <div style={{ fontSize: 10, color: bg.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>{item.label}</div>
              <div style={{ fontSize: 19, fontWeight: 900, color: accent, fontVariantNumeric: "tabular-nums", lineHeight: 1.25 }}>{item.value}</div>
            </div>
          ))}
        </div>
        {(folders || []).length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(220px,1fr))", gap: 8, marginTop: 10, alignContent: "start" }}>
            {(folders || []).map(folder => (
              <div key={folder.id} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 42, padding: "8px 10px", border: `1px solid ${bg.border}`, borderRadius: 9 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: folder.color || accent, flexShrink: 0 }} />
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, fontWeight: 600, color: bg.text }}>{folder.name}</span>
                <span style={{ fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{(recentNotes || []).filter(n => (n.folderId || ROOT_NOTES_FOLDER_ID) === folder.id).length}</span>
              </div>
            ))}
          </div>
        )}
      </GlassPanel>
    );
  }

  return (
    <GlassPanel style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", overflow: "hidden", height: "100%" }}>
      {/* --- TOOLBAR --- */}
      <div className="notes-editor-header" style={{ padding: "10px 20px", borderBottom: `1px solid ${bg.border}33`, background: "rgba(255,255,255,0.01)", flexShrink: 0 }}>
        {/* Row 1: Title + Main Actions */}
        <div className="notes-editor-title-row" style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
          <div
            style={{ width: 40, height: 40, borderRadius: 10, background: "rgba(0,0,0,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, flexShrink: 0 }}
          >
            <FolderIcon color={activeNote.folderId === ROOT_NOTES_FOLDER_ID ? "#3b82f6" : folders.find(f => f.id === activeNote.folderId)?.color} size={24} />
          </div>
          <input
            value={activeNote.title}
            onChange={e => patchNote(activeNote.id, { title: e.target.value })}
            style={{ flex: 1, background: "transparent", border: "none", fontSize: 20, fontWeight: 800, color: bg.text, outline: "none", minWidth: 0 }}
          />
          <button type="button" className="notes-mobile-format-btn" data-testid="notes-format-toggle" aria-label={isAr ? "التنسيق" : "Formatting"} aria-expanded={mobileFormatOpen}
            onClick={() => { setMobileFormatOpen((v) => !v); setMobileMenuOpen(false); }} style={{ display: "none" }}>Aa</button>
          <button type="button" className="notes-mobile-menu-btn" data-testid="notes-actions-toggle" aria-label={isAr ? "أدوات الملاحظة" : "Note tools"} aria-expanded={mobileMenuOpen}
            onClick={() => { setMobileMenuOpen((v) => !v); setMobileFormatOpen(false); }} style={{ display: "none" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
          </button>
        </div>

        {/* Row 2: Action Buttons */}
        <div className={`notes-editor-actions${mobileMenuOpen ? " is-open" : ""}`} style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          {/* Record */}
          <div style={{ position: "relative" }}>
            <button
              onClick={() => isRecording ? stopRecording() : setShowRecordingMenu(!showRecordingMenu)}
              style={{
                background: isRecording ? "linear-gradient(135deg, #ef4444, #dc2626)" : "linear-gradient(135deg, #f59e0b, #f97316)",
                border: "none", borderRadius: 10, padding: "7px 14px", color: "#fff", fontWeight: 700,
                fontSize: 12, cursor: "pointer", display: "flex", gap: 7, alignItems: "center",
                boxShadow: isRecording ? "0 2px 10px rgba(239,68,68,0.4)" : "0 2px 10px rgba(245,158,11,0.3)",
                animation: isRecording ? "pulse-recording 1.5s infinite" : "none", transition: "all 0.2s"
              }}
            >
              <LucideIcon name={isRecording ? "square" : "mic"} size={14} color="#fff" />
              {isRecording ? formatTime(recordingTime) : (isAr ? "تسجيل" : "Record")}
            </button>
            {showRecordingMenu && !isRecording && (
              <div style={{ position: "absolute", top: "110%", right: 0, background: bg.card, padding: 8, borderRadius: 12, border: `1px solid ${bg.border}`, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", zIndex: 1000, width: 200 }}>
                <div style={{ fontSize: 11, color: bg.muted, padding: "4px 10px", fontWeight: 700, marginBottom: 4 }}>{isAr ? "اختر مصدر الصوت" : "Choose audio source"}</div>
                <button onClick={() => startRecording("mic")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <LucideIcon name="mic" size={14} />
                  {isAr ? "الميكروفون" : "Microphone"}
                </button>
                <button onClick={() => startRecording("system")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <LucideIcon name="speaker" size={14} />
                  {isAr ? "صوت النظام" : "System Audio"}
                </button>
                <button onClick={() => startRecording("both")} style={{ width: "100%", background: "transparent", border: "none", color: bg.text, padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8 }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                  <LucideIcon name="radio" size={14} />
                  {isAr ? "كلاهما" : "Both (Mic + System)"}
                </button>
              </div>
            )}
          </div>

          {/* Stage 7 Batch C (Z32): insert task summary */}
          <div style={{ position: "relative" }}>
            <button
              onClick={() => setShowSummaryMenu((v) => !v)}
              style={{
                background: "linear-gradient(135deg, #6366f1, #4f46e5)", border: "none", borderRadius: 10,
                padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 7,
                boxShadow: "0 2px 10px rgba(99,102,241,0.3)", transition: "all 0.2s"
              }}
            >
              <LucideIcon name="list-checks" size={14} color="#fff" /> {isAr ? "ملخص المهام" : "Task summary"} ▾
            </button>
            {showSummaryMenu && (
              <div style={{
                position: "absolute", top: "110%", left: 0, minWidth: 230,
                background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12,
                boxShadow: "0 12px 36px rgba(0,0,0,0.45)", padding: 12, zIndex: 1500
              }}>
                <div style={{ fontSize: 11, color: bg.muted, fontWeight: 700, marginBottom: 8 }}>{isAr ? "إدراج ملخص المهام" : "Insert task summary"}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <select value={summaryRange} onChange={(e) => setSummaryRange(e.target.value)} style={{ background: bg.surface, color: bg.text, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", fontSize: 12 }}>
                    <option value="next7">{isAr ? "الأيام السبعة القادمة" : "Next 7 days"}</option>
                    <option value="today">{isAr ? "اليوم فقط" : "Today only"}</option>
                    <option value="all">{isAr ? "كل المهام" : "All tasks"}</option>
                  </select>
                  <select value={summarySort} onChange={(e) => setSummarySort(e.target.value)} style={{ background: bg.surface, color: bg.text, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", fontSize: 12 }}>
                    <option value="dueDate">{isAr ? "ترتيب: التاريخ" : "Sort: due date"}</option>
                    <option value="priority">{isAr ? "ترتيب: الأولوية" : "Sort: priority"}</option>
                    <option value="title">{isAr ? "ترتيب: العنوان" : "Sort: title"}</option>
                  </select>
                  <select value={summaryMax} onChange={(e) => setSummaryMax(Number(e.target.value))} style={{ background: bg.surface, color: bg.text, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", fontSize: 12 }}>
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                  <button
                    onClick={insertTaskSummary}
                    style={{ background: accent, border: "none", borderRadius: 8, padding: "8px 12px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" }}
                  >
                    {isAr ? "إدراج" : "Insert"}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="notes-actions-sep" style={{ width: 1, height: 24, background: `${bg.border}55`, margin: "0 4px" }} />

          <div style={{ position: "relative" }}>
            <button
              onClick={() => setShowPdfMenu((v) => !v)}
              style={{
                background: "linear-gradient(135deg, #10b981, #059669)", border: "none", borderRadius: 10,
                padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 7,
                boxShadow: "0 2px 10px rgba(16,185,129,0.3)", transition: "all 0.2s"
              }}
              onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
              onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
            >
              <LucideIcon name="file-text" size={14} color="#fff" /> PDF ▾
            </button>

            {showPdfMenu && (
              <div style={{
                position: "absolute", top: "110%", left: 0, minWidth: 220,
                background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12,
                boxShadow: "0 12px 36px rgba(0,0,0,0.45)", padding: 8, zIndex: 1500
              }}>
                <button
                  onClick={() => {
                    setShowPdfMenu(false);
                    if (typeof exportToPDFDirect === "function") exportToPDFDirect();
                    else if (typeof exportToPDF === "function") exportToPDF();
                  }}
                  style={{
                    width: "100%", background: "transparent", border: "none", color: bg.text,
                    padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8,
                    fontSize: 13, display: "flex", alignItems: "center", gap: 8
                  }}
                >
                  <LucideIcon name="download" size={14} />
                  {isAr ? "تصدير مباشر PDF" : "Direct PDF Export"}
                </button>
                <button
                  onClick={() => {
                    setShowPdfMenu(false);
                    if (typeof exportToPDFPreview === "function") exportToPDFPreview();
                    else if (typeof exportToPDF === "function") exportToPDF();
                  }}
                  style={{
                    width: "100%", background: "transparent", border: "none", color: bg.text,
                    padding: "10px 12px", textAlign: "left", cursor: "pointer", borderRadius: 8,
                    fontSize: 13, display: "flex", alignItems: "center", gap: 8
                  }}
                >
                  <LucideIcon name="eye" size={14} />
                  {isAr ? "فتح المعاينة المتقدمة" : "Open Advanced Preview"}
                </button>
              </div>
            )}
          </div>

          <button
            onClick={exportToWord}
            style={{
              background: "linear-gradient(135deg, #2563eb, #1d4ed8)", border: "none", borderRadius: 10,
              padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 5,
              boxShadow: "0 2px 10px rgba(37,99,235,0.3)", transition: "all 0.2s"
            }}
            onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
            onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
          >
            <LucideIcon name="file-text" size={14} color="#fff" /> Word
          </button>

          <div style={{ position: "relative" }}>
            <button
              onClick={() => setShowGridPicker(!showGridPicker)}
              style={{
                background: "linear-gradient(135deg, #3b82f6, #2563eb)",
                border: "none", borderRadius: 10, padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 13, cursor: "pointer",
                display: "flex", alignItems: "center", gap: 7,
                boxShadow: "0 2px 10px rgba(59,130,246,0.3)",
                transition: "all 0.2s"
              }}
              onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
              onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
            >
              <LucideIcon name="table" size={14} color="#fff" />
              {isAr ? "جدول احترافي" : "Professional Table"}
            </button>

            {showGridPicker && (
              <div style={{
                position: "absolute", top: "100%", left: 0, marginTop: 8, zIndex: 1100,
                background: "#1e293b", border: "1px solid #334155", borderRadius: 12, padding: 12,
                boxShadow: "0 20px 40px rgba(0,0,0,0.6)", width: 220
              }}>
                <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 8, textAlign: "center", fontWeight: 600 }}>
                  {hoverGrid.r > 0 ? `${hoverGrid.r} x ${hoverGrid.c}` : (isAr ? "اختر الأبعاد" : "Select Dimensions")}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(10, 1fr)", gap: 3 }}>
                  {[...Array(8)].map((_, r) => (
                    [...Array(10)].map((_, c) => {
                      const row = r + 1;
                      const col = c + 1;
                      const active = row <= hoverGrid.r && col <= hoverGrid.c;
                      return (
                        <div
                          key={`${row}-${col}`}
                          onMouseEnter={() => setHoverGrid({ r: row, c: col })}
                          onClick={() => {
                            try {
                              const quill = editorRef.current.getEditor();
                              const tableModule = quill.getModule('table');
                              if (tableModule) {
                                tableModule.insertTable(row, col);
                              } else {
                                // Fallback for 2.0
                                quill.insertText(quill.getSelection()?.index || 0, '\n');
                                quill.getModule('table').insertTable(row, col);
                              }
                              setShowGridPicker(false);
                              setHoverGrid({ r: 0, c: 0 });
                            } catch (err) {
                              console.error("Insert Table Error:", err);
                              setShowGridPicker(false);
                            }
                          }}
                          style={{
                            width: 16, height: 16, border: "1px solid #334155", borderRadius: 2,
                            background: active ? "#3b82f6" : "rgba(255,255,255,0.05)",
                            cursor: "pointer"
                          }}
                        />
                      );
                    })
                  ))}
                </div>
              </div>
            )}
          </div>





          <button
            onClick={() => setDrawingActive(!drawingActive)}
            style={{
              background: drawingActive ? "linear-gradient(135deg, #8b5cf6, #7c3aed)" : "linear-gradient(135deg, #6366f1, #4f46e5)",
              border: "none", borderRadius: 10, padding: "7px 14px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer",
              display: "flex", alignItems: "center", gap: 7,
              boxShadow: drawingActive ? "0 2px 10px rgba(139,92,246,0.5)" : "0 2px 10px rgba(99,102,241,0.3)",
              transition: "all 0.2s", outline: drawingActive ? '2px solid #a78bfa' : 'none'
            }}
            onMouseEnter={e => e.currentTarget.style.transform = "translateY(-1px)"}
            onMouseLeave={e => e.currentTarget.style.transform = "translateY(0)"}
          >
            <LucideIcon name="pencil" size={14} color="#fff" />
            {drawingActive ? (isAr ? "إيقاف الرسم" : "Stop Draw") : (isAr ? "رسم" : "Draw")}
          </button>

          {(activeNote.attachments || []).length > 0 && (
            <span style={{
              fontSize: 11, color: "#f59e0b", background: "rgba(245,158,11,0.12)",
              borderRadius: 20, padding: "5px 12px", fontWeight: 700, marginLeft: "auto",
              display: "flex", alignItems: "center", gap: 6
            }}>
              <LucideIcon name="mic" size={12} color="#f59e0b" />
              {activeNote.attachments.length} {isAr ? "تسجيل" : activeNote.attachments.length === 1 ? "recording" : "recordings"}
            </span>
          )}
        </div>
      </div>

      {/* --- RECORDING IN PROGRESS BANNER --- */}
      {isRecording && (
        <div style={{
          padding: "10px 20px", display: "flex", alignItems: "center", gap: 12,
          background: "linear-gradient(90deg, rgba(239,68,68,0.15), rgba(239,68,68,0.05))",
          borderBottom: `1px solid rgba(239,68,68,0.2)`, flexShrink: 0
        }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#ef4444", animation: "pulse-dot 1s infinite" }} />
          <span style={{ fontSize: 13, color: "#ef4444", fontWeight: 600 }}>{isAr ? "جاري التسجيل..." : "Recording..."}</span>
          <span style={{ fontSize: 18, fontWeight: 800, color: bg.text, fontFamily: "monospace" }}>{formatTime(recordingTime)}</span>
          <button onClick={stopRecording} style={{ marginLeft: "auto", background: "#ef4444", border: "none", borderRadius: 8, padding: "6px 16px", color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
            <LucideIcon name="square" size={14} color="#fff" />
            {isAr ? "إيقاف" : "Stop"}
          </button>
        </div>
      )}

      {/* --- EDITOR AREA --- */}
      <div
        className="notes-editor-wrap notes-editor"
        onMouseMove={handleEditorMouseMove}
        onMouseUp={handleEditorMouseUp}
        onMouseDown={handleEditorMouseDown}
        style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", padding: "0 16px 16px", height: "100%", ["--note-accent"]: accent }}
      >
        {/* Single scrollable container for both editor and images */}
        <div ref={scrollRef} style={{ flex: 1, overflowY: "auto", position: "relative" }}>

          {/* WHOLE TABLE RESIZE CORNER (Kept for utility but visually subtle) */}
          {tableContext.visible && (
            <div
              className="royal-table-resizer"
              onMouseDown={startTotalResize}
              style={{
                left: tableContext.fullRect.right - 6,
                top: tableContext.fullRect.bottom - 6,
                visibility: resizing ? 'visible' : 'hidden'
              }}
            />
          )}

          {/* TABLE DRAG HANDLE (GLOBAL MOVER) */}
          {tableContext.container && (
            <div
              title={isAr ? "اسحب لتحريك الجدول" : "Drag to move table"}
              onMouseDown={startTableMove}
              style={{
                position: "absolute",
                left: tableContext.fullRect.left - 42,
                top: tableContext.fullRect.top,
                width: 32, height: 32, borderRadius: 8, background: "#334155",
                display: "flex", alignItems: "center", justifyContent: "center",
                color: "#fbbf24", cursor: "grab", zIndex: 1001,
                border: "1px solid #fbbf24",
                boxShadow: "0 0 10px rgba(251,191,36,0.3)",
                pointerEvents: "auto"
              }}
            >
              <LucideIcon name="grip-vertical" size={18} color="#fbbf24" />
            </div>
          )}

          {/* Quill toolbar — grouped, glass style (see App.css #notes-toolbar.notes-rich-toolbar) */}
          <div id="notes-toolbar" className={`ql-toolbar ql-snow notes-rich-toolbar${mobileFormatOpen ? " is-open" : ""}`} style={{
            ["--note-accent"]: accent,
            ["--ntb-bg"]: `linear-gradient(135deg, ${bg.card}e0, ${bg.bg}e6)`,
            ["--ntb-border"]: `${bg.border}59`,
            ["--ntb-sep"]: `${bg.border}66`,
            ["--ntb-text"]: bg.text,
            ["--ntb-icon"]: bg.text,
            ["--ntb-select-bg"]: bg.card,
            ["--ntb-scheme"]: isDarkHex(bg.bg) ? "dark" : "light",
            ["--ntb-shadow"]: isDarkHex(bg.bg)
              ? "0 8px 32px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.06)"
              : "0 3px 12px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.6)",
          }}>
            <div className="notes-tb-group" style={{ gap: 6 }}>
              <div style={{ position: "relative", display: "inline-block" }}>
                <button
                  type="button"
                  data-notes-popover-trigger="font"
                  className="notes-toolbar-flyout-trigger"
                  title={isAr ? "عائلة الخط" : "Font family"}
                  onClick={() => {
                    setFontMenuOpen((v) => !v);
                    setSizeMenuOpen(false);
                    setNumberMenuOpen(false);
                    setBulletMenuOpen(false);
                    setAlignMenuOpen(false);
                  }}
                >
                  <span className="notes-flyout-trigger-label">{toolbarFontLabel}</span>
                  <span style={{ fontSize: 7, opacity: 0.65, flexShrink: 0 }}>▼</span>
                </button>
                {fontMenuOpen && (
                  <div
                    className="notes-toolbar-flyout notes-font-menu"
                    role="listbox"
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      marginTop: 6,
                      zIndex: 9999,
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                  >
                    {NOTES_FONT_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        role="option"
                        className={`notes-toolbar-flyout-item${toolbarFontValue === opt.value ? " is-active" : ""}`}
                        style={{ fontFamily: opt.value }}
                        onClick={() => applyToolbarFont(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div style={{ position: "relative", display: "inline-block" }}>
                <button
                  type="button"
                  data-notes-popover-trigger="size"
                  className="notes-toolbar-flyout-trigger"
                  title={isAr ? "حجم الخط (8–50)" : "Font size (8–50)"}
                  onClick={() => {
                    setSizeMenuOpen((v) => !v);
                    setFontMenuOpen(false);
                    setNumberMenuOpen(false);
                    setBulletMenuOpen(false);
                    setAlignMenuOpen(false);
                  }}
                >
                  <span className="notes-flyout-trigger-label">{toolbarSizeLabel}</span>
                  <span style={{ fontSize: 7, opacity: 0.65, flexShrink: 0 }}>▼</span>
                </button>
                {sizeMenuOpen && (
                  <div
                    className="notes-toolbar-flyout notes-size-menu"
                    style={{
                      position: "absolute",
                      top: "100%",
                      left: 0,
                      marginTop: 6,
                      zIndex: 9999,
                      minWidth: 220,
                    }}
                    onMouseDown={(e) => e.preventDefault()}
                  >
                    <div className="notes-toolbar-size-grid">
                      {NOTES_SIZE_PRESETS.map((p) => (
                        <button
                          key={p}
                          type="button"
                          className={`notes-toolbar-size-chip${toolbarSizeLabel === `${p}px` ? " is-active" : ""}`}
                          onClick={() => applyToolbarSize(p)}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="notes-toolbar-size-custom-row">
                      <label htmlFor="notes-size-custom-input">{isAr ? "مخصص" : "Custom"}</label>
                      <input
                        id="notes-size-custom-input"
                        className="notes-toolbar-size-input"
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder={`${NOTES_SIZE_MIN}–${NOTES_SIZE_MAX}`}
                        value={sizeCustomDraft}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, "").slice(0, 2);
                          setSizeCustomDraft(raw);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            applyToolbarSize(sizeCustomDraft);
                          }
                        }}
                      />
                      <button
                        type="button"
                        className="notes-toolbar-size-apply"
                        onClick={() => applyToolbarSize(sizeCustomDraft)}
                      >
                        {isAr ? "تطبيق" : "Apply"}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="notes-tb-sep" aria-hidden="true" />
            <span className="ql-formats notes-tb-group">
              <button type="button" className="ql-bold" title={isAr ? "عريض" : "Bold"} />
              <button type="button" className="ql-italic" title={isAr ? "مائل" : "Italic"} />
              <button type="button" className="ql-underline" title={isAr ? "تسطير" : "Underline"} />
              <button type="button" className="ql-strike" title={isAr ? "يتوسطه خط" : "Strikethrough"} />
            </span>
            <div className="notes-tb-sep" aria-hidden="true" />
            <span className="ql-formats notes-tb-group">
              <select className="ql-color notes-toolbar-native-select" title={isAr ? "لون النص" : "Text color"} />
              <select className="ql-background notes-toolbar-native-select" title={isAr ? "تمييز" : "Highlight"} />
            </span>
            <div className="notes-tb-sep" aria-hidden="true" />
            <span className="ql-formats notes-tb-group">
              <button type="button" className="ql-indent" value="-1" title={isAr ? "طي المستوى" : "Outdent"} />
              <button type="button" className="ql-indent" value="+1" title={isAr ? "إزاحة للداخل" : "Indent"} />
            </span>
            <div className="notes-tb-sep" aria-hidden="true" />
            <span className="ql-formats notes-tb-group">
              <div style={{ position: "relative", display: "inline-block" }}>
                <button
                  type="button"
                  data-notes-popover-trigger="number"
                  onClick={() => {
                    if (!numberMenuOpen) captureListPreviewBaseline();
                    setNumberMenuOpen(v => !v);
                    setBulletMenuOpen(false);
                    setAlignMenuOpen(false);
                    setFontMenuOpen(false);
                    setSizeMenuOpen(false);
                  }}
                  className={`custom-list-toggle ${numberMenuOpen ? "active" : ""}`}
                  title={isAr ? "قائمة مرقمة" : "Numbered list"}
                  style={{ display: "flex", alignItems: "center", gap: 3, minWidth: 40, padding: "0 6px", background: "transparent", border: "none", cursor: "pointer", color: "var(--ntb-icon, #94a3b8)", borderRadius: 8, transition: "background 0.2s ease, color 0.2s ease" }}
                >
                  <LucideIcon name="list-ordered" size={16} />
                  <span style={{ fontSize: 7, opacity: 0.65 }}>▼</span>
                </button>
                {numberMenuOpen && (
                  <ListDropdown
                    mode="number"
                    activeStyle={activeNumberStyle}
                    onSelect={(style) => applyListStyle("ordered", style)}
                    onHover={(style) => previewListStyle("ordered", style)}
                    onHoverEnd={endListPreview}
                    onClose={() => setNumberMenuOpen(false)}
                  />
                )}
              </div>
              <div style={{ position: "relative", display: "inline-block" }}>
                <button
                  type="button"
                  data-notes-popover-trigger="bullet"
                  onClick={() => {
                    if (!bulletMenuOpen) captureListPreviewBaseline();
                    setBulletMenuOpen(v => !v);
                    setNumberMenuOpen(false);
                    setAlignMenuOpen(false);
                    setFontMenuOpen(false);
                    setSizeMenuOpen(false);
                  }}
                  className={`custom-list-toggle ${bulletMenuOpen ? "active" : ""}`}
                  title={isAr ? "قائمة نقطية" : "Bullet list"}
                  style={{ display: "flex", alignItems: "center", gap: 3, minWidth: 40, padding: "0 6px", background: "transparent", border: "none", cursor: "pointer", color: "var(--ntb-icon, #94a3b8)", borderRadius: 8, transition: "background 0.2s ease, color 0.2s ease" }}
                >
                  <LucideIcon name="list" size={16} />
                  <span style={{ fontSize: 7, opacity: 0.65 }}>▼</span>
                </button>
                {bulletMenuOpen && (
                  <ListDropdown
                    mode="bullet"
                    activeStyle={activeBulletStyle}
                    onSelect={(style) => applyListStyle("bullet", style)}
                    onHover={(style) => previewListStyle("bullet", style)}
                    onHoverEnd={endListPreview}
                    onClose={() => setBulletMenuOpen(false)}
                  />
                )}
              </div>
              <button
                type="button"
                className="custom-list-toggle"
                onClick={() => {
                  insertTodoList();
                  setNumberMenuOpen(false);
                  setBulletMenuOpen(false);
                  setFontMenuOpen(false);
                  setSizeMenuOpen(false);
                }}
                title={isAr ? "قائمة مهام" : "Todo list"}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, background: "transparent", border: "none", cursor: "pointer", color: "var(--ntb-icon, #94a3b8)", borderRadius: 8, transition: "background 0.2s ease, color 0.2s ease" }}
              >
                <LucideIcon name="check-square" size={17} />
              </button>
            </span>
            <div className="notes-tb-sep" aria-hidden="true" />
            <span className="ql-formats notes-tb-group" style={{ position: "relative" }}>
              <button
                type="button"
                data-notes-popover-trigger="align"
                className="notes-align-trigger custom-list-toggle"
                title={isAr ? "محاذاة" : "Align"}
                onClick={() => {
                  setNumberMenuOpen(false);
                  setBulletMenuOpen(false);
                  setFontMenuOpen(false);
                  setSizeMenuOpen(false);
                  setAlignMenuOpen(v => !v);
                }}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 32, height: 32, background: "transparent", border: "none", cursor: "pointer", color: "var(--ntb-icon, #94a3b8)", borderRadius: 8 }}
              >
                <LucideIcon name="align-left" size={16} />
                <span style={{ fontSize: 7, opacity: 0.65, marginLeft: 2 }}>▼</span>
              </button>
              {alignMenuOpen && (
                <div
                  className="notes-align-menu"
                  role="menu"
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    marginTop: 6,
                    zIndex: 9999,
                  }}
                  onMouseDown={e => e.preventDefault()}
                >
                  {[
                    { v: "left", label: isAr ? "يسار — الملاحظة كاملة (LTR)" : "Align left — whole note (LTR)", icon: "align-left" },
                    { v: "center", label: isAr ? "وسط — الملاحظة كاملة" : "Align center — whole note", icon: "align-center" },
                    { v: "right", label: isAr ? "يمين — RTL كامل (مثل جيميناي)" : "Align right — full RTL (Gemini)", icon: "align-right" },
                    { v: "justify", label: isAr ? "ضبط" : "Justify", icon: "align-justify" },
                  ].map(row => (
                    <button
                      key={row.v}
                      type="button"
                      role="menuitem"
                      className="notes-align-menu-item"
                      onClick={() => applyAlign(row.v)}
                    >
                      <LucideIcon name={row.icon} size={14} />
                      <span className="notes-align-menu-label">{row.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </span>
            <div className="notes-tb-sep" aria-hidden="true" />
            <span className="ql-formats notes-tb-group">
              <button type="button" className="ql-link" title={isAr ? "رابط" : "Link"} />
              <button type="button" className="ql-image" title={isAr ? "صورة" : "Image"} />
              <input
                ref={attachInputRef}
                type="file"
                multiple
                style={{ display: "none" }}
                accept="application/pdf,image/*,.pdf,.doc,.docx,.txt,.zip,.ppt,.pptx,.xls,.xlsx,audio/*,video/*,*/*"
                onChange={(e) => {
                  insertAttachmentsFromFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => attachInputRef.current?.click()}
                title={isAr ? "إرفاق ملف" : "Attach file"}
                style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", borderRadius: 8, cursor: "pointer", color: "var(--ntb-icon, #94a3b8)", transition: "background 0.2s ease, color 0.2s ease" }}
              >
                <LucideIcon name="paperclip" size={16} />
              </button>
              <button
                type="button"
                onClick={() => { setShowGridPicker(true); setAlignMenuOpen(false); }}
                title={isAr ? "جدول" : "Table"}
                style={{ width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", background: "transparent", border: "none", borderRadius: 8, cursor: "pointer", color: "var(--ntb-icon, #94a3b8)", transition: "background 0.2s ease, color 0.2s ease" }}
              >
                <LucideIcon name="table" size={16} />
              </button>
            </span>
            <div className="notes-tb-sep" aria-hidden="true" />
            <span className="ql-formats notes-tb-group">
              <button type="button" className="ql-clean" title={isAr ? "مسح التنسيق" : "Clear format"} />
            </span>

            {/* PROFESSIONAL TABLE QUICK TOOLS (Top Toolbar Integration) */}
            {tableContext.visible && (
              <div
                className="table-quick-tools"
                style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "0 12px",
                  background: "rgba(59,130,246,0.1)", borderRadius: 10, border: "1px solid rgba(59,130,246,0.2)",
                  animation: "slideInRight 0.3s ease-out"
                }}
              >
                <div style={{ fontSize: 11, fontWeight: 800, color: "#3b82f6", marginRight: 4 }}>TABLE:</div>
                <button onClick={() => tableOp('insert-row-below')} title={isAr ? "إضافة صف" : "Add Row"} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#e2e8f0", display: "flex", alignItems: "center", gap: 4, fontWeight: 700 }}><LucideIcon name="plus" size={14} />{isAr ? "صف" : "Row"}</button>
                <button onClick={() => tableOp('insert-col-right')} title={isAr ? "إضافة عمود" : "Add Col"} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#e2e8f0", display: "flex", alignItems: "center", gap: 4, fontWeight: 700 }}><LucideIcon name="plus" size={14} />{isAr ? "عمود" : "Col"}</button>

                <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)" }} />

                {/* Background Palette */}
                <div style={{ display: "flex", gap: 3 }}>
                  {WORD_PALETTE.slice(0, 5).map(p => (
                    <button
                      key={p.color}
                      onClick={() => tableOp('set-bg', p.color)}
                      style={{ width: 18, height: 18, borderRadius: 4, background: p.color === 'transparent' ? '#334155' : p.color, border: "none", cursor: "pointer" }}
                    />
                  ))}
                </div>

                <div style={{ width: 1, height: 20, background: "rgba(255,255,255,0.1)" }} />

                {/* THE SMART HEADER FIXER */}
                <button
                  onClick={() => tableOp('distribute-headers')}
                  title={isAr ? "توزيع النص على الأعمدة" : "Distribute Text to Columns"}
                  style={{
                    background: "rgba(251,191,36,0.2)", border: "1px solid #fbbf24", color: "#fbbf24",
                    borderRadius: 6, padding: "4px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer"
                  }}
                >
                  {isAr ? "توزيع العناوين" : "Split Headers"}
                </button>

                <button onClick={() => tableOp('delete-table')} style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <LucideIcon name="trash-2" size={14} color="#ef4444" />
                </button>
              </div>
            )}
          </div>

          <ReactQuill
            theme="snow"
            ref={editorRef}
            key={activeNote.id}
            value={localContent || ""}
            useSemanticHTML={false}
            onChange={(content) => handleEditorChange(content, activeNote?.id, editorSession)}
            placeholder={isAr ? "ابدأ الكتابة هنا..." : "Start writing here..."}
            id="notes-quill-editor"
            formats={editorFormats}
            modules={editorModules}
            style={{
              minHeight: "600px",
              background: "transparent",
              color: bg.text,
              fontSize: 16,
              textAlign: activeNote?.noteAlign === "right" ? "right" : activeNote?.noteAlign === "center" ? "center" : activeNote?.noteAlign === "justify" ? "justify" : "left",
              direction: activeNote?.noteAlign === "right" ? "rtl" : "ltr",
              pointerEvents: "auto",
              cursor: "text"
            }}
          />

          {slashMenu && (
            <div data-testid="notes-slash-menu" style={{ position: "fixed", left: slashMenu.left, top: slashMenu.top, zIndex: 300, minWidth: 220, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, boxShadow: "0 16px 32px #0006", padding: 6 }}>
              <div style={{ fontSize: 11, color: bg.muted, padding: "4px 8px" }}>{isAr ? "إدراج كتلة" : "Insert block"}</div>
              {filterSlashItems(slashMenu.filter).map((it, i) => (
                <button key={it.id} onMouseDown={(e) => { e.preventDefault(); applySlashItem(it.id); }} onMouseEnter={() => patchSlash({ sel: i })} style={{ display: "flex", width: "100%", textAlign: "start", alignItems: "center", gap: 8, padding: "7px 10px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, background: i === slashMenu.sel ? accent + "22" : "transparent", color: i === slashMenu.sel ? accent : bg.text }}>
                  <span>{isAr ? it.labelAr : it.labelEn}</span>
                </button>
              ))}
              {filterSlashItems(slashMenu.filter).length === 0 && (
                <div style={{ padding: "8px 10px", fontSize: 12, color: bg.muted }}>{isAr ? "لا نتائج" : "No matches"}</div>
              )}
            </div>
          )}

          {activeNote?.images?.map(img => (
            <ResizableImage
              key={img.id}
              img={img}
              accent={accent}
              cs={bg}
              onUpdate={(patch) => {
                pushMetadataHistory();
                updateStore(s => ({
                  ...s,
                  notes: s.notes.map(n => n.id === active ? {
                    ...n,
                    images: (n.images || []).map(i => i.id === img.id ? { ...i, ...patch } : i)
                  } : n)
                }));
              }}
              onDelete={() => {
                pushMetadataHistory();
                updateStore(s => ({
                  ...s,
                  notes: s.notes.map(n => n.id === active ? {
                    ...n,
                    images: (n.images || []).filter(i => i.id !== img.id)
                  } : n)
                }));
              }}
            />
          ))}

          <DrawingCanvas
            isActive={drawingActive}
            drawingData={activeNote?.drawing}
            onSaveDrawing={(data) => patchNote(activeNote.id, { drawing: data })}
            pushHistory={pushMetadataHistory}
            undo={undoMetadata}
            redo={redoMetadata}
            bg={bg}
            isAr={isAr}
          />
        </div>
      </div>

      {/* --- ATTACHMENTS PANEL --- */}
      {(activeNote.attachments || []).length > 0 && (
        <div style={{
          borderTop: `1px solid ${bg.border}33`, padding: "12px 20px", flexShrink: 0,
          maxHeight: 180, overflowY: "auto",
          background: "rgba(0,0,0,0.08)"
        }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: accent, letterSpacing: 1, marginBottom: 8 }}>
            <LucideIcon name="paperclip" size={14} /> {isAr ? "التسجيلات" : "RECORDINGS"}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(activeNote.attachments || []).map(att => (
              <div key={att.id} style={{
                display: "flex", alignItems: "center", gap: 10, padding: "8px 12px",
                borderRadius: 10, background: "rgba(255,255,255,0.04)",
                border: `1px solid ${bg.border}33`,
                transition: "all 0.2s"
              }}
                onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.08)"}
                onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.04)"}
              >
                <div style={{ width: 34, height: 34, borderRadius: 8, background: "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <LucideIcon name="mic" size={18} color={accent} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{att.name}</div>
                  <div style={{ fontSize: 11, color: bg.muted, display: "flex", gap: 8 }}>
                    <span style={{ display: "flex", alignItems: "center", gap: 4 }}><LucideIcon name="clock" size={11} /> {att.duration || "—"}</span>
                    <span>{att.createdAt ? fmtDateTime(att.createdAt, settings) : ""}</span>
                  </div>
                </div>
                {att.data && (
                  <audio controls style={{ height: 32, maxWidth: 200, flexShrink: 0 }}>
                    <source src={att.data} />
                  </audio>
                )}
                <button
                  onClick={() => deleteAttachment(att.id)}
                  style={{
                    background: "transparent", border: "none", color: "#f87171",
                    cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 4
                  }}
                >
                  <LucideIcon name="trash-2" size={14} color="#f87171" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </GlassPanel>
  );
}
