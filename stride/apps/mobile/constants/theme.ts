import { useSyncExternalStore } from "react";
import { StyleSheet } from "react-native";
import { MMKV } from "react-native-mmkv";
import { THEMES } from "./themes";

/** Stride design tokens — aligned with web marketing + Material 3–friendly contrast on Android */
export const colors = {
  primary: "#6366f1",
  primaryMuted: "rgba(99, 102, 241, 0.1)",
  secondary: "#8b5cf6",
  accent: "#10b981",
  danger: "#ef4444",
  warning: "#f59e0b",
  bg: "#08080f",
  surface: "#10101a",
  card: "rgba(255, 255, 255, 0.04)",
  cardHover: "rgba(255, 255, 255, 0.08)",
  border: "rgba(255, 255, 255, 0.1)",
  text: "#ffffff",
  muted: "#94a3b8",
  mutedDark: "#475569",
  onAccent: "#ffffff",
  accentStrong: "#6366f1",
  white10: "rgba(255, 255, 255, 0.1)",
  white05: "rgba(255, 255, 255, 0.05)",
  glass: "rgba(255, 255, 255, 0.03)",
  glassBorder: "rgba(255, 255, 255, 0.08)",
} as const;

// Palette selection (same ids as desktop settings.theme). Read once at startup because StyleSheets capture these values at import time;
// a change made in Settings is stored and applies after the app is reloaded. No stored choice keeps the original Stride look.
function openKv(): MMKV | null {
  try {
    return new MMKV({ id: "stride-mobile" });
  } catch {
    return null; // static web export renders on a server without storage
  }
}
function readThemeId(): string {
  try {
    return openKv()?.getString("themeId") || "";
  } catch {
    return "";
  }
}
const BASE_COLORS = { ...colors } as Record<string, string>;
export let activeThemeId: string = readThemeId();
export let activeTheme = THEMES.find((x) => x.id === activeThemeId);
let version = 0;
const listeners = new Set<() => void>();
export function setStoredThemeId(id: string): void {
  try {
    openKv()?.set("themeId", id);
  } catch {}
}
function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
function hexLum(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}
function contrast(h1: string, h2: string): number {
  const l1 = hexLum(h1), l2 = hexLum(h2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}
/** Nudge a hex color darker/lighter, preserving hue, until it reads against the given background. */
export function ensureContrast(fg: string, bg: string, min: number, darken: boolean): string {
  let n = parseInt(fg.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  let out = fg;
  for (let i = 0; i < 24 && contrast(out, bg) < min; i++) {
    const step = (c: number) => darken ? Math.max(0, Math.round(c * 0.92)) : Math.min(255, Math.round(c + (255 - c) * 0.08));
    r = step(r); g = step(g); b = step(b);
    out = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  return out;
}
/** Best text color (white or slate-900) on a given accent. */
export function accentTextOn(accent: string): string {
  return contrast("#ffffff", accent) >= contrast("#0f172a", accent) ? "#ffffff" : "#0f172a";
}
/** Accent nudged darker/lighter (hue preserved) until accentTextOn(accent) reaches 4.5 on it. */
export function accentStrongFor(accent: string): string {
  const on = accentTextOn(accent);
  return ensureContrast(accent, on, 4.5, on === "#ffffff");
}
function paint(): void {
  Object.assign(colors as any, BASE_COLORS);
  if (!activeTheme) return;
  const light = !!activeTheme.isLight;
  const ov = (a: number) => (light ? `rgba(15, 23, 42, ${a})` : `rgba(255, 255, 255, ${a})`);
  Object.assign(colors as any, {
    primary: activeTheme.accent,
    primaryMuted: withAlpha(activeTheme.accent, 0.14),
    bg: activeTheme.bg,
    surface: activeTheme.surface,
    card: activeTheme.card,
    cardHover: activeTheme.hover,
    border: activeTheme.border,
    text: activeTheme.text,
    // Captions render on bg, surface and card depending on the screen; floor muted against all three.
    muted: ensureContrast(ensureContrast(ensureContrast(activeTheme.muted, activeTheme.card, 4.5, light), activeTheme.bg, 4.5, light), activeTheme.surface, 4.5, light),
    mutedDark: light ? "#94a3b8" : activeTheme.border,
    white10: ov(0.1),
    white05: ov(0.05),
    glass: ov(0.03),
    glassBorder: ov(0.08),
    warning: light ? "#b45309" : "#f59e0b",
    onAccent: accentTextOn(activeTheme.accent),
    accentStrong: accentStrongFor(activeTheme.accent),
  });
}
paint();

/** Switch palette live: updates tokens, stores the choice, and re-renders every subscribed component. */
export function applyThemeId(id: string): void {
  const next = THEMES.find((x) => x.id === id);
  if (!next || next.id === activeThemeId) return;
  activeThemeId = next.id;
  activeTheme = next;
  setStoredThemeId(next.id);
  paint();
  version += 1;
  listeners.forEach((l) => l());
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
/** Call at the top of any component that reads `colors` or `styles` so it re-renders on theme change. */
export function useTheme(): number {
  return useSyncExternalStore(subscribe, () => version, () => version);
}
/** Screen root background. Equals colors.bg (exactly as before) unless an app background is active, then transparent so the
 *  MobileBackdrop art shows through. Read it inside lazySheet factories; setBackgroundActive() rebuilds them. */
let backgroundActive = false;
export function setBackgroundActive(on: boolean): void {
  if (on === backgroundActive) return;
  backgroundActive = on;
  version += 1;
  listeners.forEach((l) => l());
}
export const isBackgroundActive = (): boolean => backgroundActive;
export function screenBg(): string {
  return backgroundActive ? "transparent" : colors.bg;
}
/** StyleSheet whose values are rebuilt from the current tokens after a theme switch. Use like a normal sheet. */
export function lazySheet<T extends StyleSheet.NamedStyles<T> | StyleSheet.NamedStyles<any>>(factory: () => T): T {
  let built: T | null = null;
  let builtAt = -1;
  const get = () => {
    if (!built || builtAt !== version) {
      built = StyleSheet.create(factory()) as T;
      builtAt = version;
    }
    return built as T;
  };
  return new Proxy({} as T, {
    get: (_t, k) => (get() as any)[k],
    has: (_t, k) => k in get(),
    ownKeys: () => Reflect.ownKeys(get()),
    getOwnPropertyDescriptor: (_t, k) => ({ enumerable: true, configurable: true, value: (get() as any)[k] }),
  });
}

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const fontFamily = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extrabold: "Inter_800ExtraBold",
} as const;

export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
} as const;

export const glass = {
  bg: "rgba(255, 255, 255, 0.03)",
  border: "rgba(255, 255, 255, 0.08)",
  blur: 20,
} as const;

