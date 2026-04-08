import React from "react";
import { TabIcon } from "./icons/Icons";

export const BottomNav = React.memo(({
  isMobile, sideNavPosition, cs, accent, PRIMARY_TABS, tab, setTab, setSidebarSelection, icons,
  handleStartNavPress, handleEndNavPress
}) => {
  return (
    <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "var(--nav-bg)", borderTop: `1px solid ${cs.border}44`, display: "flex", zIndex: 100, backdropFilter: "var(--bg-blur)", WebkitBackdropFilter: "var(--bg-blur)", transition: "background 0.3s", [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 62 : undefined, paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      {(PRIMARY_TABS || []).map(tb => {
        const active = (tb.id === "today" && tab === "today") || (tb.id === "tasks" && (tab === "tasks" || tab === "folder")) || (tb.id === "habits" && tab === "habits") || (tb.id === "courses" && tab === "courses") || (tb.id === "notes" && tab === "notes") || (tb.id === "stats" && tab === "stats") || (tb.id === "graph" && tab === "graph") || (tb.id === "settings" && tab === "settings") || (tb.id === "more" && tab === "more");
        return (
          <button 
            key={tb.id} 
            onPointerDown={handleStartNavPress}
            onPointerUp={handleEndNavPress}
            onPointerLeave={handleEndNavPress}
            onClick={() => { handleEndNavPress(); setTab(tb.id); setSidebarSelection({ type: null, id: null }); }} 
            className={isMobile ? "mobile-nav-btn" : ""} 
            style={{ flex: 1, padding: "12px 0 10px", background: "none", border: "none", cursor: "pointer", color: active ? accent : cs.muted, borderTop: active ? `2px solid ${accent}` : "2px solid transparent", transition: "all 0.2s cubic-bezier(.4,0,.2,1)" }}
          >
            <div className={isMobile ? "mobile-nav-icon" : ""} style={{ fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center", filter: active ? `drop-shadow(0 0 4px ${accent})` : "none", transition: "transform 0.2s" }}><TabIcon id={tb.id} size={24} icons={icons} /></div>
            <div className={isMobile ? "mobile-nav-text" : ""} style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: active ? 700 : 400, marginTop: 3 }}>{tb.label}</div>
          </button>
        );
      })}
    </div>
  );
});