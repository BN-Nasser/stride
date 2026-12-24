import React from "react";
import { TabIcon } from "../icons/Icons";

// One labelled bottom navigation for desktop (64px). The user's lists stay
// in their own resizable panel; account, sync, notifications and About
// are small icons at the top (TopIcons). Inside Settings the bar is
// hidden and the settings tab rail takes over, with its back/home button.
export const BottomBar = React.memo(({
  isMobile, cs, setSettingsPreferredTab, setTab,
  setSidebarSelection, settings, tab, userPhoto, profileName, accent,
  icons, unreadNotices, notificationCenterOpen, setNotificationCenterOpen,
  cloudSync, isDirty, manualSync, signedIn = true,
}) => {
  const navRefs = React.useRef([]);
  if (isMobile) return null;
  const ar = settings?.lang === "ar";
  const go = (id) => { setSidebarSelection({ type: null, id: null }); setTab(id); };
  const items = [
    { id: "today", label: ar ? "اليوم" : "Today" },
    { id: "tasks", label: ar ? "المهام" : "Tasks" },
    { id: "habits", label: ar ? "العادات" : "Habits" },
    { id: "pomodoro", label: ar ? "التركيز" : "Focus" },
    { id: "notes", label: ar ? "الملاحظات" : "Notes" },
    { id: "reading", label: ar ? "القراءة" : "Reading" },
    { id: "more", label: ar ? "المزيد" : "More" },
    { id: "settings", label: ar ? "الإعدادات" : "Settings" },
  ];
  const moreActive = ["more", "courses", "stats", "graph", "calendar", "matrix"].includes(tab);
  const cell = (active) => ({
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2,
    width: 118, maxWidth: "13vw", height: 52, padding: "4px 6px", borderRadius: 10, border: "none",
    background: active ? accent + "1c" : "transparent",
    color: active ? accent : cs.muted, cursor: "pointer",
    fontSize: 12.5, fontWeight: active ? 700 : 500, fontFamily: "inherit", lineHeight: 1.15,
  });
  const onNavKeyDown = (e, index) => {
    const last = items.length - 1;
    let next = null;
    if (e.key === "Home") next = 0;
    else if (e.key === "End") next = last;
    else if (e.key === "ArrowRight") next = ar ? index - 1 : index + 1;
    else if (e.key === "ArrowLeft") next = ar ? index + 1 : index - 1;
    if (next === null) return;
    e.preventDefault();
    navRefs.current[Math.max(0, Math.min(last, next))]?.focus();
  };
  return (
    <nav data-testid="bottom-bar" aria-label={ar ? "التنقل الرئيسي" : "Main navigation"} style={{ position: "fixed", left: 0, right: 0, bottom: 0, height: 64, background: cs.surface, borderTop: `1px solid ${cs.border}`, zIndex: 145, display: "flex", alignItems: "center", padding: "6px 12px", gap: 8 }}>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 2, minWidth: 0 }}>
        {items.map((item, index) => {
          const active = item.id === "more" ? moreActive : tab === item.id || (item.id === "tasks" && tab === "folder");
          return (
            <button key={item.id} type="button" className="bottom-bar-btn" ref={(el) => { navRefs.current[index] = el; }}
              aria-current={active ? "page" : undefined} onClick={() => go(item.id)} onKeyDown={(e) => onNavKeyDown(e, index)} style={cell(active)}>
              <TabIcon id={item.id} size={20} icons={icons} strokeWidth={2} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
});
