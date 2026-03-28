import React from "react";
import { TrashIcon } from "./icons/Icons";

export function CourseCard({
  course, progress, subProg, expC, setExpC, expS, setExpS,
  cs, accent, isMobile, settings, t,
  getCourseIcon, editingCourseId, editingCourseName,
  setEditingCourseName, commitCourseRename, cancelCourseRename,
  startCourseRename, deleteCourse, setCourseDefs,
  isDoneS, isDoneSub, doSub, flattenSubtasks,
  editingSessionRef, editingSessionName, setEditingSessionName,
  commitSessionRename, cancelSessionRename,
  editingSubtaskRef, editingSubtaskName, setEditingSubtaskName,
  commitSubtaskRename, cancelSubtaskRename, startSubtaskRename,
  openCourseCtxMenu, openSessionCtxMenu,
  setSidebarSelection, setSidebarCourseExpSession,
  dragCourseId, setDragCourseId, reorderCourses
}) {
  const done = progress[course.id] || 0, pct = Math.round(done / course.sessions.length * 100);
  const isExp = expC === course.id;
  return (
    <div 
      key={course.id} 
      onPointerDown={(e) => {
        // Prevent drag if clicking inside buttons or inputs
        if(e.target.tagName.toLowerCase() === 'button' || e.target.tagName.toLowerCase() === 'input') return;
        setDragCourseId?.(course.id);
      }}
      onPointerUp={() => setDragCourseId?.(null)}
      onPointerCancel={() => setDragCourseId?.(null)}
      onPointerEnter={() => { if (dragCourseId && dragCourseId !== course.id) reorderCourses?.(dragCourseId, course.id); }}
      style={{ background: course.locked ? cs.surface : cs.card, border: `1px solid ${dragCourseId === course.id ? accent : cs.border}`, borderRadius: 14, marginBottom: 9, overflow: "hidden", opacity: course.locked ? 0.55 : (dragCourseId === course.id ? 0.7 : 1) }}
    >
      <div onClick={() => { setSidebarSelection({ type: "course", courseId: course.id }); setSidebarCourseExpSession(null); }} style={{ padding: isMobile ? "var(--mob-p)" : "14px 16px", display: "flex", alignItems: "center", gap: 11, cursor: "pointer" }}>
        {course.sessions.length > 0 && <button onClick={e => { e.stopPropagation(); setExpC(isExp ? null : course.id); }} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: isExp ? accent + "18" : "transparent", color: isExp ? accent : cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.15s", padding: 0 }} title={isExp ? (settings.lang === "ar" ? "إخفاء" : "Collapse") : (settings.lang === "ar" ? "عرض" : "Expand")}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{isExp ? <polyline points="6 15 12 9 18 15" /> : <polyline points="9 6 15 12 9 18" />}</svg>
        </button>}
        <span style={{ fontSize: 22 }}>{getCourseIcon(course.iconKey)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          {editingCourseId === course.id ? (
            <input
              value={editingCourseName}
              onChange={e => setEditingCourseName(e.target.value)}
              onClick={e => e.stopPropagation()}
              onKeyDown={e => { if (e.key === "Enter") commitCourseRename(); if (e.key === "Escape") cancelCourseRename(); }}
              style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}`, borderRadius: 8, padding: "6px 8px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", marginBottom: 5 }}
            />
          ) : (
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 5 }}>{course.name}{course.locked && ` 🔒`}</div>
          )}
          <div style={{ height: 4, background: cs.border, borderRadius: 99, overflow: "hidden" }}>
            <div style={{ height: "100%", width: `${pct}%`, background: course.locked ? cs.muted : course.color, borderRadius: 99, transition: "width 0.5s", boxShadow: pct > 0 ? `0 0 6px ${course.color}55` : "none" }} />
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 17, fontWeight: 700, color: course.locked ? cs.muted : course.color }}>{pct}%</div>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{done}/{course.sessions.length}</div>
        </div>
        {course.sessions.length > 0 && <button onClick={e => openCourseCtxMenu(e, course.id)} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "4px 8px", fontSize: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }} title="More">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
        </button>}
        {!course.sessions.length && <>
          <button onClick={e => { e.stopPropagation(); setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, locked: !c.locked } : c)); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }} title={course.locked ? "Unlock" : "Lock"}>{course.locked ? "🔓" : "🔒"}</button>                  {editingCourseId === course.id ? (
            <>
              <button onClick={e => { e.stopPropagation(); commitCourseRename(); }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }} title="Save">Save</button>
              <button onClick={e => { e.stopPropagation(); cancelCourseRename(); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }} title="Cancel">Cancel</button>
            </>
          ) : (
            <button onClick={e => { e.stopPropagation(); startCourseRename(course.id, course.name); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }} title="Edit">✏️</button>
          )}
          <button onClick={e => { e.stopPropagation(); deleteCourse(course.id); }} style={{ background: "#7f1d1d22", border: "1px solid #7f1d1d", borderRadius: 8, color: "#ef4444", padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Delete"><TrashIcon size={12} color="#ef4444" /></button>
        </>}
      </div>
      {isExp && !course.locked && (
        <div style={{ borderTop: `1px solid ${cs.border}` }}>
          {course.sessions.map((sess, si) => {
            const sD = isDoneS(course.id, si), isCurS = (progress[course.id] || 0) === si;
            const sk = `${course.id}_${si}`, sd = subProg[sk] || 0, isExpS = expS === `${course.id}_${si}`;
            const leaves = flattenSubtasks(sess.subs);
            const isEditingSession = editingSessionRef?.cid === course.id && editingSessionRef?.sessionIndex === si;
            return (
              <div key={si} style={{ borderBottom: `1px solid ${cs.bg}` }}>
                <div onClick={() => setExpS(isExpS ? null : `${course.id}_${si}`)} style={{ display: "flex", alignItems: "center", gap: 9, padding: "10px 15px", cursor: "pointer", background: isCurS ? `${course.color}09` : "transparent" }}>
                  <div style={{ width: 21, height: 21, borderRadius: "50%", flexShrink: 0, fontSize: 9, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", background: sD ? course.color : isCurS ? `${course.color}33` : cs.border, color: sD ? "#fff" : isCurS ? course.color : cs.muted }}>{sD ? "✓" : si + 1}</div>
                  <div style={{ flex: 1 }}>
                    {isEditingSession ? (
                      <input
                        value={editingSessionName}
                        onChange={e => setEditingSessionName(e.target.value)}
                        onClick={e => e.stopPropagation()}
                        onKeyDown={e => { if (e.key === "Enter") commitSessionRename(); if (e.key === "Escape") cancelSessionRename(); }}
                        style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}`, borderRadius: 7, padding: "4px 7px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }}
                      />
                    ) : (
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: sD ? cs.muted : isCurS ? cs.text : cs.muted, textDecoration: sD ? "line-through" : "none" }}>{sess.name}</div>
                    )}
                    {!sD && sd > 0 && <div style={{ height: 2, background: cs.border, borderRadius: 99, marginTop: 3, overflow: "hidden", width: "50%" }}><div style={{ height: "100%", width: `${Math.round(sd / Math.max(leaves.length, 1) * 100)}%`, background: course.color, borderRadius: 99 }} /></div>}
                  </div>
                  {isEditingSession ? (
                    <>
                      <button onClick={e => { e.stopPropagation(); commitSessionRename(); }} style={{ background: accent, border: "none", borderRadius: 7, color: "#fff", padding: "4px 9px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>Save</button>
                      <button onClick={e => { e.stopPropagation(); cancelSessionRename(); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 7, color: cs.muted, padding: "4px 9px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>Cancel</button>
                    </>
                  ) : (
                    <button onClick={e => openSessionCtxMenu(e, course.id, si)} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 7, color: cs.muted, padding: "4px 6px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
                    </button>
                  )}
                  {isCurS && <span style={{ fontSize: 10, background: course.color, color: "#fff", padding: "3px 8px", borderRadius: 99, fontWeight: 700, flexShrink: 0 }}>{t.current}</span>}
                  <span style={{ color: cs.muted, fontSize: 11 }}>{isExpS ? "▲" : "▼"}</span>
                </div>
                {isExpS && (
                  <div style={{ padding: "5px 15px 10px 46px" }}>
                    {leaves.map((sub, xi) => {
                      const d2 = isDoneSub(course.id, si, xi), isCurSub = !sD && isCurS && xi === (subProg[sk] || 0);
                      const isEditingSub = editingSubtaskRef?.cid === course.id && editingSubtaskRef?.sessionIndex === si && editingSubtaskRef?.leafIndex === xi;
                      return (
                        <div key={xi} style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", paddingLeft: 10 + sub.depth * 14, borderRadius: 7, marginBottom: 2, background: isCurSub ? `${course.color}11` : "transparent", border: isCurSub ? `1px solid ${course.color}33` : "1px solid transparent" }}>
                          <div style={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0, background: d2 ? course.color : isCurSub ? `${course.color}44` : cs.border, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9 }}>{d2 ? "✓" : ""}</div>
                          {isEditingSub ? (
                            <input
                              value={editingSubtaskName}
                              onChange={e => setEditingSubtaskName(e.target.value)}
                              onClick={e => e.stopPropagation()}
                              onKeyDown={e => { if (e.key === "Enter") commitSubtaskRename(); if (e.key === "Escape") cancelSubtaskRename(); }}
                              style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 11, outline: "none" }}
                            />
                          ) : (
                            <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: d2 ? cs.muted : isCurSub ? cs.text : cs.muted, textDecoration: d2 ? "line-through" : "none" }}>{sub.title}</span>
                          )}
                          {isEditingSub ? (
                            <>
                              <button onClick={e => { e.stopPropagation(); commitSubtaskRename(); }} style={{ fontSize: 11, background: accent, border: "none", color: "#fff", padding: "3px 8px", borderRadius: 99, cursor: "pointer", fontWeight: 700, flexShrink: 0 }}>Save</button>
                              <button onClick={e => { e.stopPropagation(); cancelSubtaskRename(); }} style={{ fontSize: 11, background: "transparent", border: `1px solid ${cs.border}`, color: cs.muted, padding: "3px 8px", borderRadius: 99, cursor: "pointer", fontWeight: 700, flexShrink: 0 }}>Cancel</button>
                            </>
                          ) : (
                            <button onClick={e => { e.stopPropagation(); startSubtaskRename(course.id, si, xi, sub.title); }} style={{ fontSize: 11, background: "transparent", border: `1px solid ${cs.border}`, color: cs.muted, padding: "3px 8px", borderRadius: 99, cursor: "pointer", fontWeight: 700, flexShrink: 0 }}>✏️</button>
                          )}
                          {isCurSub && <button onClick={e => { e.stopPropagation(); doSub(course.id, si); }} style={{ marginLeft: "auto", fontSize: 11, background: course.color, border: "none", color: "#fff", padding: "3px 9px", borderRadius: 99, cursor: "pointer", fontWeight: 700, flexShrink: 0 }}>✓</button>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
