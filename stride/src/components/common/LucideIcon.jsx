import React, { useMemo } from 'react';
import * as Icons from 'lucide-react';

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
  "🍽️": "utensils", "🍴": "utensils", "🛒": "shopping-cart",
  "🎁": "gift", "🎈": "party-popper", "🎊": "party-popper",

  // Miscellaneous
  "🌟": "star", "🧡": "heart", "❤️": "heart", "💙": "heart", "💚": "heart",
  "💜": "heart", "🖤": "heart", "🤍": "heart", "💔": "heart-off",
  "💬": "message-circle", "💭": "message-square", "📢": "megaphone",
  "📣": "megaphone", "🔔": "bell", "🔕": "bell-off"
};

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
  className = "" 
}) => {
  const iconName = name || icon;

  const IconComponent = useMemo(() => {
    if (!iconName) return null;

    // Check if the icon is an emoji in our map
    const mappedIconName = EMOJI_TO_LUCIDE[iconName] || iconName;

    // Convert kebab-case or snake_case to PascalCase for Lucide matching
    const pascalName = mappedIconName
      .split(/[-_ ]+/)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join('');

    return Icons[pascalName] || Icons[mappedIconName] || null;
  }, [iconName]);

  if (!IconComponent) {
    // Fallback: if it's an emoji or unknown string, just render it as text
    return (
      <span 
        className={className}
        style={{ 
          fontSize: size, 
          color: color,
          display: 'inline-flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          lineHeight: 1,
          ...style 
        }}
      >
        {iconName}
      </span>
    );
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
