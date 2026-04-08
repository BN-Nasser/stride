import React from "react";
import { countSubDeep, findNextUndoneDeep, flatSubsDeep, patchSubDeep } from "../utils/subtasks";
import { MoreIcon, LucideIcon } from "../components/icons/Icons";
import { TODAY } from "../config/appData";
import { DailyFocusOrbit } from "../components/DailyFocusOrbit";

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
  visibleCoursesForFolder, allCourses, renderCourseCard,
  appIconBtnBase, toggleSubtask, addSubtaskToTask,
  openSubtaskId, setOpenSubtaskId,
  activeFolderId,
  progress, subProg,
  subtaskCtxMenu, setSubtaskCtxMenu,
  dragSubTaskKey, setDragSubTaskKey,
  reorderSubtasksInTask
}) {
  const updateTask = (id, patch) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, ...patch } : x));
  const patchSubtaskInTask = (taskId, subId, patch) => {
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      return { ...task, subtasks: patchSubDeep(task.subtasks || [], subId, patch) };
    }));
  };
  const isAr = settings.lang === "ar";

  const formatShortDateDetailed = (dateStr) => {
    if (!dateStr) return isAr ? "بدون تاريخ" : "No Date";
    const date = new Date(dateStr);
    return date.toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getHeaderStyle = (color, rgb) => ({
    "--strip-accent": color,
    "--strip-accent-rgb": rgb,
  });

  const todayFocusTasks = (tasks || [])
    .filter((task) => task.dueDate === todayFocusDate)
    .filter((task) => !collectFolderScopeIds || !activeFolderId || collectFolderScopeIds(activeFolderId)?.has(task.folderId))
    .sort((a, b) => {
      if ((a.done ? 1 : 0) !== (b.done ? 1 : 0)) return (a.done ? 1 : 0) - (b.done ? 1 : 0);
      const ao = a.order ?? a.createdAt ?? 0;
      const bo = b.order ?? b.createdAt ?? 0;
      return ao - bo;
    });

  return (
    <div style={{ paddingBottom: isMobile ? 80 : 20 }}>


      {/* PENDING TASKS SECTION */}
      <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden" }}>
        <button 
          onClick={() => setTodayOpen(p => ({ ...p, timeline: !p.timeline }))} 
          className="premium-strip"
          style={getHeaderStyle("#4F8EF7", "79, 142, 247")}
        >
          <div className="strip-title" style={{ color: "#4F8EF7", display: "flex", alignItems: "center", gap: 10 }}>
            <span>{t.today}</span>
            {selectedFolder && <span style={{ fontSize: 10, fontWeight: 700, opacity: 0.8, background: "rgba(79, 142, 247, 0.1)", border: `1px solid rgba(79, 142, 247, 0.2)`, borderRadius: 6, padding: "2px 8px", textTransform: "uppercase" }}>{selectedFolder.name}</span>}
          </div>
          <div className="strip-count" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span>{todayPendingTasks.length} {isAr ? "نشطة" : "pending"}</span>
            <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.timeline ? "open" : ""}`} color="#4F8EF7" />
          </div>
        </button>
        {todayOpen.timeline && <div style={{ padding: "12px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 800, color: accent, letterSpacing: "0.02em" }}>{focusMonthLabel}</div>
            <button onClick={() => { setTodayFocusDate(todayDateKey); setDayCenterTick(v => v + 1); }} style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 13, padding: "7px 16px", borderRadius: 99, border: "none", background: accent, color: "#fff", cursor: "pointer", fontWeight: 700, boxShadow: `0 4px 10px ${accent}44` }}>{isRTL ? "اليوم" : "Today"}</button>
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
            className="calendar-strip"
            style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 8, cursor: dayDragRef.current.active ? "grabbing" : "grab", userSelect: "none" }}
          >
            {dayStrip.map((d) => {
              const isSelected = todayFocusDate === d.iso;
              return (
                <button key={d.iso} data-day-iso={d.iso} onClick={() => { if (suppressDayClickRef.current) return; setTodayFocusDate(d.iso); }} style={{ 
                  minWidth: 100, padding: "14px", borderRadius: 14, cursor: "pointer", 
                  background: isSelected ? "var(--bg-hover)" : "transparent", 
                  border: isSelected ? "1px solid var(--accent-blue)55" : "1px solid var(--border)", 
                  color: isSelected ? "var(--accent-blue)" : "var(--text-muted)", textAlign: "center", position: "relative", transition: "all 0.2s" 
                }}>
                  <div style={{ fontSize: 13, fontWeight: "var(--font-weight-bold)", marginBottom: 4, opacity: 0.8 }}>{d.label}</div>
                  <div style={{ 
                    fontSize: 22, fontWeight: 800, 
                    display: "flex", alignItems: "center", justifyContent: "center",
                    margin: "0 auto", width: 40, height: 40, borderRadius: "50%",
                    background: d.isTodayDay ? "linear-gradient(135deg, #4F8EF7, #7C6FF7)" : "transparent",
                    color: d.isTodayDay ? "white" : (isSelected ? "var(--accent-blue)" : "var(--text-primary)"),
                    border: "none"
                  }}>{d.day}</div>
                </button>
              );
            })}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14 }}>
            {/* QUICK ADD TASK FOR TODAY */}
            <div style={{ position: "relative", marginBottom: 6 }}>
              <input
                type="text"
                placeholder={isAr ? "خطط لشيء جديد لهذا اليوم..." : "Plan something for today..."}
                style={{
                  width: "100%", padding: "14px 16px", borderRadius: 12,
                  background: "var(--bg-card)", border: `1px solid var(--border)`,
                  color: "var(--text-primary)", fontSize: 14, outline: "none",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.05)"
                }}
                onFocus={e => { e.target.style.borderColor = accent; e.target.style.boxShadow = `0 4px 12px ${accent}22`; }}
                onBlur={e => { e.target.style.borderColor = "var(--border)"; e.target.style.boxShadow = "none"; }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.target.value.trim()) {
                    const title = e.target.value.trim();
                    const nextOrder = (todayPendingTasks.length > 0) ? (Math.max(...todayPendingTasks.map(t => t.order || 0)) + 1) : 1;
                    const newTask = {
                      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                      title,
                      dueDate: todayFocusDate,
                      done: false,
                      folderId: activeFolderId || "my_life",
                      order: nextOrder,
                      createdAt: Date.now(),
                      priority: "none",
                      subtasks: []
                    };
                    setTasks(p => [...(p || []), newTask]);
                    e.target.value = "";
                  }
                }}
              />
              <div style={{ position: "absolute", right: isRTL ? undefined : 14, left: isRTL ? 14 : undefined, top: "50%", transform: "translateY(-50%)", opacity: 0.3 }}>
                <LucideIcon name="plus" size={16} color={accent} />
              </div>
            </div>

            {!todayPendingTasks.length && (() => {
              const coursesFolderId = (folders || []).find(f => ["OOP Python", "Mini RAG", "Gen AI"].some(n => (folders || []).some(ch => ch.name === n && ch.parentId === f.id)))?.id;
              if (coursesFolderId) {
                const scope = collectFolderScopeIds(coursesFolderId);
                const nextTask = (tasks || []).find(t => !t.done && scope && scope.has(t.folderId));
                if (nextTask) {
                  const taskFolder = (folders || []).find(f => f.id === nextTask.folderId);
                  return (
                    <div style={{ background: accent + "08", border: `1px solid ${accent}33`, borderRadius: 14, padding: "20px", textAlign: "center", backdropFilter: "blur(4px)" }}>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 600, color: cs.text, marginBottom: 8 }}>{isAr ? `تابع من حيث توقفت → ${nextTask.title}` : `Continue where you left off → ${nextTask.title}`}</div>
                      {taskFolder && <div style={{ fontSize: 12, color: cs.muted, marginBottom: 12 }}>{taskFolder.name}</div>}
                      <button onClick={() => setSidebarSelection({ type: "task", id: nextTask.id })} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "10px 24px", cursor: "pointer", fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, boxShadow: `0 4px 15px ${accent}44` }}>{isAr ? "ابدأ الآن" : "Start now"}</button>
                    </div>
                  );
                }
              }
              return <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, textAlign: "center", padding: "24px 0" }}>{isAr ? "لا مهام — يوم هادئ" : "No pending tasks for this day"}</div>;
            })()}
            {todayPendingTasks.map(task => {
              const folder = (folders || []).find(f => f.id === task.folderId);
              return (
                <div
                  key={task.id}
                  onClick={() => { setOpenSubtaskId(null); setSidebarSelection({ type: "task", id: task.id }); }}
                  onPointerDown={() => startTodayTaskPress(task.id)}
                  onPointerUp={() => { endTodayTaskPress(); setDragTodayTaskId(null); }}
                  onPointerCancel={() => { endTodayTaskPress(); setDragTodayTaskId(null); }}
                  onPointerEnter={() => { if (dragTodayTaskId && dragTodayTaskId !== task.id) reorderTodayTasks(dragTodayTaskId, task.id); }}
                  style={{ 
                    display: "flex", flexDirection: "column", gap: 6, padding: "16px", 
                    background: dragTodayTaskId === task.id ? "var(--accent-blue)10" : "var(--bg-card)", 
                    border: `1px solid ${dragTodayTaskId === task.id ? "var(--accent-blue)" : "var(--border)"}`, 
                    borderRadius: 10, transition: "all 0.2s ease", cursor: dragTodayTaskId === task.id ? "grabbing" : "pointer", 
                    boxShadow: dragTodayTaskId === task.id ? `0 8px 24px rgba(0,0,0,0.2)` : "none" 
                  }}
                  onMouseEnter={e => { if (!dragTodayTaskId) e.currentTarget.style.background = "var(--bg-hover)"; }}
                  onMouseLeave={e => { if (!dragTodayTaskId) e.currentTarget.style.background = "var(--bg-card)"; }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ cursor: "grab", color: cs.muted, opacity: 0.4 }} title={isAr ? "سحب" : "Drag"}>
                      <LucideIcon name="grip-vertical" size={14} />
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: 8, border: `2px solid ${task.done ? "#10b981" : accent}`, background: task.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s", boxShadow: task.done ? "0 0 8px #10b98144" : "none" }}>{task.done ? "✓" : ""}</button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ fontSize: 13, fontWeight: "var(--font-weight-semibold)", color: "var(--text-primary)" }}>{task.title}</div>
                        {task.subtasks?.length > 0 && (
                          <div style={{ fontSize: 10, fontWeight: 800, color: "var(--accent-green)", background: "var(--accent-green)15", padding: "1px 6px", borderRadius: 4 }}>
                            {Math.round((countSubDeep(task.subtasks).done / Math.max(countSubDeep(task.subtasks).total, 1)) * 100)}%
                          </div>
                        )}
                      </div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                        <span>{folder?.name || "Inbox"}</span>
                        <span style={{ opacity: 0.3 }}>•</span>
                        <span style={{ 
                          color: task.priority === "high" ? "#ef4444" : (task.priority === "medium" ? "var(--accent-orange)" : "var(--text-muted)"),
                          background: task.priority === "high" ? "#ef444415" : (task.priority === "medium" ? "var(--accent-orange)15" : "transparent"),
                          padding: "2px 8px", borderRadius: 20, fontWeight: 700, textTransform: "uppercase", fontSize: 9
                        }}>{t[task.taskType] || task.taskType}</span>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setExpandedTodayTaskId(x => x === task.id ? null : task.id); }} 
                      style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0, transition: "transform 0.2s ease" }}
                    >
                      <LucideIcon 
                        name={expandedTodayTaskId === task.id ? "chevron-up" : "chevron-down"} 
                        size={14} 
                        color={expandedTodayTaskId === task.id ? accent : cs.muted} 
                      />
                    </button>
                    <button onClick={e => openTaskCtxMenu(e, task.id)} style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0 }}><LucideIcon name="more-vertical" size={14} color={cs.muted} /></button>
                  </div>

                  {task.subtasks?.length > 0 && (
                    <div style={{ height: 4, background: cs.surface, borderRadius: 99, overflow: "hidden", marginTop: 8, border: `1px solid ${cs.border}11` }}>
                      <div style={{ height: "100%", width: `${Math.round((countSubDeep(task.subtasks).done / Math.max(countSubDeep(task.subtasks).total, 1)) * 100)}%`, background: accent, borderRadius: 99, transition: "width 0.6s ease" }} />
                    </div>
                  )}

                  {expandedTodayTaskId === task.id && (
                    <div style={{ marginTop: 8, background: cs.surface + "bb", borderRadius: 12, padding: "12px 14px", border: `1px solid ${cs.border}44` }}>
                      {(task.note || "").trim() && <div style={{ fontSize: 13, color: cs.muted, marginBottom: 12, lineHeight: 1.5, padding: "0 4px" }}>{task.note}</div>}
                      
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        {[...flatSubsDeep(task.subtasks || [])].sort((a, b) => Number(a.done) - Number(b.done)).map((sub, i) => {
                          const depth = sub._depth || 0;
                          return (
                            <div key={sub.id || i} style={{ 
                              display: "flex", alignItems: "center", gap: 10, padding: "6px 8px", 
                              borderRadius: 8, marginLeft: depth * 18,
                              background: sub.done ? "transparent" : "rgba(255,255,255,0.02)",
                              borderLeft: depth > 0 ? `2px solid ${accent}22` : "none"
                            }}>
                                <div 
                                  style={{ 
                                    display: "flex", alignItems: "center", gap: 3, opacity: dragSubTaskKey === sub.id ? 1 : 0, 
                                    transition: "opacity 0.2s", marginLeft: -4, cursor: "grab"
                                  }}
                                  onPointerDown={(e) => {
                                    e.stopPropagation();
                                    const timer = setTimeout(() => setDragSubTaskKey(sub.id), 280);
                                    const cancel = () => { clearTimeout(timer); window.removeEventListener("pointerup", cancel); };
                                    window.addEventListener("pointerup", cancel);
                                  }}
                                  onPointerEnter={() => {
                                    if (dragSubTaskKey && dragSubTaskKey !== sub.id) {
                                      reorderSubtasksInTask(task.id, dragSubTaskKey, sub.id);
                                    }
                                  }}
                                  className="grip-handle"
                                >
                                  <LucideIcon name="grip-vertical" size={12} color={cs.muted} />
                                </div>
                                <button onClick={(e) => { e.stopPropagation(); toggleSubtask(task.id, sub.id); }} style={{ width: 18, height: 18, borderRadius: 6, border: `2px solid ${sub.done ? "#10b981" : cs.border}`, background: sub.done ? "#10b981" : "transparent", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s" }}>
                                  {sub.done && <LucideIcon name="check" size={12} strokeWidth={4} />}
                                </button>
                                <input 
                                  value={sub.title || ""} 
                                  onChange={(e) => patchSubtaskInTask(task.id, sub.id, { title: e.target.value })}
                                  placeholder={isAr ? "(بدون عنوان)" : "(Untitled)"}
                                  style={{ 
                                    background: "transparent", border: "none", outline: "none",
                                    fontSize: 13, color: sub.done ? cs.muted : cs.text, 
                                    textDecoration: sub.done ? "line-through" : "none", 
                                    cursor: "text", flex: 1,
                                    fontWeight: depth === 0 ? 600 : 400
                                  }}
                                  onClick={(e) => { e.stopPropagation(); setSidebarSelection({ type: "task", id: task.id, subId: sub.id }); setOpenSubtaskId(sub.id); }}
                                />
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setSubtaskCtxMenu({ cid: null, si: null, subId: sub.id, x: rect.left, y: rect.top, taskId: task.id });
                                  }}
                                  style={{ ...appIconBtnBase, width: 22, height: 22, opacity: 0.4 }}
                                  className="more-options-btn"
                                >
                                  <LucideIcon name="more-horizontal" size={14} />
                                </button>
                            </div>
                          );
                        })}
                        
                        {/* INLINE SUBTASK ADD */}
                        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 8px", marginTop: 4 }}>
                          <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.3 }}><LucideIcon name="plus" size={12} /></div>
                          <input 
                            type="text" 
                            placeholder={isAr ? "إضافة خطوة..." : "Add a step..."}
                            style={{ background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: 13, width: "100%", padding: "2px 0" }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && e.target.value.trim()) {
                                addSubtaskToTask(task.id, e.target.value.trim());
                                e.target.value = "";
                              }
                            }}
                          />
                        </div>
                      </div>

                      {task.subtasks?.length > 0 && findNextUndoneDeep(task.subtasks) && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); completeNextSubtaskForTask(task.id); }} 
                          style={{ 
                            width: "100%", marginTop: 14, padding: "12px", background: `linear-gradient(135deg, ${accent}, ${accent}dd)`, border: "none", 
                            borderRadius: 12, color: "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer", 
                            boxShadow: `0 4px 15px ${accent}44`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8
                          }}
                        >
                          <LucideIcon name="play" size={12} fill="white" />
                          <span>{t.subTaskDone}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>}
      </div>

      {/* HABITS SECTION */}
      <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden" }}>
        <button 
          onClick={() => setTodayOpen(p => ({ ...p, habits: !p.habits }))} 
          className="premium-strip"
          style={getHeaderStyle("#7C6FF7", "124, 111, 247")}
        >
          <div className="strip-title" style={{ color: "#7C6FF7" }}>
            <span>{t.todayHabits}</span>
          </div>
          <div className="strip-count" style={{ color: habDone === visibleTodayHabits.length ? "var(--accent-green)" : "var(--text-muted)", display: "flex", alignItems: "center", gap: 8 }}>
            <span>{habDone}/{visibleTodayHabits.length}</span>
            <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.habits ? "open" : ""}`} color="#7C6FF7" />
          </div>
        </button>
        {todayOpen.habits && <div style={{ padding: "14px" }}>
          <div style={{ height: 6, background: "var(--bg-primary)", borderRadius: 99, overflow: "hidden", marginBottom: 14, border: `1px solid var(--border)` }}>
            <div style={{ height: "100%", width: `${Math.round(habDone / Math.max(visibleTodayHabits.length, 1) * 100)}%`, background: "var(--accent-green)", borderRadius: 99, transition: "width 0.6s ease" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 10 }}>
            {visibleTodayHabits.map(h => (
                <div key={h.id} onClick={() => { setSidebarSelection({ type: "habit", id: h.id }); toggleHab(h.id, todayFocusDate); }} style={{ 
                  display: "flex", alignItems: "center", gap: 10, 
                  background: focusDayHabits[h.id] ? h.color + "18" : "var(--bg-card)", 
                  border: `1px solid ${focusDayHabits[h.id] ? h.color : "var(--border)"}`, 
                  borderRadius: 10, padding: "12px 14px", cursor: "pointer", transition: "all 0.2s" 
                }}>
                  <LucideIcon name={focusDayHabits[h.id] ? "check-circle" : getHabitIcon(h.iconKey)} size={18} color={focusDayHabits[h.id] ? "var(--accent-green)" : (h.color || accent)} />
                  <span style={{ fontSize: "var(--font-size-sm)", fontWeight: "var(--font-weight-semibold)", color: focusDayHabits[h.id] ? "var(--text-primary)" : "var(--text-secondary)" }}>{h.name}</span>
                </div>
            ))}
          </div>
        </div>}
      </div>


      {/* ACTIVE COURSES SECTION */}
      {(() => {
        const allAvailable = [...visibleCoursesForFolder];
        (allCourses || []).forEach(c => { if ((c.folderId === null || c.folderId === "global") && !allAvailable.some(x => x.id === c.id)) allAvailable.push(c); });
        const todayCourses = allAvailable.filter(c => {
          if (!c || c.locked) return false;
          const courseMatches = c.dueDate === todayFocusDate;
          const sessionMatches = (c.sessions || []).some(s => s && s.dueDate === todayFocusDate);
          const subtaskMatches = (c.sessions || []).some(s => s && (s.subtasks || s.subs || []).some(sub => sub && sub.dueDate === todayFocusDate));
          const hasAnyDates = !!c.dueDate || (c.sessions || []).some(s => s && !!s.dueDate);
          if (hasAnyDates) return courseMatches || sessionMatches || subtaskMatches;
          return true;
        });

        const activeCourses = todayCourses.filter(c => {
          const totalSessions = (c.sessions || []).filter(Boolean).length;
          const p = progress[c.id];
          const doneSessions = Array.isArray(p) ? p.length : (p || 0);
          return totalSessions === 0 || doneSessions < totalSessions;
        });

        const completedCourses = todayCourses.filter(c => {
          const totalSessions = (c.sessions || []).filter(Boolean).length;
          const p = progress[c.id];
          const doneSessions = Array.isArray(p) ? p.length : (p || 0);
          return totalSessions > 0 && doneSessions >= totalSessions;
        });

        if (activeCourses.length === 0 && completedCourses.length === 0) return null;
        return (
          <>
            {activeCourses.length > 0 && (
              <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden" }}>
                <button 
                  onClick={() => setTodayOpen(p => ({ ...p, courses: !p.courses }))} 
                  className="premium-strip"
                  style={getHeaderStyle("#2DD4BF", "45, 212, 191")}
                >
                  <div className="strip-title" style={{ color: "#2DD4BF" }}>
                    <span>{isAr ? "كورسات نشطة" : "Active Courses"}</span>
                  </div>
                  <div className="strip-count" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>{activeCourses.length} {isAr ? "كورسات" : "courses"}</span>
                    <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.courses !== false ? "open" : ""}`} color="#2DD4BF" />
                  </div>
                </button>
                {todayOpen.courses !== false && <div style={{ padding: "10px" }}>{activeCourses.map(renderCourseCard)}</div>}
              </div>
            )}

            {completedCourses.length > 0 && (
              <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden", opacity: 0.8 }}>
                <button 
                  onClick={() => setTodayOpen(p => ({ ...p, completedCourses: !p.completedCourses }))} 
                  className="premium-strip"
                  style={getHeaderStyle("var(--accent-green)", "16, 185, 129")}
                >
                  <div className="strip-title" style={{ color: "var(--accent-green)" }}>
                    <span>{isAr ? "كورسات مكتملة" : "Completed Courses"}</span>
                  </div>
                  <div className="strip-count" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>{completedCourses.length} {isAr ? "تم" : "done"}</span>
                    <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.completedCourses ? "open" : ""}`} color="var(--accent-green)" />
                  </div>
                </button>
                {todayOpen.completedCourses && <div style={{ padding: "10px" }}>{completedCourses.map(renderCourseCard)}</div>}
              </div>
            )}
          </>
        );
      })()}

      {/* COMPLETED TASKS SECTION (Premium & Reordered to Bottom) */}
      {!!todayCompletedTasks.length && (
        <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden", opacity: 0.8 }}>
          <button 
            onClick={() => setTodayOpen(p => ({ ...p, completed: !p.completed }))} 
            className="premium-strip"
            style={getHeaderStyle("var(--text-muted)", "100, 116, 139")}
          >
            <div className="strip-title" style={{ color: "var(--text-muted)" }}>
              <span>{isAr ? "المهام المكتملة" : `Completed Tasks`}</span>
            </div>
            <div className="strip-count" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span>{todayCompletedTasks.length} {isAr ? "تم" : "done"}</span>
              <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.completed ? "open" : ""}`} color="var(--text-muted)" />
            </div>
          </button>
          
          {todayOpen.completed && (
            <div style={{ padding: "12px", display: "flex", flexDirection: "column", gap: 8 }}>
              {todayCompletedTasks.map(task => {
                const folder = (folders || []).find(f => f.id === task.folderId);
                return (
                  <div key={`done_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ 
                    display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", 
                    background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 10, 
                    opacity: 0.6, cursor: "pointer", transition: "all 0.2s" 
                  }} onMouseEnter={e => e.currentTarget.style.opacity = "1"} onMouseLeave={e => e.currentTarget.style.opacity = "0.6"}>
                    <button onClick={(e) => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: 8, border: "2px solid #10b981", background: "#10b981", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 0 8px #10b98144" }}>
                      <LucideIcon name="check" size={14} strokeWidth={4} />
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "var(--font-size-base)", fontWeight: "var(--font-weight-semibold)", textDecoration: "line-through", color: "var(--text-muted)" }}>{task.title}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{folder?.name || "My Life"} • {t[task.taskType] || task.taskType}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
