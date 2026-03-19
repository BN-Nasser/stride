import React from "react";

function TrashIcon({ size = 12, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 7H20" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 7V5.8C9 5.35817 9.35817 5 9.8 5H14.2C14.6418 5 15 5.35817 15 5.8V7" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7.5 9L8.1 18.2C8.13531 18.7413 8.58471 19.16 9.12721 19.16H14.8728C15.4153 19.16 15.8647 18.7413 15.9 18.2L16.5 9" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10.5 11.2V16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13.5 11.2V16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function EditIcon({ size = 12, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 20H8L18.2 9.8C18.6418 9.35817 18.6418 8.64183 18.2 8.2L15.8 5.8C15.3582 5.35817 14.6418 5.35817 14.2 5.8L4 16V20Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M13 7L17 11" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function MoreIcon({ size = 14, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="6" cy="12" r="1.8" fill={color} />
      <circle cx="12" cy="12" r="1.8" fill={color} />
      <circle cx="18" cy="12" r="1.8" fill={color} />
    </svg>
  );
}

function SettingsGlyph({ icon, size = 14, color = "currentColor" }) {
  const common = { stroke: color, strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" };
  switch (icon) {
    case "account":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="8" r="3.2" {...common} /><path d="M5 19C5 15.8 7.8 14 12 14C16.2 14 19 15.8 19 19" {...common} /></svg>;
    case "premium":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 8L8.5 12L12 6L15.5 12L20 8L18.5 18H5.5L4 8Z" {...common} /></svg>;
    case "features":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9 4H4V9H9V4Z" {...common} /><path d="M20 4H15V9H20V4Z" {...common} /><path d="M9 15H4V20H9V15Z" {...common} /><path d="M20 15H15V20H20V15Z" {...common} /></svg>;
    case "smartlist":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 6H20" {...common} /><path d="M8 12H20" {...common} /><path d="M8 18H20" {...common} /><circle cx="4.5" cy="6" r="1" fill={color} /><circle cx="4.5" cy="12" r="1" fill={color} /><circle cx="4.5" cy="18" r="1" fill={color} /></svg>;
    case "notifications":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 16H18L16.8 14V10.2C16.8 7.45 14.75 5.2 12 5.2C9.25 5.2 7.2 7.45 7.2 10.2V14L6 16Z" {...common} /><path d="M10 18C10.4 19.1 11.1 19.7 12 19.7C12.9 19.7 13.6 19.1 14 18" {...common} /></svg>;
    case "datetime":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="7" {...common} /><path d="M12 8V12L14.8 13.8" {...common} /></svg>;
    case "appearance":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12 4C7.6 4 4 7.6 4 12C4 16.4 7.6 20 12 20C13.7 20 15 18.7 15 17C15 16.2 14.7 15.5 14.3 14.9C13.9 14.4 13.6 13.9 13.6 13.2C13.6 11.8 14.7 10.7 16.1 10.7H18.1C19.6 10.7 20.8 9.5 20.8 8C20.8 5.8 16.6 4 12 4Z" {...common} /><circle cx="8" cy="10" r="1" fill={color} /><circle cx="10" cy="7.5" r="1" fill={color} /></svg>;
    case "more":
      return <MoreIcon size={size} color={color} />;
    case "integrations":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7.5 9.5L4.5 12L7.5 14.5" {...common} /><path d="M16.5 9.5L19.5 12L16.5 14.5" {...common} /><path d="M10.2 17L13.8 7" {...common} /></svg>;
    case "collaborate":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="8" cy="8" r="2.5" {...common} /><circle cx="16" cy="9.5" r="2.5" {...common} /><path d="M3.8 18C4.5 15.8 6.2 14.6 8.5 14.6C10.8 14.6 12.4 15.8 13.1 18" {...common} /><path d="M12.5 18C13.1 16.5 14.3 15.6 16 15.6C17.7 15.6 18.9 16.5 19.5 18" {...common} /></svg>;
    case "shortcuts":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="3.8" y="6" width="16.4" height="12" rx="2.2" {...common} /><path d="M7 10H9" {...common} /><path d="M11 10H13" {...common} /><path d="M15 10H17" {...common} /><path d="M7 14H14" {...common} /></svg>;
    case "about":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="8" {...common} /><path d="M12 10V16" {...common} /><circle cx="12" cy="7.4" r="1" fill={color} /></svg>;
    case "calendar":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="4" y="6" width="16" height="14" rx="2" {...common} /><path d="M8 4V8" {...common} /><path d="M16 4V8" {...common} /><path d="M4 10H20" {...common} /></svg>;
    case "today":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" {...common} /><path d="M8 3V7" {...common} /><path d="M16 3V7" {...common} /><path d="M4 10H20" {...common} /></svg>;
    case "tasks":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 7H20" {...common} /><path d="M8 12H20" {...common} /><path d="M8 17H20" {...common} /><path d="M4 7L5.4 8.4L7 6.8" {...common} /><path d="M4 12L5.4 13.4L7 11.8" {...common} /></svg>;
    case "notes":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7 4H15L19 8V20H7Z" {...common} /><path d="M15 4V8H19" {...common} /><path d="M10 12H16" {...common} /><path d="M10 15H16" {...common} /></svg>;
    case "settings":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="3" {...common} /><path d="M19 12C19 11.5 18.9 11 18.8 10.6L20.4 9.4L18.8 6.6L16.9 7.2C16.2 6.6 15.4 6.2 14.5 6L14.2 4H9.8L9.5 6C8.6 6.2 7.8 6.6 7.1 7.2L5.2 6.6L3.6 9.4L5.2 10.6C5.1 11 5 11.5 5 12C5 12.5 5.1 13 5.2 13.4L3.6 14.6L5.2 17.4L7.1 16.8C7.8 17.4 8.6 17.8 9.5 18L9.8 20H14.2L14.5 18C15.4 17.8 16.2 17.4 16.9 16.8L18.8 17.4L20.4 14.6L18.8 13.4C18.9 13 19 12.5 19 12Z" {...common} /></svg>;
    case "cloud":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7.5 18H16.5C18.4 18 20 16.4 20 14.5C20 12.8 18.8 11.3 17.2 10.9C16.7 8.7 14.8 7 12.5 7C10.4 7 8.6 8.4 8 10.4C6.1 10.5 4.6 12 4.6 13.9C4.6 16.1 5.8 18 7.5 18Z" {...common} /></svg>;
    case "link":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M10 13L14 9" {...common} /><path d="M8.2 15.2L6.5 16.9C5.1 18.3 2.9 18.3 1.5 16.9C0.1 15.5 0.1 13.3 1.5 11.9L4.7 8.7C6.1 7.3 8.3 7.3 9.7 8.7" {...common} /><path d="M14.3 15.3C15.7 16.7 17.9 16.7 19.3 15.3L22.5 12.1C23.9 10.7 23.9 8.5 22.5 7.1C21.1 5.7 18.9 5.7 17.5 7.1L15.8 8.8" {...common} /></svg>;
    case "language":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="8" {...common} /><path d="M4 12H20" {...common} /><path d="M12 4C14.5 6.2 16 9 16 12C16 15 14.5 17.8 12 20" {...common} /><path d="M12 4C9.5 6.2 8 9 8 12C8 15 9.5 17.8 12 20" {...common} /></svg>;
    default:
      return <MoreIcon size={size} color={color} />;
  }
}

function TabIcon({ id, size = 18, color = "currentColor", icons }) {

  const stroke = { stroke: color === "currentColor" ? "currentColor" : color, strokeWidth: 2, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  const w = size, h = size;
  
  switch (id) {
    case "today":
      return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" {...stroke} /><line x1="16" y1="2" x2="16" y2="6" {...stroke} /><line x1="8" y1="2" x2="8" y2="6" {...stroke} /><line x1="3" y1="10" x2="21" y2="10" {...stroke} /><circle cx="12" cy="16" r="1.5" fill={color} stroke="none" /></svg>;
    case "calendar":
      return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" {...stroke} /><line x1="16" y1="2" x2="16" y2="6" {...stroke} /><line x1="8" y1="2" x2="8" y2="6" {...stroke} /><line x1="3" y1="10" x2="21" y2="10" {...stroke} /></svg>;
    case "next7":
      return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" {...stroke} /><line x1="16" y1="2" x2="16" y2="6" {...stroke} /><line x1="8" y1="2" x2="8" y2="6" {...stroke} /><line x1="3" y1="10" x2="21" y2="10" {...stroke} /><polyline points="10 16 12 18 16 13" {...stroke} /></svg>;
    case "tasks":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M3 6h.01M3 12h.01M3 18h.01" {...stroke} strokeWidth={2.5} /></svg>;
    case "habits":
      return <svg width={w} height={h} viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9" {...stroke} /><path d="M3 11V9a4 4 0 0 1 4-4h14" {...stroke} /><polyline points="7 23 3 19 7 15" {...stroke} /><path d="M21 13v2a4 4 0 0 1-4 4H3" {...stroke} /></svg>;
    case "courses":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M22 10v6M2 10l10-5 10 5-10 5z" {...stroke} /><path d="M6 12v5c3 3 9 3 12 0v-5" {...stroke} /></svg>;
    case "notes":
    case "notebook":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" {...stroke} /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" {...stroke} /></svg>;
    case "stats":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M18 20V10M12 20V4M6 20v-6" {...stroke} /></svg>;
    case "graph":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="18" cy="5" r="3" {...stroke} /><circle cx="6" cy="12" r="3" {...stroke} /><circle cx="18" cy="19" r="3" {...stroke} /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" {...stroke} /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" {...stroke} /></svg>;
    case "settings":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" {...stroke} /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" {...stroke} /></svg>;
    case "pomodoro":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" {...stroke} /><polyline points="12 7 12 12 15 15" {...stroke} /></svg>;
    case "goal":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" {...stroke} /><circle cx="12" cy="12" r="6" {...stroke} /><circle cx="12" cy="12" r="2" fill={color} stroke="none" /></svg>;
    case "review":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M9 11l3 3L22 4" {...stroke} /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" {...stroke} /></svg>;
    case "all":
      return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" {...stroke} /><rect x="14" y="3" width="7" height="7" {...stroke} /><rect x="14" y="14" width="7" height="7" {...stroke} /><rect x="3" y="14" width="7" height="7" {...stroke} /></svg>;
    case "inbox":
      return <svg width={w} height={h} viewBox="0 0 24 24"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" {...stroke} /><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" {...stroke} /></svg>;
    case "summary":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M21.21 15.89A10 10 0 1 1 8 2.83" {...stroke} /><path d="M22 12A10 10 0 0 0 12 2v10z" {...stroke} /></svg>;
    case "more":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="2" fill={color} stroke="none" /><circle cx="19" cy="12" r="2" fill={color} stroke="none" /><circle cx="5" cy="12" r="2" fill={color} stroke="none" /></svg>;
    default:
      return <span style={{ fontSize: size, color: color }}>•</span>;
  }
}

export {
  TrashIcon,
  EditIcon,
  MoreIcon,
  SettingsGlyph,
  TabIcon,
};
