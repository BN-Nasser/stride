/**
 * Pure helpers for the task/course note body. The body stays a plain string; this file only
 * adds view and editor logic for the existing line syntax (headings, check items, ==highlight==).
 */

export interface NoteSegment { text: string; hl: boolean }

/** Split a line into plain and ==highlighted== segments. An unclosed or empty marker stays plain text. */
export function noteSplitHighlight(line: string): NoteSegment[] {
  const src = String(line ?? "");
  const out: NoteSegment[] = [];
  const re = /==([^=\n]+?)==/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m.index > last) out.push({ text: src.slice(last, m.index), hl: false });
    out.push({ text: m[1], hl: true });
    last = m.index + m[0].length;
  }
  if (last < src.length) out.push({ text: src.slice(last), hl: false });
  return out.length ? out : [{ text: src, hl: false }];
}

/** Heading level (1-3) of a line, or 0. Same rule as the renderer: 1-3 hashes then a space. */
export function noteHeadingLevel(line: string): number {
  const m = String(line ?? "").match(/^(#{1,3})\s+/);
  return m ? m[1].length : 0;
}

/**
 * A stable key for each heading line (level, text, nth occurrence of that text) and null for other lines.
 * Used for collapse state that lives only in the view, so it survives edits above the heading.
 */
export function noteHeadingKeys(lines: string[]): Array<string | null> {
  const seen: Record<string, number> = {};
  return (lines || []).map((line) => {
    const level = noteHeadingLevel(line);
    if (!level) return null;
    const text = line.replace(/^#{1,3}\s+/, "").trim();
    const base = `${level}|${text}`;
    seen[base] = (seen[base] || 0) + 1;
    return `${base}|${seen[base]}`;
  });
}

/** For each line: true when visible. A collapsed heading hides lines until the next heading of the same or a higher level. */
export function noteVisibleLines(lines: string[], collapsed: ReadonlySet<string>): boolean[] {
  const keys = noteHeadingKeys(lines);
  const out: boolean[] = [];
  let hideUntilLevel = 0;
  (lines || []).forEach((line, i) => {
    const level = noteHeadingLevel(line);
    if (hideUntilLevel && level && level <= hideUntilLevel) hideUntilLevel = 0;
    out.push(!hideUntilLevel);
    if (!hideUntilLevel && level && keys[i] && collapsed.has(keys[i] as string)) hideUntilLevel = level;
  });
  return out;
}

export interface NoteSlashItem { id: string; en: string; ar: string; insert: string; caretBack: number; words: string }

export const NOTE_SLASH_ITEMS: NoteSlashItem[] = [
  { id: "h1", en: "Heading 1", ar: "عنوان 1", insert: "# ", caretBack: 0, words: "heading title h1 عنوان" },
  { id: "h2", en: "Heading 2", ar: "عنوان 2", insert: "## ", caretBack: 0, words: "heading h2 عنوان" },
  { id: "h3", en: "Heading 3", ar: "عنوان 3", insert: "### ", caretBack: 0, words: "heading h3 عنوان" },
  { id: "todo", en: "Check item", ar: "عنصر مهمة", insert: "- [ ] ", caretBack: 0, words: "todo task check checkbox مهمة" },
  { id: "bullet", en: "Bullet", ar: "نقطة", insert: "- ", caretBack: 0, words: "bullet list نقطة" },
  { id: "number", en: "Numbered", ar: "رقم", insert: "1. ", caretBack: 0, words: "number numbered list رقم" },
  { id: "highlight", en: "Highlight", ar: "تمييز", insert: "====", caretBack: 2, words: "highlight mark تمييز" },
  { id: "divider", en: "Divider", ar: "فاصل", insert: "---", caretBack: 0, words: "divider line rule فاصل" },
];

/** When the caret sits on a line that is only "/" plus a word, the slash menu is open. Returns the line start and the query. */
export function noteSlashContext(text: string, caret: number): { lineStart: number; query: string } | null {
  const src = String(text ?? "");
  const pos = Math.max(0, Math.min(caret, src.length));
  const lineStart = src.lastIndexOf("\n", pos - 1) + 1;
  const before = src.slice(lineStart, pos);
  const m = before.match(/^\/([^\s/]*)$/);
  if (!m) return null;
  return { lineStart, query: m[1] };
}

export function noteFilterSlash(query: string): NoteSlashItem[] {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return NOTE_SLASH_ITEMS;
  return NOTE_SLASH_ITEMS.filter((it) => it.id.startsWith(q) || it.en.toLowerCase().includes(q) || it.ar.includes(q) || it.words.toLowerCase().split(" ").some((w) => w.startsWith(q)));
}

/** Replace the "/query" typed at lineStart (up to the caret) with the item's syntax. Returns new text and caret. */
export function noteApplySlash(text: string, lineStart: number, caret: number, item: NoteSlashItem): { text: string; caret: number } {
  const src = String(text ?? "");
  const next = src.slice(0, lineStart) + item.insert + src.slice(caret);
  return { text: next, caret: lineStart + item.insert.length - item.caretBack };
}
