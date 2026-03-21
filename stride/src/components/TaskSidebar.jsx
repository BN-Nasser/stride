import React from "react";
import { findSubDeep } from "../utils/subtasks";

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
  
  const toolbarBtns = [
    { title: "Undo", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg> },
    { title: "Heading", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>H</span> },
    { title: "Bold", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>B</span> },
    { title: "Color", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-base)" : 13, color: "#c8e920", background: "#c8e92033", borderRadius: 4, padding: "0 4px" }}>A</span> },
    { title: "Checkbox", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 12l2 2 4-4" /></svg> },
    { title: "Bullet List", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><circle cx="3" cy="6" r="1" fill="currentColor" /><circle cx="3" cy="12" r="1" fill="currentColor" /><circle cx="3" cy="18" r="1" fill="currentColor" /></svg> },
  ];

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
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <textarea value={openSub.note || ""} onChange={e => patchSidebarSubtask(openSub.id, { note: e.target.value })} placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."} style={{ flex: 1, width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 15, lineHeight: 1.7, resize: "none" }} />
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
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflowY: "auto" }}>
        <textarea value={task.note || ""} onChange={e => patchSidebarTask({ note: e.target.value })} placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."} style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: 15, resize: "none", minHeight: 60, marginBottom: 12 }} />
        
        {/* Subtasks list in Sidebar */}
        {(task.subtasks || []).length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 5, paddingBottom: 12 }}>
            <div style={{ fontSize: 12, color: cs.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>{isAr ? "المهام الفرعية" : "Subtasks"}</div>
            {(task.subtasks || []).map((sub, i) => (
              <div key={sub.id || i} id={`sub_${sub.id}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 8, transition: "background 0.3s" }}>
                <button
                  onClick={(e) => { e.stopPropagation(); toggleSidebarSubtask(sub.id); }}
                  style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${sub.done ? "#10b981" : cs.border}`, background: sub.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s" }}
                >
                  {sub.done ? "✓" : ""}
                </button>
                <div 
                  onClick={() => setOpenSubtaskId(sub.id)}
                  style={{ fontSize: 14, color: sub.done ? cs.muted : cs.text, textDecoration: sub.done ? "line-through" : "none", cursor: "pointer", flex: 1 }}
                >
                  {sub.title}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 4, padding: "6px 0 2px", borderTop: `1px solid ${cs.border}22` }}>
        <span style={{ fontSize: 12, color: cs.muted, display: "flex", alignItems: "center", gap: 4 }}>{folder?.name || "Inbox"}</span>
      </div>
    </div>
  );
}
