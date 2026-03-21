import React from "react";
import { TrashIcon } from "./icons/Icons";
import { toDateKey } from "../utils/helpers";

export function TaskContextMenu({
  taskCtxMenu,
  setTaskCtxMenu,
  tasks,
  setTasks,
  cs,
  accent,
  isMobile,
  lang,
  taskCtxCal,
  setTaskCtxCal,
  taskCtxCalMonth,
  setTaskCtxCalMonth,
  taskCtxCalMode,
  setTaskCtxCalMode,
  taskCtxConfirm,
  setTaskCtxConfirm,
  taskCtxSubMenu,
  setTaskCtxSubMenu,
  folders,
  allTagEntries,
  setSidebarSelection,
  setTab,
  setNotes,
  setOpenSubtaskId,
  setPomodoroActive,
  setPomodoroEnd,
  setPomodoroSec,
  setPomodoroTaskId
}) {
  if (!taskCtxMenu) return null;
  const task = (tasks || []).find(t => t.id === taskCtxMenu.id);
  if (!task) return null;

  const isAr = lang === "ar";
  const menuW = taskCtxCal ? 500 : 240;
  const left = Math.min(taskCtxMenu.x, window.innerWidth - menuW - 12);
  const top = Math.min(taskCtxMenu.y, window.innerHeight - 520);
  const itemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "background 0.12s" };
  const dangerStyle = { ...itemStyle, color: "#ef4444" };
  const subMenuStyle = { position: "absolute", left: "100%", top: 0, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: 4, minWidth: 180, boxShadow: "0 8px 24px #0006", zIndex: 210 };
  const priorities = ["high", "medium", "low", "none"];
  const priColors = { high: "#ef4444", medium: "#f59e0b", low: "#3b82f6", none: cs.muted };
  const priLabels = { high: isAr ? "عالية" : "High", medium: isAr ? "متوسطة" : "Medium", low: isAr ? "منخفضة" : "Low", none: isAr ? "بدون" : "None" };
  const sectionLabel = (txt) => (<div style={{ padding: "6px 14px 2px", fontSize: 11, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{txt}</div>);
  const divider = () => (<div style={{ height: 1, background: cs.border + "44", margin: "4px 10px" }} />);

  const updateTask = (id, patch) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, ...patch } : x));
  const moveTaskToDate = (id, dateKey) => updateTask(id, { dueDate: dateKey });
  const pinTask = id => setTasks(p => (p || []).map(x => x.id === id ? { ...x, pinned: !x.pinned } : x));
  const setTaskStatus = (id, st) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, status: st, done: st === "done" } : x));
  const duplicateTask = tsk => setTasks(p => [{ ...tsk, id: `task_${Date.now()}` }, ...(p || [])]);
  const deleteTask = id => setTasks(p => (p || []).filter(x => x.id !== id));

  const buildCal = () => {
    const m = taskCtxCalMonth;
    const yr = m.getFullYear(), mo = m.getMonth();
    const firstDay = new Date(yr, mo, 1).getDay();
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
    const daysInPrevMonth = new Date(yr, mo, 0).getDate();
    const todayKey = toDateKey();
    const selKey = task.dueDate || "";
    const weeks = [];
    let day = 1 - firstDay;
    for (let w = 0; w < 6; w++) {
      const row = [];
      for (let d = 0; d < 7; d++, day++) {
        const isCurrentMonth = day >= 1 && day <= daysInMonth;
        const displayDay = day < 1 ? daysInPrevMonth + day : day > daysInMonth ? day - daysInMonth : day;
        const dateKey = isCurrentMonth ? `${yr}-${String(mo + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
        const isToday = dateKey === todayKey;
        const isSel = !!dateKey && dateKey === selKey;
        row.push({ displayDay, dateKey, isCurrentMonth, isToday, isSel });
      }
      weeks.push(row);
      if (day > daysInMonth) break;
    }
    return weeks;
  };

  const monthLabel = taskCtxCalMonth.toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "short", year: "numeric" });
  const dayNames = isAr ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <div onClick={e => e.stopPropagation()} style={{ position: "fixed", left, top, display: "flex", zIndex: 200 }}>
      <div style={{ width: 240, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: taskCtxCal ? "14px 0 0 14px" : "14px", padding: "6px 0", boxShadow: taskCtxCal ? "none" : "0 12px 40px #000a", maxHeight: "80vh", overflowY: "auto" }}>
        {sectionLabel(isAr ? "التاريخ" : "Date")}
        <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px 6px" }}>
          <button onClick={() => { moveTaskToDate(task.id, toDateKey()); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: task.dueDate === toDateKey() ? accent + "22" : "transparent", color: task.dueDate === toDateKey() ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "اليوم" : "Today"}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" /></svg></button>
          <button onClick={() => { const tmrw = new Date(); tmrw.setDate(tmrw.getDate() + 1); moveTaskToDate(task.id, tmrw.toISOString().slice(0, 10)); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "غداً" : "Tomorrow"}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 18a5 5 0 0 0-10 0" /><line x1="12" y1="9" x2="12" y2="2" /><line x1="4.22" y1="10.22" x2="5.64" y2="11.64" /><line x1="1" y1="18" x2="3" y2="18" /><line x1="21" y1="18" x2="23" y2="18" /><line x1="18.36" y1="11.64" x2="19.78" y2="10.22" /></svg></button>
          <button onClick={() => { const nw = new Date(); const day = nw.getDay(); const diff = day === 0 ? 1 : (8 - day); nw.setDate(nw.getDate() + diff); moveTaskToDate(task.id, nw.toISOString().slice(0, 10)); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "الأسبوع القادم" : "Next Week"}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg></button>
          <button onClick={() => { setTaskCtxCal(c => !c); if (!taskCtxCal && task.dueDate) { const d = new Date(task.dueDate + "T00:00:00"); if (!isNaN(d)) setTaskCtxCalMonth(d); } }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${taskCtxCal ? accent : cs.border}`, background: taskCtxCal ? accent + "22" : "transparent", color: taskCtxCal ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "تقويم" : "Calendar"}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><rect x="7" y="14" width="4" height="4" rx="0.5" /></svg></button>
        </div>
        {divider()}
        {sectionLabel(isAr ? "الأولوية" : "Priority")}
        <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px 6px" }}>
          {priorities.map(p => (
            <button key={p} onClick={() => { updateTask(task.id, { priority: p }); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${task.priority === p ? priColors[p] : cs.border}`, background: task.priority === p ? priColors[p] + "18" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={priLabels[p]}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill={task.priority === p ? priColors[p] : "none"} stroke={priColors[p]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>
            </button>
          ))}
        </div>
        {divider()}
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { 
          const newSubId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          setTasks(p => (p || []).map(x => x.id === task.id ? { ...x, subtasks: [...(x.subtasks || []), { id: newSubId, title: "", done: false, subtasks: [], note: "", dueDate: "", priority: "none" }] } : x));
          setTaskCtxMenu(null); 
          setSidebarSelection({ type: "task", id: task.id }); 
          if(setOpenSubtaskId) setOpenSubtaskId(newSubId);
        }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg><span>{isAr ? "إضافة مهمة فرعية" : "Add Subtask"}</span></button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { pinTask(task.id); setTaskCtxMenu(null); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill={task.pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="17" x2="12" y2="22" /><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24z" /></svg><span>{task.pinned ? (isAr ? "إلغاء التثبيت" : "Unpin") : (isAr ? "تثبيت" : "Pin")}</span></button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { setTaskStatus(task.id, "wontdo"); setTaskCtxMenu(null); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg><span>{isAr ? "لن أفعل" : "Won't Do"}</span></button>
        {divider()}
        <div style={{ position: "relative" }} onMouseEnter={() => setTaskCtxSubMenu("move")} onMouseLeave={() => setTaskCtxSubMenu(null)}>
          <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg><span>{isAr ? "نقل إلى" : "Move to"}</span></span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg></button>
          {taskCtxSubMenu === "move" && (
            <div style={subMenuStyle}>
              {(folders || []).filter(f => f.id !== task.folderId).slice(0, 15).map(f => (
                <button key={f.id} onClick={() => { updateTask(task.id, { folderId: f.id }); setTaskCtxMenu(null); }} style={itemStyle}><span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color || accent, flexShrink: 0 }} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span></button>
              ))}
            </div>
          )}
        </div>
        <div style={{ position: "relative" }} onMouseEnter={() => setTaskCtxSubMenu("tags")} onMouseLeave={() => setTaskCtxSubMenu(null)}>
          <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></svg><span>{isAr ? "الوسوم" : "Tags"}</span></span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg></button>
          {taskCtxSubMenu === "tags" && (
            <div style={subMenuStyle}>
              {allTagEntries.length === 0 && <div style={{ padding: isMobile ? "12px 14px" : "8px 10px", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted }}>{isAr ? "لا توجد وسوم" : "No tags"}</div>}
              {[...new Set(allTagEntries)].slice(0, 15).map(tag => {
                const has = (task.tags || []).includes(tag);
                return (
                  <button key={tag} onClick={() => { const tgs = task.tags || []; updateTask(task.id, { tags: has ? tgs.filter(tg => tg !== tag) : [...tgs, tag] }); }} style={itemStyle}><span style={{ width: 14, textAlign: "center", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: has ? accent : cs.muted }}>{has ? "✓" : ""}</span><span>#{tag}</span></button>
                );
              })}
            </div>
          )}
        </div>
        {divider()}
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { 
          if(setPomodoroActive) { setPomodoroActive(true); setPomodoroEnd(Date.now() + 25 * 60 * 1000); setPomodoroSec(25 * 60); setPomodoroTaskId(task.id); } 
          setTab("pomodoro"); setTaskCtxMenu(null); 
        }} style={{ ...itemStyle, justifyContent: "space-between" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg><span>{isAr ? "بدء التركيز" : "Start Focus"}</span></span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg></button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { duplicateTask(task); setTaskCtxMenu(null); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg><span>{isAr ? "تكرار" : "Duplicate"}</span></button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { const info = `${task.title}${task.dueDate ? `\n📅 ${task.dueDate}` : ""}${task.note ? `\n${task.note}` : ""}`; navigator.clipboard.writeText(info).catch(() => { }); setTaskCtxMenu(null); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg><span>{isAr ? "نسخ الرابط" : "Copy Link"}</span></button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { setNotes(prev => { const store = (prev && typeof prev === "object" && !Array.isArray(prev) && Array.isArray(prev.notes)) ? prev : { version: 2, folders: prev?.folders || [{ id: "notes_root", name: "All Notes", parentId: null, createdAt: new Date().toISOString().slice(0, 10) }], notes: Array.isArray(prev) ? prev : [] }; const newNote = { id: `note_${Date.now()}`, title: task.title, content: task.note || "", folderId: "notes_root", createdAt: new Date().toISOString().slice(0, 10), updatedAt: Date.now() }; return { ...store, notes: [newNote, ...store.notes] }; }); setTab("notes"); setTaskCtxMenu(null); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg><span>{isAr ? "تحويل إلى ملاحظة" : "Convert to Note"}</span></button>
        {divider()}
        {taskCtxConfirm === "delete" ? (
          <div style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#ef4444", fontWeight: 600 }}>{isAr ? "هل أنت متأكد؟" : "Are you sure?"}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => { deleteTask(task.id); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: "#ef4444", color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "نعم" : "Yes"}</button>
              <button onClick={() => setTaskCtxConfirm(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "لا" : "No"}</button>
            </div>
          </div>
        ) : (
          <button onMouseEnter={e => e.currentTarget.style.background = "#ef444418"} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => setTaskCtxConfirm("delete")} style={dangerStyle}><TrashIcon size={16} color="#ef4444" /><span>{isAr ? "حذف" : "Delete"}</span></button>
        )}
      </div>
      {taskCtxCal && (
        <div style={{ width: 260, background: cs.card, borderLeft: `1px solid ${cs.border}`, border: `1px solid ${cs.border}`, borderRadius: "0 14px 14px 0", padding: "8px 0", boxShadow: "4px 12px 40px #000a", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "0 8px", flex: 1 }}>
            {buildCal().map((week, wi) => (
              <div key={wi} style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 1 }}>
                {week.map((cell, di) => (<button key={di} onClick={() => { if (cell.dateKey) { moveTaskToDate(task.id, cell.dateKey); setTaskCtxMenu(null); } }} style={{ width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", border: "none", borderRadius: cell.isSel ? "50%" : 6, background: cell.isSel ? accent : cell.isToday ? accent + "22" : "transparent", color: cell.isSel ? "#fff" : cell.isToday ? accent : cell.isCurrentMonth ? cs.text : cs.muted + "66", cursor: cell.isCurrentMonth ? "pointer" : "default", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: cell.isToday || cell.isSel ? 700 : 400, margin: "1px auto", transition: "background 0.12s" }}>{cell.displayDay}</button>))}
              </div>
            ))}
          </div>
          {divider()}
          <div style={{ display: "flex", gap: 8, padding: "8px 12px" }}>
            <button onClick={() => { updateTask(task.id, { dueDate: "", dueTime: "", reminder: null, repeat: null, timezone: null }); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "مسح" : "Clear"}</button>
            <button onClick={() => setTaskCtxMenu(null)} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
