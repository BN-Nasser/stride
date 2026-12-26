import React, { useState } from "react";
import { TrashIcon, LucideIcon } from "./icons/Icons";
import { toDateKey } from "../utils/helpers";
import { calculateProgressDeep } from "../utils/subtasks";
import { ACCENTS } from "../config/appData";

const parseSessionDragKey = (key) => {
  if (!key || typeof key !== "string") return null;
  const lastUnderscore = key.lastIndexOf("_");
  if (lastUnderscore <= 0) return null;
  const cid = key.slice(0, lastUnderscore);
  const si = Number.parseInt(key.slice(lastUnderscore + 1), 10);
  if (!Number.isInteger(si)) return null;
  return { cid, si };
};

function SubtaskTreeItem({
  sub, depth, cid, si, cs, accent, isMobile,
  isDoneS, doSub, addSubtaskToSession, removeSubtaskFromSession, patchSubtaskInSession,
  courseColor, isCurS, setSidebarSelection, toggleSubCollapse, openSubtaskCtxMenu,
  dragSubTaskKey, setDragSubTaskKey, reorderSubsInSession
}) {
  const [isAdding, setIsAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(sub.title);
  const [isHovered, setIsHovered] = useState(false);

  const hasChildren = sub.subtasks && sub.subtasks.length > 0;
  const isCollapsed = !!sub.collapsed;
  const progress = hasChildren ? calculateProgressDeep(sub.subtasks) : null;
  
  const handleAdd = () => {
    if (newName.trim()) {
      addSubtaskToSession(cid, si, newName.trim(), sub.id);
      setNewName("");
      setIsAdding(false);
    }
  };

  const handleRename = () => {
    if (editName.trim()) {
      patchSubtaskInSession(cid, si, sub.id, { title: editName.trim() });
      setIsEditing(false);
    }
  };

  const openSidebar = (e) => {
    e.stopPropagation();
    setSidebarSelection({ type: "course", courseId: cid, sessionIndex: si, subId: sub.id, leafIndex: null });
  };

  return (
    <div 
      onMouseEnter={() => setIsHovered(true)} 
      onMouseLeave={() => setIsHovered(false)}
      onPointerEnter={() => { 
        if (dragSubTaskKey && dragSubTaskKey !== sub.id) {
          reorderSubsInSession?.(cid, si, dragSubTaskKey, sub.id);
        }
      }}
      style={{ position: "relative", opacity: dragSubTaskKey === sub.id ? 0.6 : 1 }}
    >
      <div style={{ 
        display: "flex", alignItems: "center", gap: 6, padding: "4px 8px", 
        paddingLeft: 40 + depth * 18, borderRadius: 8, 
        background: isHovered ? cs.surface : "transparent",
        transition: "all 0.2s ease"
      }}>
        {/* Tree Line Connector */}
        {depth > 0 && (
          <div style={{ 
            position: "absolute", left: 40 + (depth * 18) - 10, top: -8, bottom: 8, 
            width: 1, background: cs.border, opacity: 0.5 
          }} />
        )}

        {/* Collapse Arrow */}
        <div style={{ width: 14, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          {hasChildren && (
            <button 
              onClick={(e) => { e.stopPropagation(); toggleSubCollapse(cid, si, sub.id); }}
              style={{ background: "transparent", border: "none", color: cs.muted, cursor: "pointer", fontSize: 10, padding: 0, display: "flex", alignItems: "center", transform: isCollapsed ? "rotate(-90deg)" : "none", transition: "transform 0.2s" }}
            >
              <LucideIcon name="chevron-down" size={12} strokeWidth={3} />
            </button>
          )}
        </div>
        
        <button 
          onClick={(e) => { e.stopPropagation(); doSub(cid, si, sub.id); }}
          style={{ 
            width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
            border: `2px solid ${sub.done ? courseColor : cs.border}`,
            background: sub.done ? courseColor : "transparent",
            color: "#fff", cursor: "pointer", fontSize: 9,
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "all 0.2s"
          }}
        >
            {sub.done && <LucideIcon name="check" size={12} strokeWidth={4} color="#fff" />}
        </button>

        {isEditing ? (
          <input 
            autoFocus
            value={editName}
            onChange={e => setEditName(e.target.value)}
            onBlur={handleRename}
            onKeyDown={e => { if (e.key === "Enter") handleRename(); if (e.key === "Escape") setIsEditing(false); }}
            style={{ flex: 1, background: cs.bg, border: `1px solid ${accent}`, borderRadius: 4, padding: "2px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 13, outline: "none" }}
          />
        ) : (
          <div 
            onClick={openSidebar}
            onDoubleClick={(e) => { e.stopPropagation(); setIsEditing(true); }}
            style={{ 
              flex: 1, fontSize: isMobile ? "var(--mob-font-lg)" : 14, 
              color: sub.done ? cs.muted : cs.text, 
              textDecoration: sub.done ? "line-through" : "none",
              cursor: "pointer",
              padding: "2px 0",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              userSelect: "none"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, overflow: "hidden" }}>
              {sub.priority && sub.priority !== "none" && (
                <LucideIcon name="flag" size={12} fill={sub.priority === "high" ? "#ef4444" : sub.priority === "medium" ? "#f59e0b" : "#3b82f6"} color="none" />
              )}
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub.title}</span>
              {progress && progress.total > 0 && <span style={{ fontSize: 10, color: accent, fontWeight: 700, flexShrink: 0 }}>{progress.pct}%</span>}
              {sub.dueDate && (
                <span style={{ 
                  fontSize: 9, padding: "1px 5px", borderRadius: 4, 
                  background: sub.dueDate === toDateKey() ? accent + "22" : cs.surface, 
                  color: sub.dueDate === toDateKey() ? accent : cs.muted,
                  border: `1px solid ${sub.dueDate === toDateKey() ? accent + "44" : cs.border}`,
                  flexShrink: 0, fontWeight: 600
                }}>
                  {sub.dueDate.split("-").slice(1).join("/")}
                </span>
              )}
            </div>
            {progress && progress.total > 0 && (
              <div style={{ height: 3, background: cs.border, borderRadius: 99, marginTop: 5, overflow: "hidden" }} role="progressbar" aria-valuenow={progress.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${sub.title} ${progress.pct}%`}>
                <div style={{ height: "100%", width: `${progress.pct}%`, background: courseColor || accent, borderRadius: 99, transition: "width 0.5s" }} />
              </div>
            )}
          </div>
        )}

        {isHovered && !isEditing && (
          <div style={{ display: "flex", gap: 2 }}>
            <button 
              onClick={(e) => { e.stopPropagation(); setIsAdding(!isAdding); }}
              style={{ background: "transparent", border: "none", color: accent, cursor: "pointer", display: "flex", alignItems: "center", padding: "0 4px" }}
              title="Add Subtask"
            ><LucideIcon name="plus" size={16} /></button>
            <div 
               onPointerDown={(e) => { e.stopPropagation(); setDragSubTaskKey?.(sub.id); }}
               style={{ cursor: "grab", color: cs.muted, display: "flex", alignItems: "center", padding: "0 2px" }}
            >
              <LucideIcon name="grip-vertical" size={14} />
            </div>
            <button 
              onClick={(e) => openSubtaskCtxMenu(e, cid, si, sub.id)}
              style={{ background: "transparent", border: "none", color: cs.muted, cursor: "pointer", fontSize: 14, padding: "0 4px", display: "flex", alignItems: "center" }}
            >
            <LucideIcon name="more-vertical" size={14} />
            </button>
          </div>
        )}
      </div>

      {isAdding && (
        <div style={{ paddingLeft: 40 + (depth + 1) * 18 + 14, marginTop: 4, display: "flex", gap: 6, paddingRight: 12 }}>
          <input 
            autoFocus
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter") handleAdd(); if (e.key === "Escape") setIsAdding(false); }}
            placeholder="..."
            style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}`, borderRadius: 6, padding: "4px 8px", color: cs.text, fontSize: 12, outline: "none" }}
          />
          <button onClick={handleAdd} style={{ background: accent, border: "none", borderRadius: 6, color: "#fff", padding: "4px 10px", cursor: "pointer", fontSize: 12 }}>Add</button>
        </div>
      )}

      {hasChildren && !isCollapsed && (
        <div style={{ display: "flex", flexDirection: "column" }}>
          {sub.subtasks.filter(Boolean).map(child => (
            <SubtaskTreeItem 
              key={child.id} sub={child} depth={depth + 1} cid={cid} si={si} cs={cs} accent={accent} isMobile={isMobile}
              isDoneS={isDoneS} doSub={doSub} addSubtaskToSession={addSubtaskToSession} 
              removeSubtaskFromSession={removeSubtaskFromSession} patchSubtaskInSession={patchSubtaskInSession}
              courseColor={courseColor} isCurS={isCurS} setSidebarSelection={setSidebarSelection}
              toggleSubCollapse={toggleSubCollapse} openSubtaskCtxMenu={openSubtaskCtxMenu}
              dragSubTaskKey={dragSubTaskKey} setDragSubTaskKey={setDragSubTaskKey} reorderSubsInSession={reorderSubsInSession}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function CourseCard({
  course, progress, subProg, expC, setExpC, expS, setExpS,
  cs, accent, isMobile, settings, t,
  getCourseIcon, editingCourseId, editingCourseName,
  setEditingCourseName, commitCourseRename, cancelCourseRename,
  startCourseRename, deleteCourse, setCourseDefs,
  isDoneS, isDoneSub, doSub,
  editingSessionRef, editingSessionName, setEditingSessionName,
  commitSessionRename, cancelSessionRename,
  openCourseCtxMenu, openSessionCtxMenu, openSubtaskCtxMenu,
  setSidebarSelection, setSidebarCourseExpSession,
  dragCourseId, setDragCourseId, reorderCourses,
  dragSessionKey, setDragSessionKey, reorderSessionsInCourse,
  dragSubTaskKey, setDragSubTaskKey, reorderSubsInSession,
  addSubtaskToSession, removeSubtaskFromSession, patchSubtaskInSession,
  markSessionDone,
  toggleSubCollapse, toggleSessionCollapse, setViewingCourseSubKey
}) {
  const sessions = (course.sessions || []).filter(Boolean);
  
  // Professional Progress Calculation
  let totalPct = 0;
  const pData = progress[course.id];
  sessions.forEach((s, idx) => {
    if (!s) return;
    const isSessDone = Array.isArray(pData) ? pData.includes(idx) : (pData || 0) > idx;
    if (isSessDone) totalPct += 100;
    else {
      const res = calculateProgressDeep((s?.subtasks || s?.subs || []).filter(Boolean));
      totalPct += res.pct;
    }
  });
  const pct = sessions.length > 0 ? Math.round(totalPct / sessions.length) : 0;
  const doneS = Array.isArray(pData) ? pData.length : (pData || 0);

  const isExp = expC === course.id;

  return (
    <div 
      key={course.id} 
      onPointerEnter={() => { if (dragCourseId && dragCourseId !== course.id) reorderCourses?.(dragCourseId, course.id); }}
      className={`course-card${isExp ? " is-expanded" : ""}`}
      style={{ 
        background: course.locked ? cs.surface : "var(--bg-card)", 
        border: `1px solid ${dragCourseId === course.id ? accent : cs.border}`, 
        borderRadius: 14, marginBottom: 12, overflow: "hidden", 
        opacity: course.locked ? 0.55 : (dragCourseId === course.id ? 0.5 : 1), 
        transform: dragCourseId === course.id ? "scale(0.98)" : "scale(1)", 
        transition: "all 0.15s ease", 
        zIndex: dragCourseId === course.id ? 100 : 1,
        boxShadow: dragCourseId === course.id ? `0 8px 24px ${accent}44` : "none",
        pointerEvents: dragCourseId === course.id ? "none" : "auto",
        userSelect: (dragCourseId || dragSessionKey) ? "none" : "auto"
      }}
    >
      <div className="course-card-head" onClick={() => { setSidebarSelection({ type: "course", courseId: course.id, sessionIndex: null, subId: null, leafIndex: null }); setSidebarCourseExpSession(null); if(setViewingCourseSubKey) setViewingCourseSubKey(null); }} style={{ padding: isMobile ? "var(--mob-p)" : "14px 16px", display: "flex", alignItems: "center", gap: 11, cursor: "pointer" }}>
        {sessions.length > 0 && <button onClick={e => { e.stopPropagation(); setExpC(isExp ? null : course.id); }} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: isExp ? accent + "18" : "transparent", color: isExp ? accent : cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.15s", padding: 0 }}>
          <LucideIcon name={isExp ? "chevron-up" : "chevron-right"} size={16} strokeWidth={2.5} />
        </button>}
        <span className="course-card-icon" style={{ fontSize: 22, display: "flex", alignItems: "center" }}><LucideIcon name={getCourseIcon(course.iconKey)} size={22} color={course.color} /></span>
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
            <div className="course-card-title" style={{ fontWeight: 700, fontSize: 16, display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
              <span style={{ overflowWrap: "anywhere", lineHeight: 1.25 }}>{course.name}</span>
              {sessions.length > 0 && <span style={{ fontSize: 14, fontWeight: 800, color: course.locked ? cs.muted : course.color, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{pct}%</span>}
              {course.locked && <LucideIcon name="lock" size={14} color={cs.muted} />}
            </div>
          )}
        </div>
        <div style={{ textAlign: "right", flexShrink: 0 }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, display: "flex", alignItems: "center", gap: 3 }}>
             <LucideIcon name="layers" size={12} />
             <span>{doneS}/{sessions.length}</span>
          </div>
        </div>
        <div 
           onPointerDown={(e) => { 
             e.stopPropagation(); 
             setDragCourseId?.(course.id); 
           }}
           style={{ cursor: "grab", color: cs.muted, display: "flex", alignItems: "center", padding: "0 6px", touchAction: "none" }}
        >
          <LucideIcon name="grip-vertical" size={18} />
        </div>
        <button onClick={e => openCourseCtxMenu(e, course.id)} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <LucideIcon name="more-vertical" size={18} />
        </button>
      </div>
      {sessions.length > 0 && (
        <div className="course-card-progress" style={{ padding: "0 16px 12px" }}>
          <div style={{ height: 4, background: cs.border, borderRadius: 99, overflow: "hidden" }} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${course.name} ${pct}%`}>
            <div style={{ height: "100%", width: `${pct}%`, background: course.locked ? cs.muted : course.color, borderRadius: 99, transition: "width 0.5s" }} />
          </div>
        </div>
      )}

      {isExp && !course.locked && (
        <div className="course-expanded-panel" style={{ borderTop: `1px solid ${cs.border}` }}>
          {sessions.map((sess, si) => {
            if (!sess) return null;
            const pData = progress[course.id];
            const isDone = Array.isArray(pData) ? pData.includes(si) : (pData || 0) > si;
            const isCurS = Array.isArray(pData) ? (pData.length === si) : (pData || 0) === si; // Fallback for "current"
            const isExpS = !sess.collapsed;
            const isEditingSession = editingSessionRef?.cid === course.id && editingSessionRef?.sessionIndex === si;
            const subTasks = (sess?.subtasks || sess?.subs || []).filter(Boolean);
            const sessProgress = calculateProgressDeep(subTasks);
            const sessionColor = ACCENTS[si % ACCENTS.length].color;

            return (
              <div 
                key={si} 
                onPointerEnter={() => {
                  const dragSession = parseSessionDragKey(dragSessionKey);
                  if (!dragSession) return;
                  if (dragSession.cid === course.id && dragSession.si !== si) {
                    reorderSessionsInCourse?.(course.id, dragSession.si, si);
                    setDragSessionKey?.(`${course.id}_${si}`);
                  }
                }}
                style={{ 
                  borderBottom: `1px solid ${cs.bg}`, 
                  opacity: dragSessionKey === `${course.id}_${si}` ? 0.7 : 1, 
                  background: `${sessionColor}0a`,
                  pointerEvents: dragSessionKey === `${course.id}_${si}` ? "none" : "auto"
                }}
              >
                <div onClick={() => {
                  setSidebarSelection({ type: "course", courseId: course.id, sessionIndex: si, subId: null, leafIndex: null });
                  if (setSidebarCourseExpSession) setSidebarCourseExpSession(si);
                  if (setViewingCourseSubKey) setViewingCourseSubKey(null);
                  toggleSessionCollapse(course.id, si);
                }} className="course-session-head" style={{ display: "flex", alignItems: "center", gap: 9, padding: "10px 15px", cursor: "pointer", background: `${sessionColor}14` }}>
                  <div style={{ width: 14, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <LucideIcon name="chevron-right" size={14} strokeWidth={3} style={{ transform: !isExpS ? "none" : "rotate(90deg)", transition: "transform 0.2s" }} />
                  </div>
                  <div 
                    onClick={(e) => { e.stopPropagation(); markSessionDone(course.id, si); }}
                    style={{ 
                      width: 21, height: 21, borderRadius: "50%", flexShrink: 0, fontSize: 9, fontWeight: 700, 
                      display: "flex", alignItems: "center", justifyContent: "center", 
                      background: isDone ? sessionColor : `${sessionColor}22`, 
                      color: isDone ? "#fff" : sessionColor,
                      border: `1px solid ${isDone ? sessionColor : `${sessionColor}55`}`,
                      cursor: "pointer", transition: "transform 0.1s active"
                    }}
                  >
                    {isDone ? <LucideIcon name="check" size={14} strokeWidth={4} /> : si + 1}
                  </div>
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
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: isDone ? cs.muted : cs.text, textDecoration: isDone ? "line-through" : "none", display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sess.name}</span>
                        {(sessProgress.total > 0 || isDone) && <span style={{ fontSize: 12, fontWeight: 800, color: sessionColor, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>{isDone ? 100 : sessProgress.pct}%</span>}
                      </div>
                    )}
                    {(sessProgress.total > 0 || isDone) && (
                      <div style={{ height: 3, background: cs.border, borderRadius: 99, marginTop: 6, overflow: "hidden", width: "100%" }} role="progressbar" aria-valuenow={isDone ? 100 : sessProgress.pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${sess.name} ${isDone ? 100 : sessProgress.pct}%`}>
                        <div style={{ height: "100%", width: `${isDone ? 100 : sessProgress.pct}%`, background: sessionColor, borderRadius: 99, transition: "width 0.5s" }} />
                      </div>
                    )}
                  </div>
                  {isCurS && <span style={{ fontSize: 9, background: sessionColor, color: "#fff", padding: "3px 8px", borderRadius: 99, fontWeight: 700, flexShrink: 0 }}>{t.current}</span>}
                  
                  <div 
                     onPointerDown={(e) => { 
                       e.stopPropagation(); 
                       setDragSessionKey?.(`${course.id}_${si}`); 
                     }}
                     style={{ cursor: "grab", color: cs.muted, display: "flex", alignItems: "center", padding: "8px 10px", touchAction: "none", margin: "-8px 0" }}
                  >
                    <LucideIcon name="grip-vertical" size={14} />
                  </div>

                  <button onClick={e => openSessionCtxMenu(e, course.id, si)} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 7, color: cs.muted, width: 28, height: 28, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="more-horizontal" size={14} /></button>
                </div>

                {isExpS && (
                  <div style={{ padding: "4px 0 12px", borderTop: `1px solid ${cs.border}55` }}>
                    {subTasks.length === 0 && (
                        <div style={{ padding: "8px 15px 8px 46px", fontSize: 12, color: cs.muted, fontStyle: "italic" }}>
                           No tasks. <span onClick={(e) => { e.stopPropagation(); addSubtaskToSession(course.id, si, "New Task"); }} style={{ color: accent, cursor: "pointer", textDecoration: "underline" }}>Add Task</span>
                        </div>
                    )}
                    {subTasks.filter(Boolean).map((sub, xi) => (
                      <SubtaskTreeItem 
                        key={sub.id || xi} sub={sub} depth={0} cid={course.id} si={si} cs={cs} accent={accent} isMobile={isMobile}
                        isDoneS={isDone} doSub={doSub} addSubtaskToSession={addSubtaskToSession} 
                        removeSubtaskFromSession={removeSubtaskFromSession} patchSubtaskInSession={patchSubtaskInSession}
                        courseColor={course.color} isCurS={isCurS} setSidebarSelection={setSidebarSelection}
                        toggleSubCollapse={toggleSubCollapse} openSubtaskCtxMenu={openSubtaskCtxMenu}
                        dragSubTaskKey={dragSubTaskKey} setDragSubTaskKey={setDragSubTaskKey} reorderSubsInSession={reorderSubsInSession}
                      />
                    ))}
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
