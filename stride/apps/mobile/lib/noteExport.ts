import { Alert, Platform, Share } from "react-native";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";
import { buildNoteDocx } from "@/lib/noteDocx";
import { sanitizeNoteHtml } from "@/lib/noteSanitize";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const hasArabic = (s: string) => /[\u0600-\u06FF]/.test(s);

/** Styled HTML document used for the PDF print/preview (not a Word file). */
export function buildNoteDoc(title: string, rawHtml: string): string {
  const html = sanitizeNoteHtml(rawHtml);
  const plain = html.replace(/<[^>]*>/g, " ");
  const rtl = hasArabic(title + " " + plain);
  const dir = rtl ? "rtl" : "ltr";
  const align = rtl ? "right" : "left";
  const font = rtl ? "Tahoma, Arial, 'DejaVu Sans', sans-serif" : "'Segoe UI', Arial, sans-serif";
  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${esc(title)}</title>
<style>
body { font-family: ${font}; padding: 40px; color: #1a1a2e; line-height: 1.8; direction: ${dir}; text-align: ${align}; }
h1 { color: #1a1a2e; border-bottom: 3px solid #6366f1; padding-bottom: 12px; text-align: ${align}; }
h2, h3 { color: #334155; text-align: ${align}; }
p { font-size: 14px; }
ul, ol { padding-inline-start: 24px; }
blockquote { border-${rtl ? "right" : "left"}: 4px solid #6366f1; margin: 12px 0; padding: 10px 16px; }
table { border-collapse: collapse; width: 100%; direction: ${dir}; }
td, th { border: 1px solid #ddd; padding: 8px; text-align: ${align}; }
img { max-width: 100%; height: auto; }
</style></head>
<body dir="${dir}">
<h1>${esc(title)}</h1>
<p style="color: #64748b; font-size: 12px;">Exported: ${new Date().toLocaleDateString()}</p>
<hr/>
<div dir="${dir}" style="direction: ${dir}; text-align: ${align};">${html || "<p></p>"}</div>
<hr/><p style="text-align:center; font-size:10px; color:#94a3b8;">Exported from Stride Notes</p>
</body></html>`;
}

export function noteFileName(title: string, ext = "docx"): string {
  const base = (title || "Note").replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, "_").trim() || "Note";
  return `${base}.${ext}`;
}

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

/** Real .docx (OOXML) export. Web: browser download. Native: writes a .docx to cache and opens the share sheet (a closed sheet does not prove a saved file). */
export async function exportNoteDoc(title: string, html: string): Promise<"downloaded" | "shared" | "text-fallback"> {
  const name = noteFileName(title, "docx");
  if (Platform.OS === "web") {
    const blob = (await buildNoteDocx(title, html, "blob")) as Blob;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return "downloaded";
  }
  try {
    if (FileSystem.cacheDirectory && (await Sharing.isAvailableAsync())) {
      const b64 = (await buildNoteDocx(title, html, "base64")) as string;
      const uri = FileSystem.cacheDirectory + name;
      await FileSystem.writeAsStringAsync(uri, b64, { encoding: FileSystem.EncodingType.Base64 });
      await Sharing.shareAsync(uri, { mimeType: DOCX_MIME, dialogTitle: name, UTI: "org.openxmlformats.wordprocessingml.document" });
      return "shared";
    }
  } catch {
    /* fall through */
  }
  await Share.share({ message: html.replace(/<[^>]*>/g, " "), title });
  return "text-fallback";
}

type PrintModule = typeof import("expo-print");
/** expo-print is a native module. A build made before it was added throws when it is loaded, so load it lazily and fail soft. */
function loadPrint(): PrintModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    return require("expo-print") as PrintModule;
  } catch {
    return null;
  }
}
function pdfUnavailable() {
  Alert.alert(
    "PDF not available in this build",
    "This installed version of the app does not include the PDF module yet. Use Export note (Word) for now. PDF arrives with the next app build."
  );
}

const pdfHtml = (title: string, html: string) => buildNoteDoc(title, html);

/** Web has no native print module: render into a hidden iframe and open the browser print dialog (Save as PDF). */
function printOnWeb(doc: string) {
  const f = document.createElement("iframe");
  f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
  f.setAttribute("sandbox", "allow-modals allow-same-origin"); // no scripts run inside the print document
  f.srcdoc = doc;
  f.onload = () => {
    try {
      f.contentWindow?.focus();
      f.contentWindow?.print();
    } finally {
      setTimeout(() => f.remove(), 60000);
    }
  };
  document.body.appendChild(f);
}

/** Native: system print preview (iOS preview sheet, Android print dialog). Needs a native build that includes expo-print. */
export async function previewNotePdf(title: string, html: string): Promise<void> {
  const doc = pdfHtml(title, html);
  if (Platform.OS === "web") return printOnWeb(doc);
  const Print = loadPrint();
  if (!Print) return pdfUnavailable();
  try {
    await Print.printAsync({ html: doc });
  } catch {
    pdfUnavailable();
  }
}

/** Native: renders a real PDF file, then opens the share sheet. Web: browser print dialog (choose Save as PDF). */
export async function exportNotePdf(title: string, html: string): Promise<"printed" | "shared" | "unavailable"> {
  const doc = pdfHtml(title, html);
  if (Platform.OS === "web") {
    printOnWeb(doc);
    return "printed";
  }
  const Print = loadPrint();
  if (!Print) {
    pdfUnavailable();
    return "unavailable";
  }
  try {
    const { uri } = await Print.printToFileAsync({ html: doc });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: "application/pdf", dialogTitle: noteFileName(title, "pdf"), UTI: "com.adobe.pdf" });
    }
    return "shared";
  } catch {
    pdfUnavailable();
    return "unavailable";
  }
}
