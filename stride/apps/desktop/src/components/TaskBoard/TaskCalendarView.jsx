import React, { useMemo } from "react";
import { TODAY } from "../../config/appData";
import { toDateKey } from "../../utils/helpers";
import { parseTimeToMinutes } from "../../utils/taskBoardHelpers";
import { fmtClock, fmtStoredTime } from "../../utils/timeDisplay";
import { Glyph } from "../common/Glyph";
import { weekColumn, DEFAULT_WEEK_START } from "@stride/shared";

export default function TaskCalendarView({
  bg, accent, isRTL, t, isMobile, settings, iconBtnBase, priorityColor,
  tasks, folders, filtered,
  calendarHeaderTitle, calendarMode, setCalendarMode,
  calendarSpanDays, setCalendarSpanDays,
  showTimeGrid, slotMinutes, setCalendarSlotMinutes,
  overlapDensityMode, setOverlapDensityMode,
  weekLabels, weekStart = DEFAULT_WEEK_START, calendarMonth, setCalendarMonth,
  selectedCalendarDate, setSelectedCalendarDate,
  calendarDragTaskId, setCalendarDragTaskId,
  calendarResizeTaskId,
  prevMonth, nextMonth, goToday,
  toggleTask, onSelectTask,
  isTaskOpen, isTaskDone, getTaskStatus, statusFilter,
  minuteSlots, gridHeight, minutesToTime, snapMinutes,
  moveTaskToDate, moveTaskToDateTime, moveTaskDays, resizeTaskDays,
  startResizeTimedTask, nowMarkerTs,
}) {
  const byDate = useMemo(() => {
    return (filtered || []).reduce((acc, task) => {
      const d = task.dueDate || t.noDate;
      if (!acc[d]) acc[d] = [];
      acc[d].push(task);
      return acc;
    }, {});
  }, [filtered, t]);

  const calendarCells = useMemo(() => {
    if (!calendarMonth) return [];
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startOffset = weekColumn(firstDay.getDay(), weekStart);
    const cells = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= lastDay.getDate(); d++) {
      cells.push(toDateKey(new Date(year, month, d)));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [calendarMonth, weekStart]);

  const timelineDates = useMemo(() => {
    const dates = [];
    const base = new Date(`${selectedCalendarDate || TODAY}T12:00:00`); // Use 12:00 to avoid timezone issues
    if (Number.isNaN(base.getTime())) return dates;
    let daysCount = 1;
    if (calendarMode === "week") {
      const diffToStart = weekColumn(base.getDay(), weekStart); // days since the week start (Saturday by default)
      base.setDate(base.getDate() - diffToStart);
      daysCount = 7;
    } else if (calendarMode === "multi-day") {
      daysCount = calendarSpanDays || 3;
    } else if (calendarMode === "multi-week") {
      const diffToStart = weekColumn(base.getDay(), weekStart); // days since the week start (Saturday by default)
      base.setDate(base.getDate() - diffToStart);
      daysCount = (calendarSpanDays || 2) * 7;
    }
    const dayNames = isRTL ? ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    for (let i = 0; i < daysCount; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() + i);
      dates.push({
        iso: toDateKey(d),
        label: `${dayNames[d.getDay()]} ${d.getDate()}`,
        isWeekend: d.getDay() === 5 // weekend is Friday only
      });
    }
    return dates;
  }, [selectedCalendarDate, calendarMode, calendarSpanDays, isRTL, weekStart]);

  const selectedDateTasks = useMemo(() => byDate[selectedCalendarDate] || [], [byDate, selectedCalendarDate]);

  const calendarVisibleOpen = useMemo(() => {
    if (calendarMode === "month") return (filtered || []).filter(task => isTaskOpen(task) && task.dueDate && task.dueDate.startsWith(toDateKey(calendarMonth).slice(0, 7))).length;
    const isoSet = new Set(timelineDates.map(d => d.iso));
    return (filtered || []).filter(task => isTaskOpen(task) && isoSet.has(task.dueDate)).length;
  }, [filtered, calendarMode, calendarMonth, timelineDates, isTaskOpen]);

  const calendarVisibleDone = useMemo(() => {
    if (calendarMode === "month") return (filtered || []).filter(task => isTaskDone(task) && task.dueDate && task.dueDate.startsWith(toDateKey(calendarMonth).slice(0, 7))).length;
    const isoSet = new Set(timelineDates.map(d => d.iso));
    return (filtered || []).filter(task => isTaskDone(task) && isoSet.has(task.dueDate)).length;
  }, [filtered, calendarMode, calendarMonth, timelineDates, isTaskDone]);

  const dynamicCalendarColumnMin = calendarMode === "multi-week" ? 140 : 200;

  const layoutTimedTasks = (dayTasks) => {
    const timed = dayTasks.filter(t => t.dueTime).map(t => {
      const startMin = parseTimeToMinutes(t.dueTime);
      const endMin = startMin + (t.estimateMin || 30);
      return { ...t, _startMin: startMin, _endMin: endMin, _col: 0, _cols: 1 };
    }).sort((a, b) => a._startMin - b._startMin);
    
    // Very simple layout logic for overlaps
    const columns = [];
    for (const task of timed) {
      let placed = false;
      for (let i = 0; i < columns.length; i++) {
        const lastInCol = columns[i][columns[i].length - 1];
        if (lastInCol._endMin <= task._startMin) {
          columns[i].push(task);
          task._col = i;
          placed = true;
          break;
        }
      }
      if (!placed) {
        task._col = columns.length;
        columns.push([task]);
      }
    }
    for (const task of timed) {
      task._cols = columns.length;
    }
    return timed;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button onClick={prevMonth} style={{ ...iconBtnBase }}>‹</button>
              <div style={{ minWidth: 220, textAlign: "center" }}>
                <div style={{ fontSize: 13, fontWeight: 800 }}>{calendarHeaderTitle}</div>
                <div style={{ fontSize: 10, color: bg.muted }}>{calendarMode === "month" ? (isRTL ? "عرض شهري" : "Monthly view") : (isRTL ? "اسحب وأفلت لنقل المهام" : "Drag and drop tasks between days")}</div>
              </div>
              <button onClick={nextMonth} style={{ ...iconBtnBase }}>›</button>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
              <button onClick={goToday} style={{ ...iconBtnBase, width: "auto", padding: "0 10px", fontSize: 11 }}>{t.goToday}</button>
              {[{ id: "month", label: "Month" }, { id: "week", label: "Week" }, { id: "day", label: "Day" }, { id: "agenda", label: "Agenda" }, { id: "multi-day", label: "Multi-Day" }, { id: "multi-week", label: "Multi-Week" }].map(m => (
                <button key={`calm_${m.id}`} onClick={() => setCalendarMode(m.id)} style={{ ...iconBtnBase, width: "auto", padding: "0 10px", fontSize: 11, border: `1px solid ${calendarMode === m.id ? accent : bg.border}`, background: calendarMode === m.id ? accent + "22" : "transparent", color: calendarMode === m.id ? accent : bg.muted }}>{m.label}</button>
              ))}
              {calendarMode === "multi-day" && (
                <select value={calendarSpanDays} onChange={e => setCalendarSpanDays(Number(e.target.value) || 3)} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "0 8px", color: bg.text, fontSize: 11 }}>
                  {[2, 3, 4, 5, 6, 7, 10].map(n => <option key={`span_${n}`} value={n}>{n} days</option>)}
                </select>
              )}
              {showTimeGrid && (
                <select value={slotMinutes} onChange={e => setCalendarSlotMinutes(Number(e.target.value) || 30)} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "0 8px", color: bg.text, fontSize: 11 }}>
                  {[15, 30, 60].map(n => <option key={`slot_${n}`} value={n}>{n} min</option>)}
                </select>
              )}
              {showTimeGrid && (
                <select value={overlapDensityMode} onChange={e => setOverlapDensityMode(e.target.value)} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "0 8px", color: bg.text, fontSize: 11 }}>
                  <option value="auto">Density: Auto</option>
                  <option value="expanded">Density: Expanded</option>
                  <option value="tight">Density: Tight</option>
                </select>
              )}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(120px,1fr))", gap: 8 }}>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>{isRTL ? "مفتوح في النطاق" : "Open in range"}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: accent }}>{calendarVisibleOpen}</div>
            </div>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>{isRTL ? "مكتمل في النطاق" : "Done in range"}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#10b981" }}>{calendarVisibleDone}</div>
            </div>
          </div>

          {calendarMode === "month" && (
            <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6, marginBottom: 6 }}>
                {weekLabels.map((w, idx) => <div key={`${w}_${idx}`} style={{ fontSize: 10, color: bg.muted, textAlign: "center" }}>{w}</div>)}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6 }}>
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <div key={`empty_${idx}`} style={{ height: 82, opacity: 0.25, background: bg.surface, border: `1px dashed ${bg.border}`, borderRadius: 8 }} />;
                  const count = (byDate[cell] || []).length;
                  const done = (byDate[cell] || []).filter(x => x.done).length;
                  const selected = cell === selectedCalendarDate;
                  const isTodayCell = cell === toDateKey();
                  const preview = (byDate[cell] || []).slice(0, 1)[0];
                  return (
                    <button key={cell} onClick={() => setSelectedCalendarDate(cell)} style={{ height: 82, textAlign: "left", padding: 6, borderRadius: 8, cursor: "pointer", background: selected ? accent + "22" : bg.surface, border: `1px solid ${selected ? accent : (isTodayCell ? accent + "88" : bg.border)}`, color: bg.text, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                        <div style={{ fontSize: 11, fontWeight: 700 }}>{Number(cell.slice(-2))}</div>
                        {count > 0 && <div style={{ fontSize: 9, color: bg.muted }}>{count}</div>}
                      </div>
                      {preview && <div style={{ fontSize: 9, color: bg.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 4 }}>{preview.title}</div>}
                      <div style={{ height: 2, background: bg.border, borderRadius: 99, marginTop: 4, overflow: "hidden" }}><div style={{ height: "100%", width: `${count ? Math.round(done / count * 100) : 0}%`, background: "#10b981" }} /></div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {calendarMode === "month" && (
            <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: accent, marginBottom: 8 }}>{selectedCalendarDate}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {selectedDateTasks.map(task => {
                  const folder = (folders || []).find(f => f.id === task.folderId);
                  const done = isTaskDone(task);
                  return (
                    <div key={task.id} onClick={() => onSelectTask?.(task.id)} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, cursor: "pointer" }}>
                      <button aria-label="Toggle done" title="Toggle done" onClick={() => toggleTask(task.id)} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${done ? "#10b981" : bg.border}`, background: done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>{done ? <Glyph name="check" size={11} /> : null}</button>
                      <span style={{ flex: 1, fontSize: 14, textDecoration: done ? "line-through" : "none" }}>{task.title}</span>
                      <span style={{ fontSize: 12, color: bg.muted }}>{folder?.name || "Inbox"}</span>
                      {task.repeat && task.repeat !== "none" && <span style={{ fontSize: 12, color: bg.muted }}>{t[task.repeat] || task.repeat}</span>}
                    </div>
                  );
                })}
                {!selectedDateTasks.length && <div style={{ fontSize: 11, color: bg.muted, textAlign: "center", padding: 12 }}>{t.noTasksThisDay}</div>}
              </div>
            </div>
          )}

          {calendarMode !== "month" && (
            <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.max(timelineDates.length, 1)}, minmax(${dynamicCalendarColumnMin}px,1fr))`, gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                {timelineDates.map(day => {
                  const dayTasks = (tasks || [])
                    .filter(task => task.dueDate === day.iso)
                    .filter(task => statusFilter === "all" ? true : statusFilter === "open" ? isTaskOpen(task) : statusFilter === "done" ? isTaskDone(task) : getTaskStatus(task) === statusFilter)
                    .sort((a, b) => String(a.dueTime || "").localeCompare(String(b.dueTime || "")) || ((a.createdAt || 0) - (b.createdAt || 0)));
                  const timedTasks = showTimeGrid ? layoutTimedTasks(dayTasks) : [];
                  const timedTaskIds = new Set(timedTasks.map(task => task.id));
                  const allDayTasks = showTimeGrid ? dayTasks.filter(task => !timedTaskIds.has(task.id)) : dayTasks;
                  const dayOverlapMax = timedTasks.reduce((mx, item) => Math.max(mx, item._cols || 1), 1);
                  const dayColumnMinWidth = showTimeGrid
                    ? overlapDensityMode === "tight"
                      ? 160
                      : Math.min(360, dynamicCalendarColumnMin + Math.max(0, dayOverlapMax - 2) * 16)
                    : 160;
                  const nowDate = new Date(nowMarkerTs);
                  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
                  return (
                    <div
                      key={`range_day_${day.iso}`}
                      onDragOver={(e) => { e.preventDefault(); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const droppedId = e.dataTransfer.getData("text/task-id") || calendarDragTaskId;
                        if (!droppedId) return;
                        moveTaskToDate(droppedId, day.iso);
                        setCalendarDragTaskId(null);
                      }}
                      style={{ background: day.isWeekend ? `${accent}12` : bg.surface, border: `1px solid ${calendarDragTaskId ? accent + "55" : bg.border}`, borderRadius: 10, padding: 8, minHeight: 220, minWidth: dayColumnMinWidth, boxShadow: day.iso === toDateKey() ? `inset 0 0 0 1px ${accent}66` : "none" }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 6 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: accent }}>{day.label}</div>
                        <div style={{ fontSize: 9, color: bg.muted }}>{dayTasks.length}</div>
                      </div>

                      {showTimeGrid && allDayTasks.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 8 }}>
                          {allDayTasks.slice(0, 3).map(task => {
                            const done = isTaskDone(task);
                            const pColor = priorityColor[task.priority] || accent;
                            return (
                              <div key={`allday_${task.id}`} onClick={() => onSelectTask?.(task.id)} style={{ border: `1px solid ${pColor}55`, background: pColor + "14", borderRadius: 7, padding: "4px 6px", cursor: "pointer" }}>
                                <div style={{ fontSize: 10, fontWeight: 700, textDecoration: done ? "line-through" : "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title}</div>
                              </div>
                            );
                          })}
                          {allDayTasks.length > 3 && <div style={{ fontSize: 9, color: bg.muted }}>+{allDayTasks.length - 3} more all-day</div>}
                        </div>
                      )}

                      {showTimeGrid && (
                        <div
                          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const droppedId = e.dataTransfer.getData("text/task-id") || calendarDragTaskId;
                            if (!droppedId) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
                            const rawMinutes = (y / Math.max(rect.height, 1)) * (24 * 60);
                            const snapped = snapMinutes(rawMinutes);
                            moveTaskToDateTime(droppedId, day.iso, snapped);
                            setCalendarDragTaskId(null);
                          }}
                          style={{ position: "relative", height: gridHeight, border: `1px solid ${bg.border}`, borderRadius: 8, background: bg.card, overflow: "hidden", marginBottom: 8 }}
                        >
                          {minuteSlots.map((minute, idx) => {
                            const topPct = (minute / (24 * 60)) * 100;
                            const isHour = minute % 60 === 0;
                            const label = isHour ? fmtClock(minute, settings) : "";
                            return (
                              <div key={`slot_${day.iso}_${idx}`} style={{ position: "absolute", left: 0, right: 0, top: `${topPct}%`, height: 1, borderTop: `1px ${isHour ? "solid" : "dashed"} ${isHour ? bg.border : bg.border + "88"}` }}>
                                {label && <span style={{ position: "absolute", left: 4, top: -7, fontSize: 8, color: bg.muted, background: bg.card, padding: "0 2px" }}>{label}</span>}
                              </div>
                            );
                          })}

                          {day.iso === toDateKey() && (
                            <div style={{ position: "absolute", left: 0, right: 0, top: `${(nowMinutes / (24 * 60)) * 100}%`, borderTop: "1px solid #ef4444", zIndex: 22 }}>
                              <span style={{ position: "absolute", left: 4, top: -8, fontSize: 8, color: "#ef4444", background: bg.card, padding: "0 3px", fontWeight: 700 }}>Now</span>
                            </div>
                          )}

                          <div style={{ position: "absolute", left: 44, right: 4, top: 0, bottom: 0 }}>
                            {timedTasks.map((task, idx) => {
                              const done = isTaskDone(task);
                              const pColor = priorityColor[task.priority] || accent;
                              const startMin = task._startMin || 0;
                              const durationMin = Math.max(slotMinutes, (task._endMin || slotMinutes) - startMin);
                              const topPct = (startMin / (24 * 60)) * 100;
                              const heightPct = Math.max((durationMin / (24 * 60)) * 100, 2.2);
                              const colCount = Math.max(task._cols || 1, 1);
                              const widthPct = 100 / colCount;
                              const leftPct = (task._col || 0) * widthPct;
                              const densityChoice = overlapDensityMode === "auto" ? (colCount >= 4 ? "tight" : "expanded") : overlapDensityMode;
                              const gapPx = densityChoice === "tight" ? 2 : 4;
                              return (
                                <div
                                  key={`timed_${task.id}`}
                                  draggable={calendarResizeTaskId !== task.id}
                                  onDragStart={(e) => {
                                    if (calendarResizeTaskId === task.id) { e.preventDefault(); return; }
                                    e.dataTransfer.setData("text/task-id", task.id);
                                    setCalendarDragTaskId(task.id);
                                  }}
                                  onDragEnd={() => setCalendarDragTaskId(null)}
                                  onClick={() => onSelectTask?.(task.id)}
                                  style={{ position: "absolute", top: `${topPct}%`, left: `calc(${leftPct}% + ${gapPx / 2}px)`, width: `calc(${widthPct}% - ${gapPx}px)`, minHeight: 18, height: `${heightPct}%`, border: `1px solid ${pColor}66`, background: pColor + "2a", borderRadius: 7, padding: "3px 5px 10px", cursor: "grab", boxShadow: `0 3px 10px ${pColor}33`, overflow: "hidden", zIndex: 2 + idx }}
                                >
                                  <div style={{ fontSize: 9, fontWeight: 800, color: pColor }}>{task.dueTime ? fmtStoredTime(task.dueTime, settings) : fmtClock(startMin, settings)}</div>
                                  <div style={{ fontSize: 10, fontWeight: 700, textDecoration: done ? "line-through" : "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title}</div>
                                  <div
                                    data-resize-handle="1"
                                    onMouseDown={(ev) => startResizeTimedTask(ev, task.id, durationMin)}
                                    onTouchStart={(ev) => startResizeTimedTask(ev, task.id, durationMin)}
                                    style={{ position: "absolute", left: 2, right: 2, bottom: 1, height: 7, borderRadius: 6, background: `linear-gradient(90deg, ${pColor}00, ${pColor}aa, ${pColor}00)`, cursor: "ns-resize" }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {(showTimeGrid ? allDayTasks : dayTasks).map(task => {
                          const done = isTaskDone(task);
                          const pColor = priorityColor[task.priority] || accent;
                          return (
                            <div
                              key={`range_task_${task.id}`}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData("text/task-id", task.id);
                                setCalendarDragTaskId(task.id);
                              }}
                              onDragEnd={() => setCalendarDragTaskId(null)}
                              onClick={() => onSelectTask?.(task.id)}
                              style={{ border: `1px solid ${pColor}55`, background: pColor + "1f", borderRadius: 8, padding: "6px 7px", cursor: "grab" }}
                            >
                              <div style={{ fontSize: 11, fontWeight: 700, textDecoration: done ? "line-through" : "none" }}>{task.title}</div>
                              <div style={{ fontSize: 9, color: bg.muted }}>{task.dueTime ? fmtStoredTime(task.dueTime, settings) : "All day"} · {isRTL ? (<><bdi dir="ltr">{task.estimateMin || 30}</bdi>{" "}د</>) : (`${task.estimateMin || 30}m`)}</div>
                              <div style={{ display: "flex", gap: 4, marginTop: 5 }}>
                                <button onClick={(e) => { e.stopPropagation(); moveTaskDays(task.id, -1); }} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>◀ Day</button>
                                <button onClick={(e) => { e.stopPropagation(); moveTaskDays(task.id, 1); }} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>Day <Glyph name="chevR" size={10} /></button>
                                <button onClick={(e) => { e.stopPropagation(); resizeTaskDays(task.id, -1); }} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>-Dur</button>
                                <button onClick={(e) => { e.stopPropagation(); resizeTaskDays(task.id, 1); }} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>+Dur</button>
                              </div>
                            </div>
                          );
                        })}
                        {!dayTasks.length && <div style={{ fontSize: 10, color: bg.muted, padding: "6px 4px" }}>{t.noTasks}</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
  );
}

