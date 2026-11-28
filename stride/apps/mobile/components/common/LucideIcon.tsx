import React, { useMemo } from "react";
import { Text, type TextStyle } from "react-native";
import { ICON_REGISTRY } from "@/lib/lucideRegistry";

// Static registry instead of `import * as Lucide`: the namespace import bundled ~3,400 icon modules
// and exhausted file descriptors on a cold Metro cache. Regenerate lib/lucideRegistry.ts when adding icon names.
const Lucide = ICON_REGISTRY;

const ICON_ALIASES: Record<string, string> = {
  // Legacy / mismatched names that appear across app data
  "line-chart": "bar-chart-2",
  "bar-chart": "bar-chart-2",
  "chart-column": "bar-chart-2",
  "chart-no-axes-line": "bar-chart-2",
  "clipboard-list": "list",
  "clipboard-check": "check-square",
  "file-edit": "file-text",
  "file-pen": "file-text",
  "alarm-clock": "alarm-clock",
  "biceps-flexed": "dumbbell",
  "school": "graduation-cap",
  "sunny": "sun",
  "git-network": "network",
  "apps": "layout-grid",
  "stats-chart": "bar-chart-2",
};

const EMOJI_TO_LUCIDE: Record<string, string> = {
  // Productivity & Work
  "🔍": "search",
  "🐍": "code",
  "📈": "line-chart",
  "🧠": "brain",
  "🦜": "bird",
  "🔬": "microscope",
  "⭐": "star",
  "✅": "check-circle-2",
  "📚": "book",
  "💻": "laptop",
  "📱": "smartphone",
  "📝": "file-edit",
  "🔥": "flame",
  "📅": "calendar",
  "💼": "briefcase",
  "🎯": "target",
  "🛒": "shopping-cart",
  "✨": "sparkles",
  "🔔": "bell",
  "🚀": "rocket",
  "📊": "bar-chart-2",
  "🛠️": "wrench",
  "🔨": "hammer",
  "🤖": "bot",
  "📋": "clipboard-list",
  "📂": "folder",
  "📁": "folder",
  "📌": "pin",
  "📍": "map-pin",
  "✉️": "mail",
  "📧": "mail",
  "📞": "phone",
  "🔗": "link",
  "⛓️": "link",
  "🔑": "key",
  "🔒": "lock",
  "🔓": "unlock",
  "⚙️": "settings",
  "💡": "lightbulb",
  "⌛": "hourglass",
  "⏳": "hourglass",
  "⏰": "alarm-clock",
  "⏱️": "timer",
  "⏲️": "timer",
  "🕰️": "clock",

  // Health & Fitness
  "🏋️": "dumbbell",
  "🎨": "palette",
  "🎶": "music",
  "🏆": "trophy",
  "🌐": "globe",
  "🏃": "activity",
  "💪": "biceps-flexed",
  "🏃‍♂️": "activity",
  "🎧": "headphones",
  "🎮": "gamepad-2",
  "🍎": "apple",
  "🥗": "leaf",
  "💧": "droplets",
  "🧘": "activity",
  "🚴": "bike",
  "🏊": "waves",
  "🚶": "footprints",
  "🛌": "bed",
  "😴": "moon",

  // Lifestyle & Home
  "🏠": "home",
  "🏡": "home",
  "🏬": "building",
  "🏫": "school",
  "🎒": "backpack",
  "🎓": "graduation-cap",
  "💰": "dollar-sign",
  "💳": "credit-card",
  "💸": "banknote",
  "🏧": "banknote",
  "☕": "coffee",
  "🍵": "cup-soda",
  "🍷": "wine",
  "🍺": "beer",
  "🍽️": "utensils",
  "🍴": "utensils",
  "🎁": "gift",
  "🎈": "party-popper",
  "🎊": "party-popper",

  // Miscellaneous
  "🌟": "star",
  "🧡": "heart",
  "❤️": "heart",
  "💙": "heart",
  "💚": "heart",
  "💜": "heart",
  "🖤": "heart",
  "🤍": "heart",
  "💔": "heart-off",
  "💬": "message-circle",
  "💭": "message-square",
  "📢": "megaphone",
  "📣": "megaphone",
  "🔕": "bell-off",

  // Mobile compatibility shims (old Ionicons names)
  "logo-google": "chrome",
  "stats-chart": "chart-column",
};

function toPascalCase(name: string): string {
  return name
    .split(/[-_ ]+/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
    .join("");
}

export type LucideIconProps = {
  name?: string;
  size?: number;
  color?: string;
  strokeWidth?: number;
  style?: TextStyle;
};

export default function LucideIcon({
  name,
  size = 18,
  color,
  strokeWidth = 2,
  style,
}: LucideIconProps) {
  const iconName = name ?? "";

  const IconComponent = useMemo(() => {
    const raw = EMOJI_TO_LUCIDE[iconName] || iconName;
    const mapped = ICON_ALIASES[raw] || raw;
    if (typeof mapped !== "string" || !mapped) return null;
    const pascal = toPascalCase(mapped);
    const actualLucide = Lucide as any;
    const comp = actualLucide[pascal] ?? actualLucide[mapped];
    // lucide-react-native icons are forwardRef objects (typeof "object"), not plain functions
    return comp && (typeof comp === "function" || typeof comp === "object") ? (comp as React.ComponentType<any>) : null;
  }, [iconName]);

  if (!IconComponent) {
    // If it's a real emoji/string, render it as text.
    if (iconName && !/^[a-zA-Z0-9_-]+$/.test(iconName)) {
      return (
        <Text style={[{ width: size, height: size, fontSize: size * 0.8, lineHeight: size, textAlign: "center" }, style]}>
          {iconName}
        </Text>
      );
    }
    const Fallback = ((Lucide as unknown as Record<string, unknown>).Circle as any)
      || ((Lucide as unknown as Record<string, unknown>).Dot as any);
    if (Fallback) return <Fallback size={size} color={color} strokeWidth={strokeWidth} style={[{ opacity: 0.6 }, style]} />;
    return null;
  }

  return <IconComponent size={size} color={color} strokeWidth={strokeWidth} style={style} />;
}


