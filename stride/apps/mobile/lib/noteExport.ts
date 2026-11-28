import { Platform, Share } from "react-native";
import * as FileSystem from "expo-file-system";
import * as Sharing from "expo-sharing";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const hasArabic = (s: string) => /[\u0600-\u06FF]/.test(s);

/** Same document shape as the desktop "Export to Word" (.doc, HTML body, Word-openable). Not a PDF. */
export function buildNoteDoc(title: string, html: string): string {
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

export function noteFileName(title: string): string {
  const base = (title || "Note").replace(/[^a-zA-Z0-9\u0600-\u06FF ]/g, "_").trim() || "Note";
  return `${base}.doc`;
}

/** Web: browser download. Native: writes a real .doc to cache and opens the share sheet (a closed sheet does not prove a saved file). */
export async function exportNoteDoc(title: string, html: string): Promise<"downloaded" | "shared" | "text-fallback"> {
  const doc = "\ufeff" + buildNoteDoc(title, html);
  const name = noteFileName(title);
  if (Platform.OS === "web") {
    const blob = new Blob([doc], { type: "application/msword" });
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
      const uri = FileSystem.cacheDirectory + name;
      await FileSystem.writeAsStringAsync(uri, doc);
      await Sharing.shareAsync(uri, { mimeType: "application/msword", dialogTitle: name, UTI: "com.microsoft.word.doc" });
      return "shared";
    }
  } catch {
    /* fall through */
  }
  await Share.share({ message: html.replace(/<[^>]*>/g, " "), title });
  return "text-fallback";
}
