import React from "react";
import { LucideIcon } from "./icons/Icons";
import { DailyFocusOrbit } from "./DailyFocusOrbit";
import { AuroraCard } from "./common/AuroraCard";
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
  
  // One definition everywhere: "Open Tasks" = open tasks (the sidebar All
  // count), "Today" = open tasks due today (the header count). Course
  // sessions are counted in the Daily Focus ring below, never as tasks.
  const openTasksCount = (tasks || []).filter(x => !x.done).length;
  const todayTasksCount = (tasks || []).filter(x => !x.done && x.dueDate === todayDateKey).length;
  const totalCount = (tasks || []).length;
  const todayDoneCount = (tasks || []).filter(x => x.done && x.dueDate === todayDateKey).length;
  const todayTotalCount = todayTasksCount + todayDoneCount;
  const todayHabits = (habitDefs || []).filter(h => h && !h.archived && h.id !== "recovery");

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
        flex: 1, display: "flex", flexDirection: "column", gap: 10,
        overflowY: "auto", padding: "10px 8px 8px",
      }}>

        {/* Max-Scaled Top Stats Row */}
        <div style={{ display: "flex", gap: 10 }}>
          <AuroraCard a1={accent} isLight={!!cs?.isLight} pad="10px 12px" style={{ flex: "1 1 0", minWidth: 0 }}>
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, color: "var(--text-secondary)", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
              <LucideIcon name="list-todo" size={16} color={accent} />
              {isAr ? "المهام المفتوحة" : "Open Tasks"}
            </div>
            <div style={{ position: "relative", fontSize: 26, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontWeight: 900, color: "var(--text-primary)", lineHeight: 1 }}>{openTasksCount}{totalCount > 0 && <span style={{ fontSize: 16, color: "var(--text-secondary)", fontWeight: 700 }}> / {totalCount}</span>}</div>
          </AuroraCard>
          <AuroraCard a1="#b45309" isLight={!!cs?.isLight} pad="10px 12px" style={{ flex: "1 1 0", minWidth: 0 }}>
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, color: "var(--text-secondary)", fontSize: 13, fontWeight: 700, marginBottom: 4 }}>
              <LucideIcon name="calendar" size={16} color="#b45309" />
              {isAr ? "اليوم" : "Today"}
            </div>
            <div style={{ position: "relative", fontSize: 26, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", fontWeight: 900, color: "var(--text-primary)", lineHeight: 1 }}>{todayTasksCount}{todayTotalCount > 0 && <span style={{ fontSize: 16, color: "var(--text-secondary)", fontWeight: 700 }}> / {todayTotalCount}</span>}</div>
          </AuroraCard>
        </div>

        {/* Daily Focus Orbit - Width set to 100% implicitly by flex item */}
        <div style={{ width: "100%", flexShrink: 0 }}>
          <DailyFocusOrbit
            tasks={(tasks || []).filter(x => x.dueDate === todayDateKey)}
            courses={todayCourses}
            progress={progress || {}}
            accent={accent}
            isAr={isAr}
            isLight={!!cs?.isLight}
            t={t}
          />
        </div>

        {/* Daily Habits Orbit - Matching padding and width */}
        {(() => {
          const totalHabits = todayHabits.length;
          const doneHabits = todayHabits.filter(h => todayH && todayH[h.id]).length;
          const pct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : null;

          const size = 256;
          const center = size / 2;
          const strokeWidth = 20;
          const radius = 116;
          const habitsColor = cs?.isLight ? "#b45309" : "#f59e0b";
          const circumference = 2 * Math.PI * radius;

          return (
            <AuroraCard a1={habitsColor} isLight={!!cs?.isLight} pad="8px 6px 8px" innerStyle={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}
              style={{ width: "100%", flexShrink: 0 }}>
              
              <div style={{ position: "relative", width: "min(168px, 20vh)", maxWidth: "100%", margin: "0 auto", flexShrink: 0, aspectRatio: "1 / 1" }}>
                <svg viewBox={`0 0 ${size} ${size}`} width="100%" height="100%" style={{ display: "block", transform: "rotate(-90deg)" }}>
                  <circle cx={center} cy={center} r={radius} fill="none" stroke={cs?.isLight ? "rgba(180,83,9,0.14)" : "rgba(255,255,255,0.08)"} strokeWidth={strokeWidth} />
                  {pct !== null && (
                  <circle
                    className="orbit-ring"
                    cx={center} cy={center} r={radius}
                    fill="none" stroke={habitsColor} strokeWidth={strokeWidth} strokeLinecap="round"
                    style={{ "--orbit-size": circumference, "--orbit-offset": circumference - (pct / 100) * circumference, "--orbit-color": habitsColor }}
                  />
                  )}
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                  <div style={{ fontSize: "clamp(36px, 5vh, 46px)", fontWeight: 900, color: "var(--text-primary)", letterSpacing: "-0.04em" }} className="orbit-text-animate">{pct === null ? "—" : `${pct}%`}</div>
                </div>
              </div>
              <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-secondary)", textAlign: "center", lineHeight: 1.3 }}>
                {isAr ? "العادات اليومية" : "Daily Habits"}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 6, color: habitsColor, borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: 6, width: "100%", justifyContent: "center" }}>
                <LucideIcon name="target" size={14} />
                <span style={{ fontSize: 15, fontWeight: 800 }}>{totalHabits === 0 ? (isAr ? "لسه مفيش عادات" : "No habits yet") : `${doneHabits}/${totalHabits}`}</span>
              </div>
            </AuroraCard>
          );
        })()}
        {/* Today's habits + focus, in the height the smaller rings freed */}
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "2px 2px 4px" }}>
            <span style={{ fontSize: 12, fontWeight: 800, color: "var(--text-secondary)" }}>{isAr ? "عادات اليوم" : "Today's habits"}</span>
            {todayHabits.length > 0 && <span style={{ fontSize: 12, color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{todayHabits.filter(h => todayH && todayH[h.id]).length} / {todayHabits.length}</span>}
          </div>
          {todayHabits.length === 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 36, padding: "6px 10px", border: `1px dashed ${cs.border}`, borderRadius: 8, color: cs.muted, fontSize: 13, fontWeight: 600 }}>
              <LucideIcon name="target" size={15} color={cs.muted} />
              <span>{isAr ? "ضيف أول عادة من تبويب العادات" : "Add your first habit in Habits"}</span>
            </div>
          )}
          {todayHabits.slice(0, 6).map(h => {
            const done = !!(todayH && todayH[h.id]);
            return (
              <div key={h.id} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 36, padding: "6px 10px", border: `1px solid ${cs.border}`, borderRadius: 8, background: cs.card }}>
                <LucideIcon name={done ? "check-circle" : "circle"} size={15} color={done ? "#b45309" : cs.muted} />
                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, fontWeight: 600, color: cs.text }}>{isAr ? (h.nameAr || h.name || h.nameEn) : (h.nameEn || h.name || h.nameAr)}</span>
              </div>
            );
          })}
          <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 36, padding: "6px 10px", border: `1px solid ${cs.border}`, borderRadius: 8, background: cs.card }}>
            <LucideIcon name="timer" size={15} color={accent} />
            <span style={{ flex: 1, fontSize: 13, fontWeight: 600, color: cs.text }}>{isAr ? "تركيز اليوم" : "Focus today"}</span>
            <span style={{ fontSize: 12, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>
              {(pomodoroCore?.todayPomo || 0)} {isAr ? "جلسة" : "sessions"} · {Math.floor((pomodoroCore?.todayFocusSecs || 0) / 60)}m
            </span>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="quick-view-footer" style={{ padding: "8px 12px 12px" }}>
        <button
          onClick={handleStartFocus}
          style={{
            width: "100%",
            background: accent,
            border: "none", borderRadius: 10,
            padding: "10px", color: "#fff", fontWeight: 800, fontSize: 14, cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
            transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
            boxShadow: "none"
          }}
          onMouseEnter={e => { e.currentTarget.style.opacity = "0.9"; e.currentTarget.style.transform = "translateY(-1px)"; }}
          onMouseLeave={e => { e.currentTarget.style.opacity = "1"; e.currentTarget.style.transform = "none"; }}
        >
          <LucideIcon name="flame" size={18} color="#fff" />
          {isAr ? "ابدأ التركيز" : "Start Focus"}
        </button>
      </div>
    </div>
  );
}

