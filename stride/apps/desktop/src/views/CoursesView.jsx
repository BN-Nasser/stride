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
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "minmax(0,1fr) minmax(0,1fr)", gap: 10, alignItems: "start", marginBottom: 10 }}>
      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: isMobile ? "var(--mob-p)" : "10px 12px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{settings.lang === "ar" ? "كل المهام التي تحتوي على مهام فرعية" : "All tasks with subtasks"}</div>
          <div style={{ fontSize: 12, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>{tasksWithSubtasks.length} / {tasksWithSubtasks.length}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {!tasksWithSubtasks.length && <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, fontSize: 13, color: cs.muted }}><Glyph name="check" size={14} />{settings.lang === "ar" ? "لا توجد مهام فرعية بعد" : "No tasks with subtasks yet"}</div>}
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

      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: isMobile ? "var(--mob-p)" : "10px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <span style={{ fontSize: 13, fontWeight: 700, color: cs.text }}>{settings.lang === "ar" ? "الكورسات" : "Courses"}</span>
          <span style={{ fontSize: 12, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>{(visibleCoursesForFolder || []).length} / {(visibleCoursesForFolder || []).length}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6, minWidth: 190 }}>
          <input value={newCourseInlineName} onChange={e => setNewCourseInlineName(e.target.value)} onKeyDown={e => e.key === "Enter" && addInlineCourse()} placeholder={settings.lang === "ar" ? "اسم الكورس" : "Course name"} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "7px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
          <button onClick={() => addInlineCourse()} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700, fontSize: 13 }}>{settings.lang === "ar" ? "+ أضف كورس" : "+ Add Course"}</button>
        </div>
        {(visibleCoursesForFolder || []).length === 0 && (
          <div data-testid="courses-empty" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 40, fontSize: 13, color: cs.muted }}>
            <Glyph name="check" size={14} />
            <span>{settings.lang === "ar" ? "لا توجد كورسات بعد" : "No courses yet"}</span>
          </div>
        )}
      </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fit,minmax(min(420px,100%),1fr))", gap: 10, alignItems: "start" }}>
        {visibleCoursesForFolder.map(renderCourseCard)}
      </div>

      {(() => {
        const ar = settings.lang === "ar";
        const sessions = (visibleCoursesForFolder || []).flatMap(c => (c.sessions || []).filter(Boolean).map((s, i) => ({ key: `${c.id}_${i}`, course: c.name, name: s.name || `${ar ? "جلسة" : "Session"} ${i + 1}`, subs: countSubDeep(s.subtasks || s.subs || []) })));
        const tiles = [
          { label: ar ? "كورسات" : "Courses", value: (visibleCoursesForFolder || []).length },
          { label: ar ? "جلسات" : "Sessions", value: sessions.length },
          { label: ar ? "مهام فرعية" : "Subtasks", value: sessions.reduce((n, s) => n + s.subs.total, 0) },
          { label: ar ? "منجزة" : "Done", value: sessions.reduce((n, s) => n + s.subs.done, 0) },
          { label: ar ? "مهام بمهام فرعية" : "Tasks with subtasks", value: tasksWithSubtasks.length },
        ];
        return (
          <div style={{ marginTop: 10, display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 8 }}>
              {tiles.map(item => (
                <div key={item.label} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: "9px 11px" }}>
                  <div style={{ fontSize: 10, color: cs.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>{item.label}</div>
                  <div style={{ fontSize: 19, fontWeight: 900, color: accent, fontVariantNumeric: "tabular-nums", lineHeight: 1.25 }}>{item.value}</div>
                </div>
              ))}
            </div>
            <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: "10px 12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: cs.text }}>{ar ? "الجلسات" : "Sessions"}</span>
                <span style={{ fontSize: 12, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>{sessions.length}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill,minmax(300px,1fr))", gap: 6 }}>
                {sessions.length === 0 && <div style={{ display: "flex", alignItems: "center", minHeight: 38, fontSize: 13, color: cs.muted }}>{ar ? "لا جلسات بعد" : "No sessions yet"}</div>}
                {sessions.slice(0, 24).map(s => (
                  <div key={s.key} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 38, padding: "7px 10px", background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8 }}>
                    <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, fontWeight: 600, color: cs.text }}>{s.name}</span>
                    <span style={{ fontSize: 11, color: cs.muted, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.course}</span>
                    <span style={{ fontSize: 12, color: accent, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{s.subs.done}/{s.subs.total}</span>
                  </div>
                ))}
                {sessions.length > 24 && <div style={{ fontSize: 12, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>+{sessions.length - 24}</div>}
              </div>
            </div>
          </div>
        );
      })()}
    </>
  );
}
