import React from "react";
import { ACCENTS } from "../config/appData";

export function HabitEditorModal({
  activeHabitEditor, closeHabitEditor, cs, isMobile, settings,
  habitEditorDraft, setHabitEditorDraft, saveHabitEditor,
  streakFn, activeHabitWeekDone, accent, iconLibrary, deleteHabit
}) {
  if (!activeHabitEditor) return null;

  return (
    <div onClick={closeHabitEditor} style={{ position: "fixed", inset: 0, background: "#0009", zIndex: 190, display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <div onClick={e => e.stopPropagation()} style={{ width: "min(560px,100%)", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 16, padding: 14, boxShadow: "0 20px 50px #0008" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800 }}>{settings.lang === "ar" ? "تحرير العادة" : "Edit Habit"}</div>
          <button onClick={closeHabitEditor} style={{ width: 30, height: 30, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer" }}>×</button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 8, marginBottom: 10 }}>
          <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px" }}>
            <div style={{ fontSize: 10, color: cs.muted }}>{settings.lang === "ar" ? "الاستمرارية" : "Streak"}</div>
            <div style={{ fontSize: 17, fontWeight: 800, color: habitEditorDraft.color || accent }}>{streakFn(activeHabitEditor.id)} {settings.lang === "ar" ? "يوم" : "days"}</div>
          </div>
          <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px" }}>
            <div style={{ fontSize: 10, color: cs.muted }}>{settings.lang === "ar" ? "هذا الأسبوع" : "This week"}</div>
            <div style={{ fontSize: 17, fontWeight: 800, color: habitEditorDraft.color || accent }}>{activeHabitWeekDone}/{Math.max(1, Math.min(7, Number(habitEditorDraft.targetDays) || 7))}</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
          <label style={{ fontSize: 11, color: cs.muted }}>
            {settings.lang === "ar" ? "اسم العادة" : "Habit name"}
            <input
              value={habitEditorDraft.name}
              onChange={e => setHabitEditorDraft(p => ({ ...p, name: e.target.value }))}
              onKeyDown={e => e.key === "Enter" && saveHabitEditor()}
              style={{ width: "100%", marginTop: 5, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px", color: cs.text, outline: "none" }}
            />
          </label>

          <label style={{ fontSize: 11, color: cs.muted }}>
            {settings.lang === "ar" ? "هدف الأيام أسبوعيًا" : "Target days per week"}: {Math.max(1, Math.min(7, Number(habitEditorDraft.targetDays) || 7))}
            <input type="range" min="1" max="7" value={Math.max(1, Math.min(7, Number(habitEditorDraft.targetDays) || 7))} onChange={e => setHabitEditorDraft(p => ({ ...p, targetDays: Number(e.target.value) }))} style={{ width: "100%", marginTop: 6 }} />
          </label>

          <div>
            <div style={{ fontSize: 11, color: cs.muted, marginBottom: 6 }}>{settings.lang === "ar" ? "اللون" : "Color"}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>{ACCENTS.map(a => (<button key={a.id} onClick={() => setHabitEditorDraft(p => ({ ...p, color: a.color }))} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${(habitEditorDraft.color || "") === a.color ? "#fff" : "transparent"}`, boxShadow: (habitEditorDraft.color || "") === a.color ? `0 0 0 2px ${a.color}` : "none", background: a.color, cursor: "pointer" }} title={settings.lang === "ar" ? a.nameAr : a.name} />))}</div>
          </div>

          <div>
            <div style={{ fontSize: 11, color: cs.muted, marginBottom: 6 }}>{settings.lang === "ar" ? "الأيقونة" : "Icon"}</div>
            <div style={{ display: "flex", gap: 7, flexWrap: "wrap", maxHeight: 110, overflow: "auto", padding: 2 }}>{(iconLibrary || []).slice(0, 48).map((ic, idx) => (<button key={idx} onClick={() => setHabitEditorDraft(p => ({ ...p, iconKey: ic }))} style={{ background: habitEditorDraft.iconKey === ic ? accent + "22" : "transparent", border: `1px solid ${habitEditorDraft.iconKey === ic ? accent : cs.border}`, borderRadius: 8, padding: 6, fontSize: 18, cursor: "pointer" }}>{ic}</button>))}</div>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button onClick={saveHabitEditor} style={{ flex: 2, background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "12px", fontSize: 13, fontWeight: 800, cursor: "pointer" }}>{settings.lang === "ar" ? "حفظ التغييرات" : "Save changes"}</button>
            <button onClick={() => deleteHabit(activeHabitEditor.id)} style={{ flex: 1, background: "#7f1d1d33", border: "1px solid #7f1d1d66", borderRadius: 10, color: "#ef4444", padding: "12px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{settings.lang === "ar" ? "مسح" : "Delete"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}