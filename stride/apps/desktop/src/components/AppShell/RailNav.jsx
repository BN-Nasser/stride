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

  return (
    <div style={{ position: "fixed", [sideNavPosition]: 0, top: 0, bottom: 0, width: 62, background: "var(--bg-secondary)", borderInlineEnd: `1px solid ${cs.border}`, zIndex: 145, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 5px", gap: 10, paddingTop: 42 }}>
      <button
        onClick={() => { setSettingsPreferredTab("account"); setTab("settings"); setSidebarSelection({ type: null, id: null }); }}
        title={settings?.lang === "ar" ? "إعدادات الحساب" : "Account settings"}
        style={{ width: 46, height: 46, borderRadius: 11, border: `1px solid ${tab === "settings" && settingsPreferredTab === "account" ? accent : cs.border}`, background: tab === "settings" && settingsPreferredTab === "account" ? accent + "22" : "#111", color: cs.muted, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 2, overflow: "hidden" }}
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
            style={{ width: 48, height: 48, borderRadius: 12, border: `1px solid ${active ? accent + "77" : cs.border}`, background: active ? accent + "22" : "transparent", color: active ? accent : cs.muted, cursor: railDragId === item.id ? "grabbing" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", opacity: railDragId && railDragId !== item.id ? 0.85 : 1 }}
          >
            <span style={{ position: "absolute", left: 4, top: 10, display: "flex", flexDirection: "column", gap: 3, opacity: 0.45, pointerEvents: "none" }}>
              <span style={{ width: 3, height: 3, borderRadius: 99, background: "currentColor" }} />
              <span style={{ width: 3, height: 3, borderRadius: 99, background: "currentColor" }} />
              <span style={{ width: 3, height: 3, borderRadius: 99, background: "currentColor" }} />
            </span>
            <span style={{ fontSize: 20, lineHeight: 1, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
              <TabIcon id={item.id} size={24} icons={icons} />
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
