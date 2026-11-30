// N2: shared editor toolbar config (constants + pure helpers). UI wiring lives in apps. Works for Quill 1 and 2 formats.
export type ToolId =
  | 'undo' | 'redo' | 'font' | 'size' | 'heading' | 'bold' | 'italic' | 'underline' | 'strike'
  | 'color' | 'background' | 'bullet' | 'ordered' | 'todo' | 'listStyle' | 'indent' | 'outdent'
  | 'align' | 'rtl' | 'link' | 'image' | 'clean';

export const FONT_FAMILIES = [
  { id: 'sans', label: 'Sans', css: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', offline: true },
  { id: 'serif', label: 'Serif', css: 'Georgia, "Times New Roman", serif', offline: true },
  { id: 'mono', label: 'Mono', css: 'ui-monospace, Menlo, Consolas, monospace', offline: true },
  { id: 'cairo', label: 'Cairo', css: 'Cairo, system-ui, sans-serif', offline: false },
  { id: 'tajawal', label: 'Tajawal', css: 'Tajawal, system-ui, sans-serif', offline: false },
  { id: 'amiri', label: 'Amiri', css: 'Amiri, "Times New Roman", serif', offline: false },
] as const;
export const DEFAULT_FONT_ID = 'sans';

export const FONT_SIZE_MIN = 8;
export const FONT_SIZE_MAX = 50;
export const DEFAULT_FONT_SIZE = 16;
export const FONT_SIZES: number[] = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 42, 50];
export function clampFontSize(n: unknown): number {
  const v = typeof n === 'number' ? n : parseInt(String(n), 10);
  return !isFinite(v) ? DEFAULT_FONT_SIZE : Math.min(FONT_SIZE_MAX, Math.max(FONT_SIZE_MIN, Math.round(v)));
}
export function stepFontSize(cur: number, dir: 1 | -1): number {
  const c = clampFontSize(cur);
  if (dir === 1) return FONT_SIZES.find((s) => s > c) ?? FONT_SIZE_MAX;
  for (let i = FONT_SIZES.length - 1; i >= 0; i--) if (FONT_SIZES[i] < c) return FONT_SIZES[i];
  return FONT_SIZE_MIN;
}

export const HEADING_LEVELS = [
  { level: 0, label: 'Normal' }, { level: 1, label: 'Heading 1' }, { level: 2, label: 'Heading 2' }, { level: 3, label: 'Heading 3' },
] as const;
export const LIST_STYLES = [
  { id: 'disc', label: 'Bullets', kind: 'bullet' }, { id: 'decimal', label: 'Numbers', kind: 'ordered' },
  { id: 'lower-alpha', label: 'a, b, c', kind: 'ordered' }, { id: 'lower-roman', label: 'i, ii, iii', kind: 'ordered' },
  { id: 'check', label: 'To-do', kind: 'check' },
] as const;
export const MAX_INDENT = 8;
export const ALIGNMENTS = ['left', 'center', 'right', 'justify'] as const;
export const TEXT_COLORS = ['#111827', '#6b7280', '#dc2626', '#ea580c', '#ca8a04', '#16a34a', '#0891b2', '#2563eb', '#7c3aed', '#db2777'];
export const HIGHLIGHT_COLORS = ['#fef08a', '#bbf7d0', '#bfdbfe', '#fbcfe8', '#fed7aa', '#e9d5ff', '#e5e7eb'];

/** Rows for a scrollable, keyboard-attached toolbar. First row is the always-visible quick row. */
export const TOOLBAR_ROWS: ToolId[][] = [
  ['undo', 'redo', 'bold', 'italic', 'underline', 'heading', 'bullet', 'todo', 'indent', 'outdent'],
  ['font', 'size', 'strike', 'color', 'background', 'ordered', 'listStyle', 'align', 'rtl', 'link', 'image', 'clean'],
];
export const TOOLBAR_FLAT: ToolId[] = TOOLBAR_ROWS.flat();

/** RTL-aware ordering: the bar is mirrored when the app/note direction is RTL (scroll starts at the start edge). */
export function toolbarRows(rtl: boolean, opts: { hide?: ToolId[] } = {}): ToolId[][] {
  const hide = new Set(opts.hide || []);
  return TOOLBAR_ROWS.map((r) => r.filter((t) => !hide.has(t))).filter((r) => r.length).map((r) => (rtl ? [...r].reverse() : [...r]));
}

/** Quill format name and value for a tool action. null = not a plain format (undo/redo/link/image/clean). */
export function formatFor(tool: ToolId, value?: any): { format: string; value: any } | null {
  switch (tool) {
    case 'bold': case 'italic': case 'underline': case 'strike': return { format: tool, value: value ?? true };
    case 'font': return { format: 'font', value: value ?? DEFAULT_FONT_ID };
    case 'size': return { format: 'size', value: `${clampFontSize(value)}px` };
    case 'heading': { const l = Number(value) || 0; return { format: 'header', value: l >= 1 && l <= 3 ? l : false }; }
    case 'color': return { format: 'color', value: value ?? false };
    case 'background': return { format: 'background', value: value ?? false };
    case 'bullet': return { format: 'list', value: 'bullet' };
    case 'ordered': return { format: 'list', value: 'ordered' };
    case 'todo': return { format: 'list', value: 'check' };
    case 'align': return { format: 'align', value: ALIGNMENTS.includes(value) && value !== 'left' ? value : false };
    case 'rtl': return { format: 'direction', value: value === 'rtl' ? 'rtl' : false };
    default: return null;
  }
}
export function nextIndent(cur: unknown, dir: 1 | -1): number {
  const c = typeof cur === 'number' && isFinite(cur) ? Math.round(cur) : 0;
  return Math.min(MAX_INDENT, Math.max(0, c + dir));
}
/** Is a tool active for the current selection formats (Quill getFormat())? Toggles: list type matches, header matches etc. */
export function isToolActive(tool: ToolId, fmt: Record<string, any> | null | undefined): boolean {
  const f = fmt || {};
  switch (tool) {
    case 'bold': case 'italic': case 'underline': case 'strike': return !!f[tool];
    case 'bullet': return f.list === 'bullet';
    case 'ordered': return f.list === 'ordered';
    case 'todo': return f.list === 'check' || f.list === 'checked' || f.list === 'unchecked';
    case 'heading': return Number(f.header) >= 1;
    case 'rtl': return f.direction === 'rtl';
    case 'align': return !!f.align && f.align !== 'left';
    case 'indent': return Number(f.indent) > 0;
    default: return false;
  }
}
/** Toggling a list tool when it is already active clears the list format. */
export function listToggleValue(tool: 'bullet' | 'ordered' | 'todo', fmt: Record<string, any> | null | undefined): string | false {
  if (isToolActive(tool, fmt)) return false;
  return tool === 'todo' ? 'check' : tool;
}
/** Quill "whitelist" for the size and font formats (register before editor creation). */
export const QUILL_SIZE_WHITELIST: string[] = FONT_SIZES.map((s) => `${s}px`);
export const QUILL_FONT_WHITELIST: string[] = FONT_FAMILIES.map((f) => f.id);
export function fontCss(id: string): string { return (FONT_FAMILIES.find((f) => f.id === id) || FONT_FAMILIES[0]).css; }
