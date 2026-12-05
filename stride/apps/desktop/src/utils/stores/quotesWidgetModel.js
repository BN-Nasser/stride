// Quotes widget model: theme/background catalogs, source filter, height clamp
// and manual-quote helpers. Pure module (no react, no storage) so node tests
// and both TodayView and the Settings card share one source of truth.
// Design: approved quotes preview (2026-12-05) - full-width home widget whose
// thickness is drag-resized, separate theme + background pickers, toggleable
// source line, source = mine | mixed | suggested.

export const QUOTE_WIDGET_THEMES = [
  { id: "violet", label: { ar: "بنفسجي", en: "Violet" }, accent: "#a78bfa", text: "#f3f0ff", swatch: "linear-gradient(135deg,#3b2f6b,#17233f)" },
  { id: "ocean", label: { ar: "محيط", en: "Ocean" }, accent: "#38bdf8", text: "#eef8ff", swatch: "linear-gradient(135deg,#0f3b3a,#123055)" },
  { id: "sunset", label: { ar: "غروب", en: "Sunset" }, accent: "#fb923c", text: "#fff4ea", swatch: "linear-gradient(135deg,#4a1f3d,#1f1a3a)" },
  { id: "desert", label: { ar: "صحراء", en: "Desert" }, accent: "#fbbf24", text: "#fff8e6", swatch: "linear-gradient(135deg,#3a2a12,#12233a)" },
  { id: "calm", label: { ar: "هادي", en: "Calm" }, accent: "#9aa3b2", text: "#eef0f4", swatch: "#1d212a" },
  { id: "forest", label: { ar: "غابة", en: "Forest" }, accent: "#34d399", text: "#eafff6", swatch: "linear-gradient(135deg,#123a2a,#0f1a2f)" },
  { id: "wine", label: { ar: "عنابي", en: "Wine" }, accent: "#f472b6", text: "#ffeef7", swatch: "linear-gradient(135deg,#2f1a3a,#3a0f28)" },
  { id: "sky", label: { ar: "سماوي", en: "Sky" }, accent: "#7dd3fc", text: "#eef9ff", swatch: "linear-gradient(135deg,#1a2f4a,#2f4a1a)" },
];

export const QUOTE_WIDGET_BACKGROUNDS = [
  { id: "night", label: { ar: "ليل", en: "Night" }, css: "linear-gradient(160deg,#1c2a4a 40%,#0e1526),radial-gradient(circle at 70% 20%,#ffffff22,#0000 60%)" },
  { id: "plum", label: { ar: "عناب", en: "Plum" }, css: "linear-gradient(160deg,#3a1f2e 40%,#170f1c),radial-gradient(circle at 30% 80%,#ffffff18,#0000 60%)" },
  { id: "pines", label: { ar: "غابة", en: "Pines" }, css: "linear-gradient(160deg,#14352a 40%,#0b1a14),radial-gradient(circle at 80% 30%,#ffffff18,#0000 55%)" },
  { id: "dunes", label: { ar: "رمال", en: "Dunes" }, css: "linear-gradient(160deg,#3a2c14 40%,#1c140a),radial-gradient(circle at 20% 25%,#ffffff18,#0000 55%)" },
];

export const DEFAULT_WIDGET_THEME = "violet";
export const DEFAULT_WIDGET_BACKGROUND = "night";
export const WIDGET_HEIGHT_MIN = 72;
export const WIDGET_HEIGHT_MAX = 320;
export const WIDGET_HEIGHT_DEFAULT = 120;

export const themeById = (id) => QUOTE_WIDGET_THEMES.find((t) => t.id === id) || QUOTE_WIDGET_THEMES[0];
export const backgroundById = (id) => QUOTE_WIDGET_BACKGROUNDS.find((b) => b.id === id) || QUOTE_WIDGET_BACKGROUNDS[0];

export const clampWidgetHeight = (h) => {
  const n = Number(h);
  if (!Number.isFinite(n) || n <= 0) return WIDGET_HEIGHT_DEFAULT;
  return Math.max(WIDGET_HEIGHT_MIN, Math.min(WIDGET_HEIGHT_MAX, Math.round(n)));
};

export const isManualQuote = (q) => String(q?.id || "").startsWith("manual_");

// source: "mine" | "mixed" | "suggested" (anything else behaves as mixed).
export const matchQuoteSource = (q, source) => {
  if (source === "mine") return isManualQuote(q);
  if (source === "suggested") return !isManualQuote(q);
  return true;
};

// Attribution line under the quote text: manual quotes read "from my quotes",
// library quotes show their author/source name.
export const quoteAttribution = (q, isAr) => {
  if (!q) return "";
  if (isManualQuote(q)) return isAr ? "من اقتباساتي" : "From my quotes";
  const author = String(q?.author || "").trim();
  return author || (isAr ? "غير معروف" : "Unknown");
};

const normalizeText = (x) => String(x || "").trim().replace(/\s+/g, " ").toLowerCase();

// Adds a user-written quote. Dedupes on normalized text; returns the new list
// and the added quote (null when rejected as empty/duplicate).
export function addManualQuoteToLibrary(list, { text, author, lang, category }, now = Date.now()) {
  const t = String(text || "").trim();
  const base = Array.isArray(list) ? [...list] : [];
  if (!t) return { list: base, added: null };
  const key = normalizeText(t);
  if (base.some((q) => normalizeText(q?.text) === key)) return { list: base, added: null };
  const quote = {
    id: `manual_${now}_${Math.random().toString(36).slice(2, 7)}`,
    text: t,
    author: String(author || "").trim(),
    lang: lang || "en",
    category: category || "motivational",
  };
  return { list: [...base, quote], added: quote };
}

export function removeQuoteFromLibrary(list, id) {
  return (Array.isArray(list) ? list : []).filter((q) => String(q?.id) !== String(id));
}
