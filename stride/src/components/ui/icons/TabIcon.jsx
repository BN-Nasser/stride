export function TabIcon({ id, size = 18, color = "currentColor", icons }) {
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
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" {...stroke} /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" {...stroke} /></svg>;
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
