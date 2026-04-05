import React from "react";
import { TrashIcon } from "./icons/Icons";
import { flattenSubtasks } from "../utils/subtasks";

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
  onMoveSession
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
  const sD = (progress[course.id] || 0) > si;
  const isCurS = (progress[course.id] || 0) === si;
  const sk = `${course.id}_${si}`;
  const sd = subProg[sk] || 0;
  const leaves = flattenSubtasks(sess.subs);
  
  return (
    <div onClick={e => e.stopPropagation()} style={posStyle}>
      <div style={{ padding: "6px 14px 4px" }}>
        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: cs.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sess.name}</div>
        <div style={{ fontSize: 11, color: cs.muted, marginTop: 2 }}>{sD ? (isAr ? "مكتمل" : "Completed") : isCurS ? (isAr ? "الحالي" : "Current") : (isAr ? "في الانتظار" : "Pending")} · {sd}/{leaves.length} {isAr ? "مهام فرعية" : "subtasks"}</div>
      </div>
      {divider2()}
      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { startSessionRename(course.id, si, sess.name); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg><span>{isAr ? "إعادة تسمية" : "Rename"}</span></button>
      {!sD && isCurS && <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { doSess ? doSess(course.id) : markSessionDone(course.id, si); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={course.color || accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg><span style={{ color: course.color || accent, fontWeight: 600 }}>{isAr ? "إنهاء القسم" : "Complete Section"}</span></button>}
      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { addSubtaskToSession(course.id, si, "New Task"); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg><span>{isAr ? "إضافة مهمة" : "Add Task"}</span></button>
      <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => { if (c.id !== course.id) return c; const dup = { ...sess, name: sess.name + " (copy)", subs: JSON.parse(JSON.stringify(sess.subs || [])) }; const sessions = [...c.sessions]; sessions.splice(si + 1, 0, dup); return { ...c, sessions }; })); closeSM(); }} style={itemStyle}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg><span>{isAr ? "تكرار" : "Duplicate"}</span></button>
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
