/** Marketing + app brand tokens (aligned with landing spec) */
export const COLORS = {
  bg: "#08080F",
  surface: "#0F0F1A",
  card: "#141420",
  primary: "#6366F1",
  secondary: "#8B5CF6",
  accent: "#10B981",
  danger: "#EF4444",
  text: "#F8FAFC",
  muted: "#94A3B8",
  border: "rgba(99,102,241,0.15)",
} as const;

export const ACCENT_PRESETS = [
  { id: "indigo", color: "#6366F1", name: "Indigo" },
  { id: "violet", color: "#8B5CF6", name: "Violet" },
  { id: "emerald", color: "#10B981", name: "Emerald" },
  { id: "rose", color: "#F43F5E", name: "Rose" },
  { id: "amber", color: "#F59E0B", name: "Amber" },
] as const;
