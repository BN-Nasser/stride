import React from "react";
import { TrashIcon } from "./icons/Icons";
import { toDateKey } from "../utils/helpers";

export function CourseContextMenu({
  courseCtxMenu,
  setCourseCtxMenu,
  courseDefs,
  setCourseDefs,
  progress,
  setProgress,
  setSubProg,
  cs,
  accent,
  isMobile,
  lang,
  courseCtxMode,
  setCourseCtxMode,
  courseCtxInput,
  setCourseCtxInput,
  courseCtxCal,
  setCourseCtxCal,
  courseCtxCalMode,
  setCourseCtxCalMode,
  courseCtxCalMonth,
  setCourseCtxCalMonth,
  setSidebarSelection,
  setSidebarCourseExpSession,
  startCourseRename,
  deleteCourse,
  onMoveCourse,
  onExportCourseAsTasks
}) {
  if (!courseCtxMenu) return null;
  const course = (courseDefs || []).find(c => c.id === courseCtxMenu.cid);
  if (!course) return null;

  const isAr = lang === "ar";
  const totalW = courseCtxCal ? 500 : 260;
  const isBottomHalf = courseCtxMenu.y > window.innerHeight / 2;
  const left = Math.min(courseCtxMenu.x, window.innerWidth - totalW - 12);
  const posStyle = {
    position: "fixed", left, 
    ...(isBottomHalf ? { bottom: window.innerHeight - courseCtxMenu.y } : { top: courseCtxMenu.y }),
    zIndex: 210, display: "flex", pointerEvents: "auto", maxHeight: "90vh"
  };
  const itemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "background 0.12s" };
  const dangerStyle = { ...itemStyle, color: "#ef4444" };
  const done = progress[course.id] || 0;
  const total = course.sessions.length;
  const pct = total ? Math.round(done / total * 100) : 0;
  const closeCM = () => { setCourseCtxMenu(null); setCourseCtxMode(null); setCourseCtxInput(""); setCourseCtxCal(false); setCourseCtxCalMode(null); };
  const divider = () => (<div style={{ height: 1, background: cs.border + "44", margin: "4px 10px" }} />);
  const hoverIn = e => { e.currentTarget.style.background = cs.surface; };
  const hoverOut = e => { e.currentTarget.style.background = "transparent"; };
  const addSessionToCourse = (cid, name) => setCourseDefs(p => p.map(c => c.id === cid ? { ...c, sessions: [...(c.sessions || []), { name, subs: [] }] } : c));

  return (
    <div onClick={e => e.stopPropagation()} style={posStyle}>
      <div style={{ width: 260, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: courseCtxCal ? "14px 0 0 14px" : "14px", padding: "6px 0", boxShadow: courseCtxCal ? "none" : "0 12px 40px #000a", overflowY: "auto" }}>
        <div style={{ padding: "8px 14px 8px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, fontWeight: 500 }}>{isAr ? "التقدم" : "Progress"}</span>
            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: pct === 100 ? "#10b981" : accent, fontWeight: 700 }}>{done}/{total} ({pct}%)</span>
          </div>
          <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#10b981" : course.color || accent, borderRadius: 99, transition: "width .3s" }} />
          </div>
        </div>
        {divider()}

        {courseCtxMode === "addSection" ? (
          <div style={{ padding: "6px 10px", display: "flex", gap: 6 }}>
            <input autoFocus value={courseCtxInput} onChange={e => setCourseCtxInput(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && courseCtxInput.trim()) { addSessionToCourse(course.id, courseCtxInput.trim()); closeCM(); } if (e.key === "Escape") setCourseCtxMode(null); }} placeholder={isAr ? "اسم السكشن..." : "Section name..."} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}`, borderRadius: 8, padding: isMobile ? "12px 14px" : "8px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
            <button onClick={() => { if (courseCtxInput.trim()) { addSessionToCourse(course.id, courseCtxInput.trim()); closeCM(); } }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "0 14px", cursor: "pointer", fontWeight: 700, fontSize: 16 }}>+</button>
          </div>
        ) : (
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseCtxMode("addSection"); setCourseCtxInput(""); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg><span>{isAr ? "إضافة سكشن" : "Add Section"}</span></button>
        )}

        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseCtxCal(c => !c); if (!courseCtxCal && course.startDate) { const d = new Date(course.startDate + "T00:00:00"); if (!isNaN(d)) setCourseCtxCalMonth(d); } }} style={{ ...itemStyle, justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg><span>{isAr ? "تاريخ البدء" : "Start Date"}</span></span>
          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: course.startDate ? accent : cs.muted, fontWeight: course.startDate ? 600 : 400 }}>{course.startDate || "—"}</span>
        </button>
        {divider()}

        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setSidebarSelection({ type: "course", courseId: course.id }); setSidebarCourseExpSession(null); closeCM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg><span>{isAr ? "فتح" : "Open"}</span></button>
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { startCourseRename(course.id, course.name); closeCM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg><span>{isAr ? "إعادة تسمية" : "Rename"}</span></button>
        {divider()}
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { if (onMoveCourse) onMoveCourse(course.id, "move"); closeCM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><path d="M12 11v6"/><path d="m15 14-3-3-3 3"/></svg><span>{isAr ? "نقل إلى فولدر..." : "Move to Folder..."}</span></button>
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { if (onMoveCourse) onMoveCourse(course.id, "copy"); closeCM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>{isAr ? "نسخ إلى فولدر..." : "Copy to Folder..."}</span></button>
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { if (onExportCourseAsTasks) onExportCourseAsTasks(course.id); closeCM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><span>{isAr ? "تصدير كمهام مستقلة" : "Export as Tasks"}</span></button>
        {divider()}
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, locked: !c.locked } : c)); closeCM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{course.locked ? <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" /></> : <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>}</svg><span>{course.locked ? (isAr ? "فتح القفل" : "Unlock") : (isAr ? "قفل" : "Lock")}</span></button>

        {courseCtxMode === "confirmReset" ? (
          <div style={{ padding: "6px 10px" }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#f59e0b", marginBottom: 6, fontWeight: 600, textAlign: "center" }}>{isAr ? "هل تريد إعادة تعيين التقدم؟" : "Reset all progress?"}</div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => { setProgress(p => ({ ...p, [course.id]: 0 })); setSubProg(p => { const n = { ...p }; Object.keys(n).forEach(k => { if (k.startsWith(`${course.id}_`)) n[k] = 0; }); return n; }); setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, done: false, completedOn: null, completedAt: null } : c)); closeCM(); }} style={{ flex: 1, background: "#f59e0b22", border: "1px solid #f59e0b", borderRadius: 8, color: "#f59e0b", padding: "7px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "نعم" : "Yes"}</button>
              <button onClick={() => setCourseCtxMode(null)} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "7px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "لا" : "No"}</button>
            </div>
          </div>
        ) : (
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => setCourseCtxMode("confirmReset")} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg><span>{isAr ? "إعادة التقدم" : "Reset Progress"}</span></button>
        )}
        {divider()}

        {courseCtxMode === "confirmDelete" ? (
          <div style={{ padding: "6px 10px" }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#ef4444", marginBottom: 6, fontWeight: 600, textAlign: "center" }}>{isAr ? "هل تريد حذف هذا الكورس؟" : "Delete this course?"}</div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => { deleteCourse(course.id); closeCM(); }} style={{ flex: 1, background: "#7f1d1d44", border: "1px solid #ef4444", borderRadius: 8, color: "#ef4444", padding: "7px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "حذف" : "Delete"}</button>
              <button onClick={() => setCourseCtxMode(null)} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "7px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "إلغاء" : "Cancel"}</button>
            </div>
          </div>
        ) : (
          <button onMouseEnter={e => { e.currentTarget.style.background = "#ef444418"; }} onMouseLeave={hoverOut} onClick={() => setCourseCtxMode("confirmDelete")} style={dangerStyle}><TrashIcon size={16} color="#ef4444" /><span>{isAr ? "حذف" : "Delete"}</span></button>
        )}
      </div>
    </div>
  );
}
