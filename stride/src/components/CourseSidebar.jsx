import React from "react";
import { flattenSubtasks } from "../utils/subtasks";
import { EditIcon, TrashIcon, LucideIcon } from "./icons/Icons";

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
    const subFlat = flattenSubtasks(s.subtasks || s.subs);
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

  if (activeSubIndex !== null && activeSessIndex !== null) {
    const vSi = activeSessIndex;
    const vXi = activeSubIndex;
    const sess = (c.sessions || [])[vSi];
    const subLeaves = sess ? flattenSubtasks(sess.subtasks || sess.subs) : [];
    const subTitle = subLeaves[vXi] ? subLeaves[vXi].title : "";
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
          <button onClick={() => { setViewingCourseSubKey(null); setSidebarSelection({ type: "course", courseId: c.id }); }} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, cursor: "pointer" }}>←</button>
          <div style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, color: cs.muted }}>{c.name || c.text} · {sess ? sess.name : ""}</div>
          <button onClick={() => { setViewingCourseSubKey(null); setSidebarSelection({ type: null, id: null }); }} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16 }}>✕</button>
        </div>
        <div style={{ borderInlineStart: `3px solid ${c.color || accent}`, paddingInlineStart: 12, marginBottom: 8, flexShrink: 0 }}>
          {editingPanelTitle ? (
            <input autoFocus value={panelTitleDraft} onChange={e => setPanelTitleDraft(e.target.value)} onBlur={() => { if (isCourse) {
              const sL = flattenSubtasks(c.sessions[vSi].subtasks || c.sessions[vSi].subs);
              if (sL[vXi]) patchSubtaskInSession(c.id, vSi, sL[vXi].id, { title: panelTitleDraft });
            } else { const nextS = [...c.sessions]; const sL = flattenSubtasks(nextS[vSi].subtasks || nextS[vSi].subs); if (sL[vXi]) sL[vXi].title = panelTitleDraft; updateRef({ sessions: nextS }); } setEditingPanelTitle(false); }} onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") setEditingPanelTitle(false); }} style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 8, padding: 10, color: cs.text, fontSize: 18, fontWeight: 700, outline: "none" }} />
          ) : (
            <div onClick={() => { setEditingPanelTitle(true); setPanelTitleDraft(subTitle); }} style={{ fontSize: 18, fontWeight: 700, color: cs.text, lineHeight: 1.4, cursor: "pointer", padding: "4px 0" }}>{subTitle || "Subtask"}</div>
          )}
          <div style={{ fontSize: 13, color: cs.muted }}>{isAr ? "مهمة فرعية" : "Subtask"}</div>
        </div>
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <textarea value={viewingCourseSubNote} onChange={e => setViewingCourseSubNote(e.target.value)} placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."} style={{ flex: 1, width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: 15, resize: "none" }} />
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 13, color: cs.muted }}>{isAr ? "التفاصيل" : "Details"}</div>
        <button onClick={() => setSidebarSelection({ type: null, id: null })} style={{ width: 28, height: 28, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="x" size={16} /></button>
      </div>
      <div style={{ marginBottom: 10 }}>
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
        <div style={{ height: 3, background: cs.border, borderRadius: 99, overflow: "hidden" }}><div style={{ height: "100%", width: `${pct}%`, background: c.color || accent, borderRadius: 99, transition: "width 0.4s" }} /></div>
      </div>
      <div style={{ flex: 1, overflowY: "auto", paddingRight: 4 }}>
        {(c.sessions || []).map((sess, si) => {
          const sessDone = isCourse ? isDoneS(c.id, si) : sess.done;
          const subLeaves = flattenSubtasks(sess.subtasks || sess.subs);
          const sessPct = subLeaves.length ? Math.round(subLeaves.filter(x => x.done).length / subLeaves.length * 100) : (sessDone ? 100 : 0);
          const isExpanded = sidebarCourseExpSession === si;
          return (
            <div key={si} style={{ background: cs.surface, borderRadius: 12, padding: "8px 12px", marginBottom: 8, border: `1px solid ${cs.border}55` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <button onClick={() => { if (isCourse) { if (sessDone) undo(c.id); else markSessionDone(c.id, si); } else { const nextS = [...c.sessions]; nextS[si].done = !nextS[si].done; updateRef({ sessions: nextS }); } }} style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${sessDone ? "#10b981" : cs.border}`, background: sessDone ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 10 }}>{sessDone ? "✓" : ""}</button>
                <div onClick={() => setSidebarCourseExpSession(isExpanded ? null : si)} style={{ flex: 1, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>{sess.name}</div>
                <div style={{ fontSize: 11, color: cs.muted }}>{sessPct}%</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
