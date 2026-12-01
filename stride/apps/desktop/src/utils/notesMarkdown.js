// Stage 7b Batch 3 (N02): markdown-style shortcuts and slash-menu items for
// the notes editor. Pure so it is testable without Quill or React.

// Typed at the start of a line and completed with a space, these prefixes
// convert the line to the matching block format (Quill format names/values).
export const MARKDOWN_SHORTCUTS = [
  { prefix: "#", formats: { header: 1 } },
  { prefix: "##", formats: { header: 2 } },
  { prefix: "###", formats: { header: 3 } },
  { prefix: "-", formats: { list: "bullet" } },
  { prefix: "*", formats: { list: "bullet" } },
  { prefix: "1.", formats: { list: "ordered" } },
  { prefix: "[]", formats: { list: "unchecked" } },
  { prefix: "[ ]", formats: { list: "unchecked" } },
  { prefix: ">", formats: { blockquote: true } },
  { prefix: "```", formats: { "code-block": true } },
];

// textBeforeCursor: the current line's text up to the cursor, NOT including
// the just-typed space. Returns { prefix, formats } or null. Already-formatted
// lines are left alone by the caller (it passes only plain lines).
export function matchMarkdownShortcut(textBeforeCursor) {
  const t = String(textBeforeCursor ?? "");
  for (const s of MARKDOWN_SHORTCUTS) {
    if (t === s.prefix) return { prefix: s.prefix, formats: { ...s.formats } };
  }
  return null;
}

// Slash menu: type "/" on an empty line to insert a block. ids map to Quill
// formats via SLASH_FORMATS; labels come in en + ar.
export const SLASH_ITEMS = [
  { id: "h1", labelEn: "Heading 1", labelAr: "عنوان 1", keywords: "h1 heading title عنوان" },
  { id: "h2", labelEn: "Heading 2", labelAr: "عنوان 2", keywords: "h2 heading subtitle عنوان فرعي" },
  { id: "h3", labelEn: "Heading 3", labelAr: "عنوان 3", keywords: "h3 heading عنوان صغير" },
  { id: "bullet", labelEn: "Bulleted list", labelAr: "قائمة نقطية", keywords: "bullet list نقاط قائمة" },
  { id: "ordered", labelEn: "Numbered list", labelAr: "قائمة مرقمة", keywords: "numbered ordered list ارقام قائمة مرقمة" },
  { id: "todo", labelEn: "To-do", labelAr: "مهمة", keywords: "todo check task checkbox مهمة تحقق" },
  { id: "quote", labelEn: "Quote", labelAr: "اقتباس", keywords: "quote blockquote اقتباس" },
  { id: "code", labelEn: "Code block", labelAr: "كتلة كود", keywords: "code pre كود برمجة" },
];

export const SLASH_FORMATS = {
  h1: { header: 1 },
  h2: { header: 2 },
  h3: { header: 3 },
  bullet: { list: "bullet" },
  ordered: { list: "ordered" },
  todo: { list: "unchecked" },
  quote: { blockquote: true },
  code: { "code-block": true },
};

// Case-insensitive filter over id, labels and keywords. Empty query returns
// the full list in menu order.
export function filterSlashItems(query) {
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return SLASH_ITEMS.slice();
  return SLASH_ITEMS.filter((it) =>
    it.id.toLowerCase().includes(q) ||
    it.labelEn.toLowerCase().includes(q) ||
    it.labelAr.includes(q) ||
    it.keywords.toLowerCase().includes(q)
  );
}
