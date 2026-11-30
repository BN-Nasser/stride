import React from "react";
import { toDateKey } from "../utils/helpers";
import { findSubDeep } from "../utils/subtasks";
import { Glyph } from "./common/Glyph";

export function SubtaskContextMenu({
  subtaskCtxMenu, setSubtaskCtxMenu, 
  subtaskCtxCal, setSubtaskCtxCal,
  subtaskCtxCalMonth, setSubtaskCtxCalMonth,
  subtaskCtxConfirm, setTaskCtxConfirm,
  courseDefs, setCourseDefs,
  cs, accent, isMobile, lang,
  addSubtaskToSession, removeSubtaskFromSession, patchSubtaskInSession,
  onMoveTask, onConvertToStandalone
}) {
  if (!subtaskCtxMenu) return null;

  const { cid, si, subId, x, y } = subtaskCtxMenu;
  const isAr = lang === "ar";
  
  const close = () => {
    setSubtaskCtxMenu(null);
    setSubtaskCtxCal(false);
    setTaskCtxConfirm(null);
  };

  const course = (courseDefs || []).find(c => c.id === cid);
  const session = course?.sessions?.[si];
  const subtask = findSubDeep(session?.subtasks || session?.subs || [], subId);

  const itemStyle = {
    display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "9px 12px",
    background: "transparent", border: "none", color: cs.text, cursor: "pointer",
    fontSize: 14, textAlign: "left", borderRadius: 8, transition: "background 0.2s"
  };

  const sectionLabel = (txt) => (<div style={{ padding: "6px 14px 2px", fontSize: 11, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{txt}</div>);
  const divider = () => (<div style={{ height: 1, background: cs.border + "44", margin: "4px 10px" }} />);
  
  const hoverIn = e => e.currentTarget.style.background = cs.surface;
  const hoverOut = e => e.currentTarget.style.background = "transparent";

  const priorities = ["high", "medium", "low", "none"];
  const priColors = { high: "#ef4444", medium: "#f59e0b", low: "#3b82f6", none: cs.muted };
  const priLabels = { high: isAr ? "عالية" : "High", medium: isAr ? "متوسطة" : "Medium", low: isAr ? "منخفضة" : "Low", none: isAr ? "بدون" : "None" };

  const buildCal = () => {
    if (!subtaskCtxCalMonth) return [];
    const m = subtaskCtxCalMonth;
    const yr = m.getFullYear(), mo = m.getMonth();
    const firstDay = new Date(yr, mo, 1).getDay();
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
    const daysInPrevMonth = new Date(yr, mo, 0).getDate();
    const todayKey = toDateKey();
    const selKey = subtask?.dueDate || "";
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

  const menuW = subtaskCtxCal ? 460 : 220;
  const isBottomHalf = y > window.innerHeight * 0.6;
  const finalX = Math.min(x, window.innerWidth - menuW - 20);

  return (
    <>
      <div onClick={close} style={{ position: "fixed", inset: 0, zIndex: 9998 }} />
      <div style={{
        position: "fixed", left: finalX, ...(isBottomHalf ? { bottom: window.innerHeight - y } : { top: y }), zIndex: 9999,
        display: "flex", pointerEvents: "auto", maxHeight: "90vh"
      }}>
        <div style={{
          width: 220, background: cs.card, border: `1px solid ${cs.border}`, 
          borderRadius: subtaskCtxCal ? "12px 0 0 12px" : 12,
          boxShadow: subtaskCtxCal ? "none" : "0 10px 25px -5px rgba(0,0,0,0.4)", 
          padding: 6, animation: "scaleIn 0.15s ease-out", display: "flex", flexDirection: "column", overflowY: "auto"
        }}>
          {sectionLabel(isAr ? "التاريخ" : "Date")}
          <div style={{ display: "flex", gap: 4, padding: "4px 8px" }}>
             <button onClick={() => { patchSubtaskInSession(cid, si, subId, { dueDate: toDateKey() }); close(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${subtask?.dueDate === toDateKey() ? accent : cs.border}`, background: subtask?.dueDate === toDateKey() ? accent + "22" : "transparent", color: subtask?.dueDate === toDateKey() ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "اليوم" : "Today"}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></button>
             <button onClick={() => { const tmrw = new Date(); tmrw.setDate(tmrw.getDate() + 1); patchSubtaskInSession(cid, si, subId, { dueDate: tmrw.toISOString().slice(0, 10) }); close(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "غداً" : "Tomorrow"}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 18a5 5 0 0 0-10 0"/><line x1="12" y1="9" x2="12" y2="2"/></svg></button>
             <button onClick={() => { setSubtaskCtxCal(!subtaskCtxCal); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${subtaskCtxCal ? accent : cs.border}`, background: subtaskCtxCal ? accent + "22" : "transparent", color: subtaskCtxCal ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "التقويم" : "Calendar"}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></button>
          </div>

          {divider()}
          {sectionLabel(isAr ? "الأولوية" : "Priority")}
          <div style={{ display: "flex", gap: 4, padding: "4px 8px" }}>
            {priorities.map(p => (
              <button key={p} onClick={() => { patchSubtaskInSession(cid, si, subId, { priority: p }); close(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${subtask?.priority === p ? priColors[p] : cs.border}`, background: subtask?.priority === p ? priColors[p] + "18" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={priLabels[p]}>
                 <svg width="14" height="14" viewBox="0 0 24 24" fill={subtask?.priority === p ? priColors[p] : "none"} stroke={priColors[p]} strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
              </button>
            ))}
          </div>

          {divider()}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { patchSubtaskInSession(cid, si, subId, { done: !subtask?.done }); close(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={subtask?.done ? cs.muted : (course?.color || accent)} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            <span style={{ color: subtask?.done ? cs.muted : (course?.color || accent), fontWeight: 600 }}>
              {subtask?.done ? (isAr ? "إلغاء الإنجاز" : "Mark as Pending") : (isAr ? "إنجاز المهمة" : "Mark as Done")}
            </span>
          </button>

          {divider()}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { addSubtaskToSession(cid, si, isAr ? "مهمة فرعية جديدة" : "New Subtask", subId); close(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>{isAr ? "إضافة فرعية" : "Add Subtask"}</span>
          </button>
          
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { 
             if (!subtaskCtxMenu._renaming) { setSubtaskCtxMenu(prev => ({ ...prev, _renaming: true, _renameVal: subtask?.title || "" })); } 
          }} style={itemStyle}>
             <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
             <span>{isAr ? "تعديل الاسم" : "Rename"}</span>
          </button>
          {subtaskCtxMenu._renaming && (
            <div style={{ padding: "6px 12px", display: "flex", gap: 6 }}>
              <input autoFocus value={subtaskCtxMenu._renameVal || ""} onChange={e => setSubtaskCtxMenu(prev => ({ ...prev, _renameVal: e.target.value }))} onKeyDown={e => { if (e.key === "Enter") { const v = (subtaskCtxMenu._renameVal || "").trim(); if (v) patchSubtaskInSession(cid, si, subId, { title: v }); close(); } if (e.key === "Escape") close(); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 7, padding: "6px 8px", color: cs.text, fontSize: 13, outline: "none" }} />
              <button onClick={() => { const v = (subtaskCtxMenu._renameVal || "").trim(); if (v) patchSubtaskInSession(cid, si, subId, { title: v }); close(); }} style={{ padding: "6px 12px", borderRadius: 7, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>{isAr ? "حفظ" : "OK"}</button>
            </div>
          )}

          {divider()}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { if (onMoveTask) onMoveTask(cid, si, subId, "move"); close(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><path d="M12 11v6"/><path d="m15 14-3-3-3 3"/></svg>
            <span>{isAr ? "نقل لسكشن آخر..." : "Move to Section..."}</span>
          </button>
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { if (onMoveTask) onMoveTask(cid, si, subId, "copy"); close(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
            <span>{isAr ? "نسخ لسكشن آخر..." : "Copy to Section..."}</span>
          </button>
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { if (onConvertToStandalone) onConvertToStandalone(cid, si, subId); close(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
            <span>{isAr ? "تحويل لمهمة مستقلة" : "Convert to Task"}</span>
          </button>

          {divider()}
          {subtaskCtxConfirm === "delete" ? (
             <div style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
               <span style={{ fontSize: 12, color: "#ef4444", fontWeight: 600 }}>{isAr ? "هل أنت متأكد؟" : "Are you sure?"}</span>
               <div style={{ display: "flex", gap: 6 }}>
                 <button onClick={() => { removeSubtaskFromSession(cid, si, subId); close(); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: "#ef4444", color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 600 }}>{isAr ? "نعم" : "Yes"}</button>
                 <button onClick={() => setTaskCtxConfirm(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", fontSize: 13 }}>{isAr ? "لا" : "No"}</button>
               </div>
             </div>
          ) : (
            <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => setTaskCtxConfirm("delete")} style={{ ...itemStyle, color: "#ef4444" }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 0V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>
              <span>{isAr ? "حذف" : "Delete"}</span>
            </button>
          )}
        </div>

        {subtaskCtxCal && (
          <div style={{
            width: 240, background: cs.card, border: `1px solid ${cs.border}`, 
            borderLeft: "none", borderRadius: "0 12px 12px 0",
            boxShadow: "0 10px 25px -5px rgba(0,0,0,0.4)", padding: 10,
            display: "flex", flexDirection: "column"
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
               <div style={{ fontSize: 13, fontWeight: 700, color: cs.text }}>{subtaskCtxCalMonth?.toLocaleDateString(isAr? "ar":"en", {month:'long', year:'numeric'})}</div>
               <div style={{ display: "flex", gap: 4 }}>
                  <button aria-label="Previous month" title="Previous month" onClick={() => setSubtaskCtxCalMonth(new Date(subtaskCtxCalMonth.getFullYear(), subtaskCtxCalMonth.getMonth() - 1, 1))} style={{ border: "none", background: "transparent", color: cs.muted, cursor: "pointer" }}><Glyph name="chevL" size={14} /></button>
                  <button aria-label="Next month" title="Next month" onClick={() => setSubtaskCtxCalMonth(new Date(subtaskCtxCalMonth.getFullYear(), subtaskCtxCalMonth.getMonth() + 1, 1))} style={{ border: "none", background: "transparent", color: cs.muted, cursor: "pointer" }}><Glyph name="chevR" size={14} /></button>
               </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
               {buildCal().map((week, wi) => (
                 <div key={wi} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 1 }}>
                   {week.map((cell, di) => (
                     <button key={di} onClick={() => { if (cell.dateKey) { patchSubtaskInSession(cid, si, subId, { dueDate: cell.dateKey }); close(); } }}
                       style={{ 
                         width: 30, height: 30, fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center",
                         background: cell.isSel ? accent : cell.isToday ? accent + "22" : "transparent",
                         color: cell.isSel ? "#fff" : cell.isToday ? accent : cell.isCurrentMonth ? cs.text : cs.muted + "44",
                         borderRadius: 6, border: "none", cursor: cell.isCurrentMonth ? "pointer" : "default"
                       }}>
                       {cell.displayDay}
                     </button>
                   ))}
                 </div>
               ))}
            </div>
            <div style={{ height: 1, background: cs.border, margin: "8px 0" }} />
            <button onClick={() => { patchSubtaskInSession(cid, si, subId, { dueDate: "" }); close(); }} style={{ width: "100%", padding: "6px", borderRadius: 6, border: "none", background: cs.surface, color: cs.muted, fontSize: 12, cursor: "pointer" }}>{isAr ? "إزالة التاريخ" : "Clear Date"}</button>
          </div>
        )}
      </div>
    </>
  );
}

