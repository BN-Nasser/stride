import React from "react";
import { LucideIcon } from "./icons/Icons";
import { DailyFocusOrbit } from "./DailyFocusOrbit";
import { toDateKey } from "../utils/helpers";

export function QuickPanel({
  cs, accent, isMobile, lang, tasks,
  setSidebarSelection, t,
  habitDefs, todayH, pomodoroCore, folders, visibleCoursesForFolder, progress
}) {
  const isAr = lang === "ar";

  // Local calendar day (the UTC date is a different day for hours after local midnight). Re-evaluated on each render; the app re-renders at local midnight.
  const todayDateKey = toDateKey();
  // progress[cid] is a number[] of done session indexes (legacy: a count). A comparison against the array itself is NaN for 0 or 2+ entries.
  const isSessDone = (cid, idx) => { const p = (progress || {})[cid]; return Array.isArray(p) ? p.includes(idx) : (p || 0) > idx; };
  
  // Combine standalone tasks and current course sessions
  let openTasksCount = (tasks || []).filter(x => !x.done).length;
  let todayTasksCount = (tasks || []).filter(x => !x.done && x.dueDate === todayDateKey).length;

  (visibleCoursesForFolder || []).forEach(c => {
    if (!c || c.locked) return;
    const sessions = (c.sessions || []).filter(Boolean);
    
    // Total open sessions for "Open Tasks"
    const openSess = sessions.filter((_, idx) => !isSessDone(c.id, idx)).length;
    openTasksCount += openSess;

    // Sessions for today
    sessions.forEach((s, idx) => {
      if (!s) return;
      if (isSessDone(c.id, idx)) return;
      
      const sessDue = s.dueDate === todayDateKey;
      const subDue = (s?.subtasks || s?.subs || []).some(sub => sub && sub.dueDate === todayDateKey);
      const courseDue = c.dueDate === todayDateKey;
      
      const hasAnyDates = !!c.dueDate || sessions.some(ss => ss && !!ss.dueDate);
      
      // If the course or any session is explicitly for today, OR if the course has no dates and it's active
      const isCourseForToday = courseDue || sessDue || subDue || !hasAnyDates;
      
      if (isCourseForToday) todayTasksCount++;
    });
  });

  const todayHabits = habitDefs || [];

  const todayCourses = (visibleCoursesForFolder || []).filter(c => {
    if (!c || c.locked) return false;
    const sessions = (c.sessions || []).filter(Boolean);
    const hasAnyDates = !!c.dueDate || sessions.some(s => !!s.dueDate);
    if (!hasAnyDates) return true; // Default to today if no dates

    const courseMatches = c.dueDate === todayDateKey;
    const sessionMatches = sessions.some((s, idx) => !isSessDone(c.id, idx) && s.dueDate === todayDateKey);
    const subtaskMatches = sessions.some((s, idx) => !isSessDone(c.id, idx) && (s?.subtasks || s?.subs || []).some(sub => sub && sub.dueDate === todayDateKey));
    return courseMatches || sessionMatches || subtaskMatches;
  });

  const handleStartFocus = () => {
    if (pomodoroCore?.setViewMode) pomodoroCore.setViewMode("pomo");
    if (window.location.hash) window.location.hash = "#/pomodoro";
    else if (window.history.pushState) window.history.pushState({}, "", "/pomodoro");
  };

  return (
    <div className="quick-view-panel-wrapper" style={{ display: "flex", flexDirection: "column", height: "calc(100vh - var(--bottom-nav-height, 60px))", overflow: "hidden" }}>
      <div className="quick-view-panel" style={{
        flex: 1, display: "flex", flexDirection: "column", gap: 24,
        overflow: "hidden", padding: "24px 20px 10px",
      }}>

        {/* Max-Scaled Top Stats Row */}
        <div style={{ display: "flex", gap: 14 }}>
          <div style={{
            background: "var(--bg-card)", borderRadius: 18,
            padding: "32px 12px 32px 14px", flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", gap: 14,
            boxShadow: "0 4px 16px rgba(0,0,0,0.12)", border: "1px solid var(--border)", borderLeft: "6px solid #4F8EF7"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-secondary)", fontSize: 14, fontWeight: 700 }}>
              <LucideIcon name="list-todo" size={16} color="#4F8EF7" />
              {isAr ? "المهام المفتوحة" : "Open Tasks"}
            </div>
            <div style={{ fontSize: ({5:24,4:30,3:40})[Math.min(String(openTasksCount).length,5)] || (String(openTasksCount).length > 5 ? 20 : 52), whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontWeight: 900, color: "#4F8EF7", lineHeight: 1 }}>{openTasksCount}</div>
          </div>
          <div style={{
            background: "var(--bg-card)", borderRadius: 18,
            padding: "32px 12px 32px 14px", flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", gap: 14,
            boxShadow: "0 4px 16px rgba(0,0,0,0.12)", border: "1px solid var(--border)", borderLeft: "6px solid #7C6FF7"
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--text-secondary)", fontSize: 14, fontWeight: 700 }}>
              <LucideIcon name="calendar" size={16} color="#7C6FF7" />
              {isAr ? "اليوم" : "Today"}
            </div>
            <div style={{ fontSize: ({5:24,4:30,3:40})[Math.min(String(todayTasksCount).length,5)] || (String(todayTasksCount).length > 5 ? 20 : 52), whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontWeight: 900, color: "#7C6FF7", lineHeight: 1 }}>{todayTasksCount}</div>
          </div>
        </div>

        {/* Daily Focus Orbit - Width set to 100% implicitly by flex item */}
        <div style={{ width: "100%" }}>
          <DailyFocusOrbit
            tasks={(tasks || []).filter(x => x.dueDate === todayDateKey)}
            courses={todayCourses}
            progress={progress || {}}
            accent={accent}
            isAr={isAr}
            t={t}
          />
        </div>

        {/* Daily Habits Orbit - Matching padding and width */}
        {(() => {
          const totalHabits = todayHabits.length;
          const doneHabits = todayHabits.filter(h => todayH && todayH[h.id]).length;
          const pct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 0;

          const size = 180;
          const center = size / 2;
          const strokeWidth = 10;
          const radius = (size - strokeWidth * 4) / 2;
          const circumference = 2 * Math.PI * radius;

          return (
            <div className="glass-panel" style={{
              padding: "24px 20px", display: "flex", flexDirection: "column",
              alignItems: "center", gap: 14, position: "relative", overflow: "hidden",
              width: "100%" // Ensure it takes full width of container
            }}>
              <div style={{ position: "absolute", bottom: "-20%", left: "-15%", width: "45%", height: "45%", background: "#10b9810a", filter: "blur(50px)", borderRadius: "50%" }} />

              <div style={{ position: "relative", width: size, height: size }}>
                <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
                  <circle cx={center} cy={center} r={radius} fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth={strokeWidth} />
                  <circle
                    className="orbit-ring orbit-glow"
                    cx={center} cy={center} r={radius}
                    fill="none" stroke="#10b981" strokeWidth={strokeWidth} strokeLinecap="round"
                    style={{ "--orbit-size": circumference, "--orbit-offset": circumference - (pct / 100) * circumference, "--orbit-color": "#10b981" }}
                  />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                  <div style={{ fontSize: 40, fontWeight: 900, color: "var(--text-primary)", letterSpacing: "-0.04em" }} className="orbit-text-animate">{pct}%</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.12em", marginTop: -2 }}>
                    {isAr ? "العادات اليومية" : "Daily Habits"}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#10b981", borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: 12, width: "100%", justifyContent: "center" }}>
                <LucideIcon name="target" size={14} />
                <span style={{ fontSize: 15, fontWeight: 800 }}>{doneHabits}/{totalHabits}</span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Footer */}
      <div className="quick-view-footer" style={{ padding: "12px 24px 30px" }}>
        <button
          onClick={handleStartFocus}
          style={{
            width: "100%",
            background: "linear-gradient(135deg, #4F8EF7, #7C6FF7)",
            border: "none", borderRadius: 14,
            padding: "16px", color: "var(--text-primary)", fontWeight: 800, fontSize: 15, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
            transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
            boxShadow: "0 8px 20px rgba(79, 142, 247, 0.2)"
          }}
          onMouseEnter={e => { e.currentTarget.style.opacity = "0.9"; e.currentTarget.style.transform = "translateY(-1px)"; }}
          onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "none"; }}
        >
          <LucideIcon name="flame" size={18} color="var(--text-primary)" />
          {isAr ? "ابدأ التركيز" : "Start Focus"}
        </button>
      </div>
    </div>
  );
}

