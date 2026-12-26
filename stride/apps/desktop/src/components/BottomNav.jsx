import React from "react";
import { TabIcon } from "./icons/Icons";

export const BottomNav = React.memo(({
  isMobile, sideNavPosition, cs, accent, PRIMARY_TABS, tab, setTab, setSidebarSelection, icons,
  handleStartNavPress, handleEndNavPress
}) => {
  // Desktop uses the one labelled side navigation; this bar is mobile only.
  if (!isMobile) return null;
  return (
    <div className="stride-bottom-nav" role="navigation" aria-label="Primary" style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: cs.isLight ? `linear-gradient(180deg, ${cs.surface}, ${cs.bg})` : "linear-gradient(180deg, rgba(8,10,16,0.98), rgba(6,8,12,1))", borderTop: `1px solid ${cs.border}55`, display: "flex", zIndex: 100, backdropFilter: "none", WebkitBackdropFilter: "none", transition: "background 0.3s", minHeight: isMobile ? 64 : 60, boxShadow: "0 -1px 0 rgba(255,255,255,0.03) inset", [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 62 : undefined, paddingBottom: 0 }}>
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
            style={{ flex: 1, padding: isMobile ? "8px 0 6px" : "10px 0 8px", background: "none", border: "none", cursor: "pointer", color: active ? accent : cs.muted, borderTop: active ? `2px solid ${accent}` : "2px solid transparent", transition: "all 0.2s cubic-bezier(.4,0,.2,1)" }}
          >
            <div className={isMobile ? "mobile-nav-icon" : ""} style={{ fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center", filter: active ? `drop-shadow(0 0 4px ${accent})` : "none", transition: "transform 0.2s" }}><TabIcon id={tb.id} size={24} icons={icons} /></div>
            <div className={isMobile ? "mobile-nav-text" : ""} style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: active ? 700 : 400, marginTop: 3 }}>{tb.label}</div>
          </button>
        );
      })}
    </div>
  );
});
