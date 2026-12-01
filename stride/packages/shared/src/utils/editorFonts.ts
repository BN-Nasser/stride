/** Shared font id <-> CSS mapping for the editor 'font' tool (pure). Z14 editorToolbar.ts owns the
 *  whitelist ids (FONT_FAMILIES) and fontCss; this module adds what the mobile editor needs to enable
 *  the tool: a picker list, css -> id matching (Quill may return a full font-family stack or a legacy
 *  short key), and legacy desktop key resolution. Unknown values return null so callers clear the format
 *  instead of writing a value outside the whitelist. */
import { FONT_FAMILIES, DEFAULT_FONT_ID, fontCss } from './editorToolbar';

export type FontId = (typeof FONT_FAMILIES)[number]['id'];

/** id -> CSS stack, exactly as the whitelist style attributor writes it. */
export const FONT_CSS_MAP: Readonly<Record<string, string>> = Object.freeze(
  Object.fromEntries(FONT_FAMILIES.map((f) => [f.id, f.css])),
);

/** Options for the font picker UI, in whitelist order. */
export const fontPickerOptions = (): readonly { id: FontId; label: string }[] => FONT_FAMILIES.map((f) => ({ id: f.id, label: f.label }));

/** Legacy short keys written by older editors (desktop LEGACY_FONT_KEYS) -> font id when the family
 *  exists in the whitelist, else null (arial/georgia/... are desktop-only and are left untouched). */
export const LEGACY_FONT_KEY_TO_ID: Readonly<Record<string, FontId>> = Object.freeze({ cairo: 'cairo', tajawal: 'tajawal', amiri: 'amiri' });

const norm = (s: string) => s.replace(/['"]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const firstFamily = (css: string) => norm(css.split(',')[0] || '');

/** Resolve any stored font value (whitelist id, legacy short key, or full CSS stack) to a whitelist id.
 *  Empty/null -> DEFAULT_FONT_ID's id is NOT assumed: returns null so the caller shows the default. */
export function resolveFontId(stored: unknown): FontId | null {
  if (stored == null) return null;
  const s = String(stored).trim();
  if (!s) return null;
  const low = s.toLowerCase();
  if ((FONT_CSS_MAP as Record<string, string>)[low]) return low as FontId;
  if ((LEGACY_FONT_KEY_TO_ID as Record<string, FontId>)[low]) return (LEGACY_FONT_KEY_TO_ID as Record<string, FontId>)[low];
  // Full CSS stack from Quill: exact match, then first-family match against each whitelist css.
  for (const f of FONT_FAMILIES) if (norm(f.css) === norm(s)) return f.id;
  const head = firstFamily(s);
  if (head.length > 2) for (const f of FONT_FAMILIES) { const fh = firstFamily(f.css); if (fh && (head === fh || head.startsWith(fh))) return f.id; }
  return null;
}

/** CSS stack for any stored value: whitelist id, legacy key, or a raw stack (passed through so desktop
 *  fonts still render); empty -> the default font css. Never returns a value outside these cases. */
export function fontCssFor(stored: unknown): string {
  if (stored == null || String(stored).trim() === '') return fontCss(DEFAULT_FONT_ID);
  const id = resolveFontId(stored);
  if (id) return fontCss(id);
  return String(stored).trim();
}

/** Picker label for a stored value (id, legacy key, or css); null when nothing can be resolved. */
export function fontLabelFor(stored: unknown): string | null {
  const id = resolveFontId(stored);
  if (id) return (FONT_FAMILIES.find((f) => f.id === id) || FONT_FAMILIES[0]).label;
  if (stored == null || String(stored).trim() === '') return null;
  const head = String(stored).split(',')[0].replace(/['"]/g, '').trim();
  return head || null;
}
