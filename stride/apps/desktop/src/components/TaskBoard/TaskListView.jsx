import React, { useState, useEffect, useRef, useMemo } from "react";
import { fmtStoredTime } from "../../utils/timeDisplay";
import { flatSubsDeep, subtaskProgress, patchSubDeep } from "../../utils/subtasks";
import { TrashIcon, LucideIcon } from "../icons/Icons";
import { displayTime } from "@stride/shared";
import { isDarkHex } from "../../utils/helpers";

// Stage 7 Batch B (T14, display-only): task times are floating wall-clock
// ("9:00 wherever the user is"); displayTime resolves what to show in the
// viewer's zone. No task field changes; zoned storage stays deferred.
const VIEWER_ZONE = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"; } catch { return "UTC"; } });
const fmtFloating = (task, settings) => fmtStoredTime(displayTime({ date: task.dueDate || "", time: task.dueTime || null, floating: true }, null, VIEWER_ZONE).time || task.dueTime, settings);

// Reminder per subtask: one small pill per expanded subtask row. Codes match the task engine
// (at_time, 15m, 60m, 1d). The subtask needs its own dueDate; the alert uses the parent task's
// time, else the engine's end-of-day rule. Clearing writes "" (never undefined) so sync payloads stay valid.
export const SUBTASK_REMINDER_OPTIONS = [
  ["at_time", "At time", "في الوقت"],
  ["15m", "15 min before", "قبل 15 دقيقة"],
  ["60m", "1 hour before", "قبل ساعة"],
  ["1d", "1 day before", "قبل يوم"],
];
export function subtaskReminderLabel(code, isRTL) {
  const row = SUBTASK_REMINDER_OPTIONS.find(([c]) => c === code);
  return row ? (isRTL ? row[2] : row[1]) : "";
}
export function subtaskReminderHint(parentTime, isRTL, settings) {
  if (parentTime) { const tm = fmtStoredTime(parentTime, settings); return isRTL ? `يستخدم وقت المهمة (${tm})` : `Uses the task's time (${tm})`; }
  return isRTL ? "المهمة بلا وقت: يُستخدم نهاية اليوم" : "Task has no time: uses end of day";
}
function fmtSubDue(day, isRTL) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day || "");
  if (!m) return "";
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(isRTL ? "ar-u-nu-latn" : "en-US", { month: "short", day: "numeric" });
}
function SubtaskReminderControl({ st, task, bg, accent, isRTL, settings, open, setOpen, onSet }) {
  const btnRef = useRef(null);
  const popRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const first = popRef.current && popRef.current.querySelector("button");
    if (first) first.focus();
    const away = (e) => { if (popRef.current && !popRef.current.contains(e.target) && btnRef.current && !btnRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open]);
  if (st.done) return null;
  const ring = (e) => { if (e.currentTarget.matches(":focus-visible")) { e.currentTarget.style.outline = `2px solid ${accent}`; e.currentTarget.style.outlineOffset = "2px"; } };
  const noRing = (e) => { e.currentTarget.style.outline = "none"; };
  if (!st.dueDate) {
    return <span data-testid="subtask-reminder-hint" style={{ fontSize: 11, color: bg.muted, flexShrink: 0 }}>{isRTL ? "حدّد تاريخ الاستحقاق أولاً" : "Set a due date first"}</span>;
  }
  const code = st.reminder || "";
  const hint = subtaskReminderHint(task.dueTime, isRTL, settings);
  const label = code ? subtaskReminderLabel(code, isRTL) : (isRTL ? "بدون تذكير" : "No reminder");
  const close = () => { setOpen(false); if (btnRef.current) btnRef.current.focus(); };
  return (
    <>
      <button
        ref={btnRef} type="button" data-testid="subtask-reminder-pill" aria-haspopup="menu" aria-expanded={open}
        aria-label={`${isRTL ? "تذكير" : "Reminder"}: ${label}`} title={`${isRTL ? "تذكير" : "Reminder"}: ${hint}`}
        onClick={(e) => { e.stopPropagation(); setOpen(!open); }}
        onFocus={ring} onBlur={noRing}
        style={{ display: "inline-flex", alignItems: "center", gap: 5, height: 24, padding: "0 9px", borderRadius: 999, fontSize: 11, fontWeight: 600, cursor: "pointer", flexShrink: 0, whiteSpace: "nowrap", background: code ? accent + "1a" : "transparent", color: code ? bg.text : bg.muted, border: code ? `1px solid ${accent}` : `1px dashed ${bg.muted}` }}
      >
        {code && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>}
        <span>{label}</span>
      </button>
      {open && (
        <div
          ref={popRef} role="menu" dir={isRTL ? "rtl" : "ltr"} data-testid="subtask-reminder-menu"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === "Escape") { e.stopPropagation(); close(); return; }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              const items = Array.from(popRef.current.querySelectorAll("button"));
              const i = items.indexOf(document.activeElement);
              items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus();
            }
          }}
          style={{ order: 100, flexBasis: "100%", boxSizing: "border-box", maxWidth: 240, margin: "4px 30px 2px", padding: 4, display: "flex", flexDirection: "column", gap: 2, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10 }}
        >
          {SUBTASK_REMINDER_OPTIONS.map(([c, en, ar]) => {
            const sel = c === code;
            return (
              <button
                key={c} type="button" role="menuitemradio" aria-checked={sel} data-testid={`subtask-reminder-opt-${c}`}
                onClick={(e) => { e.stopPropagation(); onSet(sel ? "" : c); close(); }}
                onFocus={ring} onBlur={noRing}
                style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 28, padding: "0 8px", borderRadius: 7, border: sel ? `1px solid ${accent}` : "1px solid transparent", background: sel ? accent + "1a" : "transparent", color: bg.text, fontSize: 12, fontWeight: sel ? 700 : 500, cursor: "pointer", textAlign: "start" }}
              >
                <span style={{ width: 14, display: "inline-flex", justifyContent: "center", flexShrink: 0 }}>{sel && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>}</span>
                <span>{isRTL ? ar : en}</span>
              </button>
            );
          })}
          <div data-testid="subtask-reminder-hint-text" style={{ fontSize: 11, color: bg.muted, padding: "4px 8px 2px" }}>{hint}</div>
        </div>
      )}
    </>
  );
}

