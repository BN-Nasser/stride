import React, { useState, useMemo } from "react";
import { LucideIcon } from "../components/icons/Icons";
import { fmtClock, fmtDateTime } from "../utils/timeDisplay";
import { calculateProductivityScore, longestStreakFromDates, habitValueDone } from "@stride/shared";
import CountdownPanel from "../components/stats/CountdownPanel";
import { FocusRecordsPanel } from "../components/stats/FocusRecordsPanel";
import AchievementsPanel from "../components/stats/AchievementsPanel";
import { habitDoneDaysAll, focusYearGrid } from "../utils/statsInsights";

export function StatsView({
  cs, accent, isMobile, settings, t, icons,
  COURSES = [], progress = {}, getCourseIcon, donS = 0, totS = 0, recDays = 0, noteCount = 0,
  tasks = [], habits = {}, records = [], todayPomo = 0, todayFocusSecs = 0,
  totalPomo = 0, totalFocusSecs = 0, habitDefs = [], habHist = {}, pomodoroCore = null,
  tab: externalTab, setTab: externalSetTab
}) {
  const [internalTab, setInternalTab] = useState("overview");
  const tab = externalTab || internalTab;
  const setTab = externalSetTab || setInternalTab;

  const isAr = settings.lang === "ar";
  const bg = cs;
  const today = new Date();
  const todayKey = today.toISOString().slice(0, 10);

  const fmtF = (s) => {
    const safe = Math.max(0, Math.floor(Number(s) || 0));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    if (h > 0) return isAr ? `${h}س ${m}د` : `${h}h ${m}m`;
    return isAr ? `${m}د` : `${m}m`;
  };

  const dayKey = (d) => new Date(d).toISOString().slice(0, 10);

  const parseDateSafe = (x) => {
    if (!x) return null;
    const d = new Date(x);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  const daysBack = (n) => {
    const out = [];
    for (let i = n - 1; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      out.push(dayKey(d));
    }
    return out;
  };

  const completedTasks = useMemo(
    () => (tasks || []).filter((x) => x?.done),
    [tasks]
  );

  const completedTaskEvents = useMemo(
    () => completedTasks.map((x) => {
      const d = parseDateSafe(x.completedAt || x.completedOn || x.updatedAt || x.createdAt);
      return {
        id: x.id,
        title: x.title,
        date: d ? dayKey(d) : todayKey,
      };
    }),
    [completedTasks, todayKey]
  );

  const focusEvents = useMemo(
    () => (records || [])
      .map((r) => {
        const started = parseDateSafe(r?.startedAt);
        if (!started) return null;
        return {
          id: r.id,
          label: r.label || (isAr ? "جلسة تركيز" : "Focus Session"),
          date: dayKey(started),
          hour: started.getHours(),
          durationSec: Math.max(0, Number(r.durationSec) || 0),
          startedAt: started,
        };
      })
      .filter(Boolean),
    [records, isAr]
  );

  // id -> measured target (absent for plain habits); numbers count only when they meet it.
  const habitTargets = useMemo(() => {
    const out = {};
    (habitDefs || []).forEach((h) => { out[h.id] = h.target; });
    return out;
  }, [habitDefs]);

  const habitChecksByDay = useMemo(() => {
    const out = {};
    Object.entries(habHist || {}).forEach(([d, v]) => {
      const count = Object.entries(v || {}).filter(([id, x]) => habitValueDone(x, habitTargets[id])).length;
      out[d] = count;
    });
    return out;
  }, [habHist, habitTargets]);

  const last14 = useMemo(() => daysBack(14), [todayKey]);
  const last30 = useMemo(() => daysBack(30), [todayKey]);
  const last7 = useMemo(() => daysBack(7), [todayKey]);

  const taskByDay = useMemo(() => {
    const map = {};
    completedTaskEvents.forEach((e) => {
      map[e.date] = (map[e.date] || 0) + 1;
    });
    return map;
  }, [completedTaskEvents]);

  const focusByDaySec = useMemo(() => {
    const map = {};
    focusEvents.forEach((e) => {
      map[e.date] = (map[e.date] || 0) + e.durationSec;
    });
    return map;
  }, [focusEvents]);

  const focusByHour = useMemo(() => {
    const arr = Array.from({ length: 24 }, () => 0);
    focusEvents.forEach((e) => {
      arr[e.hour] += e.durationSec;
    });
    return arr;
  }, [focusEvents]);

  const totalHabitChecks = useMemo(
    () => Object.values(habitChecksByDay).reduce((a, b) => a + b, 0),
    [habitChecksByDay]
  );

  const todayTaskDone = taskByDay[todayKey] || 0;
  const yesterdayKey = (() => {
    const d = new Date(today);
    d.setDate(d.getDate() - 1);
    return dayKey(d);
  })();
  const yesterdayTaskDone = taskByDay[yesterdayKey] || 0;
  const taskDelta = todayTaskDone - yesterdayTaskDone;

  const todayFocusReal = Math.max(Number(todayFocusSecs) || 0, focusByDaySec[todayKey] || 0);
  const yesterdayFocus = focusByDaySec[yesterdayKey] || 0;
  const focusDelta = todayFocusReal - yesterdayFocus;

  const weekFocusSec = last7.reduce((a, d) => a + (focusByDaySec[d] || 0), 0);
  const weekTaskDone = last7.reduce((a, d) => a + (taskByDay[d] || 0), 0);
  const weekHabitChecks = last7.reduce((a, d) => a + (habitChecksByDay[d] || 0), 0);

  const activityDays = useMemo(() => {
    const set = new Set();
    Object.keys(taskByDay).forEach((d) => { if (taskByDay[d] > 0) set.add(d); });
    Object.keys(focusByDaySec).forEach((d) => { if (focusByDaySec[d] > 0) set.add(d); });
    Object.keys(habitChecksByDay).forEach((d) => { if (habitChecksByDay[d] > 0) set.add(d); });
    return set;
  }, [taskByDay, focusByDaySec, habitChecksByDay]);

  const streak = useMemo(() => {
    let s = 0;
    for (let i = 0; i < 365; i += 1) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const k = dayKey(d);
      if (activityDays.has(k)) s += 1;
      else break;
    }
    return s;
  }, [activityDays, todayKey]);

  const totalCompleted = completedTasks.length;
  const listCount = settings.lists ? settings.lists.length : 0;
  const habitCount = (habitDefs || []).length;

  const xp =
    totalCompleted * 12 +
    (totalPomo || 0) * 20 +
    Math.floor((totalFocusSecs || 0) / 300) +
    totalHabitChecks * 6 +
    (recDays || 0) * 8;

  const level = Math.max(1, Math.floor(xp / 500) + 1);
  const xpInLevel = xp % 500;
  const xpPct = Math.min(100, Math.round((xpInLevel / 500) * 100));

  const consistency = Math.min(
    100,
    Math.round(((last30.filter((d) => activityDays.has(d)).length || 0) / 30) * 100)
  );

  const focus14 = last14.map((d) => Math.round((focusByDaySec[d] || 0) / 60));
  const tasks14 = last14.map((d) => taskByDay[d] || 0);
  const habits14 = last14.map((d) => habitChecksByDay[d] || 0);

  const maxHour = Math.max(...focusByHour, 1);
  const bestHour = focusByHour.indexOf(maxHour);
  const bestHourLabel = fmtClock(bestHour * 60, settings);

  const achievementScore = Math.min(
    999,
    Math.round((consistency * 2) + (streak * 6) + (weekTaskDone * 3) + Math.floor(weekFocusSec / 600))
  );

  const metricCard = {
    background: "linear-gradient(145deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015))",
    borderRadius: 22,
    border: `1px solid ${bg.border}33`,
    padding: 20,
    boxShadow: "0 10px 28px rgba(0,0,0,0.18)",
  };

  const SparkBars = ({ values, color }) => {
    const max = Math.max(...values, 1);
    return (
      <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 94 }}>
        {values.map((v, i) => (
          <div
            key={`s_${i}`}
            style={{
              flex: 1,
              height: `${Math.max(8, Math.round((v / max) * 100))}%`,
              borderRadius: 2,
              background: `linear-gradient(180deg, ${color}, ${color}77)`,
            }}
          />
        ))}
      </div>
    );
  };

  const StatMetric = ({ val, label, sub, color = "#fff" }) => (
    <div style={{ flex: 1, textAlign: "center", padding: "14px 0" }}>
      <div style={{ fontSize: 30, fontWeight: 900, color, marginBottom: 4 }}>{val}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: bg.muted, marginBottom: 6 }}>{label}</div>
      {sub && <div style={{ fontSize: 10, color: bg.muted }}>{sub}</div>}
    </div>
  );

  // Stage 7b Batch 1 (Y01): shared productivity score + best habit streak.
  const productivityScore = useMemo(
    () => calculateProductivityScore({ tasks, habitHistory: habHist, habitIds: (habitDefs || []).map((h) => h.id), habitTargets }),
    [tasks, habHist, habitDefs, habitTargets]
  );
  const bestHabitStreak = useMemo(() => longestStreakFromDates(habitDoneDaysAll(habHist, habitTargets)), [habHist, habitTargets]);
  // Stage 7b Batch 1 (Y02): Saturday-first year grid for the focus tab.
  const focusYear = useMemo(() => focusYearGrid(focusByDaySec, todayKey), [focusByDaySec, todayKey]);
  const focusYearMax = useMemo(() => Math.max(1, ...focusYear.flat().map((c) => c.secs)), [focusYear]);

  return (
    <div className="stats-scroll-smooth stats-animate-entrance" style={{
      padding: isMobile ? "16px" : "100px 24px 24px", boxSizing: "border-box", height: "100%", overflowY: "auto"
    }}>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 32 }}>
        <div style={{ fontSize: 32, fontWeight: 900, letterSpacing: "-0.03em" }}>{isAr ? "الإحصائيات" : "Statistics"}</div>
        <div style={{ display: "flex", background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 4 }}>
          {["overview", "task", "focus", "dates"].map((x) => (
            <button
              key={x}
              onClick={() => setTab(x)}
              style={{
                padding: "8px 20px", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700,
                background: tab === x ? "rgba(255,255,255,0.08)" : "transparent",
                color: tab === x ? accent : bg.muted,
                cursor: "pointer"
              }}
            >
              {isAr ? (x === "overview" ? "نظرة عامة" : x === "task" ? "المهام" : x === "focus" ? "التركيز" : "التواريخ") : (x === "dates" ? "Dates" : x.charAt(0).toUpperCase() + x.slice(1))}
            </button>
          ))}
        </div>
      </div>

      <div style={{ width: "100%" }}>
        {tab === "overview" && (
          <>
            <AchievementsPanel cs={bg} accent={accent} isMobile={isMobile} isAr={isAr} tasks={tasks} noteCount={noteCount} totalFocusSecs={totalFocusSecs} habHist={habHist} habitDefs={habitDefs} />
            <div style={{ ...metricCard, marginBottom: 24, display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.1fr 1fr", gap: 18 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div style={{ fontSize: 12, color: bg.muted, fontWeight: 700 }}>{isAr ? "مستوى الحساب" : "Account Level"}</div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                  <div style={{ fontSize: 40, fontWeight: 900, lineHeight: 1 }}>Lv.{level}</div>
                  <div style={{ color: bg.muted, fontSize: 12 }}>{isAr ? "نقاط الخبرة" : "Experience"}: {xp}</div>
                </div>
                <div style={{ height: 10, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                  <div style={{ width: `${xpPct}%`, height: "100%", borderRadius: 999, background: `linear-gradient(90deg, ${accent}, #22d3ee)` }} />
                </div>
                <div style={{ fontSize: 11, color: bg.muted }}>
                  {isAr ? `${500 - xpInLevel} نقطة للمستوى التالي` : `${500 - xpInLevel} XP to next level`}
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 10 }}>
                <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 14, padding: 12 }}>
                  <div style={{ fontSize: 11, color: bg.muted }}>{isAr ? "الاستمرارية" : "Consistency"}</div>
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{consistency}%</div>
                </div>
                <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 14, padding: 12 }}>
                  <div style={{ fontSize: 11, color: bg.muted }}>{isAr ? "سلسلة الأيام" : "Streak"}</div>
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{streak}</div>
                </div>
                <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 14, padding: 12 }}>
                  <div style={{ fontSize: 11, color: bg.muted }}>{isAr ? "تقييم الأداء" : "Performance Score"}</div>
                  <div style={{ fontSize: 24, fontWeight: 800, color: "#f59e0b" }}>{achievementScore}</div>
                </div>
                <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 14, padding: 12 }}>
                  <div style={{ fontSize: 11, color: bg.muted }}>{isAr ? "أفضل ساعة تركيز" : "Top Focus Hour"}</div>
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{bestHourLabel}</div>
                </div>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.5fr 1fr", gap: 24, marginBottom: 24 }}>
              <div style={{ ...metricCard, padding: 28 }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 18, opacity: 0.6 }}>{isAr ? "مؤشرات فعلية" : "Real Performance"}</div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "1fr 1fr 1fr", gap: 20 }}>
                  <StatMetric val={todayTaskDone} label={isAr ? "منجز اليوم" : "Today Done"} sub={taskDelta >= 0 ? `+${taskDelta}` : `${taskDelta}`} color={taskDelta < 0 ? "#fb7185" : "#34d399"} />
                  <StatMetric val={todayPomo} label={isAr ? "بومودورو اليوم" : "Today Pomo"} sub={isAr ? "من جلساتك" : "From your sessions"} />
                  <StatMetric val={fmtF(todayFocusReal)} label={isAr ? "تركيز اليوم" : "Today Focus"} sub={focusDelta >= 0 ? `+${fmtF(focusDelta)}` : `-${fmtF(Math.abs(focusDelta))}`} color={focusDelta < 0 ? "#fb7185" : "#22d3ee"} />
                  <StatMetric val={totalCompleted} label={isAr ? "إجمالي الإكمال" : "Total Completed"} />
                  <StatMetric val={totalPomo} label={isAr ? "إجمالي بومو" : "Total Pomos"} />
                  <StatMetric val={fmtF(totalFocusSecs)} label={isAr ? "إجمالي التركيز" : "Total Focus Duration"} />
                  <StatMetric val={productivityScore} label={isAr ? "درجة الإنتاجية" : "Productivity Score"} sub={isAr ? "من مهامك وعاداتك" : "From tasks and habits"} color={accent} />
                  <StatMetric val={bestHabitStreak} label={isAr ? "أطول سلسلة عادات" : "Best Habit Streak"} sub={isAr ? "يوم متواصل" : "days in a row"} color="#f59e0b" />
                </div>
              </div>

              <div style={{ ...metricCard, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, opacity: 0.6 }}>{isAr ? "اتجاه 14 يوم" : "14-Day Trend"}</div>
                  <div style={{ fontSize: 11, color: bg.muted }}>{isAr ? "تركيز بالدقائق" : "Focus in minutes"}</div>
                </div>
                <SparkBars values={focus14} color="#3b82f6" />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(4, 1fr)", gap: 24, marginBottom: 24 }}>
              {[
                { title: isAr ? "مهام 14 يوم" : "Tasks 14 Days", vals: tasks14, color: "#22c55e" },
                { title: isAr ? "تركيز 14 يوم" : "Focus 14 Days", vals: focus14, color: accent },
                { title: isAr ? "عادات 14 يوم" : "Habits 14 Days", vals: habits14, color: "#14b8a6" },
                { title: isAr ? "ملخص الحساب" : "Account Summary", vals: [tasks.length, totalCompleted, listCount, habitCount], color: "#f59e0b" },
              ].map((c) => (
                <div key={c.title} style={{ ...metricCard, padding: 18, height: 170, display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.5 }}>{c.title}</div>
                    <div style={{ fontSize: 9, padding: "3px 8px", borderRadius: 6, background: "rgba(255,255,255,0.05)", fontWeight: 700 }}>{isAr ? "حقيقي" : "Real"}</div>
                  </div>
                  <SparkBars values={c.vals} color={c.color} />
                </div>
              ))}
            </div>

            <div style={{ ...metricCard, padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12, opacity: 0.6 }}>{isAr ? "نشاط الشهر" : "Monthly Activity"}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(30, 1fr)", gap: 3 }}>
                {last30.map((d) => {
                  const v = (taskByDay[d] || 0) + Math.round((focusByDaySec[d] || 0) / 1800) + (habitChecksByDay[d] || 0);
                  const alpha = Math.min(0.95, 0.08 + v * 0.08);
                  return <div key={d} title={d} style={{ height: 14, borderRadius: 3, background: `rgba(124, 92, 246, ${alpha})` }} />;
                })}
              </div>
            </div>
          </>
        )}

        {tab === "task" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
            {(() => {
              const doneTasks = completedTasks.map((x) => {
                const d = parseDateSafe(x.completedAt || x.completedOn || x.updatedAt || x.createdAt) || new Date();
                return {
                  id: x.id,
                  title: x.title,
                  sub: x.listLabel || (isAr ? "مهمة" : "Task"),
                  date: dayKey(d),
                  time: fmtDateTime(d, settings),
                  type: "task",
                };
              });

              const focusRecords = focusEvents.map((r) => {
                const parts = String(r.label || "").split(" › ");
                const title = parts.pop();
                const sub = parts.filter(p => !["Home", "الرئيسية", "Courses", "الكورسات"].includes(p)).join(" › ");
                return {
                  id: r.id,
                  title: title || r.label,
                  sub: sub || (isAr ? "جلسة تركيز" : "Focus Session"),
                  date: r.date,
                  time: fmtDateTime(r.startedAt, settings),
                  duration: fmtF(r.durationSec),
                  type: "focus"
                };
              });

              const combined = [...doneTasks, ...focusRecords].sort((a, b) => b.date.localeCompare(a.date));
              const groups = combined.reduce((acc, x) => {
                const d = x.date; if (!acc[d]) acc[d] = []; acc[d].push(x); return acc;
              }, {});

              if (combined.length === 0) return (
                <div style={{ padding: 100, textAlign: "center", opacity: 0.2 }}>
                  <LucideIcon name="clipboard-check" size={80} strokeWidth={1} />
                  <div style={{ fontSize: 16, marginTop: 24, fontWeight: 700 }}>{isAr ? "لا توجد مهام مكتملة بعد" : "No completed tasks yet"}</div>
                </div>
              );

              return Object.entries(groups).sort((a,b) => b[0].localeCompare(a[0])).map(([date, items]) => {
                const isToday = date === new Date().toISOString().slice(0, 10);
                const displayDate = isToday ? (isAr ? "اليوم" : "Today") : new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
                
                return (
                  <div key={date} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 8 }}>
                       <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: "-0.01em" }}>{displayDate}</div>
                       <div style={{ height: 1, flex: 1, background: `linear-gradient(to right, ${bg.border}44, transparent)` }} />
                       <div style={{ fontSize: 12, fontWeight: 800, color: bg.muted, padding: "4px 12px", background: "rgba(255,255,255,0.03)", borderRadius: 8 }}>{items.length} {isAr ? "إنجاز" : "items"}</div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
                      {items.map(it => (
                        <div key={it.id} style={{ 
                          background: "rgba(255,255,255,0.03)", border: `1px solid ${bg.border}11`,
                          borderRadius: 20, padding: 18, display: "flex", alignItems: "center", gap: 16,
                          transition: "all 0.2s", cursor: "default"
                        }} className="stats-history-card">
                          <div style={{ 
                            width: 44, height: 44, borderRadius: 14, 
                            background: it.type === "task" ? "#10b98115" : accent + "15", 
                            display: "flex", alignItems: "center", justifyContent: "center",
                            color: it.type === "task" ? "#10b981" : accent, border: `1px solid ${it.type === "task" ? "#10b98122" : accent + "22"}` 
                          }}>
                            <LucideIcon name={it.type === "task" ? "check-circle" : "book-open"} size={20} strokeWidth={2.5} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.title}</div>
                            <div style={{ fontSize: 11, fontWeight: 700, color: bg.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: 0.6 }}>{it.sub}</div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 12, fontWeight: 900, color: accent }}>{it.time}</div>
                            {it.duration && <div style={{ fontSize: 10, color: bg.muted, opacity: 0.5 }}>{it.duration}</div>}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              });
            })()}
          </div>
        )}

        {tab === "focus" && (
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "3fr 1.2fr", gap: 24 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 24 }}>
                <div style={{ ...metricCard, padding: 24 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, opacity: 0.5 }}>{isAr ? "اتجاه التركيز" : "Focus Trend"}</div>
                    <div style={{ fontSize: 9, padding: "3px 8px", borderRadius: 6, background: "rgba(255,255,255,0.05)" }}>{isAr ? "أسبوع" : "Week"}</div>
                  </div>
                  <SparkBars values={last7.map((d) => Math.round((focusByDaySec[d] || 0) / 60))} color="#8b5cf6" />
                </div>

                <div style={{ ...metricCard, padding: 24 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 20, opacity: 0.5 }}>{isAr ? "أكثر أوقات التركيز" : "Most Focused Time"}</div>
                  <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 120 }}>
                     {focusByHour.map((v, i) => (
                       <div key={i} title={`${String(i).padStart(2, "0")}:00`} style={{ flex: 1, height: `${Math.max(5, Math.round((v / maxHour) * 100))}%`, background: accent + "66", borderRadius: 1 }} />
                     ))}
                  </div>
                </div>
              </div>

              <div style={{ ...metricCard, padding: 24 }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 20, opacity: 0.5 }}>{isAr ? "شبكة التركيز السنوية" : "Year Grids"}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(52, 1fr)", gap: 2, height: 80 }}>
                  {(() => {
                    const cells = [];
                    for (let i = 363; i >= 0; i -= 1) {
                      const d = new Date(today);
                      d.setDate(d.getDate() - i);
                      const k = dayKey(d);
                      const v = (focusByDaySec[k] || 0) + ((habitChecksByDay[k] || 0) * 300) + ((taskByDay[k] || 0) * 300);
                      const alpha = Math.min(0.92, 0.05 + v / 9000);
                      cells.push(<div key={k} style={{ borderRadius: 1, background: `rgba(124, 92, 246, ${alpha})` }} />);
                    }
                    return cells;
                  })()}
                </div>
              </div>
            </div>

            <div style={{ ...metricCard, padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 24, opacity: 0.5 }}>{isAr ? "سجل التركيز" : "Focus Record"}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {focusEvents.length > 0 ? focusEvents
                  .slice()
                  .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
                  .slice(0, 10)
                  .map((r) => (
                  <div key={r.id} style={{ display: "flex", gap: 12, paddingBottom: 16, borderBottom: `1px solid ${bg.border}08` }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                        <div style={{ fontSize: 10, color: bg.muted, fontWeight: 700 }}>{fmtDateTime(r.startedAt, settings)}</div>
                        <div style={{ fontSize: 10, color: bg.muted }}>{fmtF(r.durationSec)}</div>
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 800 }}>{r.label}</div>
                    </div>
                  </div>
                )) : (
                  <div style={{ padding: 40, textAlign: "center", opacity: 0.1 }}>
                    <LucideIcon name="scroll" size={48} />
                  </div>
                )}
              </div>
            </div>

            {/* Stage 7b Batch 1 (Y02): 26-week focus grid, weeks start Saturday. */}
            <div style={{ ...metricCard, padding: 24 }}>
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 16, opacity: 0.5, color: bg.text }}>{isAr ? "تركيز العام" : "Focus Year"}</div>
              <div style={{ display: "flex", gap: 3, overflowX: "auto", paddingBottom: 4 }}>
                {focusYear.map((week, wi) => (
                  <div key={`wy_${wi}`} style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                    {week.map((cell) => (
                      <div
                        key={cell.day}
                        title={`${cell.day} · ${fmtF(cell.secs)}`}
                        style={{
                          width: 12, height: 12, borderRadius: 3, flexShrink: 0,
                          background: cell.secs > 0 ? accent : `${bg.border}2e`,
                          opacity: cell.secs > 0 ? Math.max(0.25, Math.min(1, cell.secs / focusYearMax)) : 1,
                          outline: cell.day === todayKey ? `1px solid ${accent}` : "none",
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: bg.muted, marginTop: 8 }}>
                <span>{focusYear[0]?.[0]?.day}</span>
                <span>{isAr ? "الأسبوع يبدأ السبت" : "Weeks start Saturday"}</span>
                <span>{todayKey}</span>
              </div>
            </div>
              {pomodoroCore && typeof pomodoroCore.setRecords === "function" && (
                <div style={{ gridColumn: "1 / -1" }}>
                <FocusRecordsPanel
                  records={records} setRecords={pomodoroCore.setRecords}
                  totalFocusSecs={totalFocusSecs} setTotalFocusSecs={pomodoroCore.setTotalFocusSecs}
                  dailyFocusLog={pomodoroCore.dailyFocusLog} setDailyFocusLog={pomodoroCore.setDailyFocusLog}
                  cs={cs} accent={accent} isAr={isAr} settings={settings}
                />
                </div>
              )}
          </div>
        )}

        {/* Stage 7b Batch 1 (V07): countdowns and important dates. */}
        {tab === "dates" && (
          <CountdownPanel lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} />
        )}
      </div>

      <style>{`
        .stats-animate-entrance { animation: stats-fade-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
        @keyframes stats-fade-in { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        .stats-scroll-smooth::-webkit-scrollbar { width: 6px; }
        .stats-scroll-smooth::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.05); borderRadius: 10px; }
        .stats-history-card { transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important; }
        .stats-history-card:hover { transform: translateY(-2px); background: rgba(255,255,255,0.06) !important; border-color: ${accent}33 !important; }
      `}</style>
    </div>
  );
}
