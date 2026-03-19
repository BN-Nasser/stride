import React from "react";
import { MoreIcon, EditIcon, TrashIcon } from "../components/icons/Icons";
import { TODAY } from "../config/appData";
import { toDateKey } from "../utils/helpers";

export function HabitsView({
  cs, accent, isMobile, settings, t, icons,
  newHabitInlineName, setNewHabitInlineName, addInlineHabit,
  visibleHabitsForFolder, todayH, getHabitIcon, streakFn, getHabitWeekDone,
  habHist, setHabitMenuId, setSidebarSelection, habitMenuId,
  openHabitEditor, deleteHabit, toggleHab, appIconBtnBase,
  onHabitsTouchStart, onHabitsTouchEnd
}) {
  return (
    <div onTouchStart={onHabitsTouchStart} onTouchEnd={onHabitsTouchEnd} style={{ marginBottom: 8 }}>
      <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 10, padding: isMobile ? "var(--mob-p)" : "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
        <input
          value={newHabitInlineName}
          onChange={e => setNewHabitInlineName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && addInlineHabit()}
          placeholder={settings.lang === "ar" ? "أضف عادة جديدة..." : "Add a new habit..."}
          style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: isMobile ? "var(--mob-font-lg)" : 15, padding: "5px 0" }}
        />
        <button onClick={addInlineHabit} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 16px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>+</button>
      </div>

      {visibleHabitsForFolder.map(h => (
        <div key={h.id} onClick={() => { setHabitMenuId(null); setSidebarSelection({ type: "habit", id: h.id }); }} style={{ display: "flex", alignItems: "center", gap: 12, background: todayH[h.id] ? h.color + "12" : cs.card, border: `1px solid ${todayH[h.id] ? h.color + "33" : cs.border + "22"}`, borderRadius: 10, padding: "13px 14px", cursor: "pointer", transition: "all 0.15s", marginBottom: 4, position: "relative" }}>
          <div style={{ width: 42, height: 42, borderRadius: 10, background: todayH[h.id] ? h.color : cs.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, transition: "all 0.2s", flexShrink: 0 }}>{todayH[h.id] ? "✓" : getHabitIcon(h.iconKey)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 600, color: todayH[h.id] ? h.color : cs.text }}>{h.name}</div>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{icons.recovery} {streakFn(h.id)}{streakFn(h.id) >= 3 ? " 🔥" : ""} {t.streak} · {getHabitWeekDone(h.id)}/{h.targetDays || 7} {settings.lang === "ar" ? "أيام" : "days"}</div>
            <div style={{ display: "flex", gap: 3, marginTop: 4 }}>{Array.from({ length: 7 }, (_, i) => { const d = new Date(); const dayOfWeek = d.getDay(); const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; d.setDate(d.getDate() + mondayOffset + i); const dk = toDateKey(d); const done = !!(habHist[dk] || {})[h.id]; return <div key={i} style={{ width: 14, height: 14, borderRadius: 3, background: done ? h.color : cs.border + "55", transition: "background 0.2s", boxShadow: done ? `0 0 4px ${h.color}44` : "none" }} title={dk} />; })}</div>
          </div>
          <button onClick={e => { e.stopPropagation(); setHabitMenuId(prev => prev === h.id ? null : h.id); }} style={{ ...appIconBtnBase, width: 26, height: 26 }} title={settings.lang === "ar" ? "إجراءات" : "Actions"}>
            <MoreIcon size={13} color={cs.muted} />
          </button>
          {habitMenuId === h.id && (
            <div onClick={e => e.stopPropagation()} style={{ position: "absolute", top: 42, right: 12, background: cs.card, border: `1px solid ${cs.border}33`, borderRadius: 10, padding: 4, minWidth: 130, boxShadow: "0 8px 24px #0006", zIndex: 60 }}>
              <button onClick={() => { setHabitMenuId(null); openHabitEditor(h); }} style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
                <EditIcon size={12} color={cs.muted} /><span>{settings.lang === "ar" ? "تعديل" : "Edit"}</span>
              </button>
              <button onClick={() => { setHabitMenuId(null); deleteHabit(h.id); }} style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
                <TrashIcon size={12} color="#ef4444" /><span>{settings.lang === "ar" ? "حذف" : "Delete"}</span>
              </button>
            </div>
          )}
          <button onClick={(e) => { e.stopPropagation(); toggleHab(h.id, TODAY); }} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${todayH[h.id] ? h.color : cs.border}`, background: todayH[h.id] ? h.color : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#fff", flexShrink: 0, transition: "all 0.2s", cursor: "pointer" }}>{todayH[h.id] ? "✓" : ""}</button>
        </div>
      ))}
      {visibleHabitsForFolder.length === 0 && <div style={{ textAlign: "center", padding: "24px 0", color: cs.muted, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>{settings.lang === "ar" ? "لا توجد عادات" : "No habits yet"}</div>}
    </div>
  );
}