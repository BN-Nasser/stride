import React from "react";
import { TabIcon } from "./icons/Icons";

// Mobile primary navigation: five thumb-reach destinations. Focus is a
// primary screen on a phone, so it sits in the bar; Notes, Reading,
// Tracks, Courses, Stats and Settings live one tap away in More.
// Desktop keeps its own labelled bottom bar (BottomBar) and never
// renders this component.
const MORE_TABS = ["more", "notes", "reading", "folder", "courses", "stats", "graph", "calendar", "matrix", "settings"];

export const BottomNav = React.memo(({
  isMobile, cs, accent, tab, setTab, setSidebarSelection, icons, settings,
  handleStartNavPress, handleEndNavPress
}) => {
  if (!isMobile) return null;
  const ar = settings?.lang === "ar";
  const tabs = [
    { id: "today", label: ar ? "اليوم" : "Today" },
    { id: "tasks", label: ar ? "المهام" : "Tasks" },
    { id: "habits", label: ar ? "العادات" : "Habits" },
    { id: "pomodoro", label: ar ? "التركيز" : "Focus" },
    { id: "more", label: ar ? "المزيد" : "More" },
  ];
  return (
    <nav className="stride-bottom-nav" aria-label={ar ? "التنقل الرئيسي" : "Primary"}>
      {tabs.map(tb => {
        const active = tb.id === "more" ? MORE_TABS.includes(tab) : tab === tb.id;
        return (
          <button
            key={tb.id}
            type="button"
            aria-current={active ? "page" : undefined}
            onPointerDown={handleStartNavPress}
            onPointerUp={handleEndNavPress}
            onPointerLeave={handleEndNavPress}
            onClick={() => { handleEndNavPress(); setTab(tb.id); setSidebarSelection({ type: null, id: null }); }}
            className={`mobile-nav-btn${active ? " is-active" : ""}`}
            style={{ color: active ? accent : cs.muted, "--nav-accent": accent }}
          >
            <span className="mobile-nav-pill">
              <TabIcon id={tb.id} size={22} icons={icons} />
            </span>
            <span className="mobile-nav-text">{tb.label}</span>
          </button>
        );
      })}
    </nav>
  );
});
