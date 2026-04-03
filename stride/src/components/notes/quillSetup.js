import { Quill } from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
window.Quill = Quill; // Useful for module integration

import ImageDropAndPaste from "quill-image-drop-and-paste";
import { sanitizeHTML } from "./utils.js";





// Global Quill Instance Setup for 2.0.2
export function setupQuill() {
  try {
    // --- ENABLE QUILL 2.0 NATIVE TABLES (PRIME FIX) ---
    const TableModule = Quill.import('modules/table');
    const TableContainer = Quill.import('formats/table-container');
    const TableRow = Quill.import('formats/table-row');
    const TableCell = Quill.import('formats/table-cell');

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
      RoyalTableCell.blotName = 'table-cell';
      RoyalTableCell.tagName = 'TD';
      Quill.register(RoyalTableCell, true);
    }

  } catch (e) {
    console.warn("Quill module registration check failed", e);
  }

  // --- Custom Fonts & Sizes (Moved outside catch and ensured they run) ---
  const FontAttributor = Quill.import('attributors/style/font');
  if (FontAttributor) {
    FontAttributor.whitelist = [
      'arial', 'cairo', 'tajawal', 'almarai', 'courier', 'garamond', 'georgia', 'tahoma', 'times', 'trebuchet', 'verdana'
    ];
    Quill.register(FontAttributor, true);
  }

  const SizeAttributor = Quill.import('attributors/style/size');
  if (SizeAttributor) {
    SizeAttributor.whitelist = [
      '10px', '12px', '14px', '16px', '18px', '20px', '24px', '30px', '36px', '48px', '64px'
    ];
    Quill.register(SizeAttributor, true);
  }
}


