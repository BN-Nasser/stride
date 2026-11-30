/** Background gallery (S1): list, categories, plate tints, selection, persistence shape. Per-device UI preference: NOT synced, NOT in backups. Pure logic.
 *  Library = doodle themes x plate tints x dark/light, composed at runtime from small parts (see backgroundArt.ts), so the bundle stays small. */
import { composeBackgroundSvg } from "./backgroundArt";
export type BackgroundCategory = "plain" | "study" | "space" | "nature";
export interface BackgroundDef { id: string; category: BackgroundCategory; en: string; ar: string }
export const BACKGROUND_CATEGORIES: { id: BackgroundCategory; en: string; ar: string }[] = [
  { id: "plain", en: "Plain", ar: "سادة" }, { id: "study", en: "Study and productivity", ar: "الدراسة والإنتاجية" }, { id: "space", en: "Space", ar: "الفضاء" }, { id: "nature", en: "Nature", ar: "الطبيعة" },
];
export const BACKGROUNDS: BackgroundDef[] = [
  { id: "none", category: "plain", en: "None", ar: "بدون" },
  {"id": "desk", "category": "study", "en": "Desk", "ar": "المكتب"},
  {"id": "planner", "category": "study", "en": "Planner", "ar": "المخطط"},
  {"id": "laptop", "category": "study", "en": "Laptop", "ar": "اللابتوب"},
  {"id": "plants", "category": "study", "en": "Plants", "ar": "النباتات"},
  {"id": "calendar", "category": "study", "en": "Calendar", "ar": "التقويم"},
  {"id": "notebook", "category": "study", "en": "Notebook", "ar": "الدفتر"},
  {"id": "mug", "category": "study", "en": "Coffee", "ar": "القهوة"},
  {"id": "books", "category": "study", "en": "Books", "ar": "الكتب"},
  {"id": "ideas", "category": "study", "en": "Ideas", "ar": "الأفكار"},
  {"id": "focus", "category": "study", "en": "Focus", "ar": "التركيز"},
  {"id": "constellation", "category": "space", "en": "Constellations", "ar": "الأبراج"},
  {"id": "moons", "category": "space", "en": "Moon phases", "ar": "أطوار القمر"},
  {"id": "orbit", "category": "space", "en": "Orbit", "ar": "المدار"},
  {"id": "peaks", "category": "nature", "en": "Peaks", "ar": "القمم"}
];
export interface BackgroundTint { id: string; en: string; ar: string; dark: string; light: string }
export const BACKGROUND_TINTS: BackgroundTint[] = [
  { id: "charcoal", en: "Charcoal / Paper", ar: "فحمي / ورقي", dark: "#1e1f21", light: "#f2f3f5" },
  { id: "midnight", en: "Midnight / Sky", ar: "ليلي / سماوي", dark: "#161c2b", light: "#eaf1fa" },
  { id: "plum", en: "Plum / Blush", ar: "برقوقي / وردي فاتح", dark: "#231a29", light: "#faeff1" },
  { id: "pine", en: "Pine / Mint", ar: "صنوبري / نعناعي", dark: "#17241f", light: "#ebf5ef" },
  { id: "ember", en: "Ember / Sand", ar: "جمري / رملي", dark: "#2a1f1a", light: "#f6f0e4" },
];
export const DEFAULT_BACKGROUND_ID = "none";
export const DEFAULT_TINT_ID = "charcoal";
export type ThemeMode = "dark" | "light";
export interface BackgroundChoice { id: string; tint: string; mode: "auto" | ThemeMode; dim: number } // dim 0..60 percent, for text contrast
export const DEFAULT_BACKGROUND_CHOICE: BackgroundChoice = { id: DEFAULT_BACKGROUND_ID, tint: DEFAULT_TINT_ID, mode: "auto", dim: 0 };
export const BACKGROUND_STORAGE_KEY = "stride_background_v1";
export const BACKGROUND_COMBINATIONS = (BACKGROUNDS.length - 1) * BACKGROUND_TINTS.length * 2; // doodle x tint x dark/light
export function isBackgroundId(id: unknown): id is string { return typeof id === "string" && BACKGROUNDS.some((b) => b.id === id); }
export function isTintId(id: unknown): id is string { return typeof id === "string" && BACKGROUND_TINTS.some((b) => b.id === id); }
export function normalizeBackgroundChoice(v: unknown): BackgroundChoice {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const dim = typeof o.dim === "number" && Number.isFinite(o.dim) ? Math.min(60, Math.max(0, Math.round(o.dim))) : 0;
  return { id: isBackgroundId(o.id) ? (o.id as string) : DEFAULT_BACKGROUND_ID, tint: isTintId(o.tint) ? (o.tint as string) : DEFAULT_TINT_ID, mode: o.mode === "dark" || o.mode === "light" ? o.mode : "auto", dim };
}
export function parseBackgroundChoice(raw: string | null | undefined): BackgroundChoice {
  try { return normalizeBackgroundChoice(raw ? JSON.parse(raw) : null); } catch { return DEFAULT_BACKGROUND_CHOICE; }
}
export const serializeBackgroundChoice = (c: BackgroundChoice): string => JSON.stringify(normalizeBackgroundChoice(c));
export function resolveMode(c: BackgroundChoice, appIsDark: boolean): ThemeMode { return c.mode === "auto" ? (appIsDark ? "dark" : "light") : c.mode; }
/** The SVG string for the choice, or null for "none". Use with react-native-svg SvgXml, or as a data URL / inline on web and desktop. */
export function backgroundSvg(c: BackgroundChoice, appIsDark: boolean): string | null {
  const n = normalizeBackgroundChoice(c); if (n.id === DEFAULT_BACKGROUND_ID) return null;
  const tint = BACKGROUND_TINTS.find((t) => t.id === n.tint) || BACKGROUND_TINTS[0]; const mode = resolveMode(n, appIsDark);
  return composeBackgroundSvg(n.id, mode === "dark" ? tint.dark : tint.light, mode === "dark" ? "#ffffff" : "#1f2937", mode === "dark");
}
/** Plate color of the choice (for the screen behind the art), or null for "none". */
export function backgroundPlate(c: BackgroundChoice, appIsDark: boolean): string | null {
  const n = normalizeBackgroundChoice(c); if (n.id === DEFAULT_BACKGROUND_ID) return null;
  const tint = BACKGROUND_TINTS.find((t) => t.id === n.tint) || BACKGROUND_TINTS[0]; return resolveMode(n, appIsDark) === "dark" ? tint.dark : tint.light;
}
export function backgroundsByCategory(): { category: (typeof BACKGROUND_CATEGORIES)[number]; items: BackgroundDef[] }[] {
  return BACKGROUND_CATEGORIES.map((category) => ({ category, items: BACKGROUNDS.filter((b) => b.category === category.id) })).filter((g) => g.items.length);
}
export function backgroundLabel(id: string, lang: "ar" | "en"): string { const b = BACKGROUNDS.find((x) => x.id === id); return b ? b[lang] : id; }
export function stepBackground(id: string, delta: 1 | -1): string {
  const i = Math.max(0, BACKGROUNDS.findIndex((b) => b.id === id)); return BACKGROUNDS[(i + delta + BACKGROUNDS.length) % BACKGROUNDS.length].id;
}
