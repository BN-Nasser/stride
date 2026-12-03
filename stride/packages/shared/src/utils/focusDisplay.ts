/**
 * Focus screen options and the live time adjust. Pure model, nothing stored here.
 * Display: face style (digital, flip, pixel), open full screen automatically, keep the screen awake.
 * Adjust: add or remove minutes while a session runs, kept inside 1 minute .. 12 hours of total length.
 */
export const FACE_STYLES = ["digital", "flip", "pixel"] as const;
export type FaceStyle = (typeof FACE_STYLES)[number];
export interface FocusDisplay { faceStyle: FaceStyle; autoFullscreen: boolean; keepAwake: boolean; showSeconds: boolean }
export const DEFAULT_FOCUS_DISPLAY: FocusDisplay = { faceStyle: "digital", autoFullscreen: false, keepAwake: true, showSeconds: true };

export function normalizeFocusDisplay(raw: unknown): FocusDisplay {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_FOCUS_DISPLAY;
  return {
    faceStyle: (FACE_STYLES as readonly unknown[]).includes(o.faceStyle) ? (o.faceStyle as FaceStyle) : d.faceStyle,
    autoFullscreen: typeof o.autoFullscreen === "boolean" ? o.autoFullscreen : d.autoFullscreen,
    keepAwake: typeof o.keepAwake === "boolean" ? o.keepAwake : d.keepAwake,
    showSeconds: typeof o.showSeconds === "boolean" ? o.showSeconds : d.showSeconds,
  };
}

export const MIN_SESSION_SEC = 60;
export const MAX_SESSION_SEC = 12 * 3600;

export interface LiveSession { totalSec: number; remainingSec: number }
/** Add (or remove) minutes on a running session. Total and remaining move together; remaining stays at least 1 second and total within bounds. */
export function adjustSession(s: LiveSession, deltaMin: number): LiveSession {
  const d = Math.round(Number(deltaMin) || 0) * 60;
  const total = Math.max(MIN_SESSION_SEC, Math.min(MAX_SESSION_SEC, Math.round(s.totalSec) + d));
  const applied = total - Math.round(s.totalSec);
  const remaining = Math.max(1, Math.round(s.remainingSec) + applied);
  return { totalSec: total, remainingSec: Math.min(remaining, total) };
}

const p2 = (n: number) => String(n).padStart(2, "0");
/** "MM:SS" under an hour, "H:MM:SS" from an hour on. showSeconds=false gives "MM" minutes rounded up, or "H:MM". */
export function formatRemaining(sec: number, showSeconds = true): string {
  const s = Math.max(0, Math.ceil(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (showSeconds) return h > 0 ? `${h}:${p2(m)}:${p2(r)}` : `${p2(m)}:${p2(r)}`;
  const mins = Math.ceil(s / 60);
  return h > 0 || mins >= 60 ? `${Math.floor(mins / 60)}:${p2(mins % 60)}` : p2(mins);
}
