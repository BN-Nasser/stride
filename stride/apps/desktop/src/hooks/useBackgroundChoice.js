// Per-device background choice (stride_background_v1). Lives in localStorage only: NOT in settings, NOT synced, NOT in backups.
import { useSyncExternalStore } from "react";
import { BACKGROUND_STORAGE_KEY, DEFAULT_SERIES_CHOICE as DEFAULT_BACKGROUND_CHOICE, parseSeriesChoice as parseBackgroundChoice, serializeSeriesChoice as serializeBackgroundChoice, normalizeSeriesChoice as normalizeBackgroundChoice } from "@stride/shared";

const listeners = new Set();
let cachedRaw = null;
let cached = DEFAULT_BACKGROUND_CHOICE;
function readRaw() { try { return window.localStorage.getItem(BACKGROUND_STORAGE_KEY); } catch { return null; } }
function snapshot() {
  const raw = readRaw();
  if (raw !== cachedRaw) { cachedRaw = raw; cached = parseBackgroundChoice(raw); }
  return cached;
}
export function setBackgroundChoice(next) {
  const n = normalizeBackgroundChoice({ ...snapshot(), ...next });
  try { window.localStorage.setItem(BACKGROUND_STORAGE_KEY, serializeBackgroundChoice(n)); } catch { /* storage unavailable: the choice stays for this session only */ cachedRaw = null; cached = n; }
  listeners.forEach((l) => l());
}
function subscribe(cb) {
  listeners.add(cb);
  const onStorage = (e) => { if (!e || e.key === null || e.key === BACKGROUND_STORAGE_KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
export function useBackgroundChoice() {
  return useSyncExternalStore(subscribe, snapshot, () => DEFAULT_BACKGROUND_CHOICE);
}
/** True when a CSS color reads as dark (used to pick the dark or light plate when the mode is "auto"). */
export function isDarkColor(hex) {
  const m = /^#?([0-9a-f]{6})/i.exec(String(hex || "")); if (!m) return true;
  const n = parseInt(m[1], 16); const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 140;
}
