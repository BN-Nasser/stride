import React from "react";
import { TrashIcon } from "./icons/Icons";
import { flattenSubtasks } from "../utils/subtasks";
import { toDateKey } from "../utils/helpers";

export function SessionContextMenu({
  sessionCtxMenu,
  setSessionCtxMenu,
  courseDefs,
  setCourseDefs,
  progress,
  subProg,
  cs,
  accent,
  isMobile,
  lang,
  sessionCtxMode,
  setSessionCtxMode,
  startSessionRename,
  removeSessionFromCourse,
  doSess,
  addSubtaskToSession,
  markSessionDone,
  onMoveSession,
  pomodoroCore,
  setTab
}) {
  if (!sessionCtxMenu) return null;
  const course = (courseDefs || []).find(c => c.id === sessionCtxMenu.cid);
  if (!course) return null;
  let si = sessionCtxMenu.si;
  const sess = course.sessions[si];
  if (!sess) return null;
  const isAr = lang === "ar";
  const menuW = 220;
  const isBottomHalf = sessionCtxMenu.y > window.innerHeight / 2;
  const left = Math.min(sessionCtxMenu.x, window.innerWidth - menuW - 12);
  const posStyle = {
    position: "fixed",
    left,
    ...(isBottomHalf ? { bottom: window.innerHeight - sessionCtxMenu.y } : { top: sessionCtxMenu.y }),
    width: menuW,
    background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "6px 0", boxShadow: "0 12px 40px #000a", zIndex: 210, maxHeight: "80vh", overflowY: "auto"
  };
  const itemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "background 0.12s" };
  const dangerStyle = { ...itemStyle, color: "#ef4444" };
  const closeSM = () => { setSessionCtxMenu(null); setSessionCtxMode(null); };
  const hoverIn = e => { e.currentTarget.style.background = cs.surface; };
  const hoverOut = e => { e.currentTarget.style.background = "transparent"; };
  const divider2 = () => (<div style={{ height: 1, background: cs.border + "44", margin: "4px 10px" }} />);
  const sectionLabel = (txt) => (<div style={{ padding: "6px 14px 2px", fontSize: 11, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{txt}</div>);
  const sD = (progress[course.id] || 0) > si;
  const isCurS = (progress[course.id] || 0) === si;
  const sk = `${course.id}_${si}`;
  const sd = subProg[sk] || 0;
  const leaves = flattenSubtasks(sess.subtasks || sess.subs);

  const patchSession = (patch) => {
    setCourseDefs(p => (p || []).map(c => {
      if (c.id !== course.id) return c;
      const ss = [...c.sessions];
      ss[si] = { ...ss[si], ...patch };
      return { ...c, sessions: ss };
    }));
  };

  const todayKey = toDateKey();
  const tmrwKey = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })();
  const plus7Key = (() => { const d = new Date(); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10); })();

  const priorities = ["high", "medium", "low", "none"];
  const priColors = { high: "#ef4444", medium: "#f59e0b", low: "#3b82f6", none: cs.muted };

  return (
    <div onClick={e => e.stopPropagation()} style={posStyle}>
      <div style={{ padding: "6px 14px 4px" }}>
        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: cs.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sess.name}</div>
        <div style={{ fontSize: 11, color: cs.muted, marginTop: 2 }}>{sD ? (isAr ? "مكتمل" : "Completed") : isCurS ? (isAr ? "الحالي" : "Current") : (isAr ? "في الانتظار" : "Pending")} · {sd}/{leaves.length} {isAr ? "مهام فرعية" : "subtasks"}</div>
      </div>
      {divider2()}

      {sectionLabel(isAr ? "التاريخ" : "Date")}
      <div style={{ display: "flex", gap: 4, padding: "4px 8px" }}>
        <button onClick={() => { patchSession({ dueDate: todayKey }); closeSM(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${sess.dueDate === todayKey ? accent : cs.border}`, background: sess.dueDate === todayKey ? accent + "22" : "transparent", color: sess.dueDate === todayKey ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "اليوم" : "Today"}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>
        </button>
        <button onClick={() => { patchSession({ dueDate: tmrwKey }); closeSM(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${sess.dueDate === tmrwKey ? accent : cs.border}`, background: sess.dueDate === tmrwKey ? accent + "22" : "transparent", color: sess.dueDate === tmrwKey ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "غداً" : "Tomorrow"}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 18a5 5 0 0 0-10 0"/><line x1="12" y1="9" x2="12" y2="2"/></svg>
        </button>
        <button onClick={() => { patchSession({ dueDate: plus7Key }); closeSM(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${sess.dueDate === plus7Key ? accent : cs.border}`, background: sess.dueDate === plus7Key ? accent + "22" : "transparent", color: sess.dueDate === plus7Key ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="+7">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><text x="12" y="16" textAnchor="middle" fill="currentColor" stroke="none" fontSize="8" fontWeight="bold">+7</text></svg>
        </button>
        <button onClick={() => { patchSession({ dueDate: "" }); closeSM(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "إزالة" : "Clear"}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      {sess.dueDate && <div style={{ fontSize: 10, color: accent, fontWeight: 600, padding: "2px 12px", textAlign: "center" }}>{sess.dueDate}</div>}

      {divider2()}
      {sectionLabel(isAr ? "الأولوية" : "Priority")}
      <div style={{ display: "flex", gap: 4, padding: "4px 8px" }}>
        {priorities.map(p => (
          <button key={p} onClick={() => { patchSession({ priority: p }); closeSM(); }} style={{ flex: 1, height: 32, borderRadius: 6, border: `1px solid ${(sess.priority || "none") === p ? priColors[p] : cs.border}`, background: (sess.priority || "none") === p ? priColors[p] + "18" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={p}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill={(sess.priority || "none") === p ? priColors[p] : "none"} stroke={priColors[p]} strokeWidth="2"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
          </button>
        ))}
      </div>

      {divider2()}
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { 
          if(pomodoroCore) {
            pomodoroCore.setViewMode("pomo");
            pomodoroCore.setSelectedItem({ type: "session", id: course.id + "_" + si, label: course.name + " > " + sess.name, icon: "layers" });
          }
          if(setTab) setTab("pomodoro"); setSessionCtxMenu(null); 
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
            pomodoroCore.setSelectedItem({ type: "session", id: course.id + "_" + si, label: course.name + " > " + sess.name, icon: "layers" });
          }
          if(setTab) setTab("pomodoro"); setSessionCtxMenu(null); 
        }} style={{ ...itemStyle, justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <span>{isAr ? "بدء ستوب واتش" : "Start Stopwatch"}</span>
          </span>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>

      {divider2()}
      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { startSessionRename(course.id, si, sess.name); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg><span>{isAr ? "إعادة تسمية" : "Rename"}</span></button>
      
      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { markSessionDone?.(course.id, si, !sD); closeSM(); }} style={itemStyle}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={sD ? cs.muted : (course.color || accent)} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
        <span style={{ color: sD ? cs.muted : (course.color || accent), fontWeight: 600 }}>
          {sD ? (isAr ? "إلغاء الإنجاز" : "Mark as Pending") : (isAr ? "إنهاء القسم" : "Complete Section")}
        </span>
      </button>

      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { addSubtaskToSession(course.id, si, "New Task"); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg><span>{isAr ? "إضافة مهمة" : "Add Task"}</span></button>
      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => { if (c.id !== course.id) return c; const dup = { ...sess, name: sess.name + " (copy)", subtasks: JSON.parse(JSON.stringify(sess.subtasks || sess.subs || [])) }; const sessions = [...c.sessions]; sessions.splice(si + 1, 0, dup); return { ...c, sessions }; })); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg><span>{isAr ? "تكرار" : "Duplicate"}</span></button>
      {divider2()}
      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { if (onMoveSession) onMoveSession(course.id, si, "move"); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><path d="M12 11v6"/><path d="m15 14-3-3-3 3"/></svg><span>{isAr ? "نقل لكورس آخر..." : "Move to Course..."}</span></button>
      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { if (onMoveSession) onMoveSession(course.id, si, "copy"); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg><span>{isAr ? "نسخ لكورس آخر..." : "Copy to Course..."}</span></button>
      {divider2()}
      {si > 0 && <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => { if (c.id !== course.id) return c; const sessions = [...c.sessions];[sessions[si - 1], sessions[si]] = [sessions[si], sessions[si - 1]]; return { ...c, sessions }; })); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15" /></svg><span>{isAr ? "نقل لأعلى" : "Move Up"}</span></button>}
      {si < course.sessions.length - 1 && <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => { if (c.id !== course.id) return c; const sessions = [...c.sessions];[sessions[si], sessions[si + 1]] = [sessions[si + 1], sessions[si]]; return { ...c, sessions }; })); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg><span>{isAr ? "نقل لأسفل" : "Move Down"}</span></button>}
      {divider2()}
      {sessionCtxMode === "confirmDelete" ? (<div style={{ padding: "6px 10px" }}><div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#ef4444", marginBottom: 6, fontWeight: 600, textAlign: "center" }}>{isAr ? "حذف هذا القسم؟" : "Delete this section?"}</div><div style={{ display: "flex", gap: 6 }}><button onClick={() => { removeSessionFromCourse(course.id, si); closeSM(); }} style={{ flex: 1, background: "#7f1d1d44", border: "1px solid #ef4444", borderRadius: 8, color: "#ef4444", padding: "7px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "حذف" : "Delete"}</button><button onClick={() => setSessionCtxMode(null)} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "7px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "إلغاء" : "Cancel"}</button></div></div>) : (<button onMouseEnter={e => { e.currentTarget.style.background = "#ef444418"; }} onMouseLeave={hoverOut} onClick={() => setSessionCtxMode("confirmDelete")} style={dangerStyle}><TrashIcon size={16} color="#ef4444" /><span>{isAr ? "حذف" : "Delete"}</span></button>)}
    </div>
  );
}
