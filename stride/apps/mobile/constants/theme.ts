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
export const activeThemeId: string = readThemeId();
export const activeTheme = THEMES.find((x) => x.id === activeThemeId);
export function setStoredThemeId(id: string): void {
  try {
    openKv()?.set("themeId", id);
  } catch {}
}
function withAlpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}
if (activeTheme) {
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
    muted: activeTheme.muted,
    mutedDark: light ? "#94a3b8" : activeTheme.border,
    white10: ov(0.1),
    white05: ov(0.05),
    glass: ov(0.03),
    glassBorder: ov(0.08),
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

