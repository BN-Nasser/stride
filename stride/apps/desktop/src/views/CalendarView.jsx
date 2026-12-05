import React, { useState, useMemo, useEffect } from "react";
import { LucideIcon } from "../components/common/LucideIcon";
import { toDateKey } from "../utils/helpers";
import { edgeColor, weekStartFromSetting, orderedWeekdays, weekColumn, colorForTask, filterByLists } from "@stride/shared";
import { visibleDays, stepAnchor, agendaRange, stepAgenda } from "@stride/shared";
import { RangeView, readableText } from "./CalendarRangeViews";
import { useCalendarColorRules } from "../utils/stores/calendarColorRulesStore";

import { hijriDate, hijriNote, holidaysOn, holidayLabel } from "@stride/shared";
import { useHijriSettings } from "../hooks/hijriSettings";
import { useGcalLink, refreshGcal } from "../hooks/gcalLink";
export function CalendarView({
  cs, accent, isMobile, settings, t, tasks, habits, setTab, setSidebarSelection, icons,
  COURSES, habitDefs, progress, pomodoroCore
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(toDateKey(new Date()));
  const [calView, setCalView] = useState("month"); // month | week | threeDay | day | agenda
  const isAr = settings.lang === "ar";
  const hijri = useHijriSettings();
  const gcal = useGcalLink();
  // Auto-refresh the read-only Google Calendar link once per mount (desktop-only GET; the URL never leaves the device).
  useEffect(() => { refreshGcal(); }, []);
  const todayKey = toDateKey(new Date());

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;

  const weekStart = weekStartFromSetting(settings.weekStart);
  const firstDayOfMonth = weekColumn(new Date(year, month, 1).getDay(), weekStart);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));
  const goToToday = () => { setCurrentMonth(new Date()); setSelectedDate(toDateKey(new Date())); };

  // Stage 7 Batch B (V05): device-local color rules + list visibility.
  const [ccStore] = useCalendarColorRules();

  // ═══ Build unified event map for the visible month ═══
  const eventMap = useMemo(() => {
    const map = {}; // dateKey -> { tasks:[], completedTasks:[], courses:[], sessions:[], subtasks:[], habits:[] }
    const ensure = (key) => { if (!map[key]) map[key] = { tasks: [], completedTasks: [], courses: [], sessions: [], subtasks: [], habits: [] }; return map[key]; };

    // 1. Tasks with dueDate (listId mirrors folderId for the shared helpers)
    filterByLists((tasks || []).map(t => ({ ...t, listId: t.folderId ?? null })), ccStore.visible).forEach(task => {
      if (task.dueDate) {
        const bucket = ensure(task.dueDate);
        bucket.tasks.push(task);
      }
      // 2. Completed tasks on their completion date
      if (task.done && task.completedOn) {
        const bucket = ensure(task.completedOn);
        if (!bucket.completedTasks.some(t => t.id === task.id)) {
          // Avoid double-adding if dueDate === completedOn
          if (task.dueDate !== task.completedOn) {
            bucket.completedTasks.push(task);
          }
        }
      }
    });

    // 3. Courses with dueDate
    (COURSES || []).forEach(course => {
      if (course.dueDate) {
        ensure(course.dueDate).courses.push(course);
      }
      // 4. Sessions with dueDate
      (course.sessions || []).forEach((sess, si) => {
        if (!sess) return;
        if (sess.dueDate) {
          ensure(sess.dueDate).sessions.push({ ...sess, courseName: course.name, courseColor: course.color, courseId: course.id, si });
        }
        // 5. Subtasks with dueDate
        (sess?.subtasks || sess?.subs || []).forEach(sub => {
          if (!sub) return;
          if (sub.dueDate) {
            ensure(sub.dueDate).subtasks.push({ ...sub, courseName: course.name, sessionName: sess.name, courseColor: course.color });
          }
        });
      });
    });

    // 6. Habits
    if (habits) {
      Object.entries(habits).forEach(([dateKey, dayMap]) => {
        const doneIds = Object.keys(dayMap || {}).filter(id => dayMap[id]);
        if (doneIds.length > 0) {
          const bucket = ensure(dateKey);
          doneIds.forEach(id => {
            const hab = (habitDefs || []).find(h => h.id === id);
            bucket.habits.push({ id, name: hab ? (isAr ? hab.nameAr || hab.name : hab.nameEn || hab.name) : id });
          });
        }
      });
    }

    return map;
  }, [tasks, COURSES, habits, habitDefs, isAr, ccStore]);

  const getEvents = (dateKey) => eventMap[dateKey] || { tasks: [], completedTasks: [], courses: [], sessions: [], subtasks: [], habits: [] };

  const selectedEvents = getEvents(selectedDate);
  const allSelectedItems = [
    ...selectedEvents.tasks.map(t => ({ type: "task", color: colorForTask({ listId: t.folderId ?? null, tags: t.tags || [], priority: t.priority }, ccStore.rules, t.priority === "high" ? "#ef4444" : t.priority === "medium" ? "#f59e0b" : accent), title: t.title, done: t.done, id: t.id })),
    ...selectedEvents.completedTasks.map(t => ({ type: "completed", color: "#10b981", title: t.title, done: true, id: t.id })),
    ...selectedEvents.courses.map(c => ({ type: "course", color: c.color || "#8b5cf6", title: c.name, done: c.done, id: c.id })),
    ...selectedEvents.sessions.map(s => ({ type: "session", color: s.courseColor || "#f59e0b", title: `${s.courseName} → ${s.name}`, done: false, id: s.courseId + "_" + s.si })),
    ...selectedEvents.subtasks.map(s => ({ type: "subtask", color: s.courseColor || accent, title: `${s.title}`, done: s.done, sub: true })),
    ...selectedEvents.habits.map(h => ({ type: "habit", color: "#10b981", title: h.name, done: true, id: h.id })),
  ];

  // Read-only Google Calendar events for the selected day (no writes, no sync).
  const gcalDayEvents = (gcal.events || []).filter(e => { try { return new Date(e.start).toDateString() === new Date(selectedDate + "T00:00:00").toDateString(); } catch { return false; } });
  const allGcalItems = gcalDayEvents.map(e => ({ type: "gcal", color: "#4285f4", title: e.summary || (isAr ? "حدث" : "Event"), done: false, id: "gcal_" + e.uid }));

  // Day / 3-day / week / agenda views: flat, read-only list of everything on one day (same sources as the month view).
  const itemsFor = (key) => {
    const ev = getEvents(key);
    const out = [
      ...ev.tasks.map(t => ({ kind: "task", color: colorForTask({ listId: t.folderId ?? null, tags: t.tags || [], priority: t.priority }, ccStore.rules, t.priority === "high" ? "#ef4444" : t.priority === "medium" ? "#f59e0b" : accent), title: t.title, done: !!t.done, id: t.id })),
      ...ev.completedTasks.map(t => ({ kind: "completed", color: "#10b981", title: t.title, done: true, id: t.id })),
      ...ev.courses.map(c => ({ kind: "course", color: c.color || "#8b5cf6", title: c.name, done: !!c.done, id: c.id })),
      ...ev.sessions.map(s => ({ kind: "session", color: s.courseColor || "#f59e0b", title: `${s.courseName} → ${s.name}`, done: false, id: s.courseId + "_" + s.si })),
      ...ev.subtasks.map(s => ({ kind: "subtask", color: s.courseColor || accent, title: `${s.title}`, done: !!s.done, id: "sub_" + (s.title || "") })),
      ...ev.habits.map(h => ({ kind: "habit", color: "#10b981", title: h.name, done: true, id: "hab_" + h.id })),
      ...(gcal.events || []).filter(e => { try { return toDateKey(new Date(e.start)) === key; } catch { return false; } })
        .map(e => ({ kind: "gcal", color: "#4285f4", title: e.summary || (isAr ? "حدث" : "Event"), done: false, id: "gcal_" + e.uid })),
    ];
    return out.map(o => ({ ...o, date: key }));
  };
  const holidayFor = (key) => { try { const hs = holidaysOn(new Date(key + "T00:00:00"), hijri.adjust); return hs.length ? holidayLabel(hs[0], isAr ? "ar" : "en") : ""; } catch { return ""; } };
  const viewDays = calView === "month" ? [] : calView === "agenda" ? agendaRange(selectedDate) : visibleDays(calView, selectedDate, weekStart);
  const stepView = (dir) => {
    if (calView === "month") { dir > 0 ? nextMonth() : prevMonth(); return; }
    const next = calView === "agenda" ? stepAgenda(selectedDate, dir) : stepAnchor(calView, selectedDate, dir);
    setSelectedDate(next); setCurrentMonth(new Date(next + "T00:00:00"));
  };
  const rangeTitle = viewDays.length ? (() => {
    const f = d => { try { return new Date(d + "T00:00:00").toLocaleDateString(isAr ? "ar-u-nu-latn" : "en", { day: "numeric", month: "short" }); } catch { return d; } };
    return viewDays.length === 1 ? f(viewDays[0]) : `${f(viewDays[0])} - ${f(viewDays[viewDays.length - 1])}`;
  })() : "";
  const viewOptions = [["month", "Month", "شهر"], ["week", "Week", "أسبوع"], ["threeDay", "3 days", "٣ أيام"], ["day", "Day", "يوم"], ["agenda", "Agenda", "جدول"]];

  // ═══ Type colors & labels ═══
  const typeInfo = {
    task: { color: accent, label: isAr ? "مهمة" : "Task", icon: "check-square" },
    completed: { color: "#10b981", label: isAr ? "مكتملة" : "Done", icon: "check-circle" },
    course: { color: "#8b5cf6", label: isAr ? "كورس" : "Course", icon: "book-open" },
    session: { color: "#f59e0b", label: isAr ? "سكشن" : "Session", icon: "layers" },
    subtask: { color: accent, label: isAr ? "مهمة فرعية" : "Subtask", icon: "list" },
    habit: { color: "#10b981", label: isAr ? "عادة" : "Habit", icon: "target" },
    gcal: { color: "#4285f4", label: isAr ? "جوجل" : "Google", icon: "calendar" },
  };

  // ═══ Monthly stats ═══
  const monthStats = useMemo(() => {
    let totalItems = 0, doneItems = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const key = `${monthPrefix}-${String(d).padStart(2, "0")}`;
      const ev = getEvents(key);
      totalItems += ev.tasks.length + ev.courses.length + ev.sessions.length + ev.subtasks.length;
      doneItems += ev.tasks.filter(t => t.done).length + ev.completedTasks.length + ev.habits.length;
    }
    return { totalItems, doneItems };
  }, [eventMap, daysInMonth, monthPrefix]);

  const monthPct = monthStats.totalItems === 0 ? 0 : Math.round((monthStats.doneItems / (monthStats.totalItems + monthStats.doneItems)) * 100);

  const renderDay = (day, isCurrentMonth, dateKey) => {
    const ev = dateKey ? getEvents(dateKey) : { tasks: [], completedTasks: [], courses: [], sessions: [], subtasks: [], habits: [] };
    const totalCount = ev.tasks.length + ev.completedTasks.length + ev.courses.length + ev.sessions.length + ev.subtasks.length + ev.habits.length;
    const isToday = dateKey === todayKey;
    const isSelected = dateKey === selectedDate;

    // Collect dot colors for this day
    const dots = [];
    if (ev.tasks.length > 0) dots.push(accent);
    if (ev.completedTasks.length > 0) dots.push("#10b981");
    if (ev.courses.length > 0) dots.push("#8b5cf6");
    if (ev.sessions.length > 0) dots.push("#f59e0b");
    if (ev.habits.length > 0) dots.push("#10b981");
    if (ev.subtasks.length > 0) dots.push("#3b82f6");

    // Top items to preview
    const previewItems = [
      ...ev.tasks.slice(0, 2).map(t => ({ title: t.title, color: t.priority === "high" ? "#ef4444" : accent, done: t.done })),
      ...ev.courses.slice(0, 1).map(c => ({ title: c.name, color: c.color || "#8b5cf6", done: c.done })),
      ...ev.sessions.slice(0, 1).map(s => ({ title: s.name, color: s.courseColor || "#f59e0b", done: false })),
    ].slice(0, isMobile ? 1 : 3);

    const focusSec = dateKey && pomodoroCore?.dailyFocusLog ? (pomodoroCore.dailyFocusLog[dateKey] || 0) : 0;
    const focusLabel = focusSec > 0 ? (focusSec >= 3600 ? `${Math.floor(focusSec / 3600)}h ${Math.floor((focusSec % 3600) / 60)}m` : `${Math.floor(focusSec / 60)}m`) : "";

    return (
      <div
        key={dateKey || `empty-${day}-${Math.random()}`}
        onClick={() => { if (dateKey) setSelectedDate(dateKey); }}
        style={{
          minHeight: isMobile ? 70 : 110,
          background: isSelected ? accent + "18" : (isCurrentMonth ? cs.card : "transparent"),
          border: `1px solid ${isSelected ? accent : (isCurrentMonth ? cs.border + "33" : "transparent")}`,
          borderRadius: 16,
          padding: "10px",
          display: "flex",
          flexDirection: "column",
          gap: 3,
          opacity: isCurrentMonth ? 1 : 0.2,
          position: "relative",
          transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
          cursor: isCurrentMonth ? "pointer" : "default",
          overflow: "hidden",
          boxShadow: isSelected ? `0 8px 20px ${accent}22` : "none"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{
            fontSize: isToday ? 16 : 14,
            fontWeight: isToday || isSelected ? 800 : 500,
            color: isToday ? accent : (isSelected ? accent : cs.text),
            width: 26, height: 26, borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center",
            background: isToday ? accent + "22" : "transparent"
          }}>
            {day}
          </span>
          {totalCount > 0 && (
            <span style={{ fontSize: 9, fontWeight: 700, color: accent, background: accent + "15", padding: "2px 5px", borderRadius: 6 }}>{totalCount}</span>
          )}
        </div>

        {/* Dots row */}
        {dots.length > 0 && (
          <div style={{ display: "flex", gap: 3, marginTop: 2 }}>
            {[...new Set(dots)].slice(0, 4).map((c, i) => (
              <div key={i} style={{ width: 5, height: 5, borderRadius: "50%", background: c, boxShadow: `0 0 4px ${c}44` }} />
            ))}
          </div>
        )}

        {dateKey && (() => { const hs = holidaysOn(new Date(dateKey + "T00:00:00"), hijri.adjust); return hs.length ? <div data-testid={"holiday-" + dateKey} style={{ fontSize: 9, color: "#e8a33d", fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 3 }}><LucideIcon name="star" size={8} color="#e8a33d" />{holidayLabel(hs[0], isAr ? "ar" : "en")}</div> : null; })()}

        {/* Preview items */}
        <div style={{ flex: 1, marginTop: 2 }}>
          {previewItems.map((item, i) => (
            <div key={i} style={{ fontSize: 9, color: item.done ? cs.muted : cs.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 3, lineHeight: 1.5 }}>
              <div style={{ width: 3, height: 3, borderRadius: "50%", background: item.color, flexShrink: 0 }} />
              <span style={{ textDecoration: item.done ? "line-through" : "none" }}>{item.title}</span>
            </div>
          ))}
          {totalCount > previewItems.length && <div style={{ fontSize: 8, color: cs.muted, fontWeight: 700 }}>+{totalCount - previewItems.length}</div>}
          
          {focusLabel && (
            <div style={{ display: "flex", alignItems: "center", gap: 3, marginTop: "auto", paddingTop: 4, color: accent, fontSize: 10, fontWeight: 700 }}>
              <LucideIcon name="timer" size={10} color={accent} />
              {focusLabel}
            </div>
          )}
        </div>
      </div>
    );
  };

  const monthName = currentMonth.toLocaleDateString(isAr ? "ar" : "en", { month: "long", year: "numeric" });
  const weekDaysAll = isAr ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const weekDays = orderedWeekdays(weekStart).map(i => weekDaysAll[i]);

  const buildCalendar = () => {
    const cells = [];
    for (let i = firstDayOfMonth - 1; i >= 0; i--) { cells.push({ day: daysInPrevMonth - i, current: false, key: null }); }
    for (let i = 1; i <= daysInMonth; i++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(i).padStart(2, "0")}`;
      cells.push({ day: i, current: true, key: dateKey });
    }
    const remaining = 42 - cells.length;
    for (let i = 1; i <= remaining; i++) { cells.push({ day: i, current: false, key: null }); }
    return cells;
  };

  const selectedDateLabel = (() => {
    try { return new Date(selectedDate + "T00:00:00").toLocaleDateString(isAr ? "ar" : "en", { weekday: "long", day: "numeric", month: "short" }); }
    catch { return selectedDate; }
  })();

  return (
    <div className="calendar-view-container" style={{ display: "flex", gap: 24, padding: isMobile ? "0 4px" : "10px", flexDirection: isMobile ? "column" : "row" }}>
      {/* Sidebar */}
      <div style={{ width: isMobile ? "100%" : 300, display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Stats Card */}
        <div style={{ background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, borderRadius: 24, padding: 24, color: "#fff", display: "flex", flexDirection: "column", gap: 16, boxShadow: `0 10px 40px ${accent}33` }}>
          <div style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, opacity: 0.9 }}>{isAr ? "إحصائيات الشهر" : "Monthly Insights"}</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
            <span style={{ fontSize: 42, fontWeight: 900, lineHeight: 1 }}>{monthPct}%</span>
            <span style={{ fontSize: 14, fontWeight: 600, paddingBottom: 6 }}>{isAr ? "إنجاز" : "Done"}</span>
          </div>
          <div style={{ height: 6, background: "rgba(255,255,255,0.2)", borderRadius: 10, overflow: "hidden" }}>
            <div style={{ width: `${monthPct}%`, height: "100%", background: "#fff", boxShadow: "0 0 15px #fff", transition: "width 0.5s" }} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <div style={{ background: "rgba(255,255,255,0.1)", padding: "10px", borderRadius: 14 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{monthStats.doneItems}</div>
              <div style={{ fontSize: 10, fontWeight: 600 }}>{isAr ? "مكتملة" : "Done"}</div>
            </div>
            <div style={{ background: "rgba(255,255,255,0.1)", padding: "10px", borderRadius: 14 }}>
              <div style={{ fontSize: 18, fontWeight: 800 }}>{monthStats.totalItems}</div>
              <div style={{ fontSize: 10, fontWeight: 600 }}>{monthStats.totalItems === 1 ? (isAr ? "عنصر" : "Item") : (isAr ? "عناصر" : "Items")}</div>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 16, padding: "12px 14px", display: "flex", flexWrap: "wrap", gap: 8 }}>
          {Object.entries(typeInfo).map(([key, info]) => (
            <div key={key} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: cs.muted, fontWeight: 600 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: info.color }} />
              {info.label}
            </div>
          ))}
        </div>

        {/* Selected Day Details */}
        <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 24, padding: 20, flex: 1, display: "flex", flexDirection: "column", gap: 12, minHeight: 200 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap" }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: cs.text }}>{selectedDateLabel}</div>
              {hijri.enabled && (() => { const h = hijriDate(new Date(selectedDate + "T00:00:00"), hijri.adjust, isAr ? "ar" : "en"); return h ? <span data-testid="hijri-label" title={hijriNote(isAr ? "ar" : "en")} style={{ fontSize: 11, color: cs.muted, fontWeight: 700 }}>{h.label}</span> : null; })()}
              {holidaysOn(new Date(selectedDate + "T00:00:00"), hijri.adjust).map((h, i) => <span key={i} data-testid={"holiday-selected-" + i} style={{ fontSize: 11, color: "#e8a33d", fontWeight: 700 }}>{holidayLabel(h, isAr ? "ar" : "en")}</span>)}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: readableText(accent, cs), background: accent + "18", padding: "4px 10px", borderRadius: 99 }}>{allSelectedItems.length} {allSelectedItems.length === 1 ? (isAr ? "عنصر" : "item") : (isAr ? "عناصر" : "items")}</div>
          </div>
          
          {selectedDate && pomodoroCore?.dailyFocusLog?.[selectedDate] ? (
            <div style={{ display: "flex", alignItems: "center", gap: 6, background: accent + "18", padding: "8px 12px", borderRadius: 12 }}>
              <LucideIcon name="timer" size={16} color={accent} />
              <span style={{ fontSize: 13, fontWeight: 700, color: accent }}>
                {isAr ? "وقت التركيز اليومي:" : "Daily Focus:"} {pomodoroCore.dailyFocusLog[selectedDate] >= 3600 ? `${Math.floor(pomodoroCore.dailyFocusLog[selectedDate] / 3600)}h ${Math.floor((pomodoroCore.dailyFocusLog[selectedDate] % 3600) / 60)}m` : `${Math.floor(pomodoroCore.dailyFocusLog[selectedDate] / 60)}m`}
              </span>
            </div>
          ) : null}

          <div style={{ display: "flex", flexDirection: "column", gap: 6, overflowY: "auto", flex: 1 }}>
            {allSelectedItems.length + allGcalItems.length === 0 && (
              <div style={{ textAlign: "center", padding: "30px 10px", color: cs.muted, fontSize: 13 }}>
                <LucideIcon name="calendar-x" size={28} color={cs.muted} />
                <div style={{ marginTop: 8 }}>{isAr ? "لا عناصر لهذا اليوم" : "No items for this day"}</div>
              </div>
            )}
            {[...allSelectedItems, ...allGcalItems].map((item, i) => (
              <div
                key={i}
                onClick={() => {
                  if (item.type === "gcal") return;
                  if (item.type === "task" || item.type === "completed") setSidebarSelection({ type: "task", id: item.id });
                  else if (item.type === "course") setSidebarSelection({ type: "course", courseId: item.id });
                }}
                style={{
                  display: "flex", alignItems: "center", gap: 10,
                  background: cs.surface, padding: "10px 12px", borderRadius: 12,
                  border: `1px solid ${cs.border}33`, cursor: item.type === "gcal" ? "default" : "pointer",
                  transition: "background 0.15s"
                }}
                onMouseEnter={e => e.currentTarget.style.background = cs.card}
                onMouseLeave={e => e.currentTarget.style.background = cs.surface}
              >
                <div style={{
                  width: 28, height: 28, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center",
                  background: item.color + "18", border: `1px solid ${item.color}33`, flexShrink: 0
                }}>
                  <LucideIcon name={typeInfo[item.type]?.icon || "circle"} size={14} color={item.color} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 12, fontWeight: 600, color: item.done ? cs.muted : cs.text,
                    textDecoration: item.done ? "line-through" : "none",
                    overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                  }}>{item.title}</div>
                  <div style={{ fontSize: 9, color: cs.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>{typeInfo[item.type]?.label}</div>
                </div>
                {item.done && <LucideIcon name="check" size={14} color="#10b981" />}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main: Calendar Grid */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 24, padding: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, paddingLeft: 12 }}>
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: cs.text }}>{calView === "month" ? monthName : rangeTitle}</h2>
            <div style={{ display: "flex", gap: 4 }}>
              <button onClick={() => stepView(-1)} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${edgeColor(edgeColor(cs.border, cs.text, cs.card), cs.text, cs.surface)}`, background: cs.surface, color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LucideIcon name="chevron-left" size={18} />
              </button>
              <button onClick={() => stepView(1)} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${edgeColor(edgeColor(cs.border, cs.text, cs.card), cs.text, cs.surface)}`, background: cs.surface, color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LucideIcon name="chevron-right" size={18} />
              </button>
            </div>
          </div>
          <button onClick={goToToday} style={{ padding: "8px 20px", borderRadius: 12, background: accent, color: "#fff", border: "none", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>{isAr ? "اليوم" : "Today"}</button>
        </div>

        <div data-testid="calendar-view-switcher" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {viewOptions.map(([id, en, ar]) => (
            <button key={id} onClick={() => { setCalView(id); if (id === "month") setCurrentMonth(new Date(selectedDate + "T00:00:00")); }} aria-pressed={calView === id}
              style={{ padding: "6px 14px", borderRadius: 10, border: `1px solid ${calView === id ? edgeColor(accent, cs.text, cs.surface) : edgeColor(edgeColor(cs.border, cs.text, cs.bg), cs.text, cs.surface)}`, background: calView === id ? accent + "22" : cs.surface, color: calView === id ? readableText(accent, cs) : cs.text, fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{isAr ? ar : en}</button>
          ))}
        </div>

        {calView !== "month" ? (
          <RangeView view={calView} anchor={selectedDate} days={viewDays} itemsFor={itemsFor} holidayFor={holidayFor} todayKey={todayKey} selectedDate={selectedDate}
            onSelect={setSelectedDate} cs={cs} accent={accent} isAr={isAr} isMobile={isMobile}
            onOpen={(it) => { if (it.kind === "course") setSidebarSelection({ type: "course", courseId: it.id }); else setSidebarSelection({ type: "task", id: it.id }); }} />
        ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
          {weekDays.map(d => (
            <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 800, color: cs.muted, padding: "5px 0", letterSpacing: 1 }}>{d}</div>
          ))}
          {buildCalendar().map((cell, idx) => renderDay(cell.day, cell.current, cell.key))}
        </div>
        )}
      </div>

      <style>{`
        .calendar-view-container { animation: slideUpFade 0.4s ease-out; }
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}
