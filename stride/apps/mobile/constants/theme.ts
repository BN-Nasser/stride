/** Stride design tokens — aligned with web marketing + Material 3–friendly contrast on Android */
export const colors = {
  bg: "#08080F",
  surface: "#0F0F1A",
  card: "#141420",
  cardHover: "#1a1a2e",
  primary: "#6366F1",
  primaryMuted: "rgba(99,102,241,0.22)",
  secondary: "#8B5CF6",
  accent: "#10B981",
  danger: "#EF4444",
  dangerMuted: "rgba(239,68,68,0.18)",
  text: "#F8FAFC",
  muted: "#94A3B8",
  mutedDark: "#64748b",
  border: "rgba(99,102,241,0.15)",
  white10: "rgba(255,255,255,0.08)",
} as const;

export const radius = { sm: 10, md: 14, lg: 20, xl: 28 } as const;

export const space = { xs: 6, sm: 10, md: 16, lg: 20, xl: 28 } as const;

export const fontFamily = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
  extrabold: "Inter_800ExtraBold",
} as const;
