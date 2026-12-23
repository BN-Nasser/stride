import React from "react";
import { findSubDeep, flatSubsDeep, subtaskProgress, moveSubDeep, reparentSubDeep, subtasksToText, textToSubtasks } from "../utils/subtasks";
import { isDarkHex } from "../utils/helpers";
import { DEFAULT_FOCUS_PRESETS } from "@stride/shared";
import { useFocusPresets } from "../utils/stores/focusPresetsStore";
import { NoteEditorToolbar } from "./NoteEditorToolbar";
import { RenderedNote } from "./RenderedNote";
import { Glyph } from "./common/Glyph";

export function TaskSidebar({
  task, folders, cs, accent, isMobile, lang,
  openSubtaskId, setOpenSubtaskId, setSidebarSelection,
  patchSidebarSubtask, toggleSidebarTaskDone, patchSidebarTask, toggleSidebarSubtask,
  pomodoroActive, setPomodoroActive, pomodoroSec, setPomodoroSec,
  pomodoroTaskId, setPomodoroTaskId, setPomodoroEnd, t
}) {
  const [newSubTitle, setNewSubTitle] = React.useState("");
  const [editingSubId, setEditingSubId] = React.useState(null);
  const [editingSubTitle, setEditingSubTitle] = React.useState("");
  const [textMode, setTextMode] = React.useState(false);
  const [textDraft, setTextDraft] = React.useState("");
  const [hoverSubId, setHoverSubId] = React.useState(null);
  const [dragSubId, setDragSubId] = React.useState(null);
  const [dropSubId, setDropSubId] = React.useState(null);
  const draggedRef = React.useRef(false);
  const refocusSubId = React.useRef(null);
  const isAr = lang === "ar";
  const priorityColorMap = { low: "#64748b", medium: "#f59e0b", high: "#ef4444" };
  const pColor = priorityColorMap[task.priority] || accent;
  const openSub = openSubtaskId ? findSubDeep(task.subtasks, openSubtaskId) : null;
  const allSubs = flatSubsDeep(task.subtasks || []);
  const orderedSubs = [...allSubs].sort((a, b) => Number(a.done) - Number(b.done));
  const { done: doneSubsCount, pct: subsPct } = subtaskProgress(task.subtasks || []);
  const successGreen = isDarkHex(cs.bg) ? "#10b981" : "#047857";

  const moveSub = (subId, dir) => {
    const next = moveSubDeep(task.subtasks || [], subId, dir, true);
    if (next === task.subtasks) return;
    refocusSubId.current = subId;
    patchSidebarTask({ subtasks: next });
  };

  // Drag one subtask onto another to nest it; drop it on the list itself to put it back at the top.
  const nestSub = (subId, parentId) => {
    if (!subId) return;
    const next = reparentSubDeep(task.subtasks || [], subId, parentId);
    setDragSubId(null);
    setDropSubId(null);
    if (next === task.subtasks) return;
    patchSidebarTask({ subtasks: next });
  };

  React.useEffect(() => {
    const id = refocusSubId.current;
    if (!id) return;
    refocusSubId.current = null;
    const el = document.getElementById(`subrow_${id}`);
    if (el) el.focus();
  });

  const openTextMode = () => {
    setTextDraft(subtasksToText(task.subtasks || []));
    setTextMode(true);
  };
  const applyTextMode = () => {
    patchSidebarTask({ subtasks: textToSubtasks(textDraft, task.subtasks || []) });
    setTextMode(false);
  };

  const addQuickSubtask = () => {
    const clean = (newSubTitle || "").trim();
    if (!clean) return;
    const nextSub = {
      id: `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      done: false,
      subtasks: [],
      note: "",
      dueDate: "",
      priority: "none"
    };
    patchSidebarTask({ subtasks: [...(task.subtasks || []), nextSub] });
    setNewSubTitle("");
  };

  const startInlineRename = (sub) => {
    setEditingSubId(sub.id);
    setEditingSubTitle(sub.title || "");
  };

  const commitInlineRename = () => {
    const clean = (editingSubTitle || "").trim();
    if (!editingSubId) return;
    if (clean) patchSidebarSubtask(editingSubId, { title: clean });
    setEditingSubId(null);
    setEditingSubTitle("");
  };
  
  React.useEffect(() => {
    if (!openSubtaskId) return;
    const el = document.getElementById(`sub_${openSubtaskId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.style.background = accent + "22";
      setTimeout(() => { el.style.background = ""; }, 1500);
    }
  }, [openSubtaskId, accent]);

  if (openSub) {
    return (
      <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
          <button onClick={() => setOpenSubtaskId(null)} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, display: "flex", alignItems: "center", justifyContent: "center" }}>←</button>
          <div style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{task.title}</div>
          <button aria-label="Close details" title="Close details" onClick={() => { setOpenSubtaskId(null); setSidebarSelection({ type: null, id: null }); }} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16 }}><Glyph name="close" size={16} /></button>
        </div>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10, borderInlineStart: `3px solid ${pColor}`, paddingInlineStart: 12, marginBottom: 12, flexShrink: 0 }}>
          <button aria-label="Toggle done" title="Toggle done" onClick={() => patchSidebarSubtask(openSub.id, { done: !openSub.done })} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${openSub.done ? "#10b981" : pColor + "88"}`, background: openSub.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 10 }}>{openSub.done ? <Glyph name="check" size={11} /> : null}</button>
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 18, fontWeight: 700, color: openSub.done ? cs.muted : cs.text, textDecoration: openSub.done ? "line-through" : "none" }}>{openSub.title}</div><div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginTop: 3 }}>{isAr ? "مهمة فرعية" : "Subtask"}</div></div>
        </div>
        <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
          <div style={{ marginBottom: 10 }}>
            <NoteEditorToolbar isMobile={isMobile} accent={accent} textareaId={`subtask-note-${openSub.id}`} />
          </div>
          <RenderedNote lang={lang}
            value={openSub.note || ""}
            onChange={val => patchSidebarSubtask(openSub.id, { note: val })}
            placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
            cs={cs} accent={accent} isMobile={isMobile}
            textareaId={`subtask-note-${openSub.id}`}
          />
        </div>
      </div>
    );
  }

  const folder = (folders || []).find(f => f.id === task.folderId);
  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
        <button
          onClick={e => {
            e.stopPropagation();
            toggleSidebarTaskDone();
          }}
          style={{
            width: 24, height: 24, borderRadius: "50%",
            border: `2px solid ${task.done ? "#10b981" : accent}`,
            background: task.done ? "#10b981" : "transparent",
            color: "#fff", cursor: "pointer", fontSize: 11,
            display: "flex", alignItems: "center",
            justifyContent: "center", flexShrink: 0,
            transition: "all 0.2s",
            boxShadow: task.done ? "0 0 8px #10b98144" : "none"
          }}
          aria-label="Toggle done" aria-pressed={!!task.done}
        >
          {task.done ? <Glyph name="check" size={11} /> : null}
        </button>
        <div style={{ flex: 1 }} />
        <button onClick={() => { const d = task.dueDate ? "" : (new Date().toISOString().slice(0, 10)); patchSidebarTask({ dueDate: d }); }} style={{ display: "flex", alignItems: "center", gap: 5, background: "transparent", border: "none", color: cs.muted, cursor: "pointer" }}><span>{isAr ? "تاريخ الاستحقاق" : "Due Date"}</span></button>
        <button aria-label="Close details" title="Close details" onClick={() => setSidebarSelection({ type: null, id: null })} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16 }}><Glyph name="close" size={16} /></button>
      </div>
      {pomodoroActive && pomodoroTaskId === task.id ? (
        <div style={{ background: accent + "15", border: `1px solid ${accent}44`, borderRadius: 10, padding: "10px 12px", marginBottom: 10, textAlign: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 800, color: accent }}>{String(Math.floor(pomodoroSec / 60)).padStart(2, "0")}:{String(pomodoroSec % 60).padStart(2, "0")}</div>
          <button onClick={() => { setPomodoroActive(false); setPomodoroEnd(null); setPomodoroSec(0); setPomodoroTaskId(null); }} style={{ marginTop: 6, background: "#ef444422", border: "1px solid #ef4444", borderRadius: 8, color: "#ef4444", padding: "5px 14px", cursor: "pointer" }}>{isAr ? "إلغاء" : "Cancel"}</button>
        </div>
      ) : (!pomodoroActive && !task.done && (
        <FocusSessionStarter task={task} accent={accent} isAr={isAr} setPomodoroActive={setPomodoroActive} setPomodoroEnd={setPomodoroEnd} setPomodoroSec={setPomodoroSec} setPomodoroTaskId={setPomodoroTaskId} />
      ))}
      <div style={{ borderInlineStart: `3px solid ${pColor}`, paddingInlineStart: 12, marginBottom: 12, flexShrink: 0 }}>
        <input value={task.title || ""} onChange={e => patchSidebarTask({ title: e.target.value })} placeholder={isAr ? "عنوان المهمة" : "Task title"} style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: 18, fontWeight: 700 }} />
        {task.dueDate && (
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
            <input type="date" value={task.dueDate || ""} onChange={e => patchSidebarTask({ dueDate: e.target.value })} style={{ background: "transparent", border: "none", outline: "none", color: cs.muted }} />
            {task.dueTime && <input type="time" value={task.dueTime || ""} onChange={e => patchSidebarTask({ dueTime: e.target.value })} style={{ background: "transparent", border: "none", outline: "none", color: cs.muted }} />}
          </div>
        )}
      </div>

      {/* Subtasks card (kept at top for immediate visibility) */}
      <div style={{
        flexShrink: 0,
        marginBottom: 12,
        borderRadius: 12,
        border: `1px solid ${accent}33`,
        background: `linear-gradient(180deg, ${accent}14 0%, ${cs.surface} 58%)`,
        padding: "10px 10px 8px"
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 8 }}>
          <div style={{ fontSize: 12, color: accent, fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.06em" }}>
            {isAr ? "المهام الداخلية" : "Subtasks"}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ fontSize: 11, color: allSubs.length && subsPct === 100 ? successGreen : cs.muted, fontWeight: 700 }}>
              {doneSubsCount}/{allSubs.length} · {subsPct}%
            </div>
            <button
              onClick={() => (textMode ? setTextMode(false) : openTextMode())}
              aria-pressed={textMode}
              title={isAr ? "التحرير كنص" : "Edit as text"}
              style={{ background: textMode ? `${accent}22` : "transparent", border: `1px solid ${cs.border}88`, borderRadius: 7, color: cs.text, padding: "2px 8px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}
            >
              {textMode ? (isAr ? "قائمة" : "List") : (isAr ? "نص" : "Text")}
            </button>
          </div>
        </div>
        {textMode ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <textarea
              id={`subtask-text-${task.id}`}
              autoFocus
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); applyTextMode(); }
                if (e.key === "Escape") { e.stopPropagation(); setTextMode(false); }
              }}
              spellCheck={false}
              dir="ltr"
              rows={8}
              style={{ width: "100%", boxSizing: "border-box", resize: "vertical", background: `${cs.bg}cc`, border: `1px solid ${cs.border}66`, borderRadius: 9, padding: "8px 10px", color: cs.text, fontSize: 12, lineHeight: 1.5, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", outline: "none" }}
            />
            <div style={{ fontSize: 11, color: cs.muted, lineHeight: 1.4 }}>
              {isAr ? "سطر لكل مهمة. أضف مسافتين للتداخل. [x] تعني منجزة." : "One per line. Indent 2 spaces to nest. [x] marks done."}
            </div>
            <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
              <button onClick={() => setTextMode(false)} style={{ background: "transparent", border: `1px solid ${cs.border}88`, borderRadius: 9, color: cs.text, padding: "6px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{isAr ? "إلغاء" : "Cancel"}</button>
              <button onClick={applyTextMode} style={{ background: accent, border: "none", borderRadius: 9, color: "#fff", padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>{isAr ? "تطبيق" : "Apply"}</button>
            </div>
          </div>
        ) : (<>

        <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
          <input
            value={newSubTitle}
            onChange={(e) => setNewSubTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") addQuickSubtask();
              if (e.key === "Escape") setNewSubTitle("");
            }}
            placeholder={isAr ? "إضافة مهمة داخلية..." : "Add subtask..."}
            style={{
              flex: 1,
              background: `${cs.bg}cc`,
              border: `1px solid ${cs.border}66`,
              borderRadius: 9,
              padding: "8px 10px",
              color: cs.text,
              fontSize: 12,
              outline: "none"
            }}
          />
          <button
            onClick={addQuickSubtask}
            style={{
              background: accent,
              border: "none",
              borderRadius: 9,
              color: "#fff",
              padding: "8px 10px",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer"
            }}
          >
            {isAr ? "إضافة" : "Add"}
          </button>
        </div>

        <div style={{ height: 4, background: `${cs.border}88`, borderRadius: 99, overflow: "hidden", marginBottom: 8 }}>
          <div style={{ height: "100%", width: `${subsPct}%`, background: subsPct === 100 && allSubs.length ? successGreen : accent, borderRadius: 99, transition: "width 0.25s ease" }} />
        </div>
        {allSubs.length === 0 ? (
          <div style={{ color: cs.muted + "88", fontSize: 12, fontStyle: "italic", padding: "4px 2px 2px" }}>
            {isAr ? "لا توجد مهام داخلية" : "No subtasks yet"}
          </div>
        ) : (
          <div
            onDragOver={(e) => { if (dragSubId) e.preventDefault(); }}
            onDrop={(e) => { e.preventDefault(); nestSub(dragSubId, null); }}
            style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 210, overflowY: "auto", paddingRight: 2 }}
          >
            {dragSubId && (
              <span style={{ fontSize: 10.5, color: accent, padding: "0 2px" }}>
                {isAr ? "أفلتها على مهمة داخلية عشان تبقى جوّاها، أو هنا عشان ترجع لفوق" : "Drop it on another subtask to nest it, or here to put it back at the top"}
              </span>
            )}
            {orderedSubs.map((sub) => (
              <button
                key={sub.id}
                id={`subrow_${sub.id}`}
                onClick={() => { if (draggedRef.current) return; setOpenSubtaskId(sub.id); }}
                draggable
                onDragStart={(e) => {
                  draggedRef.current = true;
                  setDragSubId(sub.id);
                  try { e.dataTransfer.setData("text/plain", sub.id); e.dataTransfer.effectAllowed = "move"; } catch { /* older webviews */ }
                }}
                onDragEnd={() => { setDragSubId(null); setDropSubId(null); setTimeout(() => { draggedRef.current = false; }, 0); }}
                onDragOver={(e) => { if (!dragSubId || dragSubId === sub.id) return; e.preventDefault(); if (dropSubId !== sub.id) setDropSubId(sub.id); }}
                onDragLeave={() => { if (dropSubId === sub.id) setDropSubId(null); }}
                onDrop={(e) => { e.preventDefault(); e.stopPropagation(); nestSub(dragSubId, sub.id); }}
                onMouseEnter={() => setHoverSubId(sub.id)}
                onMouseLeave={() => setHoverSubId((h) => (h === sub.id ? null : h))}
                onFocus={() => setHoverSubId(sub.id)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && (e.key === "ArrowUp" || e.key === "ArrowDown") && e.target === e.currentTarget) {
                    e.preventDefault();
                    moveSub(sub.id, e.key === "ArrowUp" ? -1 : 1);
                  }
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  width: "100%",
                  background: `${cs.bg}b3`,
                  border: `1px solid ${cs.border}55`,
                  borderRadius: 9,
                  padding: "8px 10px",
                  cursor: "pointer",
                  color: cs.text,
                  textAlign: "left",
                  ...(dropSubId === sub.id ? { border: `1px dashed ${accent}`, background: `${accent}1f` } : null),
                }}
              >
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSidebarSubtask(sub.id);
                  }}
                  style={{
                    width: 16,
                    height: 16,
                    borderRadius: 6,
                    border: `2px solid ${sub.done ? "#10b981" : cs.border}`,
                    background: sub.done ? "#10b981" : "transparent",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    flexShrink: 0
                  }}
                  aria-label="Toggle done" aria-pressed={!!sub.done}
                >
                  {sub.done ? <Glyph name="check" size={11} /> : null}
                </span>
                {editingSubId === sub.id ? (
                  <input
                    autoFocus
                    value={editingSubTitle}
                    onChange={(e) => setEditingSubTitle(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onBlur={commitInlineRename}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") commitInlineRename();
                      if (e.key === "Escape") {
                        setEditingSubId(null);
                        setEditingSubTitle("");
                      }
                    }}
                    style={{
                      flex: 1,
                      marginLeft: (sub._depth || 0) * 12,
                      background: `${cs.bg}e6`,
                      border: `1px solid ${accent}66`,
                      borderRadius: 7,
                      padding: "5px 8px",
                      color: cs.text,
                      fontSize: 12,
                      outline: "none"
                    }}
                  />
                ) : (
                  <span style={{
                    flex: 1,
                    fontSize: 13,
                    color: sub.done ? cs.muted : cs.text,
                    textDecoration: sub.done ? "line-through" : "none",
                    marginLeft: (sub._depth || 0) * 12
                  }}>
                    {sub.title || (isAr ? "(بدون عنوان)" : "(Untitled)")}
                  </span>
                )}
                {hoverSubId === sub.id && editingSubId !== sub.id ? (
                  <span style={{ display: "flex", flexDirection: "column", flexShrink: 0 }}>
                    {[-1, 1].map((dir) => (
                      <span
                        key={dir}
                        role="button"
                        aria-label={dir < 0 ? (isAr ? "نقل لأعلى" : "Move up") : (isAr ? "نقل لأسفل" : "Move down")}
                        title={(dir < 0 ? (isAr ? "نقل لأعلى" : "Move up") : (isAr ? "نقل لأسفل" : "Move down")) + " (Ctrl+" + (dir < 0 ? "↑" : "↓") + ")"}
                        onClick={(e) => { e.stopPropagation(); moveSub(sub.id, dir); }}
                        style={{ width: 22, height: 11, display: "flex", alignItems: "center", justifyContent: "center", color: cs.text, cursor: "pointer" }}
                      >
                        <svg width="10" height="6" viewBox="0 0 10 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" style={{ transform: dir < 0 ? "none" : "rotate(180deg)" }}><path d="M1 5l4-4 4 4" /></svg>
                      </span>
                    ))}
                  </span>
                ) : null}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    startInlineRename(sub);
                  }}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 6,
                    border: "none",
                    background: "transparent",
                    color: cs.muted,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0
                  }}
                  title={isAr ? "إعادة تسمية" : "Rename"}
                >
                  <Glyph name="edit" size={13} />
                </button>
              </button>
            ))}
          </div>
        )}
        </>)}
      </div>

      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflowY: "auto", position: "relative" }}>
        <div style={{ position: "sticky", top: 0, zIndex: 10, marginBottom: 8 }}>
          <NoteEditorToolbar isMobile={isMobile} accent={accent} textareaId={`task-note-${task.id}`} />
        </div>
        <RenderedNote lang={lang}
          value={task.note || ""}
          onChange={val => patchSidebarTask({ note: val })}
          placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
          cs={cs} accent={accent} isMobile={isMobile}
          textareaId={`task-note-${task.id}`}
          style={{ minHeight: 120, marginBottom: 12 }}
        />
        
        {/* Tags section in Sidebar */}
        <div style={{ paddingBottom: 12 }}>
          <div style={{ fontSize: 12, color: cs.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span>{isAr ? "الأوسمة" : "Tags"}</span>
            <button 
              onClick={() => {
                const nt = window.prompt(isAr ? "أضف وسماً جديداً:" : "Add new tag:");
                if (nt && nt.trim()) {
                  const existing = task.tags || [];
                  if (!existing.includes(nt.trim())) {
                    patchSidebarTask({ tags: [...existing, nt.trim()] });
                  }
                }
              }} 
              style={{ background: "transparent", border: "none", color: accent, cursor: "pointer", display: "flex", alignItems: "center", gap: 3, fontSize: 11, fontWeight: 700 }}
            >
              <span>{isAr ? "إضافة +" : "+ Add"}</span>
            </button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {(task.tags || []).map(tag => (
              <div key={tag} style={{ display: "flex", alignItems: "center", gap: 6, background: accent + "12", border: `1px solid ${accent}33`, borderRadius: 12, padding: "4px 10px", fontSize: 12, color: accent, fontWeight: 600 }}>
                <span>#{tag}</span>
                <span 
                  onClick={(e) => {
                    e.stopPropagation();
                    const filtered = (task.tags || []).filter(t => t !== tag);
                    patchSidebarTask({ tags: filtered });
                  }} 
                  style={{ cursor: "pointer", fontSize: 14, opacity: 0.6, marginLeft: 2 }}
                >×</span>
              </div>
            ))}
            {(!task.tags || task.tags.length === 0) && (
              <div style={{ color: cs.muted + "66", fontSize: 12, fontStyle: "italic" }}>{isAr ? "لا توجد أوسمة" : "No tags assigned"}</div>
            )}
          </div>
        </div>

      </div>
      <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 4, padding: "6px 0 2px", borderTop: `1px solid ${cs.border}22` }}>
        <span style={{ fontSize: 12, color: cs.muted, display: "flex", alignItems: "center", gap: 4 }}>{folder?.name || "Inbox"}</span>
      </div>
    </div>
  );
}


// Stage 7 Batch B (F05): preset-driven focus session starter. Replaces the
// hardcoded 25-minute button; presets come from the shared defaults plus the
// device-local custom store. Cycles are informational only (the current
// pomodoro flow runs single sessions).
function FocusSessionStarter({ task, accent, isAr, setPomodoroActive, setPomodoroEnd, setPomodoroSec, setPomodoroTaskId }) {
  const [custom] = useFocusPresets();
  const presets = [...DEFAULT_FOCUS_PRESETS, ...(custom || [])];
  const [presetId, setPresetId] = React.useState(DEFAULT_FOCUS_PRESETS[0].id);
  const preset = presets.find((p) => p.id === presetId) || presets[0];
  return (
    <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
      <select value={presetId} onChange={(e) => setPresetId(e.target.value)} aria-label={isAr ? "إعداد الجلسة" : "Session preset"}
        style={{ background: "transparent", border: `1px solid ${accent}44`, borderRadius: 10, color: accent, fontSize: 12, fontWeight: 700, padding: "0 8px", cursor: "pointer", outline: "none" }}>
        {presets.map((p) => <option key={p.id} value={p.id} style={{ color: "#000" }}>{p.name}</option>)}
      </select>
      <button onClick={() => { setPomodoroActive(true); setPomodoroEnd(Date.now() + preset.focusMinutes * 60 * 1000); setPomodoroSec(preset.focusMinutes * 60); setPomodoroTaskId(task.id); }}
        style={{ flex: 1, background: accent + "15", border: `1px solid ${accent}44`, borderRadius: 10, padding: "8px", cursor: "pointer", color: accent, fontWeight: 700 }}>
        {isAr ? `ابدأ جلسة ${preset.focusMinutes} دقيقة` : `Start ${preset.focusMinutes}-min session`}
      </button>
    </div>
  );
}
