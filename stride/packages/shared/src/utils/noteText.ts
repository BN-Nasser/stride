/** Note text helpers (WP-N5): plain text, word count, outline, find. Pure string logic, no DOM, works for Quill 1 and 2 HTML. */
const ENT: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&nbsp;": " " };
export function htmlToText(html: string): string {
  return String(html || "")
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|li|h[1-6]|tr|blockquote|pre)>/gi, "\n")
    .replace(/<\/(td|th)>/gi, "\t")
    // Quill 2 keeps the list kind on the item itself. Without these markers a checklist reads as plain lines and a
    // done item looks exactly like an open one in a preview, in search results and in copied text.
    .replace(/<li[^>]*\bdata-list="unchecked"[^>]*>/gi, "\u2610 ")
    .replace(/<li[^>]*\bdata-list="checked"[^>]*>/gi, "\u2611 ")
    .replace(/<li[^>]*\bdata-list="(?:ordered|bullet)"[^>]*>/gi, "\u2022 ")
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
  // Count characters, not UTF-16 units: a cut in the middle of an emoji leaves a broken symbol in the list.
  const chars = Array.from(text);
  return chars.length <= max ? text : `${chars.slice(0, max).join("")}\u2026`;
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
/** Folded text plus, for each folded character, the index it came from in the original text. */
function foldWithMap(s: string): { text: string; map: number[] } {
  const chars: string[] = []; const map: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (/[\u064B-\u065F\u0670\u0640]/.test(ch)) continue;
    chars.push(ch); map.push(i);
  }
  return { text: chars.join(""), map };
}
function escapeRegExp(s: string): string { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
/**
 * Match offsets in htmlToText(html). Arabic diacritics (tashkeel) and tatweel are ignored when matching, but the
 * offsets come back in the original text, so a highlight lands on the words the reader sees rather than a few
 * characters early.
 */
export function findInNote(html: string, query: string, o: FindOptions = {}): { start: number; end: number }[] {
  const q0 = foldArabic(query || ""); if (!q0.trim()) return [];
  const { text, map } = foldWithMap(htmlToText(html));
  const re = new RegExp(escapeRegExp(q0), o.caseSensitive ? "gu" : "giu");
  const res: { start: number; end: number }[] = [];
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    const last = at + m[0].length - 1;
    if (o.wholeWord && (/[\p{L}\p{N}]/u.test(text[at - 1] || " ") || /[\p{L}\p{N}]/u.test(text[last + 1] || " "))) continue;
    res.push({ start: map[at], end: map[last] + 1 });
  }
  return res;
}
