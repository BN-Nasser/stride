import React from "react";
import { TabIcon } from "./icons/Icons";

export function BottomNavEditor({
  isNavEditMode, setIsNavEditMode, settings, cs, accent,
  APP_ORDERED_BOTTOM, bottomNavVisible, toggleBottomNavItem, icons, moveBottomNavItem
}) {
  if (!isNavEditMode) return null;

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(2px)", WebkitBackdropFilter: "blur(2px)" }} onClick={() => setIsNavEditMode(false)} />
      <div style={{ background: cs.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: "24px 20px", display: "flex", flexDirection: "column", gap: 15, zIndex: 1, maxHeight: "80vh", animation: "slideUpPopup 0.3s cubic-bezier(0.16, 1, 0.3, 1)", paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: cs.text }}>{settings.lang === "ar" ? "تخصيص الشريط السفلي" : "Customize Bottom Bar"}</div>
          <button onClick={() => setIsNavEditMode(false)} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: "50%", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", color: cs.text, cursor: "pointer" }}>✕</button>
        </div>
        
        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
          {APP_ORDERED_BOTTOM.map(item => {
            const enabled = (bottomNavVisible || []).includes(item.id);
            return (
              <div key={`bedit_${item.id}`} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto", alignItems: "center", gap: 12, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "12px 14px" }}>
                <button onClick={() => toggleBottomNavItem(item.id)} style={{ width: 24, height: 24, borderRadius: 6, border: `2px solid ${enabled ? accent : cs.border}`, background: enabled ? accent + "22" : "transparent", color: enabled ? accent : cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>{enabled ? "✓" : ""}</button>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}><TabIcon id={item.id} size={20} color={enabled ? accent : cs.muted} icons={icons} /><div style={{ fontSize: 15, color: enabled ? cs.text : cs.muted, fontWeight: enabled ? 600 : 400 }}>{item.label}</div></div>
                <button onClick={() => moveBottomNavItem(item.id, "up")} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>↑</button>
                <button onClick={() => moveBottomNavItem(item.id, "down")} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>↓</button>
              </div>
            );
          })}
        </div>
        <button onClick={() => setIsNavEditMode(false)} style={{ width: "100%", background: accent, color: "#fff", padding: "14px", borderRadius: 12, border: "none", fontWeight: 700, fontSize: 16, cursor: "pointer", marginTop: 10 }}>{settings.lang === "ar" ? "تم" : "Done"}</button>
      </div>
    </div>
  );
}