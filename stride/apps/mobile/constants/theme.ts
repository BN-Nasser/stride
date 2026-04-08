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
