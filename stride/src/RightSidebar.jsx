import React from "react";
import { TabIcon } from "./components/icons/Icons";

export function RightSidebar({
  isMobile, mobileDrawerOpen, sideNavPosition, cs, accent, settings,
  desktopSideTabs, tab, setTab, setSidebarSelection, icons, folders,
  activeFolderId, setActiveFolderId
}) {
  return (
    <aside style={{ background: cs.card, borderInlineStart: `1px solid ${cs.border}`, borderRadius: 0, padding: 10, position: "sticky", top: 0, height: "100vh", overflowY: "auto", paddingTop: 74 }} className={isMobile ? "mobile-drawer" : ""}>
      <div style={{ fontSize: 11, color: cs.muted, marginBottom: 8 }}>{settings.lang === "ar" ? "الأقسام" : "Sections"}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 10 }}>
        {desktopSideTabs.map(item => {
          const active = item.id === tab;
          const iconView = (settings.iconStyle || "modern") === "modern" ? <TabIcon id={item.id} size={13} icons={icons} /> : icons[item.ik];
          return (
            <button key={item.id} onClick={() => { setTab(item.id); setSidebarSelection({ type: null, id: null }); }} style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 8px", borderRadius: 8, border: `1px solid ${active ? accent + "66" : cs.border}`, background: active ? accent + "1a" : cs.surface, color: active ? accent : cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, textAlign: "left" }}>
              <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, opacity: 0.95, display: "flex", alignItems: "center", justifyContent: "center" }}>{iconView}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
      <div style={{ fontSize: 11, color: cs.muted, marginBottom: 6 }}>{settings.lang === "ar" ? "الفولدرات" : "Folders"}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 340, overflow: "auto", paddingRight: 2 }}>
        {[{ id: "all", name: settings.lang === "ar" ? "الكل" : "All" }, ...(folders || [])].slice(0, 18).map(f => {
          const id = f.id;
          const name = f.name;
          const active = activeFolderId === id || (id === "all" && activeFolderId === "all");
          return (
            <button key={`right_folder_${id}`} onClick={() => setActiveFolderId(id)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, padding: "6px 8px", borderRadius: 8, border: `1px solid ${active ? accent + "66" : cs.border}`, background: active ? accent + "14" : cs.surface, color: active ? accent : cs.text, cursor: "pointer", fontSize: 11, textAlign: "left" }}>
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
