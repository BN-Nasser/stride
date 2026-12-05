// Quotes prefs + library bindings, device-local via useStorage on the shared
// mlpv4_quotes_* keys (already covered by backupKeys.js quotesPrefs/quotesLibrary).
// TodayView and the Settings QuotesSettingsCard both read/write through these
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

export function useQuotePrefs() {
  return useStorage(QUOTE_PREFS_KEY, QUOTE_PREFS_DEFAULTS);
}

export function useQuotesLibrary() {
  return useStorage(QUOTES_LIBRARY_KEY, [], (v) => Array.isArray(v));
}
