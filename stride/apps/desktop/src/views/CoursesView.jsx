import React from "react";
import { countSubDeep, flatSubsDeep } from "../utils/subtasks";
import { Glyph } from "../components/common/Glyph";

export function CoursesView({
  cs, accent, isMobile, settings,
  tasksWithSubtasks, expSubtaskTaskId, setExpSubtaskTaskId,
  newCourseInlineName, setNewCourseInlineName, addInlineCourse,
  visibleCoursesForFolder, renderCourseCard,
  openSubtaskId, setOpenSubtaskId, setSidebarSelection, toggleSubtask, toggleTaskDone
}) {
  return (
    <>
      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: isMobile ? "var(--mob-p)" : "12px 14px", marginBottom: 10 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{settings.lang === "ar" ? "كل المهام التي تحتوي على مهام فرعية" : "All tasks with subtasks"}</div>
          <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{tasksWithSubtasks.length}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {!tasksWithSubtasks.length && <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{settings.lang === "ar" ? "لا توجد مهام فرعية بعد" : "No subtasks tasks yet"}</div>}
          {tasksWithSubtasks.map(task => {
            const sc = countSubDeep(task.subtasks);
            const total = sc.total;
            const done = sc.done;
            const pct = Math.round(done / Math.max(total, 1) * 100);
            const isExp = expSubtaskTaskId === task.id;
            const flatList = flatSubsDeep(task.subtasks);
            return (
              <div key={`subhub_${task.id}`} onClick={() => { setOpenSubtaskId(null); setSidebarSelection({ type: "task", id: task.id }); }} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 9, padding: "9px 11px", cursor: "pointer" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, background: "transparent", border: "none", color: cs.text, padding: 0, width: "100%" }}>
                  <button
                    onClick={e => {
                      e.stopPropagation();
                      toggleTaskDone ? toggleTaskDone(task.id) : toggleSubtask(task.id, null);
                    }}
                    style={{
                      width: 24, height: 24, borderRadius: "50%",
                      border: `2px solid ${task.done ? "#10b981" : accent}`,
                      background: task.done ? "#10b981" : "transparent",
                      color: "#fff", cursor: "pointer", fontSize: 11,
                      display: "flex", alignItems: "center",
                      justifyContent: "center", flexShrink: 0,
                      transition: "all 0.2s",
                      boxShadow: task.done ? "0 0 8px #10b98144" : "none"
                    }}
                    aria-label="Toggle done" aria-pressed={!!task.done}
                  >
                    {task.done ? <Glyph name="check" size={11} /> : null}
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); setOpenSubtaskId(null); setSidebarSelection({ type: "task", id: task.id }); setExpSubtaskTaskId(isExp ? null : task.id); }} style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
                    <div style={{ flex: 1, textAlign: "left" }}>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, textDecoration: task.done ? "line-through" : "none" }}>{task.title}</div>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{done}/{total} • {pct}%</div>
                    </div>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{isExp ? "▲" : "▼"}</div>
                  </button>
                </div>
                <div style={{ height: 3, background: cs.border, borderRadius: 99, overflow: "hidden", marginTop: 6 }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: accent, borderRadius: 99 }} />
                </div>
                {isExp && (
                  <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 3 }}>
                    {flatList.map(sub => (
                      <div key={sub.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0", marginLeft: sub._depth * 14 }}>
                        <button 
                          onClick={(e) => { e.stopPropagation(); toggleSubtask(task.id, sub.id); }}
                          style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${sub.done ? "#10b981" : cs.border}`, background: sub.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s" }}
                          aria-label="Toggle done" aria-pressed={!!sub.done}
                        >
                          {sub.done ? <Glyph name="check" size={11} /> : null}
                        </button>
                        <div 
                          onClick={(e) => { e.stopPropagation(); setSidebarSelection({ type: "task", id: task.id, subId: sub.id }); setOpenSubtaskId(sub.id); }}
                          style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: sub.done ? cs.muted : cs.text, textDecoration: sub.done ? "line-through" : "none", cursor: "pointer" }}
                        >
                          {sub.title}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: isMobile ? "var(--mob-p)" : "12px 14px", marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>Manage courses directly from this tab</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6, minWidth: 190 }}>
          <input value={newCourseInlineName} onChange={e => setNewCourseInlineName(e.target.value)} onKeyDown={e => e.key === "Enter" && addInlineCourse()} placeholder={settings.lang === "ar" ? "اسم الكورس" : "Course name"} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "7px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
          <button onClick={addInlineCourse} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>+ Add Course</button>
        </div>
      </div>

      {visibleCoursesForFolder.map(renderCourseCard)}
    </>
  );
}
