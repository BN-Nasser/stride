import React from "react";

export default function TaskTimelineView({
  timelineItems, timelineMin, timelineRange, bg, accent, priorityColor, onSelectTask, t
}) {
  return (
    <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
      <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8, color: accent }}>Timeline</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 520, overflow: "auto" }}>
        {timelineItems.map(task => {
          const leftPct = ((task._startTs - timelineMin) / timelineRange) * 100;
          const widthPct = Math.max(4, ((task._endTs - task._startTs + 86400000) / timelineRange) * 100);
          return (
            <div key={`tl_${task.id}`} style={{ display: "grid", gridTemplateColumns: "170px 1fr", gap: 8, alignItems: "center" }}>
              <button onClick={() => onSelectTask?.(task.id)} style={{ background: "transparent", border: "none", textAlign: "left", color: bg.text, cursor: "pointer", fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.title}</button>
              <div style={{ position: "relative", height: 22, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 999, overflow: "hidden" }}>
                <div style={{ position: "absolute", left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%`, top: 2, bottom: 2, borderRadius: 999, background: priorityColor[task.priority] || accent, opacity: 0.85 }} />
              </div>
            </div>
          );
        })}
        {!timelineItems.length && <div style={{ fontSize: 11, color: bg.muted, padding: 12, textAlign: "center" }}>{t.noTasks}</div>}
      </div>
    </div>
  );
}
