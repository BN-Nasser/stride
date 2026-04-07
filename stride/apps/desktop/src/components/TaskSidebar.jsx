import React from "react";
import { findSubDeep } from "../utils/subtasks";
import { NoteEditorToolbar } from "./NoteEditorToolbar";
import { RenderedNote } from "./RenderedNote";

export function TaskSidebar({
  task, folders, cs, accent, isMobile, lang,
  openSubtaskId, setOpenSubtaskId, setSidebarSelection,
  patchSidebarSubtask, toggleSidebarTaskDone, patchSidebarTask, toggleSidebarSubtask,
  pomodoroActive, setPomodoroActive, pomodoroSec, setPomodoroSec,
  pomodoroTaskId, setPomodoroTaskId, setPomodoroEnd, t
}) {
  const isAr = lang === "ar";
  const priorityColorMap = { low: "#64748b", medium: "#f59e0b", high: "#ef4444" };
  const pColor = priorityColorMap[task.priority] || accent;
  const openSub = openSubtaskId ? findSubDeep(task.subtasks, openSubtaskId) : null;
  
  React.useEffect(() => {
    if (!openSubtaskId) return;
    const el = document.getElementById(`sub_${openSubtaskId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.style.background = accent + "22";
      setTimeout(() => { el.style.background = ""; }, 1500);
    }
  }, [openSubtaskId, accent]);

  if (openSub) {
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
          <button onClick={() => setOpenSubtaskId(null)} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <div style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{task.title}</div>
          <button onClick={() => { setOpenSubtaskId(null); setSidebarSelection({ type: null, id: null }); }} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16 }}>✕</button>
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10, borderInlineStart: `3px solid ${pColor}`, paddingInlineStart: 12, marginBottom: 12, flexShrink: 0 }}>
          <button onClick={() => patchSidebarSubtask(openSub.id, { done: !openSub.done })} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${openSub.done ? "#10b981" : pColor + "88"}`, background: openSub.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 10 }}>{openSub.done ? "✓" : ""}</button>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 18, fontWeight: 700, color: openSub.done ? cs.muted : cs.text, textDecoration: openSub.done ? "line-through" : "none" }}>{openSub.title}</div><div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginTop: 3 }}>{isAr ? "مهمة فرعية" : "Subtask"}</div></div>
        </div>
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
          <div style={{ marginBottom: 10 }}>
            <NoteEditorToolbar isMobile={isMobile} accent={accent} textareaId={`subtask-note-${openSub.id}`} />
          </div>
          <RenderedNote
            value={openSub.note || ""}
            onChange={val => patchSidebarSubtask(openSub.id, { note: val })}
            placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
            cs={cs} accent={accent} isMobile={isMobile}
            textareaId={`subtask-note-${openSub.id}`}
          />
        </div>
      </div>
    );
  }

  const folder = (folders || []).find(f => f.id === task.folderId);
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
        <button
          onClick={e => {
            e.stopPropagation();
            toggleSidebarTaskDone();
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
        >
          {task.done ? "✓" : ""}
        </button>
        <div style={{ flex: 1 }} />
        <button onClick={() => { const d = task.dueDate ? "" : (new Date().toISOString().slice(0, 10)); patchSidebarTask({ dueDate: d }); }} style={{ display: "flex", alignItems: "center", gap: 5, background: "transparent", border: "none", color: cs.muted, cursor: "pointer" }}><span>{isAr ? "تاريخ الاستحقاق" : "Due Date"}</span></button>
        <button onClick={() => setSidebarSelection({ type: null, id: null })} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16 }}>✕</button>
      </div>
      {pomodoroActive && pomodoroTaskId === task.id ? (
        <div style={{ background: accent + "15", border: `1px solid ${accent}44`, borderRadius: 10, padding: "10px 12px", marginBottom: 10, textAlign: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 800, color: accent }}>{String(Math.floor(pomodoroSec / 60)).padStart(2, "0")}:{String(pomodoroSec % 60).padStart(2, "0")}</div>
          <button onClick={() => { setPomodoroActive(false); setPomodoroEnd(null); setPomodoroSec(0); setPomodoroTaskId(null); }} style={{ marginTop: 6, background: "#ef444422", border: "1px solid #ef4444", borderRadius: 8, color: "#ef4444", padding: "5px 14px", cursor: "pointer" }}>{isAr ? "إلغاء" : "Cancel"}</button>
        </div>
      ) : (!pomodoroActive && !task.done && (
        <button onClick={() => { setPomodoroActive(true); setPomodoroEnd(Date.now() + 25 * 60 * 1000); setPomodoroSec(25 * 60); setPomodoroTaskId(task.id); }} style={{ width: "100%", background: accent + "15", border: `1px solid ${accent}44`, borderRadius: 10, padding: "8px", marginBottom: 10, cursor: "pointer", color: accent, fontWeight: 700 }}>{isAr ? "ابدأ جلسة 25 دقيقة" : "Start 25-min session"}</button>
      ))}
      <div style={{ borderInlineStart: `3px solid ${pColor}`, paddingInlineStart: 12, marginBottom: 12, flexShrink: 0 }}>
        <input value={task.title || ""} onChange={e => patchSidebarTask({ title: e.target.value })} placeholder={isAr ? "عنوان المهمة" : "Task title"} style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: 18, fontWeight: 700 }} />
        {task.dueDate && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
            <input type="date" value={task.dueDate || ""} onChange={e => patchSidebarTask({ dueDate: e.target.value })} style={{ background: "transparent", border: "none", outline: "none", color: cs.muted }} />
            {task.dueTime && <input type="time" value={task.dueTime || ""} onChange={e => patchSidebarTask({ dueTime: e.target.value })} style={{ background: "transparent", border: "none", outline: "none", color: cs.muted }} />}
          </div>
        )}
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflowY: "auto", position: "relative" }}>
        <div style={{ position: "sticky", top: 0, zIndex: 10, marginBottom: 8 }}>
          <NoteEditorToolbar isMobile={isMobile} accent={accent} textareaId={`task-note-${task.id}`} />
        </div>
        <RenderedNote
          value={task.note || ""}
          onChange={val => patchSidebarTask({ note: val })}
          placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
          cs={cs} accent={accent} isMobile={isMobile}
          textareaId={`task-note-${task.id}`}
          style={{ minHeight: 120, marginBottom: 12 }}
        />
        
        {/* Tags section in Sidebar */}
        <div style={{ paddingBottom: 12 }}>
          <div style={{ fontSize: 12, color: cs.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span>{isAr ? "الأوسمة" : "Tags"}</span>
            <button 
              onClick={() => {
                const nt = window.prompt(isAr ? "أضف وسماً جديداً:" : "Add new tag:");
                if (nt && nt.trim()) {
                  const existing = task.tags || [];
                  if (!existing.includes(nt.trim())) {
                    patchSidebarTask({ tags: [...existing, nt.trim()] });
                  }
                }
              }} 
              style={{ background: "transparent", border: "none", color: accent, cursor: "pointer", display: "flex", alignItems: "center", gap: 3, fontSize: 11, fontWeight: 700 }}
            >
              <span>+ Add</span>
            </button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {(task.tags || []).map(tag => (
              <div key={tag} style={{ display: "flex", alignItems: "center", gap: 6, background: accent + "12", border: `1px solid ${accent}33`, borderRadius: 12, padding: "4px 10px", fontSize: 12, color: accent, fontWeight: 600 }}>
                <span>#{tag}</span>
                <span 
                  onClick={(e) => {
                    e.stopPropagation();
                    const filtered = (task.tags || []).filter(t => t !== tag);
                    patchSidebarTask({ tags: filtered });
                  }} 
                  style={{ cursor: "pointer", fontSize: 14, opacity: 0.6, marginLeft: 2 }}
                >×</span>
              </div>
            ))}
            {(!task.tags || task.tags.length === 0) && (
              <div style={{ color: cs.muted + "66", fontSize: 12, fontStyle: "italic" }}>{isAr ? "لا توجد أوسمة" : "No tags assigned"}</div>
            )}
          </div>
        </div>
      </div>
      <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 4, padding: "6px 0 2px", borderTop: `1px solid ${cs.border}22` }}>
        <span style={{ fontSize: 12, color: cs.muted, display: "flex", alignItems: "center", gap: 4 }}>{folder?.name || "Inbox"}</span>
      </div>
    </div>
  );
}