export default function TaskListView({
  filtered, groups, groupBy, folders, bg, accent, isRTL, t, isMobile, settings,
  priorityColor, emptyArtStyle, iconBtnBase,
  listExpandedIds, setListExpandedIds,
  listDragTaskId, setListDragTaskId,
  startListPress, endListPress, reorderListTasks,
  toggleTask, onSelectTask, pinTask, deleteTask, premiumTab, restoreTrashedTask, deleteForever, setTaskFlow,
  editingId, setEditingId, updateTask, setTaskStatus, duplicateTask, renameTask,
  renamingTaskId, renamingTaskTitle, setRenamingTaskTitle, confirmRenameTask, cancelRenameTask,
  editingSubId, setEditingSubId, editingSubTitle, setEditingSubTitle,
  toggleSubtask, deleteSubtaskFromTask, addSubtaskToTask, renameSubtaskInTask,
  getTaskStatus, isTaskDone,
  filteredCourses = [], renderCourseCard,
  setTaskCtxMenu,
  // Item 3: optional custom group header renderer (folder sections). When
  // set, group header rows render through it instead of the plain label.
  renderGroupHeader
}) {
  // Render rows progressively: mounting thousands of task cards at once froze the UI.
  // More rows load automatically as the user scrolls to the end of the list, so nothing is hidden.
  const PAGE = 60;
  const [visibleCount, setVisibleCount] = useState(PAGE);
  const sentinelRef = useRef(null);
  const [reminderOpenKey, setReminderOpenKey] = useState(null);
  const total = filtered.length;
  // Stage 7 Batch C (Z25): optional grouped rendering. When groups are
  // provided, header rows are interleaved with the group tasks and the same
  // pagination applies to the flattened row list.
  const listRows = useMemo(() => {
    if (!groups) return filtered;
    const out = [];
    for (const g of groups) {
      out.push({ __groupHeader: g.key, id: `__gh_${g.key}` });
      for (const tk of g.tasks) out.push(tk);
    }
    return out;
  }, [groups, filtered]);
  const groupHeaderLabel = (key) => {
    if (groupBy === "list") {
      if (key === "(none)") return isRTL ? "بدون مسار" : "No track";
      return (folders || []).find(f => f.id === key)?.name || key;
    }
    if (key === "(none)") return isRTL ? "بدون" : "None";
    if (groupBy === "priority") return t[key] || key;
    return key;
  };
  useEffect(() => {
    if (visibleCount >= total) return undefined;
    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") { setVisibleCount(total); return undefined; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) setVisibleCount(c => Math.min(total, c + PAGE));
    }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [visibleCount, total]);
  const listContent = (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {filteredCourses.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: bg.muted, letterSpacing: 1, textTransform: 'uppercase', paddingLeft: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
            <LucideIcon name="library" size={14} color={bg.muted} />
            <span>{isRTL ? 'الكورسات العامة' : 'Global Courses'}</span>
          </div>
          {filteredCourses.map(renderCourseCard)}
          <div style={{ height: 1, background: bg.border + '22', margin: '8px 0' }} />
        </div>
      )}

      {!filtered.length && !filteredCourses.length && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, minHeight: 48, background: bg.card, border: `1px dashed ${bg.border}`, borderRadius: 10, padding: "10px 12px", color: bg.muted, fontSize: 13 }}>
          <div style={{ ...emptyArtStyle, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <LucideIcon name="leaf" size={48} color={bg.muted} strokeWidth={1} />
          </div>
          <div style={{ fontSize: 14, fontWeight: 700, color: bg.text, marginBottom: 4 }}>{t.noTasks}</div>
          <div style={{ fontSize: 11, color: bg.muted }}>{isRTL ? "يوم هادئ. أضف مهمة جديدة وابدأ بخطوة صغيرة." : "Calm day. Add one small task and keep momentum."}</div>
        </div>
      )}
      {listRows.slice(0, visibleCount).map(task => {
        if (task.__groupHeader !== undefined) {
          if (renderGroupHeader) return <React.Fragment key={task.id}>{renderGroupHeader(task.__groupHeader)}</React.Fragment>;
          return (
            <div key={task.id} style={{ fontSize: 11, fontWeight: 700, color: bg.muted, letterSpacing: "0.06em", textTransform: "uppercase", padding: "10px 4px 2px" }}>
              {groupHeaderLabel(task.__groupHeader)}
            </div>
          );
        }
        const folder = (folders || []).find(f => f.id === task.folderId);
        const status = getTaskStatus(task);
        const done = isTaskDone(task);
        const nonOpen = status !== "open";
        const hasSubs = !!(task.subtasks || []).length;
        const flatSubs = hasSubs ? flatSubsDeep(task.subtasks) : [];
        const { done: subsDone, total: subsTotal, pct: subsPercent } = subtaskProgress(task.subtasks || []);
        const successGreen = isDarkHex(bg.bg) ? "#10b981" : "#047857";
        const isExpanded = listExpandedIds.has(task.id);
        const toggleExpand = () => setListExpandedIds(prev => { const next = new Set(prev); if (next.has(task.id)) next.delete(task.id); else next.add(task.id); return next; });
        return (
          <div key={task.id} className={`task-card${isExpanded ? " is-expanded" : ""}`} style={{ background: bg.card, border: `1px solid ${done ? bg.border : priorityColor[task.priority] + "44"}`, borderRadius: 12, overflow: "hidden", opacity: nonOpen ? 0.65 : 1, boxShadow: `0 2px 10px ${done ? "#0000" : priorityColor[task.priority] + "12"}` }}>
            {/* Task Header */}
            <div
              onClick={() => onSelectTask && onSelectTask(task.id)}
              onPointerDown={() => startListPress(task.id)}
              onPointerUp={() => { endListPress(); setListDragTaskId(null); }}
              onPointerCancel={() => { endListPress(); setListDragTaskId(null); }}
              onPointerEnter={() => { if (listDragTaskId && listDragTaskId !== task.id) reorderListTasks(listDragTaskId, task.id); }}
              className="task-card-head"
              style={{ display: "flex", alignItems: "center", gap: 9, minHeight: 52, boxSizing: "border-box", padding: "7px 12px", cursor: listDragTaskId === task.id ? "grabbing" : "pointer", background: listDragTaskId === task.id ? accent + "18" : "transparent" }}
            >
              <button className="task-check" aria-label={task.title} onClick={() => toggleTask(task.id)} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${done ? "#10b981" : bg.border}`, background: done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                {done && <LucideIcon name="check" size={14} color="#fff" strokeWidth={3} />}
              </button>
              <div style={{ flex: 1, minWidth: 0 }} onClick={() => onSelectTask && onSelectTask(task.id)}>
                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                  <div className="task-card-title" title={task.title} style={{ fontWeight: 700, fontSize: 15, textDecoration: nonOpen ? "line-through" : "none", color: bg.text }}>{task.title}</div>
                  {status === "wontdo" && <span style={{ fontSize: 11, color: "#f59e0b", background: "#f59e0b18", padding: "1px 7px", borderRadius: 99 }}>Won't Do</span>}
                  {status === "trash" && <span style={{ fontSize: 11, color: "#ef4444", background: "#ef444418", padding: "1px 7px", borderRadius: 99 }}>Trash</span>}
                </div>
                <div className="task-card-meta" style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: 12, color: bg.muted, marginTop: 3 }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 3 }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 7h18M3 12h18M3 17h18" /></svg>{folder?.name || "Inbox"}</span>
                  {task.dueDate && <span style={{ display: "flex", alignItems: "center", gap: 3 }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg><bdi dir="ltr" style={{ unicodeBidi: "isolate" }}>{task.dueDate}{task.dueTime ? ` ${fmtFloating(task, settings)}` : ""}</bdi></span>}
                  <span style={{ color: priorityColor[task.priority], fontWeight: 600 }}>{t[task.priority]}</span>
                  {task.taskType && <span>{t[task.taskType] || task.taskType}</span>}
                  {task.repeat && task.repeat !== "none" && (
                    <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <LucideIcon name="repeat" size={10} />
                      {t[task.repeat] || task.repeat}
                    </span>
                  )}
                  {task.estimateMin > 0 && (
                    <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <LucideIcon name="timer" size={10} />
                      {isRTL ? (<><bdi dir="ltr">{task.estimateMin}</bdi>{" "}د</>) : (`${task.estimateMin}m`)}
                    </span>
                  )}
                  {task.location && (
                    <span style={{ display: "flex", alignItems: "center", gap: 3 }}>
                      <LucideIcon name="map-pin" size={10} />
                      {task.location}
                    </span>
                  )}
                </div>
                {!!(task.tags || []).length && <div className="task-card-tags" style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 4 }}>{(task.tags || []).map((tg, i) => <span key={`${task.id}_${i}`} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 999, background: bg.surface, border: `1px solid ${bg.border}`, color: bg.muted }}>#{tg}</span>)}</div>}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                {hasSubs && (
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: subsPercent === 100 ? successGreen : accent }}>{subsPercent}%</div>
                    <div style={{ fontSize: 11, color: bg.muted }}>{subsDone}/{subsTotal}</div>
                  </div>
                )}
                {pinTask && (
                  <button
                    onClick={(e) => { e.stopPropagation(); pinTask(task.id); }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) { e.currentTarget.style.outline = `2px solid ${accent}`; e.currentTarget.style.outlineOffset = "2px"; } }}
                    onBlur={(e) => { e.currentTarget.style.outline = "none"; }}
                    className="task-card-pin" aria-pressed={!!task.pinned}
                    aria-label={task.pinned ? (isRTL ? "إلغاء التثبيت" : "Unpin") : (isRTL ? "تثبيت" : "Pin")}
                    title={task.pinned ? (isRTL ? "إلغاء التثبيت" : "Unpin") : (isRTL ? "تثبيت" : "Pin")}
                    style={{ width: 28, height: 28, borderRadius: 8, border: `${task.pinned ? 2 : 1}px solid ${task.pinned ? accent : bg.border}`, background: task.pinned ? accent + "18" : "transparent", color: task.pinned ? accent : bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}
                  >
                    <LucideIcon name="pin" size={14} strokeWidth={task.pinned ? 2.75 : 2} fill={task.pinned ? "currentColor" : "none"} />
                  </button>
                )}
                <button 
                  onClick={(e) => { e.stopPropagation(); toggleExpand(); }} 
                  style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${bg.border}`, background: isExpanded ? accent + "18" : "transparent", color: isExpanded ? accent : bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, transition: "all .15s", opacity: hasSubs ? 1 : 0.6 }}
                  title={isRTL ? "مهام فرعية" : "Subtasks"}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .15s" }}><polyline points="6 9 12 15 18 9" /></svg>
                </button>
              </div>
              <div style={{ display: "flex", gap: 3, flexShrink: 0 }}>
                {/* Single Context Menu Trigger Replace Separate Pin/Edit/Delete Buttons */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setTaskCtxMenu && setTaskCtxMenu({ id: task.id, x: e.clientX, y: e.clientY });
                  }} 
                  title={isRTL ? "المزيد" : "More"} 
                  style={{ ...iconBtnBase, width: 32, height: 32, borderRadius: 10, background: bg.surface, border: `1px solid ${bg.border}55` }}
                >
                  <LucideIcon name="more-horizontal" size={16} />
                </button>
              </div>
            </div>
            {/* Subtask progress bar */}
            {hasSubs && <div style={{ height: 3, background: bg.surface, margin: "0 14px" }}><div style={{ height: "100%", background: subsPercent === 100 ? successGreen : accent, borderRadius: 3, width: `${subsPercent}%`, transition: "width .3s" }} /></div>}
            {/* Expanded subtasks */}
            {isExpanded && (
              <div className="task-expanded-panel" style={{ padding: "8px 14px 12px", display: "flex", flexDirection: "column", gap: 1 }}>
                {flatSubs.map((st, idx) => {
                  const isEditing = editingSubId === st.id;
                  return (
                    <div key={st.id} className="task-subtask-row" style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", borderRadius: 10, marginLeft: st._depth * 18, transition: "all .15s", cursor: "pointer", background: "transparent", position: "relative", flexWrap: reminderOpenKey === `${task.id}:${st.id}` ? "wrap" : "nowrap" }} onMouseEnter={e => e.currentTarget.style.background = bg.surface + "88"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                      {/* Depth connector line */}
                      {st._depth > 0 && <div style={{ position: "absolute", left: st._depth * 18 - 10, top: 0, bottom: 0, width: 2, background: bg.border + "44", borderRadius: 1 }} />}
                      {/* Animated checkbox */}
                      <div onClick={(e) => { e.stopPropagation(); toggleSubtask(task.id, st.id); }} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${st.done ? "#10b981" : accent + "88"}`, background: st.done ? "#10b981" : "transparent", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, cursor: "pointer", transition: "all .2s", boxShadow: st.done ? "0 0 8px #10b98144" : "none" }}>
                        {st.done && <LucideIcon name="check" size={12} color="#fff" strokeWidth={3} />}
                      </div>
                      {/* Editable title */}
                      {isEditing ? (
                        <input autoFocus value={editingSubTitle} onChange={e => setEditingSubTitle(e.target.value)} onBlur={() => { renameSubtaskInTask(task.id, st.id, editingSubTitle); setEditingSubId(null); }} onKeyDown={e => { if (e.key === "Enter") { renameSubtaskInTask(task.id, st.id, editingSubTitle); setEditingSubId(null); } if (e.key === "Escape") setEditingSubId(null); }} style={{ flex: 1, background: bg.card, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 8px", color: bg.text, fontSize: 14, outline: "none", fontWeight: 500 }} />
                      ) : (
                        <span onDoubleClick={() => { setEditingSubId(st.id); setEditingSubTitle(st.title); }} onClick={() => { onSelectTask && onSelectTask(task.id, st.id); }} style={{ flex: 1, fontSize: 14, color: st.done ? bg.muted : bg.text, textDecoration: st.done ? "line-through" : "none", fontWeight: st.done ? 400 : 500, lineHeight: 1.4 }}>{st.title}</span>
                      )}
                      {/* Reminder per subtask: due-date label, then the reminder pill */}
                      {!isEditing && !!st.dueDate && <span data-testid="subtask-due-label" style={{ fontSize: 11, color: bg.muted, flexShrink: 0 }}><bdi>{fmtSubDue(st.dueDate, isRTL)}</bdi></span>}
                      {!isEditing && (
                        <SubtaskReminderControl
                          st={st} task={task} bg={bg} accent={accent} isRTL={isRTL} settings={settings}
                          open={reminderOpenKey === `${task.id}:${st.id}`}
                          setOpen={(v) => setReminderOpenKey(v ? `${task.id}:${st.id}` : null)}
                          onSet={(code) => updateTask(task.id, { subtasks: patchSubDeep(task.subtasks, st.id, { reminder: code }) })}
                        />
                      )}
                      {/* Action buttons - visible on hover via parent */}
                      {!isEditing && (
                        <div className="sub-actions" style={{ display: "flex", gap: 2, opacity: 0.4, transition: "opacity .15s" }} onMouseEnter={e => e.currentTarget.style.opacity = "1"} onMouseLeave={e => e.currentTarget.style.opacity = "0.4"}>
                          {/* Edit button */}
                          <button onClick={(e) => { e.stopPropagation(); setEditingSubId(st.id); setEditingSubTitle(st.title); }} title={isRTL ? "تعديل" : "Edit"} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = accent} onMouseLeave={e => e.currentTarget.style.color = bg.muted}>
                            <LucideIcon name="pencil" size={12} />
                          </button>
                          {/* Open in sidebar */}
                          <button onClick={(e) => { e.stopPropagation(); onSelectTask && onSelectTask(task.id, st.id); }} title={isRTL ? "ملاحظات" : "Notes"} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = accent} onMouseLeave={e => e.currentTarget.style.color = bg.muted}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                          </button>
                          {/* Delete button */}
                          <button onClick={(e) => { e.stopPropagation(); deleteSubtaskFromTask(task.id, st.id); }} title={isRTL ? "حذف" : "Delete"} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => { e.currentTarget.style.color = "#ef4444"; e.currentTarget.style.background = "#ef444412"; }} onMouseLeave={e => { e.currentTarget.style.color = bg.muted; e.currentTarget.style.background = "transparent"; }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                          </button>
                        </div>
                      )}
                      {/* Done badge */}
                      {st.done && !isEditing && (
                        <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 18, height: 18, borderRadius: "50%", background: "#10b98115", color: "#10b981" }}>
                          <LucideIcon name="check" size={10} strokeWidth={3} />
                        </span>
                      )}
                    </div>
                  );
                })}
                {/* Add subtask input */}
                <div style={{ marginTop: 6, paddingLeft: 10, display: "flex", alignItems: "center", gap: 6 }}>
                  <button onClick={(e) => { e.stopPropagation(); const inp = document.getElementById(`sub_inp_${task.id}`); if (inp && inp.value.trim()) { addSubtaskToTask(task.id, inp.value.trim()); inp.value = ""; } }} style={{ width: 18, height: 18, borderRadius: "50%", border: `2px dashed ${accent}44`, background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: accent, flexShrink: 0, fontWeight: 700, cursor: "pointer" }}>+</button>
                  <input id={`sub_inp_${task.id}`} onClick={e => e.stopPropagation()} placeholder={isRTL ? "أضف مهمة فرعية..." : "Add subtask..."} onKeyDown={e => { if (e.key !== "Enter" || !e.currentTarget.value.trim()) return; e.stopPropagation(); addSubtaskToTask(task.id, e.currentTarget.value.trim()); e.currentTarget.value = ""; }} onFocus={e => e.currentTarget.parentElement.style.background = bg.surface + "66"} onBlur={e => e.currentTarget.parentElement.style.background = "transparent"} style={{ flex: 1, background: "transparent", border: "none", borderBottom: `1px solid ${bg.border}33`, borderRadius: 0, padding: "8px 4px", color: bg.text, fontSize: 13, outline: "none", transition: "border-color .15s" }} />
                </div>
              </div>
            )}
            {/* Note */}
            {!!task.note && <div style={{ fontSize: 12, color: bg.muted, padding: "0 14px 8px", lineHeight: 1.4 }}>{task.note}</div>}
            {/* Edit form */}
            {editingId === task.id && (
              <div style={{ margin: "0 14px 10px", padding: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 7 }}>
                <input defaultValue={task.title} onBlur={e => updateTask(task.id, { title: e.target.value })} placeholder={t.taskTitle} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                <select defaultValue={task.priority} onChange={e => updateTask(task.id, { priority: e.target.value })} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }}><option value="low">{t.low}</option><option value="medium">{t.medium}</option><option value="high">{t.high}</option></select>
                <select aria-label={isRTL ? "حالة المهمة" : "Task flow"} value={task.flowState || ""} onChange={e => setTaskFlow && setTaskFlow(task.id, e.target.value || null)} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }}><option value="">{isRTL ? "نشطة" : "Active"}</option><option value="waiting">{isRTL ? "مستني" : "Waiting"}</option><option value="someday">{isRTL ? "لبعدين" : "Someday"}</option></select>
                <input type="date" defaultValue={task.dueDate || ""} onChange={e => updateTask(task.id, { dueDate: e.target.value })} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text, colorScheme: isDarkHex(bg.bg) ? "dark" : "light" }} />
                <input type="time" defaultValue={task.dueTime || ""} onChange={e => updateTask(task.id, { dueTime: e.target.value })} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text, colorScheme: isDarkHex(bg.bg) ? "dark" : "light" }} />
                <input defaultValue={(task.tags || []).join(", ")} onBlur={e => updateTask(task.id, { tags: e.target.value.split(",").map(x => x.trim()).filter(Boolean).slice(0, 8) })} placeholder={t.tags} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                <input defaultValue={task.location || ""} onBlur={e => updateTask(task.id, { location: e.target.value })} placeholder={t.location} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                <input placeholder={t.addSubtask} onKeyDown={e => { if (e.key !== "Enter") return; addSubtaskToTask(task.id, e.currentTarget.value); e.currentTarget.value = ""; }} style={{ gridColumn: "1 / -1", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                <textarea defaultValue={task.note || ""} onBlur={e => updateTask(task.id, { note: e.target.value })} rows={2} placeholder={t.taskNotes} style={{ gridColumn: "1 / -1", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                <div style={{ gridColumn: "1 / -1", display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {status !== "wontdo" && (
                    <button onClick={() => setTaskStatus(task.id, "wontdo")} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                      <LucideIcon name="ban" size={12} />
                      <span>{isRTL ? "لن أفعل" : "Won't Do"}</span>
                    </button>
                  )}
                  {status !== "trash" && (
                    <button onClick={() => setTaskStatus(task.id, "trash")} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                      <LucideIcon name="trash-2" size={12} />
                      <span>{isRTL ? "حذف" : "Trash"}</span>
                    </button>
                  )}
                  {status === "trash" ? (
                    <>
                      <button onClick={() => restoreTrashedTask && restoreTrashedTask(task.id)} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 5, color: accent }}>
                        <LucideIcon name="rotate-ccw" size={12} />
                        <span>{isRTL ? "استعادة" : "Restore"}</span>
                      </button>
                      <button onClick={() => { if (window.confirm(isRTL ? "حذف نهائي؟ مش هيرجع." : "Delete forever? This cannot be undone.")) deleteForever && deleteForever(task.id); }} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 5, color: "#ef4444" }}>
                        <LucideIcon name="trash-2" size={12} />
                        <span>{isRTL ? "حذف نهائي" : "Delete forever"}</span>
                      </button>
                    </>
                  ) : status !== "open" && (
                    <button onClick={() => setTaskStatus(task.id, "open")} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                      <LucideIcon name="rotate-ccw" size={12} />
                      <span>{isRTL ? "استعادة" : "Restore"}</span>
                    </button>
                  )}
                  <button onClick={() => duplicateTask(task)} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                    <LucideIcon name="copy" size={12} />
                    <span>{isRTL ? "تكرار" : "Duplicate"}</span>
                  </button>
                  <button onClick={() => renameTask(task.id, task.title)} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: 12, display: "flex", alignItems: "center", gap: 5 }}>
                    <LucideIcon name="type" size={12} />
                    <span>{isRTL ? "إعادة تسمية" : "Rename"}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {visibleCount < total && (
        <div role="group" aria-label={isRTL ? "تحميل المزيد من المهام" : "Load more tasks"} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap", padding: "10px 0", color: bg.muted, fontSize: 12 }}>
          <span aria-live="polite">{isRTL ? `المعروض ${Math.min(visibleCount, total)} من ${total}` : `Showing ${Math.min(visibleCount, total)} of ${total}`}</span>
          <button type="button" onClick={() => setVisibleCount(c => Math.min(total, c + PAGE))} style={{ padding: "6px 14px", borderRadius: 10, border: `1px solid ${bg.border}`, background: bg.card, color: bg.text, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>{isRTL ? "عرض المزيد" : "Load more"}</button>
          <button type="button" onClick={() => setVisibleCount(total)} style={{ padding: "6px 14px", borderRadius: 10, border: `1px solid ${accent}66`, background: "transparent", color: accent, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>{isRTL ? `عرض الكل (${total})` : `Show all (${total})`}</button>
          <div ref={sentinelRef} aria-hidden="true" style={{ height: 1, width: 1 }} />
        </div>
      )}
    </div>
  );

  return (
    <>
      {listContent}
      {/* Inline rename modal – replaces window.prompt() */}
      {renamingTaskId && (
        <div onClick={cancelRenameTask} style={{ position: "fixed", inset: 0, zIndex: 9990, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)" }}>
          <div onClick={e => e.stopPropagation()} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: "24px 22px", width: "min(380px, 90vw)", boxShadow: "0 20px 60px rgba(0,0,0,0.4)", animation: "scaleIn 0.15s ease-out" }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: bg.text, marginBottom: 14 }}>{isRTL ? "تغيير اسم المهمة" : "Rename Task"}</div>
            <input
              autoFocus
              value={renamingTaskTitle}
              onChange={e => setRenamingTaskTitle(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") confirmRenameTask(); if (e.key === "Escape") cancelRenameTask(); }}
              style={{ width: "100%", background: bg.surface, border: `1px solid ${accent}55`, borderRadius: 10, padding: "11px 14px", color: bg.text, fontSize: 15, outline: "none", boxSizing: "border-box" }}
            />
            <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
              <button onClick={cancelRenameTask} style={{ padding: "8px 18px", borderRadius: 10, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer", fontSize: 13, fontWeight: 600 }}>{isRTL ? "إلغاء" : "Cancel"}</button>
              <button onClick={confirmRenameTask} style={{ padding: "8px 22px", borderRadius: 10, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>{isRTL ? "حفظ" : "Save"}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

