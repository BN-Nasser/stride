import React from "react";
import { LucideIcon } from "./icons/Icons";

export function HabitSidebar({ habit, cs, accent, isMobile, lang, setSidebarSelection, setHabitDefs, getHabitIcon }) {
  const isAr = lang === "ar";
  const hColor = habit.color || accent;
  
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
        <span style={{ fontSize: 20, display: "flex", alignItems: "center" }}><LucideIcon name={getHabitIcon(habit.iconKey)} size={20} color={habit.color || accent} /></span>
        <div style={{ flex: 1 }} />
        <button onClick={() => setSidebarSelection({ type: null, id: null })} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16 }}>✕</button>
      </div>
      <div style={{ borderInlineStart: `3px solid ${hColor}`, paddingInlineStart: 12, marginBottom: 12, flexShrink: 0 }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: cs.text, lineHeight: 1.4 }}>{habit.name}</div>
        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginTop: 4 }}>{isAr ? "العادة" : "Habit"}</div>
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <textarea value={habit.note || ""} onChange={e => { const id = habit.id; setHabitDefs(p => (p || []).map(h => h.id === id ? { ...h, note: e.target.value } : h)); }} placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."} style={{ flex: 1, width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 15, resize: "none" }} />
      </div>
      <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 6, padding: "6px 0 2px", borderTop: `1px solid ${cs.border}22` }}><span style={{ fontSize: 12, color: cs.muted, display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: hColor, display: "inline-block" }} />{isAr ? "عادة" : "Habit"}</span></div>
    </div>
  );
}
