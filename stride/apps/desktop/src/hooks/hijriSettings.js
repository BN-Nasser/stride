// Stage 3: optional Hijri display. DEVICE-LOCAL only (stride_hijri_v1):
// NOT in settings, NOT synced, NOT in extras/selective sync/backups.
import { useSyncExternalStore } from "react";
import { normalizeHijriAdjust } from "@stride/shared";

export const HIJRI_SETTINGS_KEY = "stride_hijri_v1";
const DEFAULTS = { enabled: false, adjust: 0 };

export function normalizeHijriSettings(raw) {
  let obj = null;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) obj = raw;
  else if (typeof raw === "string") { try { const p = JSON.parse(raw); if (p && typeof p === "object" && !Array.isArray(p)) obj = p; } catch { obj = null; } }
  return { enabled: !!(obj && obj.enabled === true), adjust: normalizeHijriAdjust(obj && obj.adjust) };
}

const listeners = new Set();
let cachedRaw = null;
let cached = DEFAULTS;
function readRaw() { try { return window.localStorage.getItem(HIJRI_SETTINGS_KEY); } catch { return null; } }
function snapshot() {
  const raw = readRaw();
  if (raw !== cachedRaw) { cachedRaw = raw; cached = normalizeHijriSettings(raw); }
  return cached;
}
export function readHijriSettings() { return snapshot(); }
export function setHijriSettings(next) {
  const n = normalizeHijriSettings({ ...snapshot(), ...next });
  try { window.localStorage.setItem(HIJRI_SETTINGS_KEY, JSON.stringify(n)); } catch { /* storage unavailable: session only */ cachedRaw = null; cached = n; }
  listeners.forEach((l) => l());
}
function subscribe(cb) {
  listeners.add(cb);
  const onStorage = (e) => { if (!e || e.key === null || e.key === HIJRI_SETTINGS_KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
export function useHijriSettings() {
  return useSyncExternalStore(subscribe, snapshot, () => DEFAULTS);
}
