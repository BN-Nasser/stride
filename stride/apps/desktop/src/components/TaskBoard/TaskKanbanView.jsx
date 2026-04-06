import React from "react";

export default function TaskKanbanView({
  kanbanColumns, bg, t, onSelectTask
}) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 10 }}>
      {kanbanColumns.map(col => (
        <div key={`kan_${col.id}`} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 12, minHeight: 260 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ fontSize: 14, fontWeight: 800 }}>{col.title}</div>
            <div style={{ fontSize: 13, color: bg.muted }}>{(col.tasks || []).length}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(col.tasks || []).map(task => (
              <div key={`kan_task_${task.id}`} onClick={() => onSelectTask?.(task.id)} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "10px", cursor: "pointer" }}>
                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 3 }}>{task.title}</div>
                <div style={{ fontSize: 12, color: bg.muted }}>{task.dueDate || "-"} {task.dueTime || ""}</div>
              </div>
            ))}
            {!(col.tasks || []).length && <div style={{ fontSize: 11, color: bg.muted, padding: "8px 4px", textAlign: "center" }}>{t.noTasks}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}
