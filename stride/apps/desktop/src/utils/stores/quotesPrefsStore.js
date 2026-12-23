// Quotes prefs + library bindings on the shared mlpv4_quotes_* keys. The
// prefs already belong to the account: quotesPrefs is registered in
// backupKeys.js extras and the sync extras list, so it syncs and rides in
// backups; there is no old device-local key to migrate from. TodayView, the
// header and the Settings QuotesSettingsCard all read/write through these
// hooks so edits stay in sync via the storage sync event.
import { useStorage } from "../../hooks/useStorage";
import { DEFAULT_WIDGET_BACKGROUND, DEFAULT_WIDGET_THEME, WIDGET_HEIGHT_DEFAULT } from "./quotesWidgetModel";

export const QUOTE_PREFS_KEY = "mlpv4_quotes_prefs";
export const QUOTES_LIBRARY_KEY = "mlpv4_quotes_library";

export const QUOTE_PREFS_DEFAULTS = {
  enabled: true,
  mode: "mixed", // mixed | en | ar | islamic | quran
  categories: { motivational: true, islamic: true, quran: true },
  animationsEnabled: true,
  maxShowsPerQuote: 5,
  cooldownDays: 7,
  autoFetch: true,
  autoFetchEveryDays: 3,
  rotateEveryMinutes: 180,
  fontFamily: "ui",
  fontSize: 14,
  animationStyle: "aurora",
  animationSpeed: 1,
  animationOpacity: 1,
  // Home widget appearance + source (approved quotes preview 2026-12-05).
  widgetTheme: DEFAULT_WIDGET_THEME,
  widgetBackground: DEFAULT_WIDGET_BACKGROUND,
  showSourceLine: true,
  source: "mixed", // mine | mixed | suggested
  widgetHeight: WIDGET_HEIGHT_DEFAULT,
};

// Stored prefs from an older build may miss newer fields; fill them from the
// defaults instead of letting undefined reach the widget. Unknown fields are
// kept, so a newer build's prefs survive a round trip through this one.
export function normalizeQuotePrefs(v) {
  const src = v !== null && typeof v === "object" && !Array.isArray(v) ? v : {};
  return {
    ...QUOTE_PREFS_DEFAULTS,
    ...src,
    categories: { ...QUOTE_PREFS_DEFAULTS.categories, ...(src.categories && typeof src.categories === "object" ? src.categories : {}) },
  };
}

export function useQuotePrefs() {
  const [raw, setRaw, ...rest] = useStorage(QUOTE_PREFS_KEY, QUOTE_PREFS_DEFAULTS);
  const setQuotePrefs = (up) => setRaw((prev) => normalizeQuotePrefs(typeof up === "function" ? up(normalizeQuotePrefs(prev)) : up));
  return [normalizeQuotePrefs(raw), setQuotePrefs, ...rest];
}

export function useQuotesLibrary() {
  return useStorage(QUOTES_LIBRARY_KEY, [], (v) => Array.isArray(v));
}
