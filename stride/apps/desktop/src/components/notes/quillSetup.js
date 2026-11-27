import { Quill } from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
window.Quill = Quill; // Useful for module integration

import ImageDropAndPaste from "quill-image-drop-and-paste";
import {
  NOTES_FONT_WHITELIST,
  LEGACY_FONT_KEYS,
  buildNotesSizeWhitelist,
} from "./notesToolbarFonts.js";

function formatFileSize(bytes) {
  if (!bytes || bytes < 0) return "0 B";
  const u = ["B", "KB", "MB", "GB"];
  let i = 0;
  let n = bytes;
  while (n >= 1024 && i < u.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n < 10 && i > 0 ? n.toFixed(1) : Math.round(n)} ${u[i]}`;
}





// Global Quill Instance Setup for 2.0.2
export function setupQuill() {
  try {
    // --- ENABLE QUILL 2.0 NATIVE TABLES (PRIME FIX) ---
    const TableModule = Quill.import('modules/table');
    const TableContainer = Quill.import('formats/table-container');
    const TableRow = Quill.import('formats/table-row');
    // Quill 2.x registers the cell blot as 'formats/table' (blotName 'table'); there is no 'formats/table-cell'.
    const TableCell = Quill.import('formats/table');

    if (TableModule) Quill.register(TableModule, true);
    if (TableContainer) Quill.register(TableContainer, true);
    if (TableRow) Quill.register(TableRow, true);
    if (TableCell) Quill.register(TableCell, true);
    
    if (!Quill.imports["modules/imageDropAndPaste"]) {
      Quill.register("modules/imageDropAndPaste", ImageDropAndPaste);
    }

    // --- Professional Extensions for Table Blots ---
    if (TableCell) {
      class RoyalTableCell extends TableCell {
        static create(value) {
          const node = super.create(value);
          if (value && typeof value === 'object') {
            if (value.background) node.style.backgroundColor = value.background;
            if (value.width) node.style.width = value.width;
            if (value.borderColor) node.style.borderColor = value.borderColor;
            if (value.borderWidth) node.style.borderWidth = value.borderWidth;
          }
          node.style.height = 'auto';
          node.style.wordBreak = 'break-word';
          return node;
        }
        static formats(domNode) {
          const formats = super.formats(domNode) || {};
          if (domNode.style.backgroundColor) formats['cell-background'] = domNode.style.backgroundColor;
          if (domNode.style.width) formats['cell-width'] = domNode.style.width;
          if (domNode.style.borderColor) formats['cell-border-color'] = domNode.style.borderColor;
          if (domNode.style.borderWidth) formats['cell-border-width'] = domNode.style.borderWidth;
          return formats;
        }
        format(name, value) {
          if (name === 'cell-background') this.domNode.style.backgroundColor = value;
          else if (name === 'cell-width') this.domNode.style.width = value;
          else if (name === 'cell-border-color') this.domNode.style.borderColor = value;
          else if (name === 'cell-border-width') this.domNode.style.borderWidth = value;
          else super.format(name, value);
        }
      }
      RoyalTableCell.blotName = TableCell.blotName;
      RoyalTableCell.tagName = 'TD';
      Quill.register(RoyalTableCell, true);
    }

    // --- list-style على <li>: يجب تسجيله كـ Block Attributor في Parchment.
    // بدون ذلك، applyDelta/setContents يستدعي formatAt('list-style') فيفشل query() فيُهمل السمة —
    // فيبقى فقط counter الافتراضي (أرقام إنجليزية) بعد تحميل HTML أو Delta.
    const Parchment = Quill.import("parchment");
    if (Parchment?.Attributor && !Quill.imports["formats/list-style"]) {
      const ListStyleAttributor = new Parchment.Attributor(
        "list-style",
        "data-list-style",
        { scope: Parchment.Scope.BLOCK }
      );
      Quill.register(ListStyleAttributor, true);
    }

    // Cell styling formats (background, width, border) used by the notes table tools.
    // Registered as inline-style attributors so Quill's formats whitelist accepts them.
    if (Parchment?.StyleAttributor && Parchment?.Scope) {
      const cellAttrs = [
        ["cell-background", "background-color"],
        ["cell-width", "width"],
        ["cell-border-color", "border-color"],
        ["cell-border-width", "border-width"],
      ];
      cellAttrs.forEach(([name, css]) => {
        if (!Quill.imports[`formats/${name}`] && !Quill.imports[`attributors/style/${name}`]) {
          Quill.register(new Parchment.StyleAttributor(name, css, { scope: Parchment.Scope.BLOCK_ATTRIBUTE }), true);
        }
      });
    }

    const Embed = Quill.import("blots/embed");
    if (Embed && !Quill.imports["formats/note-attachment"]) {
      class NoteAttachmentBlot extends Embed {
        static create(value) {
          const node = super.create();
          const v = value && typeof value === "object" ? value : {};
          const dispName = String(v.name || "File");
          const size = Number(v.size) || 0;
          const src = String(v.src || "");
          const mime = String(v.mime || "");
          node.setAttribute("data-name", dispName);
          node.setAttribute("data-size", String(size));
          node.setAttribute("data-src", src);
          node.setAttribute("data-mime", mime);
          node.setAttribute("aria-label", dispName);
          const inner = document.createElement("span");
          inner.className = "note-attach-chip-inner";
          inner.setAttribute("contenteditable", "false");
          const icon = document.createElement("span");
          icon.className = "note-attach-chip-icon";
          icon.setAttribute("aria-hidden", "true");
          icon.textContent = "📎";
          const meta = document.createElement("span");
          meta.className = "note-attach-chip-meta";
          const nameEl = document.createElement("span");
          nameEl.className = "note-attach-chip-name";
          nameEl.textContent = dispName;
          const sizeEl = document.createElement("span");
          sizeEl.className = "note-attach-chip-size";
          sizeEl.textContent = formatFileSize(size);
          meta.appendChild(nameEl);
          meta.appendChild(sizeEl);
          const a = document.createElement("a");
          a.className = "note-attach-chip-dl";
          a.href = src || "#";
          a.download = dispName;
          a.setAttribute("contenteditable", "false");
          a.textContent = "Download";
          inner.appendChild(icon);
          inner.appendChild(meta);
          inner.appendChild(a);
          node.appendChild(inner);
          return node;
        }
        static value(domNode) {
          return {
            name: domNode.getAttribute("data-name") || "",
            size: parseInt(domNode.getAttribute("data-size"), 10) || 0,
            src: domNode.getAttribute("data-src") || "",
            mime: domNode.getAttribute("data-mime") || "",
          };
        }
      }
      NoteAttachmentBlot.blotName = "note-attachment";
      NoteAttachmentBlot.tagName = "span";
      NoteAttachmentBlot.className = "ql-note-attachment";
      Quill.register(NoteAttachmentBlot, true);
    }

  } catch (e) {
    console.warn("Quill module registration check failed", e);
  }

  // --- Custom Fonts & Sizes ---
  const FontAttributor = Quill.import('attributors/style/font');
  if (FontAttributor) {
    FontAttributor.whitelist = [
      ...NOTES_FONT_WHITELIST,
      ...Object.keys(LEGACY_FONT_KEYS),
    ];
    Quill.register(FontAttributor, true);
  }

  const SizeAttributor = Quill.import('attributors/style/size');
  if (SizeAttributor) {
    // 8–50px للواجهة؛ 64px للملاحظات القديمة
    SizeAttributor.whitelist = [...buildNotesSizeWhitelist(), "64px"];
    Quill.register(SizeAttributor, true);
  }

  // Quill default whitelist is ['rtl'] only — LTR is not persisted, so lines inherit rtl from Arabic UI.
  const DirectionStyle = Quill.import('attributors/style/direction');
  if (DirectionStyle && Array.isArray(DirectionStyle.whitelist)) {
    DirectionStyle.whitelist = ['rtl', 'ltr'];
  }
  if (DirectionStyle) Quill.register(DirectionStyle, true);
  const AlignAttribute = Quill.import('attributors/style/align');
  Quill.register(AlignAttribute, true);
}



