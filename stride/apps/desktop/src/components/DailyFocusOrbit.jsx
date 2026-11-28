import { toDateKey } from "../utils/helpers";
import { LucideIcon } from "./icons/Icons";
import { calculateProgressDeep } from "../utils/subtasks";

export const DailyFocusOrbit = ({ tasks, courses, habits, progress, t, isAr, accent }) => {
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

  const size = 200;
  const center = size / 2;
  const strokeWidth = 10;
  const radius = (size - strokeWidth * 4) / 2;
  const circumference = 2 * Math.PI * radius;
  const innerRadius = radius - 18;
  const innerCircumference = 2 * Math.PI * innerRadius;

  return (
    <div className="glass-panel" style={{ 
      padding: "16px", display: "flex", flexDirection: "column", 
      alignItems: "center", gap: 10, margin: 0, position: "relative", overflow: "hidden"
    }}>
      <div style={{ position: "absolute", top: "-30%", right: "-20%", width: "50%", height: "50%", background: accent + "0a", filter: "blur(50px)", borderRadius: "50%" }} />

      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={center} cy={center} r={radius} fill="none" stroke="var(--orbit-track, rgba(255,255,255,0.05))" strokeWidth={strokeWidth} />
          <circle cx={center} cy={center} r={innerRadius} fill="none" stroke="var(--orbit-track, rgba(255,255,255,0.03))" strokeWidth={strokeWidth - 4} />
          <circle 
            className="orbit-ring orbit-glow" cx={center} cy={center} r={innerRadius} 
            fill="none" stroke="#7C6FF7" strokeWidth={strokeWidth - 4} strokeLinecap="round"
            style={{ "--orbit-size": innerCircumference, "--orbit-offset": innerCircumference - (coursePctToday / 100) * innerCircumference, "--orbit-color": "#7C6FF7" }}
          />
          <circle 
            className="orbit-ring orbit-glow" cx={center} cy={center} r={radius} 
            fill="none" stroke={accent} strokeWidth={strokeWidth} strokeLinecap="round"
            style={{ "--orbit-size": circumference, "--orbit-offset": circumference - (taskPct / 100) * circumference, "--orbit-color": accent }}
          />
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
          <div style={{ fontSize: 38, fontWeight: 900, color: "var(--text-primary)", letterSpacing: "-0.04em" }} className="orbit-text-animate">{overallPct}%</div>
          <div style={{ fontSize: 9, fontWeight: 800, color: "var(--text-secondary)", textTransform: "uppercase", letterSpacing: "0.12em", marginTop: -2 }}>
            {isAr ? "التركيز اليومي" : "Daily Focus"}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", gap: 12, width: "100%", justifyContent: "center", borderTop: "1px solid rgba(255,255,255,0.04)", paddingTop: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4, color: accent }} title="Tasks Today">
          <LucideIcon name="check-circle" size={11} />
          <span style={{ fontSize: 12, fontWeight: 800 }}>{doneTasks}/{totalTasks}</span>
        </div>
        <div style={{ width: 1, height: 12, background: "rgba(255,255,255,0.06)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#8b5cf6" }} title="Total Completed Courses">
          <LucideIcon name="library" size={11} />
          <span style={{ fontSize: 12, fontWeight: 800 }}>{doneCourses}/{totalCourses}</span>
        </div>
        <div style={{ width: 1, height: 12, background: "rgba(255,255,255,0.06)" }} />
        <div style={{ display: "flex", alignItems: "center", gap: 4, color: "#7C6FF7" }} title="Today's Sessions Progress">
          <LucideIcon name="layers" size={11} />
          <span style={{ fontSize: 12, fontWeight: 800 }}>{doneTodaySess}/{totalTodaySess}</span>
        </div>
      </div>
    </div>
  );
};

