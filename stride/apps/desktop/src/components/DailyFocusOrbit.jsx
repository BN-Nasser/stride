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
    : 0;

  const size = 168;
  const center = size / 2;
  const strokeWidth = 13;
  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const innerRadius = radius - 22;
  const innerCircumference = 2 * Math.PI * innerRadius;

  return (
    <AuroraCard a1={accent} isLight={!!isLight} pad="12px 10px 10px" innerStyle={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>

      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={center} cy={center} r={radius} fill="none" stroke={isLight ? "rgba(30,27,75,0.10)" : "rgba(255,255,255,0.08)"} strokeWidth={strokeWidth} />
          <circle cx={center} cy={center} r={innerRadius} fill="none" stroke={isLight ? "rgba(180,83,9,0.14)" : "rgba(245,158,11,0.16)"} strokeWidth={8} />
          <circle 
            className="orbit-ring" cx={center} cy={center} r={innerRadius}
            fill="none" stroke={isLight ? "#b45309" : "#f59e0b"} strokeWidth={8} strokeLinecap="round"
            style={{ "--orbit-size": innerCircumference, "--orbit-offset": innerCircumference - (coursePctToday / 100) * innerCircumference, "--orbit-color": isLight ? "#b45309" : "#f59e0b" }}
          />
          <circle 
            className="orbit-ring" cx={center} cy={center} r={radius} 
            fill="none" stroke={accent} strokeWidth={strokeWidth} strokeLinecap="round"
            style={{ "--orbit-size": circumference, "--orbit-offset": circumference - (taskPct / 100) * circumference, "--orbit-color": accent }}
          />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          <div style={{ fontSize: 42, fontWeight: 900, color: "var(--text-primary)", letterSpacing: "-0.04em" }} className="orbit-text-animate">{overallPct}%</div>
        </div>
      </div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "var(--text-secondary)", textAlign: "center", lineHeight: 1.3 }}>
        {isAr ? "التركيز اليومي" : "Daily Focus"}
      </div>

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
    </AuroraCard>
  );
};

