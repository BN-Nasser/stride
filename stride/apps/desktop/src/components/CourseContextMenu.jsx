import React from "react";
import { TrashIcon } from "./icons/Icons";
import { toDateKey } from "../utils/helpers";
import { Glyph } from "./common/Glyph";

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
  onExportCourseAsTasks,
  pomodoroCore,
  setTab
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
  const sectionLabel = (txt) => (<div style={{ padding: "6px 14px 2px", fontSize: 11, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{txt}</div>);
  const hoverIn = e => { e.currentTarget.style.background = cs.surface; };
  const hoverOut = e => { e.currentTarget.style.background = "transparent"; };
  const addSessionToCourse = (cid, name) => setCourseDefs(p => p.map(c => c.id === cid ? { ...c, sessions: [...(c.sessions || []), { name, subs: [] }] } : c));

  const patchCourse = (patch) => setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, ...patch } : c));
  
  const todayKey = toDateKey();
  const tmrwKey = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })();
  const plus7Key = (() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10); })();

  const priorities = ["high", "medium", "low", "none"];
  const priColors = { high: "#ef4444", medium: "#f59e0b", low: "#3b82f6", none: cs.muted };
  const priLabels = { high: isAr ? "عالية" : "High", medium: isAr ? "متوسطة" : "Med", low: isAr ? "منخفضة" : "Low", none: isAr ? "بدون" : "None" };

  const buildCal = () => {
    if (!courseCtxCalMonth) return [];
    const yr = courseCtxCalMonth.getFullYear(), mo = courseCtxCalMonth.getMonth();
    const firstDay = new Date(yr, mo, 1).getDay();
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
    const daysInPrevMonth = new Date(yr, mo, 0).getDate();
    const selKey = courseCtxCalMode === "start" ? (course.startDate || "") : (course.dueDate || "");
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

  const dateBtn = (label, icon, dateKey, field) => {
    const isSel = (field === "dueDate" ? course.dueDate : course.startDate) === dateKey;
    return (
      <button onClick={() => { patchCourse({ [field]: dateKey }); closeCM(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${isSel ? accent : cs.border}`, background: isSel ? accent + "22" : "transparent", color: isSel ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={label}>
        {icon}
      </button>
    );
  };

  const sunIcon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>;
  const tmrwIcon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 18a5 5 0 0 0-10 0"/><line x1="12" y1="9" x2="12" y2="2"/></svg>;
  const plus7Icon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><text x="12" y="16" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontWeight="bold">+7</text></svg>;
  const calIcon = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>;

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

        {divider()}
        {sectionLabel(isAr ? "التاريخ" : "Date")}
        <div style={{ display: "flex", gap: 4, padding: "4px 8px" }}>
          {dateBtn(isAr ? "اليوم" : "Today", sunIcon, todayKey, "dueDate")}
          {dateBtn(isAr ? "غداً" : "Tomorrow", tmrwIcon, tmrwKey, "dueDate")}
          {dateBtn("+7", plus7Icon, plus7Key, "dueDate")}
          <button onClick={() => { setCourseCtxCal(c => !c); setCourseCtxCalMode("due"); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${courseCtxCal ? accent : cs.border}`, background: courseCtxCal ? accent + "22" : "transparent", color: courseCtxCal ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "التقويم" : "Calendar"}>{calIcon}</button>
        </div>

        {divider()}
        {sectionLabel(isAr ? "الأولوية" : "Priority")}
        <div style={{ display: "flex", gap: 4, padding: "4px 8px" }}>
          {priorities.map(p => (
            <button key={p} onClick={() => { patchCourse({ priority: p }); closeCM(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${(course.priority || "none") === p ? priColors[p] : cs.border}`, background: (course.priority || "none") === p ? priColors[p] + "18" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={priLabels[p]}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill={(course.priority || "none") === p ? priColors[p] : "none"} stroke={priColors[p]} strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
            </button>
          ))}
        </div>

        {divider()}
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { 
          if(pomodoroCore) {
            pomodoroCore.setViewMode("pomo");
            pomodoroCore.setSelectedItem({ type: "course", id: course.id, label: course.name, icon: "book-open" });
          }
          if(setTab) setTab("pomodoro"); setCourseCtxMenu(null); 
        }} style={{ ...itemStyle, justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>{isAr ? "بدء بومودورو" : "Start Pomodoro"}</span>
          </span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { 
          if(pomodoroCore) {
            pomodoroCore.setViewMode("stopwatch");
            pomodoroCore.setSelectedItem({ type: "course", id: course.id, label: course.name, icon: "book-open" });
          }
          if(setTab) setTab("pomodoro"); setCourseCtxMenu(null); 
        }} style={{ ...itemStyle, justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>{isAr ? "بدء ستوب واتش" : "Start Stopwatch"}</span>
          </span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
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

      {courseCtxCal && (
        <div style={{
          width: 240, background: cs.card, border: `1px solid ${cs.border}`, 
          borderLeft: "none", borderRadius: "0 12px 12px 0",
          boxShadow: "0 10px 25px -5px rgba(0,0,0,0.4)", padding: 10,
          display: "flex", flexDirection: "column"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: cs.text }}>{courseCtxCalMonth?.toLocaleDateString(isAr ? "ar" : "en", { month: 'long', year: 'numeric' })}</div>
            <div style={{ display: "flex", gap: 4 }}>
              <button aria-label="Previous month" title="Previous month" onClick={() => setCourseCtxCalMonth(new Date(courseCtxCalMonth.getFullYear(), courseCtxCalMonth.getMonth() - 1, 1))} style={{ border: "none", background: "transparent", color: cs.muted, cursor: "pointer" }}><Glyph name="chevL" size={14} /></button>
              <button aria-label="Next month" title="Next month" onClick={() => setCourseCtxCalMonth(new Date(courseCtxCalMonth.getFullYear(), courseCtxCalMonth.getMonth() + 1, 1))} style={{ border: "none", background: "transparent", color: cs.muted, cursor: "pointer" }}><Glyph name="chevR" size={14} /></button>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
            {buildCal().map((week, wi) => (
              <div key={wi} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 1 }}>
                {week.map((cell, di) => (
                  <button key={di} onClick={() => { if (cell.dateKey) { patchCourse({ [courseCtxCalMode === "start" ? "startDate" : "dueDate"]: cell.dateKey }); closeCM(); } }}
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
          <button onClick={() => { patchCourse({ [courseCtxCalMode === "start" ? "startDate" : "dueDate"]: "" }); closeCM(); }} style={{ width: "100%", padding: "6px", borderRadius: 6, border: "none", background: cs.surface, color: cs.muted, fontSize: 12, cursor: "pointer" }}>{isAr ? "إزالة التاريخ" : "Clear Date"}</button>
        </div>
      )}
    </div>
  );
}

