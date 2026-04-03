import React from "react";
import { LucideIcon as BaseLucideIcon } from "../common/LucideIcon";

/**
 * ProfessionalIcon (LucideIcon) wrapper for the Stride iconography system.
 */
function ProfessionalIcon(props) {
  return <BaseLucideIcon {...props} />;
}

function TrashIcon({ size = 18, color = "currentColor" }) {
  return <ProfessionalIcon icon="trash-2" size={size} color={color} />;
}

function EditIcon({ size = 18, color = "currentColor" }) {
  return <ProfessionalIcon icon="pencil" size={size} color={color} />;
}

function MoreIcon({ size = 18, color = "currentColor" }) {
  return <ProfessionalIcon icon="more-horizontal" size={size} color={color} />;
}

function SettingsGlyph({ icon, size = 18, color = "currentColor" }) {
  const mapping = {
    account: "user",
    premium: "crown",
    features: "layers",
    smartlist: "list-todo",
    notifications: "bell",
    datetime: "clock",
    appearance: "palette",
    more: "more-horizontal",
    integrations: "plug",
    collaborate: "users",
    shortcuts: "keyboard",
    about: "info",
    calendar: "calendar",
    today: "calendar-days",
    tasks: "clipboard-list",
    notes: "file-text",
    settings: "settings",
    cloud: "cloud",
    link: "link",
    language: "languages"
  };
  return <ProfessionalIcon icon={mapping[icon] || icon} size={size} color={color} />;
}

function TabIcon({ id, size = 18, color = "currentColor" }) {
  const mapping = {
    today: "calendar",
    calendar: "calendar-days",
    next7: "calendar-range",
    tasks: "clipboard-list",
    habits: "target",
    courses: "library",
    notes: "file-text",
    notebook: "book",
    stats: "bar-chart-2",
    graph: "network",
    settings: "settings",
    pomodoro: "timer",
    goal: "target",
    review: "check-square",
    all: "layout-grid",
    inbox: "inbox",
    summary: "pie-chart",
    more: "more-horizontal"
  };

  return <ProfessionalIcon icon={mapping[id] || id} size={size} color={color} />;
}

export {
  TrashIcon,
  EditIcon,
  MoreIcon,
  SettingsGlyph,
  TabIcon,
  ProfessionalIcon,
  ProfessionalIcon as LucideIcon
};
