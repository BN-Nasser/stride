/** Note text helpers (WP-N5): plain text, word count, outline, find. Pure string logic, no DOM, works for Quill 1 and 2 HTML. */
const ENT: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
export function htmlToText(html: string): string {
  return String(html || "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr|blockquote|pre)>/gi, "\n")
    .replace(/<\/(td|th)>/gi, "\t")
    .replace(/<[^>]+>/g, "")
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (m) => ENT[m] ?? m)
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Math.min(+n, 0x10ffff)))
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
/**
 * One-line preview for a note row in a list. Notes written on mobile and desktop usually carry only html, so a raw
 * html fallback leaked markup into the list ("promet engineering 1 <h1 class=..."). Use the stored plain text when it
 * exists, otherwise reduce the html to text first, so every platform previews a note the same way.
 */
export function noteRowPreview(note: { body?: string | null; html?: string | null } | null | undefined, max = 80): string {
  const body = String(note?.body || "").trim();
  const text = (body || htmlToText(String(note?.html || ""))).replace(/\s+/g, " ").trim();
  return text.length <= max ? text : `${text.slice(0, max)}\u2026`;
}

export interface NoteStats { words: number; chars: number; lines: number; minutes: number }
/** Words: runs of letters/digits in any script (Arabic included). Reading time at 200 wpm, min 1 when words > 0. */
export function noteStats(html: string): NoteStats {
  const t = htmlToText(html);
  const words = (t.match(/[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu) || []).length;
  return { words, chars: t.replace(/\s/g, "").length, lines: t ? t.split("\n").length : 0, minutes: words ? Math.max(1, Math.round(words / 200)) : 0 };
}
export interface OutlineItem { level: number; text: string; index: number }
export function noteOutline(html: string): OutlineItem[] {
  const out: OutlineItem[] = []; const re = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi; let m: RegExpExecArray | null;
  while ((m = re.exec(String(html || "")))) { const text = htmlToText(m[2]).replace(/\s+/g, " "); if (text) out.push({ level: +m[1], text, index: out.length }); }
  return out;
}
export interface FindOptions { caseSensitive?: boolean; wholeWord?: boolean }
/** Match offsets in htmlToText(html). Arabic diacritics (tashkeel) and tatweel are ignored when matching. */
export function foldArabic(s: string): string { return s.replace(/[\u064B-\u065F\u0670\u0640]/g, ""); }
export function findInNote(html: string, query: string, o: FindOptions = {}): { start: number; end: number }[] {
  const q0 = foldArabic(query || ""); if (!q0.trim()) return [];
  let text = foldArabic(htmlToText(html)); // note: folding removes marks, offsets are in the folded text
  const hay = o.caseSensitive ? text : text.toLowerCase(); const q = o.caseSensitive ? q0 : q0.toLowerCase();
  const res: { start: number; end: number }[] = []; let i = 0;
  while ((i = hay.indexOf(q, i)) !== -1) {
    const e = i + q.length;
    if (!o.wholeWord || (!/[\p{L}\p{N}]/u.test(hay[i - 1] || " ") && !/[\p{L}\p{N}]/u.test(hay[e] || " "))) res.push({ start: i, end: e });
    i = e;
  }
  return res;
}
