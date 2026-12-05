import React from "react";
import { flattenSubtasks, calculateProgressDeep } from "../utils/subtasks";
import { EditIcon, TrashIcon, LucideIcon } from "./icons/Icons";
import { ACCENTS } from "../config/appData";
import { NoteEditorToolbar } from "./NoteEditorToolbar";
import { RenderedNote } from "./RenderedNote";
export function CourseSidebar({
  itemCtx, cs, accent, isMobile, lang, icons, setSidebarSelection, setIconTarget, getCourseIcon,
  undo, startCourseRename, setEditingPageId, setEditingPageName, deleteCourse, deleteFolderPageItem,
  editingCourseId, editingCourseName, setEditingCourseName, commitCourseRename, editingPageId, editingPageName,
  sidebarCourseExpSession, setSidebarCourseExpSession, isDoneS, setCourseDefs, setFolderPageItems,
  openSessionCtxMenu, editingSessionRef, editingSessionName, setEditingSessionName, commitSessionRename, cancelSessionRename,
  editingSubtaskRef, editingSubtaskName, setEditingSubtaskName, commitSubtaskRename, cancelSubtaskRename, startSubtaskRename,
  viewingCourseSubKey, setViewingCourseSubKey, viewingCourseSubNote, setViewingCourseSubNote,
  editingPanelTitle, setEditingPanelTitle, panelTitleDraft, setPanelTitleDraft, patchSubtaskInSession, doSub, addSubtaskToSession, toggleSubtaskInCourse, markSessionDone
}) {
  const { item: c, type, isCourse, leafIndex, sessionIndex } = itemCtx;
  const isAr = lang === "ar";
  
  let tU = 0, dU = 0;
  (c.sessions || []).forEach((s, idx) => {
    const isSessDone = isCourse ? isDoneS(c.id, idx) : s.done;
    const subFlat = flattenSubtasks((s?.subtasks || s?.subs || []).filter(Boolean));
    if (subFlat.length > 0) { tU += subFlat.length; dU += subFlat.filter(x => x.done).length; } else { tU += 1; if (isSessDone) dU += 1; }
  });
  const pct = tU ? Math.round((dU / tU) * 100) : 0;
  const appIconBtnBase = { width: 28, height: 28, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 8, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 18 };
  
  const updateRef = (patch) => {
    if (isCourse) setCourseDefs(p => (p || []).map(x => x.id === c.id ? { ...x, ...patch } : x));
    else setFolderPageItems(p => { const next = { ...(p || {}) }; Object.keys(next).forEach(k => { next[k] = next[k].map(it => it.id === c.id ? { ...it, ...patch } : it); }); return next; });
  };

  const activeSubIndex = viewingCourseSubKey ? viewingCourseSubKey.split("_").map(Number)[1] : (leafIndex ?? null);
  const activeSessIndex = viewingCourseSubKey ? viewingCourseSubKey.split("_").map(Number)[0] : (sessionIndex ?? null);
  const hasPinnedSessionView = Number.isInteger(sessionIndex) && leafIndex == null && !viewingCourseSubKey;
  const visibleSessionEntries = (c.sessions || []).map((sess, si) => ({ sess, si })).filter(({ si }) => !hasPinnedSessionView || si === sessionIndex);

  // ─── Subtask Detail View ───
  if (activeSubIndex !== null && activeSessIndex !== null) {
    const vSi = activeSessIndex;
    const vXi = activeSubIndex;
    const sess = (c.sessions || [])[vSi];
    const subLeaves = sess ? flattenSubtasks(sess.subtasks || sess.subs) : [];
    const subTitle = subLeaves[vXi] ? subLeaves[vXi].title : "";
    const sessionColor = ACCENTS[vSi % ACCENTS.length].color;
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
          <button onClick={() => { setViewingCourseSubKey(null); setSidebarSelection({ type: "course", courseId: c.id }); }} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, cursor: "pointer" }}>←</button>
          <div style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, color: cs.muted }}>{c.name || c.text} · {sess ? sess.name : ""}</div>
          <button onClick={() => { setViewingCourseSubKey(null); setSidebarSelection({ type: null, id: null }); }} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16 }}>✕</button>
        </div>
        <div style={{ borderInlineStart: `3px solid ${sessionColor}`, paddingInlineStart: 12, marginBottom: 8, flexShrink: 0 }}>
          {editingPanelTitle ? (
            <input autoFocus value={panelTitleDraft} onChange={e => setPanelTitleDraft(e.target.value)} onBlur={() => { if (isCourse) {
              const sL = flattenSubtasks(c.sessions[vSi].subtasks || c.sessions[vSi].subs);
              if (sL[vXi]) patchSubtaskInSession(c.id, vSi, sL[vXi].id, { title: panelTitleDraft });
            } else { const nextS = [...c.sessions]; const sL = flattenSubtasks(nextS[vSi].subtasks || nextS[vSi].subs); if (sL[vXi]) sL[vXi].title = panelTitleDraft; updateRef({ sessions: nextS }); } setEditingPanelTitle(false); }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditingPanelTitle(false); }} style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 8, padding: 10, color: cs.text, fontSize: 18, fontWeight: 700, outline: "none" }} />
          ) : (
            <div onClick={() => { setEditingPanelTitle(true); setPanelTitleDraft(subTitle); }} style={{ fontSize: 18, fontWeight: 700, color: cs.text, lineHeight: 1.4, cursor: "pointer", padding: "4px 0" }}>{subTitle || "Subtask"}</div>
          )}
          <div style={{ fontSize: 13, color: cs.muted }}>{isAr ? "مهمة فرعية" : "Subtask"}</div>
          
          <div style={{ display: "flex", gap: 6, marginTop: 12 }}>
            {["high", "medium", "low", "none"].map(p => {
              const priColors = { high: "#ef4444", medium: "#f59e0b", low: "#3b82f6", none: cs.muted };
              const priLabels = { high: isAr ? "عالية" : "High", medium: isAr ? "متوسطة" : "Medium", low: isAr ? "منخفضة" : "Low", none: isAr ? "بدون" : "None" };
              const isSel = (subLeaves[vXi]?.priority || "none") === p;
              return (
                <button
                  key={p}
                  onClick={() => {
                    const sL = flattenSubtasks(c.sessions[vSi].subtasks || c.sessions[vSi].subs);
                    if (sL[vXi]) patchSubtaskInSession(c.id, vSi, sL[vXi].id, { priority: p });
                  }}
                  style={{
                    flex: 1, height: 32, borderRadius: 6, cursor: "pointer",
                    border: `1px solid ${isSel ? priColors[p] : cs.border}`,
                    background: isSel ? priColors[p] + "18" : "transparent",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: 6
                  }}
                  title={priLabels[p]}
                >
                  <LucideIcon name="flag" size={14} fill={isSel && p !== "none" ? priColors[p] : "none"} color={priColors[p]} />
                  <span style={{ fontSize: 12, color: isSel ? priColors[p] : cs.text }}>{priLabels[p]}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
          <div style={{ marginBottom: 10 }}>
            <NoteEditorToolbar isMobile={isMobile} accent={accent} textareaId="subtask-note-area" />
          </div>
          <RenderedNote lang={lang}
            value={viewingCourseSubNote}
            onChange={val => setViewingCourseSubNote(val)}
            placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
            cs={cs} accent={accent} isMobile={isMobile}
            textareaId="subtask-note-area"
          />
        </div>
      </div>
    );
  }

  // ─── Main Course Sidebar View ───
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 13, color: cs.muted }}>{isAr ? "التفاصيل" : "Details"}</div>
        <button onClick={() => setSidebarSelection({ type: null, id: null })} style={{ width: 28, height: 28, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="x" size={16} /></button>
      </div>

      {/* Course Info */}
      <div style={{ marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
          <span onClick={() => setIconTarget({ type, id: c.id })} style={{ fontSize: 26, cursor: "pointer", display: "flex", alignItems: "center" }}>{type === "course" ? <LucideIcon name={getCourseIcon(c.iconKey)} size={26} color={c.color} /> : <LucideIcon name={icons[c.iconKey] || "file-text"} size={26} />}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 17, fontWeight: 800, color: cs.text }}>{c.name || c.text}</div>
            <div style={{ fontSize: 14, color: cs.muted }}>{dU}/{tU} {isAr ? "مهام" : "tasks"} · {pct}%</div>
          </div>
          <div style={{ display: "flex", gap: 3 }}>
            {isCourse && <button onClick={() => undo(c.id)} style={{ ...appIconBtnBase }} title="Undo"><LucideIcon name="rotate-ccw" size={14} /></button>}
            <button onClick={() => updateRef({ locked: !c.locked })} style={{ ...appIconBtnBase }}><LucideIcon name={c.locked ? "unlock" : "lock"} size={16} /></button>
            <button onClick={() => { if (isCourse) startCourseRename(c.id, c.name); else { setEditingPageId(c.id); setEditingPageName(c.text); } }} style={{ ...appIconBtnBase }}><EditIcon size={12} /></button>
            <button onClick={() => { if (isCourse) deleteCourse(c.id); else deleteFolderPageItem(c.id); setSidebarSelection({ type: null, id: null }); }} style={{ ...appIconBtnBase, color: "#ef4444" }}><TrashIcon size={12} /></button>
          </div>
        </div>
        <div style={{ height: 4, background: cs.border, borderRadius: 99, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${pct}%`, background: c.color || accent, borderRadius: 99, transition: "width 0.4s", boxShadow: pct > 0 ? `0 0 6px ${(c.color || accent)}55` : "none" }} />
        </div>
      </div>

      {/* Tags section in Course Sidebar */}
      <div style={{ paddingBottom: 16 }}>
        <div style={{ fontSize: 12, color: cs.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span>{isAr ? "الأوسمة" : "Tags"}</span>
          <button 
            onClick={() => {
              const nt = window.prompt(isAr ? "أضف وسماً جديداً:" : "Add new tag:");
              if (nt && nt.trim()) {
                const existing = c.tags || [];
                if (!existing.includes(nt.trim())) {
                  updateRef({ tags: [...existing, nt.trim()] });
                }
              }
            }} 
            style={{ background: "transparent", border: "none", color: accent, cursor: "pointer", display: "flex", alignItems: "center", gap: 3, fontSize: 11, fontWeight: 700 }}
          >
            <span>{isAr ? "إضافة +" : "+ Add"}</span>
          </button>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {(c.tags || []).map(tag => (
            <div key={tag} style={{ display: "flex", alignItems: "center", gap: 6, background: accent + "12", border: `1px solid ${accent}33`, borderRadius: 12, padding: "4px 10px", fontSize: 12, color: accent, fontWeight: 600 }}>
              <span>#{tag}</span>
              <span 
                onClick={(e) => {
                  e.stopPropagation();
                  const filtered = (c.tags || []).filter(t => t !== tag);
                  updateRef({ tags: filtered });
                }} 
                style={{ cursor: "pointer", fontSize: 14, opacity: 0.6, marginLeft: 2 }}
              >×</span>
            </div>
          ))}
          {(!c.tags || c.tags.length === 0) && (
            <div style={{ color: cs.muted + "66", fontSize: 12, fontStyle: "italic" }}>{isAr ? "لا توجد أوسمة" : "No tags assigned"}</div>
          )}
        </div>
      </div>

      {/* Sessions List */}
      <div style={{ flex: 1, overflowY: "auto", paddingRight: 4 }}>
        {visibleSessionEntries.map(({ sess, si }) => {
          const sessDone = isCourse ? isDoneS(c.id, si) : sess.done;
          const isCurS = isCourse && (c.sessions || []).findIndex((_, idx) => !isDoneS(c.id, idx)) === si;
          const subLeaves = flattenSubtasks((sess?.subtasks || sess?.subs || []).filter(Boolean));
          const subTasks = (sess?.subtasks || sess?.subs || []).filter(Boolean);
          const sessProgress = calculateProgressDeep(subTasks);
          const sessPct = subLeaves.length ? Math.round(subLeaves.filter(x => x.done).length / subLeaves.length * 100) : (sessDone ? 100 : 0);
          const isExpanded = hasPinnedSessionView ? true : sidebarCourseExpSession === si;
          const sessionColor = ACCENTS[si % ACCENTS.length].color;

          return (
            <div key={si} style={{ 
              borderRadius: 12, 
              marginBottom: 8, 
              overflow: "hidden",
              border: `1px solid ${isCurS ? sessionColor + "55" : cs.border}33`,
              background: isCurS ? `${sessionColor}08` : cs.surface,
              transition: "all 0.2s ease"
            }}>
              {/* Session Header */}
              <div 
                onClick={() => setSidebarCourseExpSession(isExpanded ? null : si)} 
                style={{ 
                  display: "flex", alignItems: "center", gap: 9, 
                  padding: "10px 12px", cursor: "pointer",
                  background: isCurS ? `${sessionColor}11` : "transparent",
                  borderBottom: isExpanded ? `1px solid ${sessionColor}22` : "none",
                  transition: "all 0.2s"
                }}
              >
                {/* Collapse Arrow */}
                <div style={{ width: 14, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <LucideIcon name="chevron-right" size={14} strokeWidth={3} style={{ transform: isExpanded ? "rotate(90deg)" : "none", transition: "transform 0.2s", color: sessionColor }} />
                </div>

                {/* Session Number / Check */}
                <div 
                  onClick={(e) => { e.stopPropagation(); if (isCourse) { if (sessDone) undo(c.id); else markSessionDone(c.id, si); } else { const nextS = [...c.sessions]; nextS[si].done = !nextS[si].done; updateRef({ sessions: nextS }); } }}
                  style={{ 
                    width: 22, height: 22, borderRadius: "50%", flexShrink: 0, fontSize: 10, fontWeight: 700, 
                    display: "flex", alignItems: "center", justifyContent: "center", 
                    background: sessDone ? sessionColor : `${sessionColor}22`, 
                    color: sessDone ? "#fff" : sessionColor,
                    border: `2px solid ${sessDone ? sessionColor : `${sessionColor}55`}`,
                    cursor: "pointer", transition: "all 0.2s"
                  }}
                >
                  {sessDone ? <LucideIcon name="check" size={14} strokeWidth={4} /> : si + 1}
                </div>

                {/* Session Name */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ 
                    fontSize: 14, fontWeight: 700, 
                    color: sessDone ? cs.muted : cs.text, 
                    textDecoration: sessDone ? "line-through" : "none",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                  }}>
                    {sess.name}
                  </div>
                  {/* Progress bar */}
                  {!sessDone && sessProgress.total > 0 && (
                    <div style={{ height: 2, background: cs.border, borderRadius: 99, marginTop: 4, overflow: "hidden", width: "60%" }}>
                      <div style={{ height: "100%", width: `${sessProgress.pct}%`, background: sessionColor, borderRadius: 99, transition: "width 0.3s" }} />
                    </div>
                  )}
                </div>

                {/* Current badge */}
                {isCurS && <span style={{ fontSize: 9, background: sessionColor, color: "#fff", padding: "3px 8px", borderRadius: 99, fontWeight: 700, flexShrink: 0 }}>{isAr ? "الحالي" : "CURRENT"}</span>}

                {/* Percentage */}
                <div style={{ fontSize: 11, color: sessionColor, fontWeight: 700, flexShrink: 0 }}>{sessPct}%</div>

                {/* Session menu */}
                {isCourse && openSessionCtxMenu && (
                  <button onClick={e => { e.stopPropagation(); openSessionCtxMenu(e, c.id, si); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 7, color: cs.muted, width: 26, height: 26, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <LucideIcon name="more-horizontal" size={14} />
                  </button>
                )}
              </div>

              {/* Expanded: Subtasks/Tasks */}
              {isExpanded && (
                <div style={{ padding: "6px 0 10px" }}>
                  {subTasks.length === 0 && (
                    <div style={{ padding: "8px 16px", fontSize: 12, color: cs.muted, fontStyle: "italic" }}>
                      {isAr ? "لا توجد مهام." : "No tasks."}{" "}
                      {isCourse && (
                        <span onClick={() => addSubtaskToSession(c.id, si, isAr ? "مهمة جديدة" : "New Task")} style={{ color: accent, cursor: "pointer", textDecoration: "underline" }}>
                          {isAr ? "إضافة مهمة" : "Add Task"}
                        </span>
                      )}
                    </div>
                  )}
                  {subTasks.map((sub, xi) => {
                    const subDone = sub.done;
                    const hasChildren = sub.subtasks && sub.subtasks.length > 0;
                    const subProgress = hasChildren ? calculateProgressDeep(sub.subtasks) : null;
                    return (
                      <div key={sub.id || xi}>
                        <div 
                          style={{ 
                            display: "flex", alignItems: "center", gap: 7, 
                            padding: "5px 12px 5px 16px", cursor: "pointer",
                            transition: "background 0.15s",
                          }}
                          onClick={() => {
                            setViewingCourseSubKey(`${si}_${xi}`);
                            setSidebarSelection({ type: "course", courseId: c.id, sessionIndex: si, subId: sub.id, leafIndex: xi });
                          }}
                          onMouseEnter={e => e.currentTarget.style.background = `${sessionColor}0a`}
                          onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                        >
                          {/* Subtask checkbox */}
                          <button 
                            onClick={(e) => { e.stopPropagation(); if (isCourse) doSub(c.id, si, sub.id); }}
                            style={{ 
                              width: 18, height: 18, borderRadius: "50%", flexShrink: 0,
                              border: `2px solid ${subDone ? sessionColor : cs.border}`,
                              background: subDone ? sessionColor : "transparent",
                              color: "#fff", cursor: "pointer", fontSize: 9,
                              display: "flex", alignItems: "center", justifyContent: "center",
                              transition: "all 0.2s", padding: 0,
                            }}
                          >
                            {subDone && <LucideIcon name="check" size={11} strokeWidth={4} color="#fff" />}
                          </button>

                          {/* Subtask title */}
                          <div style={{ 
                            flex: 1, fontSize: 13, 
                            color: subDone ? cs.muted : cs.text, 
                            textDecoration: subDone ? "line-through" : "none",
                            overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                          }}>
                            {sub.title}
                          </div>

                          {/* Priority flag */}
                          {sub.priority && sub.priority !== "none" && (
                            <LucideIcon name="flag" size={12} fill={sub.priority === "high" ? "#ef4444" : sub.priority === "medium" ? "#f59e0b" : "#3b82f6"} color="none" />
                          )}

                          {/* Sub-progress */}
                          {subProgress && subProgress.total > 0 && (
                            <span style={{ fontSize: 10, color: sessionColor, fontWeight: 700, flexShrink: 0 }}>{subProgress.pct}%</span>
                          )}

                          {/* Due date */}
                          {sub.dueDate && (
                            <span style={{ 
                              fontSize: 9, padding: "1px 5px", borderRadius: 4, 
                              background: `${sessionColor}15`, 
                              color: sessionColor,
                              border: `1px solid ${sessionColor}33`,
                              flexShrink: 0, fontWeight: 600
                            }}>
                              {sub.dueDate.split("-").slice(1).join("/")}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Add task button */}
                  {isCourse && subTasks.length > 0 && (
                    <div 
                      onClick={() => addSubtaskToSession(c.id, si, isAr ? "مهمة جديدة" : "New Task")}
                      style={{ 
                        display: "flex", alignItems: "center", gap: 6, 
                        padding: "6px 12px 4px 16px", cursor: "pointer",
                        color: cs.muted, fontSize: 12, opacity: 0.7,
                        transition: "opacity 0.2s"
                      }}
                      onMouseEnter={e => e.currentTarget.style.opacity = "1"}
                      onMouseLeave={e => e.currentTarget.style.opacity = "0.7"}
                    >
                      <LucideIcon name="plus" size={14} color={sessionColor} />
                      <span>{isAr ? "إضافة مهمة" : "Add Task"}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
