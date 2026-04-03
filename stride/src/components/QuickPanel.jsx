import React from "react";
import { LucideIcon } from "./icons/Icons";

export function QuickPanel({ cs, accent, isMobile, lang, tasks, quickPanelDate, quickPanelDateLabel, quickUpcomingTasks, quickRecentTasks, setSidebarSelection, t }) {
  const priorityColorMap = { low: "#64748b", medium: "#f59e0b", high: "#ef4444" };
  return (
    <>
      <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 8 }}>{lang === "ar" ? "نظرة سريعة" : "Quick View"}</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 10 }}>
        <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: isMobile ? "14px 16px" : "9px 10px" }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{lang === "ar" ? "المهام المفتوحة" : "Open Tasks"}</div>
          <div style={{ fontSize: 19, fontWeight: 800, color: accent }}>{(tasks || []).filter(x => !x.done).length}</div>
        </div>
        <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: isMobile ? "14px 16px" : "9px 10px" }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{quickPanelDateLabel}</div>
          <div style={{ fontSize: 19, fontWeight: 800, color: accent }}>{(tasks || []).filter(x => !x.done && x.dueDate === quickPanelDate).length}</div>
        </div>
      </div>
      <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 6 }}>{lang === "ar" ? "القادم" : "Upcoming"}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 220, overflow: "auto", paddingRight: 2, marginBottom: 8 }}>
        {quickUpcomingTasks.map(task => (
          <button key={`right_task_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: isMobile ? "14px 16px" : "9px 10px", cursor: "pointer", textAlign: "left", color: cs.text }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title}</div>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{task.dueDate}{task.dueTime ? ` • ${task.dueTime}` : ""}</div>
          </button>
        ))}
      </div>
      <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 6 }}>{lang === "ar" ? "كل المهام" : "Tasks"}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 220, overflow: "auto", paddingRight: 2 }}>
        {quickRecentTasks.map(task => {
          const pColor = priorityColorMap[task.priority] || cs.muted;
          return (
            <button key={`quick_task_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: isMobile ? "14px 16px" : "9px 10px", cursor: "pointer", textAlign: "left", color: cs.text, opacity: task.done ? 0.7 : 1 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 4 }}>{task.done && <LucideIcon name="check" size={12} strokeWidth={4} />}{task.title}</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{task.dueDate || "-"}{task.dueTime ? ` • ${task.dueTime}` : ""} <span style={{ color: pColor }}>• {t[task.priority] || task.priority}</span></div>
            </button>
          );
        })}
      </div>
    </>
  );
}
