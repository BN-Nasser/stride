import React, { useMemo } from 'react';
import * as Icons from 'lucide-react';
import TwemojiIcon from './TwemojiIcon';

const EMOJI_TO_LUCIDE = {
  // Productivity & Work
  "🔍": "search", "🐍": "code", "📈": "line-chart", "🧠": "brain",
  "🦜": "bird", "🔬": "microscope", "⭐": "star", "✅": "check-circle-2",
  "📚": "book", "💻": "laptop", "📱": "smartphone", "📝": "file-edit",
  "🔥": "flame", "📅": "calendar", "💼": "briefcase", "🎯": "target",
  "🛒": "shopping-cart", "✨": "sparkles", "🔔": "bell", "🚀": "rocket",
  "📊": "bar-chart-2", "🛠️": "wrench", "🔨": "hammer", "🤖": "bot",
  "📋": "clipboard-list", "📂": "folder", "📁": "folder", "📌": "pin",
  "📍": "map-pin", "✉️": "mail", "📧": "mail", "📞": "phone",
  "🔗": "link", "⛓️": "link", "🔑": "key", "🔒": "lock", "🔓": "unlock",
  "⚙️": "settings", "💡": "lightbulb", "⌛": "hourglass", "⏳": "hourglass",
  "⏰": "alarm-clock", "⏱️": "timer", "⏲️": "timer", "🕰️": "clock",

  // Health & Fitness
  "🏋️": "dumbbell", "🎨": "palette", "🎶": "music", "🏆": "trophy",
  "🌐": "globe", "🏃": "activity", "💪": "biceps-flexed", "🏃‍♂️": "activity",
  "🎧": "headphones", "🎮": "gamepad-2", "🍎": "apple", "🥗": "leaf",
  "💧": "droplets", "🧘": "activity", "🚴": "bike", "🏊": "waves",
  "🚶": "footprints", "🛌": "bed", "😴": "moon",

  // Lifestyle & Home
  "🏠": "home", "🏡": "home", "🏬": "building", "🏫": "school",
  "🎒": "backpack", "🎓": "graduation-cap", "💰": "dollar-sign",
  "💳": "credit-card", "💸": "banknote", "🏧": "banknote",
  "☕": "coffee", "🍵": "cup-soda", "🍷": "wine", "🍺": "beer",
  "🍽️": "utensils", "🍴": "utensils",
  "🎁": "gift", "🎈": "party-popper", "🎊": "party-popper",

  // Miscellaneous
  "🌟": "star", "💔": "heart-off",
  "💬": "message-circle", "💭": "message-square", "📢": "megaphone",
  "📣": "megaphone", "🔕": "bell-off"
};

// Heart emoji (orange, red, blue, green, purple, black, white) are intentionally NOT mapped: they used to collapse into one
// identical Lucide heart. Unmapped emoji fall through to Twemoji below, so each keeps its own colour.

/**
 * A component to render Lucide icons by name with a fallback for emojis.
 * @param {string} name - The name of the icon (kebab-case, camelCase, or PascalCase) or an emoji string.
 * @param {string} icon - Alternative prop name for icon name.
 * @param {number} size - Icon size.
 * @param {string} color - Icon color.
 * @param {number} strokeWidth - Stroke width.
 * @param {object} style - Additional styles.
 */
export const LucideIcon = ({ 
  name, 
  icon,
  size = 18, 
  color = 'currentColor', 
  strokeWidth = 2, 
  style = {},
  className = "",
  ...props
}) => {
  const iconName = name || icon;

  const IconComponent = useMemo(() => {
    try {
      if (typeof iconName === "object" && React.isValidElement(iconName)) return null;
      
      // Check if the icon is an emoji in our map
      const mappedIconName = EMOJI_TO_LUCIDE[iconName] || iconName;

      if (typeof mappedIconName !== 'string') return null;

      // Convert kebab-case or snake_case to PascalCase for Lucide matching
      const pascalName = mappedIconName
        .split(/[-_ ]+/)
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join('');

      return Icons[pascalName] || Icons[mappedIconName] || null;
    } catch (e) {
      console.error("LucideIcon Error:", e);
      return null;
    }
  }, [iconName]);

  if (!IconComponent) {
    if (typeof iconName === 'string' && iconName.length > 0 && !iconName.match(/^[a-zA-Z0-9_-]+$/)) {
      return <TwemojiIcon emoji={iconName} size={size} className={className} style={style} />;
    }
    return <Icons.HelpCircle size={size} color={color} style={{ opacity: 0.5, ...style }} className={className} />;
  }

  return (
    <IconComponent 
      size={size} 
      color={color} 
      strokeWidth={strokeWidth} 
      style={style}
      className={className}
    />
  );
};

