import React, { useState } from "react";
import { LucideIcon } from "../components/common/LucideIcon";
import { toDateKey } from "../utils/helpers";

export function CalendarView({
  cs, accent, isMobile, settings, t, tasks, habits, setTab, setSidebarSelection, icons
}) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(toDateKey(new Date()));
  const isAr = settings.lang === "ar";
  const todayKey = toDateKey(new Date());

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const prevMonth = () => setCurrentMonth(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentMonth(new Date(year, month + 1, 1));
  const goToToday = () => {
    const d = new Date();
    setCurrentMonth(d);
    setSelectedDate(toDateKey(d));
  };

  const getDayTasks = (dateKey) => (tasks || []).filter(t => t.dueDate === dateKey);
  const getDayHabits = (dateKey) => {
    const dayMap = habits?.[dateKey] || {};
    return Object.keys(dayMap).filter(id => dayMap[id]);
  };

  const selectedTasks = getDayTasks(selectedDate);
  const selectedHabitsCount = getDayHabits(selectedDate).length;

  const renderDay = (day, isCurrentMonth, dateKey) => {
    const dayTasks = getDayTasks(dateKey);
    const total = dayTasks.length;
    const done = dayTasks.filter(t => t.done).length;
    const isToday = dateKey === todayKey;
    const isSelected = dateKey === selectedDate;
    const pct = total === 0 ? 0 : Math.round((done / total) * 100);
    const dayHabits = getDayHabits(dateKey);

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
          gap: 4,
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
          {dayHabits.length > 0 && (
             <div style={{ display: "flex", gap: 2 }}>
                {dayHabits.slice(0, 3).map((_, i) => (
                  <div key={i} style={{ width: 4, height: 4, borderRadius: "50%", background: "#10b981" }} />
                ))}
             </div>
          )}
        </div>

        <div style={{ flex: 1, marginTop: 4 }}>
           {dayTasks.slice(0, 2).map(t => (
             <div key={t.id} style={{ fontSize: 9, color: t.done ? cs.muted : cs.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", display: "flex", alignItems: "center", gap: 4 }}>
                <div style={{ width: 3, height: 3, borderRadius: "50%", background: t.priority === "high" ? "#ef4444" : accent, flexShrink: 0 }} />
                {t.title}
             </div>
           ))}
           {total > 2 && <div style={{ fontSize: 8, color: cs.muted, fontWeight: 700 }}>+{total - 2}</div>}
        </div>

        {total > 0 && (
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "auto" }}>
             <div style={{ fontSize: 9, fontWeight: 800, color: pct === 100 ? "#10b981" : cs.muted }}>{done}/{total}</div>
             <div style={{ width: 30, height: 2, background: cs.border, borderRadius: 1, overflow: "hidden" }}>
                <div style={{ width: `${pct}%`, height: "100%", background: pct === 100 ? "#10b981" : accent }} />
             </div>
          </div>
        )}
      </div>
    );
  };

  const monthName = currentMonth.toLocaleDateString(isAr ? "ar" : "en", { month: "long", year: "numeric" });
  const weekDays = isAr ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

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

  const monthTasks = (tasks || []).filter(t => t.dueDate && t.dueDate.startsWith(`${year}-${String(month + 1).padStart(2, "0")}`));
  const stats = {
    total: monthTasks.length,
    done: monthTasks.filter(t => t.done).length,
    streak: 0 // Placeholder
  };
  const monthPct = stats.total === 0 ? 0 : Math.round((stats.done / stats.total) * 100);

  return (
    <div className="calendar-view-container" style={{ display: "flex", gap: 24, padding: isMobile ? "0 4px" : "10px", flexDirection: isMobile ? "column" : "row" }}>
      {/* Sidebar: Dashboard */}
      <div style={{ width: isMobile ? "100%" : 300, display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, borderRadius: 24, padding: 24, color: "#fff", display: "flex", flexDirection: "column", gap: 16, boxShadow: `0 10px 40px ${accent}33` }}>
           <div style={{ fontSize: 13, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, opacity: 0.9 }}>{isAr ? "إحصائيات الشهر" : "Monthly Insights"}</div>
           <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
              <span style={{ fontSize: 42, fontWeight: 900, lineHeight: 1 }}>{monthPct}%</span>
              <span style={{ fontSize: 14, fontWeight: 600, paddingBottom: 6 }}>{isAr ? "إنجاز" : "Completion"}</span>
           </div>
           <div style={{ height: 6, background: "rgba(255,255,255,0.2)", borderRadius: 10, overflow: "hidden" }}>
              <div style={{ width: `${monthPct}%`, height: "100%", background: "#fff", boxShadow: "0 0 15px #fff" }} />
           </div>
           <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              <div style={{ background: "rgba(255,255,255,0.1)", padding: "10px", borderRadius: 14 }}>
                 <div style={{ fontSize: 18, fontWeight: 800 }}>{stats.done}</div>
                 <div style={{ fontSize: 10, fontWeight: 600 }}>{isAr ? "مكتملة" : "Done"}</div>
              </div>
              <div style={{ background: "rgba(255,255,255,0.1)", padding: "10px", borderRadius: 14 }}>
                 <div style={{ fontSize: 18, fontWeight: 800 }}>{stats.total - stats.done}</div>
                 <div style={{ fontSize: 10, fontWeight: 600 }}>{isAr ? "متبقية" : "Left"}</div>
              </div>
           </div>
        </div>

        {/* Selected Day Details */}
        <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 24, padding: 20, flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
           <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ fontSize: 15, fontWeight: 800, color: cs.text }}>{new Date(selectedDate).toLocaleDateString(isAr? "ar":"en", {day:"numeric", month:"short"})}</div>
              <div style={{ fontSize: 11, fontWeight: 700, color: accent, background: accent + "18", padding: "4px 10px", borderRadius: 99 }}>{selectedTasks.length} {isAr ? "مهام" : "tasks"}</div>
           </div>
           
           <div style={{ display: "flex", flexDirection: "column", gap: 10, overflowY: "auto", maxHeight: 300 }}>
              {selectedTasks.length === 0 && (
                <div style={{ textAlign: "center", padding: "30px 10px", color: cs.muted, fontSize: 13 }}>{isAr ? "لا مهام لهذا اليوم" : "No tasks for this day"}</div>
              )}
              {selectedTasks.map(t => (
                <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 10, background: cs.surface, padding: "10px", borderRadius: 14, border: `1px solid ${cs.border}33` }}>
                   <div style={{ width: 8, height: 8, borderRadius: "50%", background: t.priority === "high" ? "#ef4444" : accent }} />
                   <div style={{ flex: 1, fontSize: 12, fontWeight: 600, color: t.done ? cs.muted : cs.text, textDecoration: t.done ? "line-through" : "none" }}>{t.title}</div>
                </div>
              ))}
           </div>

           {selectedHabitsCount > 0 && (
             <div style={{ marginTop: "auto", padding: "10px", background: "#10b98112", borderRadius: 14, border: "1px solid #10b98133", color: "#10b981", fontSize: 12, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <LucideIcon name="target" size={14} color="#10b981" /> 
                <span>{isAr ? `أتممت ${selectedHabitsCount} عادات!` : `Completed ${selectedHabitsCount} habits!`}</span>
             </div>
           )}
        </div>
      </div>

      {/* Main: Calendar Grid */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 20 }}>
         <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 24, padding: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, paddingLeft: 12 }}>
               <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: cs.text }}>{monthName}</h2>
               <div style={{ display: "flex", gap: 4 }}>
                  <button onClick={prevMonth} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <LucideIcon name="chevron-left" size={18} />
                  </button>
                  <button onClick={nextMonth} style={{ width: 34, height: 34, borderRadius: 10, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <LucideIcon name="chevron-right" size={18} />
                  </button>
               </div>
            </div>
            <button onClick={goToToday} style={{ padding: "8px 20px", borderRadius: 12, background: accent, color: "#fff", border: "none", fontWeight: 700, cursor: "pointer", fontSize: 13 }}>{isAr ? "اليوم" : "Today"}</button>
         </div>

         <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
            {weekDays.map(d => (
              <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 800, color: cs.muted, padding: "5px 0", letterSpacing: 1 }}>{d}</div>
            ))}
            {buildCalendar().map((cell, idx) => renderDay(cell.day, cell.current, cell.key))}
         </div>
      </div>

      <style>{`
        .calendar-view-container { animation: slideUpFade 0.4s ease-out; }
        @keyframes slideUpFade { from { opacity: 0; transform: translateY(15px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
}
