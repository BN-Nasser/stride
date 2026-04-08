import React from "react";
import { TabIcon } from "../icons/Icons";

export const RailNav = React.memo(({
  isMobile,
  sideNavPosition,
  cs,
  setSettingsPreferredTab,
  setTab,
  setSidebarSelection,
  settings,
  tab,
  settingsPreferredTab,
  userPhoto,
  profileName,
  accent,
  desktopRailTabs,
  taskBoardPreset,
  applyTaskPreset,
  beginRailHold,
  endRailHold,
  railDragId,
  reorderRailIcons,
  icons,
  unreadNotices,
  railGhostPos
}) => {
  if (isMobile) return null;
  const titleBarOffset = 32;

  const railTone = (id) => {
    const map = {
      today: { a: "#38bdf8", b: "#8b5cf6", glow: "rgba(56,189,248,0.30)" },
      tasks: { a: "#6366f1", b: "#3b82f6", glow: "rgba(99,102,241,0.30)" },
      calendar: { a: "#14b8a6", b: "#22c55e", glow: "rgba(20,184,166,0.30)" },
      next7: { a: "#f59e0b", b: "#ef4444", glow: "rgba(245,158,11,0.30)" },
      notes: { a: "#a855f7", b: "#ec4899", glow: "rgba(168,85,247,0.30)" },
      pomodoro: { a: "#8b5cf6", b: "#ec4899", glow: "rgba(139,92,246,0.30)" },
      settings: { a: "#64748b", b: "#94a3b8", glow: "rgba(100,116,139,0.28)" },
      more: { a: "#94a3b8", b: "#475569", glow: "rgba(148,163,184,0.22)" },
    };
    return map[id] || { a: "#4F8EF7", b: "#8b5cf6", glow: "rgba(79,142,247,0.30)" };
  };

  const railShape = (id) => {
    if (id === "today" || id === "pomodoro") return 999;
    if (id === "notes" || id === "settings") return 16;
    return 14;
  };

  return (
    <div style={{ position: "fixed", [sideNavPosition]: 0, top: titleBarOffset, bottom: 0, width: 64, background: "linear-gradient(180deg, rgba(10,10,12,0.98), rgba(18,18,20,0.96))", borderInlineEnd: `1px solid ${cs.border}`, zIndex: 145, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 6px", gap: 10, paddingTop: 10, backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)" }}>
      <style>{`
        @keyframes railFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-2px); } }
        @keyframes railPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(79,142,247,0); } 50% { box-shadow: 0 0 0 8px rgba(79,142,247,0.08); } }
      `}</style>
      <button
        onClick={() => { setSettingsPreferredTab("account"); setTab("settings"); setSidebarSelection({ type: null, id: null }); }}
        title={settings?.lang === "ar" ? "إعدادات الحساب" : "Account settings"}
        style={{ width: 48, height: 48, borderRadius: 16, border: `1px solid ${tab === "settings" && settingsPreferredTab === "account" ? accent : cs.border}`, background: tab === "settings" && settingsPreferredTab === "account" ? `linear-gradient(135deg, ${accent}33, ${accent}18)` : "linear-gradient(180deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))", color: cs.muted, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 4, overflow: "hidden", boxShadow: tab === "settings" && settingsPreferredTab === "account" ? `0 12px 30px ${accent}22` : "0 8px 18px rgba(0,0,0,0.22)" }}
      >
        {userPhoto ? (
          <img
            src={userPhoto}
            alt="profile"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <span style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: `linear-gradient(135deg,${accent},${accent}aa)`, color: "#fff", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800 }}>{(profileName || "M").slice(0, 1).toLowerCase()}</span>
        )}
      </button>
      {(desktopRailTabs || []).map(item => {
        const active = (item.id === "tasks" && tab === "tasks") || (item.id === "today" && tab === "today") || (item.id === "calendar" && tab === "calendar") || (item.id === "next7" && taskBoardPreset?.key === "next7") || (item.id === "notes" && tab === "notes") || (item.id === "pomodoro" && tab === "pomodoro") || (item.id === "settings" && tab === "settings");
        const action = () => {
          setSidebarSelection({ type: null, id: null });
          if (item.action === "tasks") setTab("tasks");
          if (item.action === "today") applyTaskPreset("today");
          if (item.action === "calendar") applyTaskPreset("calendar");
          if (item.action === "next7") applyTaskPreset("next7");
          if (item.action === "notes") setTab("notes");
          if (item.action === "settings") setTab("settings");
          if (item.action === "pomodoro") setTab("pomodoro");
        };
        return (
          <button
            key={`rail_${item.id}`}
            onClick={action}
            title={item.label}
            onPointerDown={(e) => beginRailHold(item.id, e)}
            onPointerUp={endRailHold}
            onPointerCancel={endRailHold}
            onPointerEnter={() => { if (railDragId && railDragId !== item.id) reorderRailIcons(railDragId, item.id); }}
            style={{ width: 50, height: 50, borderRadius: railShape(item.id), border: `1px solid ${active ? `${railTone(item.id).a}88` : cs.border}`, background: active ? `linear-gradient(135deg, ${railTone(item.id).a}22, ${railTone(item.id).b}16)` : "linear-gradient(180deg, rgba(255,255,255,0.025), rgba(255,255,255,0.008))", color: active ? railTone(item.id).a : cs.muted, cursor: railDragId === item.id ? "grabbing" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", opacity: railDragId && railDragId !== item.id ? 0.85 : 1, boxShadow: active ? `0 10px 24px ${railTone(item.id).glow}` : "0 8px 18px rgba(0,0,0,0.22)", transform: active ? "translateY(-1px)" : "none", transition: "all 0.2s ease" }}
          >
            <span style={{ position: "absolute", inset: 4, borderRadius: railShape(item.id), background: active ? `radial-gradient(circle at 35% 30%, ${railTone(item.id).a}24 0%, transparent 70%)` : "transparent", pointerEvents: "none", animation: active ? "railPulse 2.4s ease-in-out infinite" : "none" }} />
            <span style={{ width: 22, height: 22, display: "inline-flex", alignItems: "center", justifyContent: "center", color: active ? "#fff" : cs.muted, filter: active ? `drop-shadow(0 0 10px ${railTone(item.id).glow})` : "none", animation: active ? "railFloat 2.8s ease-in-out infinite" : "none" }}>
              <TabIcon id={item.id} size={22} icons={icons} strokeWidth={2.2} />
            </span>
            {item.id === "settings" && unreadNotices > 0 && <span style={{ position: "absolute", marginTop: -20, marginInlineStart: 18, background: "#ef4444", color: "#fff", borderRadius: 999, fontSize: 11, padding: "0 5px", lineHeight: "16px", minWidth: 16, textAlign: "center" }}>{Math.min(unreadNotices, 9)}</span>}
          </button>
        );
      })}

      {railDragId && (
        <div style={{ position: "fixed", left: railGhostPos?.x + 14, top: railGhostPos?.y + 14, pointerEvents: "none", zIndex: 260, background: accent, border: `1px solid ${accent}`, borderRadius: 10, color: "#fff", padding: "6px 9px", display: "flex", alignItems: "center", gap: 6, boxShadow: `0 10px 24px ${accent}66` }}>
          <TabIcon id={railDragId} size={13} icons={icons} />
          <span style={{ fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{desktopRailTabs.find(x => x.id === railDragId)?.label || railDragId}</span>
        </div>
      )}

    </div>
  );
});
