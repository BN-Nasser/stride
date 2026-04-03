import React from "react";
import { countSubDeep, findNextUndoneDeep, flatSubsDeep } from "../utils/subtasks";
import { MoreIcon, LucideIcon } from "../components/icons/Icons";
import { TODAY } from "../config/appData";

export function TodayView({
  gentleTaskNotice, setGentleTaskNotice,
  cs, isMobile, accent, settings, t, isRTL,
  visibleTodayHabits, focusDayHabits, todayH,
  todayPendingTasks, todayCompletedTasks,
  tasks, setTasks, folders, collectFolderScopeIds,
  todayOpen, setTodayOpen, selectedFolder,
  focusMonthLabel, todayFocusDate, setTodayFocusDate, todayDateKey,
  dayCenterTick, setDayCenterTick, dayStripRef,
  onDayStripMouseDown, onDayStripMouseMove, onDayStripMouseUp,
  onDayStripTouchStart, onDayStripTouchMove, onDayStripTouchEnd,
  dayDragRef, suppressDayClickRef, dayStrip,
  setSidebarSelection, dragTodayTaskId, setDragTodayTaskId,
  startTodayTaskPress, endTodayTaskPress, reorderTodayTasks,
  toggleTaskDone, expandedTodayTaskId, setExpandedTodayTaskId,
  openTaskCtxMenu, icons, habDone, toggleHab, getHabitIcon,
  todaySubtaskTasks, completeNextSubtaskForTask,
  visibleCoursesForFolder, renderCourseCard,
  appIconBtnBase, toggleSubtask, addSubtaskToTask,
  openSubtaskId, setOpenSubtaskId
}) {
  const updateTask = (id, patch) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, ...patch } : x));
  const isAr = settings.lang === "ar";

  return (
    <>

      {/* Daily Progress Summary */}
      {(() => {
        const todayHabTotal = visibleTodayHabits.length;
        const todayHabDone = visibleTodayHabits.filter(h => focusDayHabits[h.id]).length;
        const todayTskTotal = todayPendingTasks.length + todayCompletedTasks.length;
        const todayTskDone = todayCompletedTasks.length;
        const coursesFolderId = (folders || []).find(f => ["OOP Python", "Mini RAG", "Gen AI"].some(n => (folders || []).some(ch => ch.name === n && ch.parentId === f.id)))?.id;
        const chaptersDone = coursesFolderId ? (() => { const scope = collectFolderScopeIds(coursesFolderId); return (tasks || []).filter(t => t.done && t.completedOn === todayFocusDate && scope && scope.has(t.folderId)).length; })() : 0;
        return (
          <div style={{ display: "flex", alignItems: "center", gap: 12, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: isMobile ? "10px 14px" : "7px 12px", marginBottom: 2, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, flexWrap: "wrap" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />{todayHabDone}/{todayHabTotal} {isAr ? "عادات" : "habits"}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: accent, display: "inline-block" }} />{todayTskDone}/{todayTskTotal} {isAr ? "مهام" : "tasks"}</span>
            {chaptersDone > 0 && <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: "#f59e0b", display: "inline-block" }} />{chaptersDone} {isAr ? "فصول" : "chapters"}</span>}
          </div>
        );
      })()}
      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "10px 12px", marginBottom: 2 }}>
        <button onClick={() => setTodayOpen(p => ({ ...p, timeline: !p.timeline }))} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
            <span>{t.today}</span>
            {selectedFolder && <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: accent, background: accent + "1a", border: `1px solid ${accent}55`, borderRadius: 99, padding: "2px 7px" }}>{selectedFolder.name}</span>}
          </div>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{todayPendingTasks.length} open • {todayCompletedTasks.length} done {todayOpen.timeline ? "▴" : "▾"}</div>
        </button>
        {todayOpen.timeline && <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7, paddingInline: 2 }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, color: accent }}>{focusMonthLabel}</div>
            <button onClick={() => { setTodayFocusDate(todayDateKey); setDayCenterTick(v => v + 1); }} style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, padding: "6px 14px", borderRadius: 999, border: `1px solid ${accent}66`, background: accent + "14", color: accent, cursor: "pointer", fontWeight: 700 }}>{isRTL ? "اليوم" : "Today"}</button>
          </div>
          <div
            ref={dayStripRef}
            onMouseDown={onDayStripMouseDown}
            onMouseMove={onDayStripMouseMove}
            onMouseUp={onDayStripMouseUp}
            onMouseLeave={onDayStripMouseUp}
            onTouchStart={onDayStripTouchStart}
            onTouchMove={onDayStripTouchMove}
            onTouchEnd={onDayStripTouchEnd}
            style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, cursor: dayDragRef.current.active ? "grabbing" : "grab", userSelect: "none" }}
          >
            {dayStrip.map((d) => {
              const isSelected = todayFocusDate === d.iso;
              return (
                <button key={d.iso} data-day-iso={d.iso} onClick={() => { if (suppressDayClickRef.current) return; setTodayFocusDate(d.iso); }} style={{ minWidth: 100, padding: "10px 12px", borderRadius: 12, cursor: "pointer", background: isSelected ? accent + "2e" : cs.surface, border: `1px solid ${isSelected ? accent : cs.border}`, boxShadow: isSelected ? `0 0 0 1px ${accent}88 inset, 0 6px 18px ${accent}22` : "none", color: isSelected ? accent : cs.muted, textAlign: "center", position: "relative" }}>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, marginBottom: 2 }}>{d.label}</div>
                  <div style={{ fontSize: 18, fontWeight: 800, color: isSelected ? accent : cs.text }}>{d.day}</div>
                  {!isSelected && d.isTodayDay && <span style={{ position: "absolute", bottom: 4, left: "50%", transform: "translateX(-50%)", width: 6, height: 6, borderRadius: "50%", background: accent, opacity: 0.85 }} />}
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
            {!todayPendingTasks.length && !todayCompletedTasks.length && (() => {
              const coursesFolderId = (folders || []).find(f => ["OOP Python", "Mini RAG", "Gen AI"].some(n => (folders || []).some(ch => ch.name === n && ch.parentId === f.id)))?.id;
              if (coursesFolderId) {
                const scope = collectFolderScopeIds(coursesFolderId);
                const nextTask = (tasks || []).find(t => !t.done && scope && scope.has(t.folderId));
                if (nextTask) {
                  const taskFolder = (folders || []).find(f => f.id === nextTask.folderId);
                  return (
                    <div style={{ background: accent + "12", border: `1px solid ${accent}44`, borderRadius: 10, padding: isMobile ? "16px" : "12px 14px", textAlign: "center" }}>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.text, marginBottom: 6 }}>{isAr ? `تابع من حيث توقفت → ${nextTask.title}` : `Continue where you left off → ${nextTask.title}`}</div>
                      {taskFolder && <div style={{ fontSize: 11, color: cs.muted, marginBottom: 8 }}>{taskFolder.name}</div>}
                      <button onClick={() => setSidebarSelection({ type: "task", id: nextTask.id })} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 20px", cursor: "pointer", fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>{isAr ? "ابدأ الآن" : "Start now"}</button>
                    </div>
                  );
                }
              }
              return <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, textAlign: "center", padding: "12px 4px" }}>{isAr ? "لا مهام — يوم هادئ" : "No tasks for selected day"}</div>;
            })()}
            {todayPendingTasks.map(task => {
              const folder = (folders || []).find(f => f.id === task.folderId);
              return (
                <div
                  key={task.id}
                  onClick={() => setSidebarSelection({ type: "task", id: task.id })}
                  onPointerDown={() => startTodayTaskPress(task.id)}
                  onPointerUp={() => { endTodayTaskPress(); setDragTodayTaskId(null); }}
                  onPointerCancel={() => { endTodayTaskPress(); setDragTodayTaskId(null); }}
                  onPointerEnter={() => { if (dragTodayTaskId && dragTodayTaskId !== task.id) reorderTodayTasks(dragTodayTaskId, task.id); }}
                  style={{ display: "flex", flexDirection: "column", gap: 6, padding: "10px 12px", background: dragTodayTaskId === task.id ? accent + "22" : cs.surface, border: `1px solid ${dragTodayTaskId === task.id ? accent : cs.border}`, borderRadius: 10, opacity: task.done ? 0.65 : 1, cursor: dragTodayTaskId === task.id ? "grabbing" : "pointer" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ cursor: "grab", color: cs.muted, opacity: 0.5, display: "flex", alignItems: "center" }} title={isAr ? "سحب" : "Drag"}>
                      <LucideIcon name="grip-vertical" size={14} />
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${task.done ? "#10b981" : accent}`, background: task.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s", boxShadow: task.done ? "0 0 8px #10b98144" : "none" }}>{task.done ? "✓" : ""}</button>
                    <div onClick={() => setExpandedTodayTaskId(x => x === task.id ? null : task.id)} style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 16, fontWeight: 600, textDecoration: task.done ? "line-through" : "none" }}>{task.title}</div>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{folder?.name || "Inbox"} • {t[task.taskType] || task.taskType} • {task.priority}</div>
                    </div>
                    <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, color: cs.muted }}>{expandedTodayTaskId === task.id ? "▴" : "▾"}</span>
                    {settings.showDatePickerIcon !== false && <label onClick={e => e.stopPropagation()} style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0, position: "relative", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "تاريخ الاستحقاق" : "Due date"}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={task.dueDate ? accent : cs.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                      <input type="date" value={task.dueDate || ""} onChange={e => { e.stopPropagation(); updateTask(task.id, { dueDate: e.target.value }); }} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }} />
                    </label>}
                    <button onClick={e => openTaskCtxMenu(e, task.id)} style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0 }}><MoreIcon size={14} color={cs.muted} /></button>
                    {!!task.dueTime && <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{task.dueTime}</div>}
                  </div>
                  {expandedTodayTaskId === task.id && (
                    <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 8, padding: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                      {(task.note || "").trim() && <div style={{ fontSize: 13, color: cs.muted, borderBottom: `1px solid ${cs.border}55`, paddingBottom: 6, marginBottom: 4 }}>{task.note}</div>}
                      
                      {/* Render Subtasks if any */}
                      {(task.subtasks || []).length > 0 ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                          {(task.subtasks || []).map((sub, i) => (
                            <div key={sub.id || i} id={`sub_${sub.id}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "2px 0", transition: "background 0.3s" }}>
                              <button 
                                onClick={(e) => { e.stopPropagation(); toggleSubtask(task.id, sub.id); }}
                                style={{ width: 20, height: 20, borderRadius: "50%", border: `2px solid ${sub.done ? "#10b981" : cs.border}`, background: sub.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s" }}
                              >
                                {sub.done ? "✓" : ""}
                              </button>
                              <div 
                                onClick={(e) => { e.stopPropagation(); setSidebarSelection({ type: "task", id: task.id, subId: sub.id }); setOpenSubtaskId(sub.id); }}
                                style={{ fontSize: 13, color: sub.done ? cs.muted : cs.text, textDecoration: sub.done ? "line-through" : "none", cursor: "pointer" }}
                              >
                                {sub.title}
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div style={{ fontSize: 12, color: cs.muted, fontStyle: "italic" }}>{isAr ? "لا توجد مهام فرعية" : "No subtasks"}</div>
                      )}

                      {/* Add Subtask Quick Input */}
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 4 }}>
                        <div style={{ width: 18, height: 18, borderRadius: "50%", border: `1px dashed ${accent}88`, color: accent, display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="plus" size={12} /></div>
                        <input 
                          placeholder={isAr ? "أضف مهمة فرعية..." : "Add subtask..."}
                          onKeyDown={e => {
                            if (e.key === "Enter" && e.target.value.trim()) {
                              addSubtaskToTask(task.id, null, { id: "sub_" + Date.now(), title: e.target.value.trim(), done: false });
                              e.target.value = "";
                            }
                          }}
                          style={{ flex: 1, background: "transparent", border: "none", borderBottom: `1px solid ${cs.border}55`, color: cs.text, fontSize: 13, outline: "none", padding: "2px 0" }}
                        />
                      </div>

                      {!!(task.tags || []).length && <div style={{ borderTop: `1px solid ${cs.border}33`, paddingTop: 6, marginTop: 4 }}>{(task.tags || []).map((tg, i) => <span key={`${task.id}_tg_${i}`} style={{ marginInlineEnd: 4, fontSize: 11, color: accent }}>#{tg}</span>)}</div>}
                    </div>
                  )}
                </div>
              );
            })}
            {!!todayCompletedTasks.length && (
              <div style={{ marginTop: 6, paddingTop: 8, borderTop: `1px solid ${cs.border}` }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 700, color: cs.muted, marginBottom: 8 }}>Completed on {todayFocusDate} ({todayCompletedTasks.length})</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {todayCompletedTasks.map(task => {
                    const folder = (folders || []).find(f => f.id === task.folderId);
                    return (
                      <div key={`done_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 10, opacity: 0.7, cursor: "pointer" }}>
                        <button onClick={(e) => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: "50%", border: "2px solid #10b981", background: "#10b981", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s", boxShadow: "0 0 8px #10b98144" }}><LucideIcon name="check" size={14} strokeWidth={4} /></button>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 16, fontWeight: 600, textDecoration: "line-through" }}>{task.title}</div>
                          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{folder?.name || "My Life"} • {t[task.taskType] || task.taskType} • {task.priority}</div>
                        </div>
                        {!!task.dueTime && <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{task.dueTime}</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </>}
      </div>

      <div style={{ background: cs.card, borderRadius: 14, padding: "13px", marginBottom: 4, border: `1px solid ${cs.border}` }}>
        <button onClick={() => setTodayOpen(p => ({ ...p, habits: !p.habits }))} style={{ width: "100%", display: "flex", justifyContent: "space-between", marginBottom: 8, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
          <div style={{ fontWeight: 700, fontSize: 17, display: "flex", alignItems: "center", gap: 7 }}><LucideIcon name="check-circle" size={20} /> {t.todayHabits}</div>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, color: habDone === visibleTodayHabits.length ? "#10b981" : cs.muted, display: "flex", alignItems: "center", gap: 4 }}>{habDone}/{visibleTodayHabits.length} <LucideIcon name={todayOpen.habits ? "chevron-up" : "chevron-down"} size={14} /></div>
        </button>
        {todayOpen.habits && <>
          <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden", marginBottom: 10 }}>
            <div style={{ height: "100%", width: `${Math.round(habDone / Math.max(visibleTodayHabits.length, 1) * 100)}%`, background: `linear-gradient(90deg,#10b981,${accent})`, borderRadius: 99, transition: "width 0.4s" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 8 }}>
            {visibleTodayHabits.map(h => (
              <div key={h.id} onClick={() => { setSidebarSelection({ type: "habit", id: h.id }); toggleHab(h.id, todayFocusDate); }} style={{ display: "flex", alignItems: "center", gap: 8, background: focusDayHabits[h.id] ? h.color + "20" : cs.bg, border: "none", borderRadius: 11, padding: "11px 12px", cursor: "pointer", transition: "all 0.2s", boxShadow: "none" }}>
                <span style={{ fontSize: 20, display: "flex", alignItems: "center" }}>{focusDayHabits[h.id] ? <LucideIcon name="check-circle" size={20} color="#10b981" /> : <LucideIcon name={getHabitIcon(h.iconKey)} size={20} color={h.color || accent} />}</span>
                <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 600, color: focusDayHabits[h.id] ? h.color : cs.muted }}>{h.name}</span>
              </div>
            ))}
          </div>
        </>}
      </div>

      <button onClick={() => setTodayOpen(p => ({ ...p, study: !p.study }))} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: 17, marginBottom: 2, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}><span style={{ display: "flex", alignItems: "center", gap: 7 }}><LucideIcon name="check-square" size={20} /> {isAr ? "مهام بخطوات" : "Task Steps"}</span> <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, color: cs.muted, display: "flex", alignItems: "center" }}><LucideIcon name={todayOpen.study ? "chevron-up" : "chevron-down"} size={14} /></span></button>
      {todayOpen.study && (
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {!todaySubtaskTasks.length && (
            <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "12px", fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, textAlign: "center" }}>{isAr ? "لا توجد مهام فرعية مجدولة لهذا اليوم" : "No subtask tasks scheduled for this day"}</div>
          )}
          {todaySubtaskTasks.map(task => {
            const sc = countSubDeep(task.subtasks);
            const doneCount = sc.done;
            const totalCount = sc.total;
            const nextUndone = findNextUndoneDeep(task.subtasks);
            const flatSubs = flatSubsDeep(task.subtasks);
            const folder = (folders || []).find(f => f.id === task.folderId);
            const pct = Math.round(doneCount / Math.max(totalCount, 1) * 100);
            return (
              <div key={`step_task_${task.id}`} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "13px", boxShadow: `0 0 12px ${accent}12` }}>
                <div 
                  onClick={() => setExpandedTodayTaskId(x => x === task.id ? null : task.id)}
                  style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8, cursor: "pointer" }}
                >
                  <div style={{ cursor: "grab", color: cs.muted, opacity: 0.5, display: "flex", alignItems: "center" }} title={isAr ? "سحب" : "Drag"}>
                    <LucideIcon name="grip-vertical" size={14} />
                  </div>
                  <span style={{ fontSize: 20, display: "flex", alignItems: "center" }}><LucideIcon name={icons.tab_tasks} size={20} /></span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 16, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title}</div>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{folder?.name || "Inbox"} • {task.dueDate || "-"}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: 17, fontWeight: 800, color: accent }}>{pct}%</div>
                    <LucideIcon name={expandedTodayTaskId === task.id ? "chevron-up" : "chevron-down"} size={14} color={cs.muted} />
                  </div>
                </div>
                <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden", marginBottom: 9 }}>
                  <div style={{ height: "100%", width: `${pct}%`, background: accent, borderRadius: 99, transition: "width 0.4s" }} />
                </div>
                {expandedTodayTaskId === task.id && (
                  <div style={{ background: cs.surface, borderRadius: 10, padding: "10px", marginBottom: 7, border: `1px solid ${cs.border}` }}>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 5 }}>{isAr ? "المهام الفرعية" : "Subtasks"} {doneCount}/{totalCount}</div>
                    {flatSubs.map((sub, xi) => {
                      const isDone = !!sub.done;
                      const isCur = sub.id === nextUndone?.id;
                      return (
                        <div key={`today_sub_${task.id}_${sub.id || xi}`} id={`sub_${sub.id}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 7, marginBottom: 2, marginLeft: sub._depth * 14, background: isCur ? accent + "12" : "transparent", border: isCur ? `1px solid ${accent}33` : "1px solid transparent", transition: "background 0.3s" }}>
                          <button 
                            onClick={(e) => { e.stopPropagation(); toggleSubtask(task.id, sub.id); }}
                            style={{ width: 20, height: 20, borderRadius: "50%", flexShrink: 0, fontSize: 9, display: "flex", alignItems: "center", justifyContent: "center", border: `2px solid ${isDone ? "#10b981" : cs.border}`, background: isDone ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", transition: "all 0.2s" }}
                          >
                            {isDone && <LucideIcon name="check" size={14} strokeWidth={4} color="#fff" />}
                          </button>
                          <span 
                            onClick={(e) => { e.stopPropagation(); setSidebarSelection({ type: "task", id: task.id, subId: sub.id }); setOpenSubtaskId(sub.id); }}
                            style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: isDone ? cs.muted : (isCur ? cs.text : cs.muted), textDecoration: isDone ? "line-through" : "none", cursor: "pointer" }}
                          >
                            {sub.title}
                          </span>
                          {isCur && <span style={{ marginLeft: "auto", fontSize: 10, background: accent, color: "#fff", padding: "2px 7px", borderRadius: 99, fontWeight: 700, flexShrink: 0 }}>{t.now}</span>}
                        </div>
                      );
                    })}
                  </div>
                )}
                <div style={{ display: "flex", gap: 7 }}>
                  <button onClick={() => completeNextSubtaskForTask(task.id)} disabled={!nextUndone} style={{ flex: 1, padding: "10px", background: accent, border: "none", borderRadius: 10, color: "#fff", fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: !nextUndone ? "not-allowed" : "pointer", opacity: !nextUndone ? 0.6 : 1 }}>{t.subTaskDone}</button>
                  <button onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ padding: "10px 14px", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, color: cs.muted, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: "pointer" }}>{isAr ? "فتح" : "Open"}</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {visibleCoursesForFolder.filter(c => !c.locked).length > 0 && (
        <div style={{ background: cs.card, borderRadius: 14, padding: "13px", marginBottom: 2, border: `1px solid ${cs.border}` }}>
          <button onClick={() => setTodayOpen(p => ({ ...p, courses: p.courses !== false ? false : true }))} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: 17, marginBottom: 8, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
            <span style={{ display: "flex", alignItems: "center", gap: 7 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg> {isAr ? "كورسات نشطة" : "Active Courses"}</span>
            <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{visibleCoursesForFolder.filter(c => !c.locked).length} {todayOpen.courses !== false ? "▴" : "▾"}</span>
          </button>
          {todayOpen.courses !== false && (
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {visibleCoursesForFolder.filter(c => !c.locked).map(renderCourseCard)}
            </div>
          )}
        </div>
      )}
    </>
  );
}
