import React from "react";
import { LucideIcon as BaseLucideIcon } from "../common/LucideIcon";
import { StrideIcon } from "./StrideIcon";
import { iconById } from "@stride/shared";

/**
 * ProfessionalIcon (LucideIcon) wrapper for the Stride iconography system.
 */
function ProfessionalIcon(props) {
  return <BaseLucideIcon {...props} />;
}

// Own-set first: ids that exist in the Stride icon set render the set's glyph, everything else falls back to Lucide.
function SetOrLucide({ setId, fallback, size, color, strokeWidth }) {
  if (setId && iconById(setId)) return <StrideIcon id={setId} size={size} color={color} strokeWidth={strokeWidth} />;
  return <ProfessionalIcon icon={fallback} size={size} color={color} strokeWidth={strokeWidth} />;
}

function TrashIcon({ size = 18, color = "currentColor" }) {
  return <SetOrLucide setId="trash" fallback="trash-2" size={size} color={color} />;
}

function EditIcon({ size = 18, color = "currentColor" }) {
  return <SetOrLucide setId="edit" fallback="pencil" size={size} color={color} />;
}

function MoreIcon({ size = 18, color = "currentColor" }) {
  return <SetOrLucide setId="more" fallback="more-horizontal" size={size} color={color} />;
}

function SettingsGlyph({ icon, size = 18, color = "currentColor" }) {
  // [Stride set id or null, Lucide fallback]. "plus" is the key for the Zapier entry in SettingsPanel (renamed from the old name).
  const mapping = {
    account: ["user", "user"],
    plus: ["star", "crown"],
    features: [null, "layers"],
    smartlist: ["list", "list-todo"],
    notifications: ["bell", "bell"],
    datetime: ["clock", "clock"],
    appearance: ["palette", "palette"],
    more: ["more", "more-horizontal"],
    integrations: ["sync", "plug"],
    collaborate: ["users", "users"],
    shortcuts: ["keyboard", "keyboard"],
    about: ["info", "info"],
    calendar: ["calendar", "calendar"],
    today: ["today", "calendar-days"],
    tasks: ["tasks", "clipboard-list"],
    notes: ["notes", "file-text"],
    settings: ["settings", "settings"],
    cloud: ["cloud", "cloud"],
    link: ["link", "link"],
    language: ["globe", "languages"]
  };
  const m = mapping[icon];
  if (m) return <SetOrLucide setId={m[0]} fallback={m[1]} size={size} color={color} />;

  return <SetOrLucide setId={iconById(icon) ? icon : null} fallback={icon} size={size} color={color} />;
}

function TabIcon({ id, size = 18, color = "currentColor", strokeWidth = 2 }) {
  // [Stride set id or null, Lucide fallback]. calendar and next7 are now distinct glyphs; "settings-2" is dropped in favour of the set's settings.
  const mapping = {
    today: ["today", "sun"],
    calendar: ["calendar", "calendar"],
    next7: ["next7", "calendar-range"],
    tasks: ["tasks", "clipboard-check"],
    habits: ["habits", "activity"],
    courses: ["courses", "graduation-cap"],
    notes: ["notes", "file-text"],
    reading: ["notebook", "book-open"],
    notebook: ["notebook", "book-open"],
    stats: ["stats", "bar-chart-3"],
    graph: [null, "network"],
    settings: ["settings", "settings"],
    pomodoro: ["focus", "timer"],
    matrix: [null, "layout-grid"],
    goal: [null, "target"],
    review: ["completed", "check-circle-2"],
    all: ["all", "layout-grid"],
    inbox: ["inbox", "inbox"],
    summary: [null, "pie-chart"],
    more: ["more", "more-horizontal"],
    folder: [null, "layers"]
  };
  const m = mapping[id];
  if (m) return <SetOrLucide setId={m[0]} fallback={m[1]} size={size} color={color} strokeWidth={strokeWidth} />;


  return <SetOrLucide setId={iconById(id) ? id : null} fallback={id} size={size} color={color} strokeWidth={strokeWidth} />;
}

export {
  TrashIcon,
  EditIcon,
  MoreIcon,
  SettingsGlyph,
  TabIcon,
  ProfessionalIcon,
  StrideIcon,
  ProfessionalIcon as LucideIcon
};
