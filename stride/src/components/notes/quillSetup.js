import { Quill } from "react-quill";
import ImageDropAndPaste from "quill-image-drop-and-paste";
import { sanitizeHTML } from "./utils.js";

export function setupQuill() {
  if (Quill.imports["modules/imageDropAndPaste"]) return; // Already setup

  Quill.register("modules/imageDropAndPaste", ImageDropAndPaste);

  // --- Custom Fonts & Sizes ---
  const FontAttributor = Quill.import('attributors/style/font');
  FontAttributor.whitelist = [
    'arial', 'cairo', 'tajawal', 'almarai', 'courier', 'garamond', 'georgia', 'tahoma', 'times', 'trebuchet', 'verdana'
  ];
  Quill.register(FontAttributor, true);

  const SizeAttributor = Quill.import('attributors/style/size');
  SizeAttributor.whitelist = [
    '10px', '12px', '14px', '16px', '18px', '20px', '24px', '30px', '36px', '48px', '64px'
  ];
  Quill.register(SizeAttributor, true);

  // --- Custom Clipboard to clean pasted HTML ---
  const Clipboard = Quill.import("modules/clipboard");
  const Delta = Quill.import("delta");

  class CleanClipboard extends Clipboard {
    onPaste(e) {
      const html = e.clipboardData?.getData("text/html");
      if (html) {
        // Always clean pasted HTML — strip all external formatting
        e.preventDefault();
        let cleaned = sanitizeHTML(html);
        
        // Fix bidirectional English punctuation bug for Arabic (Inject LRM around punctuation if preceded by English)
        cleaned = cleaned.replace(/([a-zA-Z][a-zA-Z0-9\s]*)(<\/[a-z0-9]+>)?\s*([:.-]+)(\s+)/g, "$1$2&lrm;$3&lrm;$4");
        
        const delta = this.quill.clipboard.convert(cleaned);
        const range = this.quill.getSelection(true);
        if (range) {
          this.quill.updateContents(
            new Delta().retain(range.index).delete(range.length).concat(delta),
            "user"
          );
          this.quill.setSelection(range.index + delta.length(), 0, "silent");
        }
        return;
      }
      super.onPaste(e);
    }
  }

  Quill.register("modules/clipboard", CleanClipboard, true);
}
