/**
 * قيم font-family مطابقة لـ Quill Font whitelist (StyleAttributor).
 * تُحمَّل الخطوط من Google Fonts في index.html.
 */
export const NOTES_FONT_OPTIONS = [
  { label: "System UI", value: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' },
  { label: "Inter", value: '"Inter", ui-sans-serif, system-ui, sans-serif' },
  { label: "DM Sans", value: '"DM Sans", ui-sans-serif, system-ui, sans-serif' },
  { label: "IBM Plex Sans", value: '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif' },
  { label: "Rubik", value: '"Rubik", ui-sans-serif, system-ui, sans-serif' },
  { label: "Outfit", value: '"Outfit", ui-sans-serif, system-ui, sans-serif' },
  { label: "Sora", value: '"Sora", ui-sans-serif, system-ui, sans-serif' },
  { label: "Fira Sans", value: '"Fira Sans", ui-sans-serif, system-ui, sans-serif' },
  { label: "Source Serif 4", value: '"Source Serif 4", Georgia, "Times New Roman", serif' },
  { label: "Merriweather", value: '"Merriweather", Georgia, serif' },
  { label: "Playfair Display", value: '"Playfair Display", Georgia, "Times New Roman", serif' },
  { label: "JetBrains Mono", value: '"JetBrains Mono", ui-monospace, monospace' },
  { label: "Arial", value: "Arial, Helvetica, sans-serif" },
  { label: "Georgia", value: 'Georgia, "Times New Roman", serif' },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Tahoma", value: "Tahoma, Geneva, sans-serif" },
  { label: "Cairo", value: '"Cairo", Tahoma, sans-serif' },
  { label: "Tajawal", value: '"Tajawal", Tahoma, sans-serif' },
  { label: "Almarai", value: '"Almarai", Tahoma, sans-serif' },
  { label: "Noto Sans Arabic", value: '"Noto Sans Arabic", Tahoma, sans-serif' },
];

export const NOTES_FONT_WHITELIST = NOTES_FONT_OPTIONS.map((o) => o.value);

/** أحجام جاهزة شائعة (كل القيم 8–50px مسموحة في الـ whitelist) */
export const NOTES_SIZE_PRESETS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 36, 40, 44, 48, 50];

export const NOTES_SIZE_MIN = 8;
export const NOTES_SIZE_MAX = 50;

export function buildNotesSizeWhitelist() {
  const out = [];
  for (let i = NOTES_SIZE_MIN; i <= NOTES_SIZE_MAX; i += 1) {
    out.push(`${i}px`);
  }
  return out;
}

/** مطابقة تنسيق الخط الحالي مع أقرب خيار (Quill قد يعيد fontFamily مختصراً) */
export function matchFontOption(currentFamily) {
  if (!currentFamily || typeof currentFamily !== "string") return null;
  const norm = currentFamily.replace(/['"]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!norm) return null;
  for (const opt of NOTES_FONT_OPTIONS) {
    const v = opt.value.replace(/['"]/g, "").toLowerCase();
    if (norm === v) return opt;
    const first = opt.value.split(",")[0].replace(/['"]/g, "").trim().toLowerCase();
    if (first && norm.startsWith(first)) return opt;
    if (norm.includes(first) && first.length > 3) return opt;
  }
  return null;
}

/** قيم خط قديمة من Quill (مفاتيح قصيرة) → نفس سلسلة font-family الحالية */
export const LEGACY_FONT_KEYS = {
  arial: "Arial, Helvetica, sans-serif",
  cairo: '"Cairo", Tahoma, sans-serif',
  tajawal: '"Tajawal", Tahoma, sans-serif',
  almarai: '"Almarai", Tahoma, sans-serif',
  courier: '"Courier New", Courier, monospace',
  garamond: "Garamond, Georgia, serif",
  georgia: 'Georgia, "Times New Roman", serif',
  tahoma: "Tahoma, Geneva, sans-serif",
  times: '"Times New Roman", Times, serif',
  trebuchet: '"Trebuchet MS", Helvetica, sans-serif',
  verdana: "Verdana, Geneva, sans-serif",
};

export function resolveFontValue(stored) {
  if (stored == null || stored === "") return null;
  const s = String(stored).trim();
  const low = s.toLowerCase();
  if (LEGACY_FONT_KEYS[low]) return LEGACY_FONT_KEYS[low];
  return s;
}

export function fontLabelForStored(stored) {
  const resolved = resolveFontValue(stored);
  if (!resolved) return null;
  const exact = NOTES_FONT_OPTIONS.find((o) => o.value === resolved);
  if (exact) return exact.label;
  const fuzzy = matchFontOption(resolved);
  if (fuzzy) return fuzzy.label;
  const head = resolved.split(",")[0].replace(/['"]/g, "").trim();
  return head || null;
}
