import React from "react";
import { toDateKey } from "../utils/helpers";
import { LucideIcon } from "./icons/Icons";
import { calculateProgressDeep } from "../utils/subtasks";
import { AuroraCard } from "./common/AuroraCard";

export const DailyFocusOrbit = ({ tasks, courses, habits, progress, t, isAr, isLight, accent }) => {
  const totalTasks = (tasks || []).length;
  const doneTasks = (tasks || []).filter(t => t.done).length;
  
  const todayDateKey = toDateKey();
  let totalTodaySess = 0;
  let doneTodaySess = 0;
  let sessProgressSum = 0;

  (courses || []).forEach(c => {
    if (!c || c.locked) return;
    const currentProg = progress[c.id];
    const isSessDone = (idx) => Array.isArray(currentProg) ? currentProg.includes(idx) : (currentProg || 0) > idx;
    const sess = (c.sessions || []).filter(Boolean);
    const hasAnyDates = !!c.dueDate || sess.some(ss => ss && !!ss.dueDate);

    sess.forEach((s, sIdx) => {
      if (!s) return;
      const sessDue = s.dueDate === todayDateKey;
      const subDue = (s?.subtasks || s?.subs || []).some(sub => sub && sub.dueDate === todayDateKey);
      const courseDue = c.dueDate === todayDateKey;
      
      const isCourseForToday = sessDue || subDue || courseDue || !hasAnyDates;
      
      if (isCourseForToday) {
        totalTodaySess++;
        if (isSessDone(sIdx)) {
          doneTodaySess++;
          sessProgressSum += 100;
        } else {
          const res = calculateProgressDeep((s?.subtasks || s?.subs || []).filter(Boolean));
          sessProgressSum += res.pct;
        }
      }
    });
  });

  // Calculate done courses overall
  const totalCourses = (courses || []).length;
  const doneCourses = (courses || []).filter(c => {
    const p = progress[c.id] || 0;
    const sLen = (c.sessions || []).filter(Boolean).length;
    return sLen > 0 && p >= sLen;
  }).length;

  const taskPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const coursePctToday = totalTodaySess > 0 ? Math.round(sessProgressSum / totalTodaySess) : 0;
  
  // Overall percentage: Averaging Task completion and Session subtask completion
  const totalWeight = totalTasks + totalTodaySess;
  const overallPct = totalWeight > 0 
    ? Math.round(((doneTasks * 100) + sessProgressSum) / totalWeight) 
    : null;

  const size = 256;
  const center = size / 2;
  const strokeWidth = 20;
  const radius = 116;
  const circumference = 2 * Math.PI * radius;

  return (
    <AuroraCard a1={accent} isLight={!!isLight} pad="8px 6px 8px" innerStyle={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }} style={{ flexShrink: 0 }}>

      <div className="stride-ring-wrap" style={{ position: "relative", width: "min(168px, 20vh)", maxWidth: "100%", margin: "0 auto", flexShrink: 0, aspectRatio: "1 / 1" }}>
        <svg viewBox={`0 0 ${size} ${size}`} width="100%" height="100%" style={{ display: "block", transform: "rotate(-90deg)" }}>
          <circle cx={center} cy={center} r={radius} fill="none" stroke={isLight ? "rgba(30,27,75,0.10)" : "rgba(255,255,255,0.08)"} strokeWidth={strokeWidth} />
          {overallPct !== null && (
          <circle 
            className="orbit-ring" cx={center} cy={center} r={radius} 
            fill="none" stroke={accent} strokeWidth={strokeWidth} strokeLinecap="round"
            style={{ "--orbit-size": circumference, "--orbit-offset": circumference - (overallPct / 100) * circumference, "--orbit-color": accent }}
          />
          )}
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          <div style={{ fontSize: "clamp(36px, 5vh, 46px)", fontWeight: 900, color: "var(--text-primary)", letterSpacing: "-0.04em" }} className="orbit-text-animate">{overallPct === null ? "—" : `${overallPct}%`}</div>
        </div>
      </div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-secondary)", textAlign: "center", lineHeight: 1.3 }}>
        {isAr ? "التركيز اليومي" : "Daily Focus"}
      </div>

      {overallPct === null ? (
      <div style={{ display: "flex", width: "100%", justifyContent: "center", borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: 8, color: "var(--text-secondary)", fontSize: 13, fontWeight: 700 }}>
        {isAr ? "مفيش مهام أو جلسات النهاردة" : "No tasks or sessions today"}
      </div>
      ) : (
      <div style={{ display: "flex", gap: 12, width: "100%", justifyContent: "center", borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4, color: accent }} title={isAr ? "مهام اليوم" : "Tasks today"}>
          <LucideIcon name="check-circle" size={11} />
          <span style={{ fontSize: 12, fontWeight: 800 }}>{doneTasks}/{totalTasks}</span>
        </div>
        <div style={{ width: 1, height: 12, background: "rgba(255,255,255,0.06)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 4, color: isLight ? "#b45309" : "#f59e0b" }} title={isAr ? "كورسات مكتملة" : "Courses done"}>
          <LucideIcon name="library" size={11} />
          <span style={{ fontSize: 12, fontWeight: 800 }}>{doneCourses}/{totalCourses}</span>
        </div>
        <div style={{ width: 1, height: 12, background: "rgba(255,255,255,0.06)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 4, color: isLight ? "#b45309" : "#f59e0b" }} title={isAr ? "جلسات اليوم" : "Sessions today"}>
          <LucideIcon name="layers" size={11} />
          <span style={{ fontSize: 12, fontWeight: 800 }}>{doneTodaySess}/{totalTodaySess}</span>
        </div>
      </div>
      )}
    </AuroraCard>
  );
};

