import React, { useState, useMemo } from "react";
import { LucideIcon } from "../../components/common/LucideIcon";
import { fmtDateTime } from "../../utils/timeDisplay";

export const FOCUS_WEEKDAY_LABELS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const FOCUS_WEEKDAY_LABELS_AR = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

export function FocusStatistics({ 
  onClose, accent, bg, isRTL, isMobile, settings, 
  records = [], todayPomo = 0, todayFocusSecs = 0, 
  totalPomo = 0, totalFocusSecs = 0, tasks = [], 
  habitDefs = [], habits = {}, t 
}) {
  const [tab, setTab] = useState("overview"); // overview, task, focus
  const [period, setPeriod] = useState("day"); // day, week, month
  const isAr = isRTL;

  // --- Helpers ---
  const fmtF = (s) => { 
    const safe = Math.max(0, Math.floor(Number(s) || 0)); 
    const h = Math.floor(safe / 3600), m = Math.floor((safe % 3600) / 60); 
    if (h > 0) return isAr ? `${h}س ${m}د` : `${h}h ${m}m`;
    return isAr ? `${m}د` : `${m}m`;
  };

  // --- Derived Data ---
  const completedCount = tasks.filter(t => t.completed).length;
  const listCount = 0; // Placeholder or calculate from ctx
  const activeDays = 1866; // Placeholder or calculate
  const productivityPct = 74; // Placeholder
  const achievementScore = 8210;

  const chartData = useMemo(() => {
    return [0, 400, 1200, 3200, 5200, 6800, achievementScore]; // Sample growth
  }, []);

  // --- Components ---
  const SummaryBar = () => (
    <div style={{ 
      display: "flex", justifyContent: "space-between", alignItems: "center", 
      padding: "12px 20px", background: "rgba(255,255,255,0.02)", 
      border: `1px solid ${bg.border}11`, borderRadius: 12, marginBottom: 24 
    }}>
      <div style={{ display: "flex", gap: 24, fontSize: 13, fontWeight: 700 }}>
        <div style={{ display: "flex", gap: 8 }}><span style={{ color: bg.muted }}>0</span> {isAr ? "مهام" : "Tasks"}</div>
        <div style={{ display: "flex", gap: 8 }}><span>{completedCount}</span> <span style={{ color: bg.muted }}>{isAr ? "مكتملة" : "Completed"}</span></div>
        <div style={{ display: "flex", gap: 8 }}><span style={{ color: bg.muted }}>0</span> {isAr ? "قوائم" : "Lists"}</div>
        <div style={{ display: "flex", gap: 8 }}><span>{activeDays}</span> <span style={{ color: bg.muted }}>{isAr ? "أيام" : "Days"}</span></div>
      </div>
      <div style={{ fontSize: 12, fontWeight: 600, color: bg.muted }}>
        {isAr ? `أنت أكثر إنتاجية من ${productivityPct}%` : `You are more productive than ${productivityPct}%`}
      </div>
    </div>
  );

  const StatMetric = ({ val, label, sub, color = "#fff", up }) => (
    <div style={{ flex: 1, textAlign: "center", padding: "16px 0" }}>
      <div style={{ fontSize: 32, fontWeight: 900, color, marginBottom: 4 }}>{val}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: bg.muted, marginBottom: 8 }}>{label}</div>
      {sub && (
        <div style={{ fontSize: 10, color: bg.muted, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
          {sub} {up && <LucideIcon name="arrow-up" size={10} color="#10b981" />}
        </div>
      )}
    </div>
  );

  const AreaChart = ({ data, color = accent, height = 140 }) => {
    const max = Math.max(...data, 1);
    const pts = data.map((v, i) => `${(i / (data.length - 1)) * 100},${100 - (v / max) * 100}`).join(" ");
    return (
      <div style={{ width: "100%", height, marginTop: "auto" }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" style={{ width: "100%", height: "100%", overflow: "visible" }}>
          <defs>
            <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity="0.4" />
              <stop offset="100%" stopColor={color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`M 0,100 L ${pts} L 100,100 Z`} fill="url(#grad)" />
          <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
    );
  };

  return (
    <div className="stats-scroll-smooth stats-animate-entrance" style={{ 
      position: "fixed", inset: 0, background: bg.bg || "#0a0a0f", zIndex: 400, 
      overflowY: "auto", padding: isMobile ? "16px" : "100px 40px 40px", boxSizing: "border-box" 
    }}>
      
      {/* Top Nav Overlay */}
      <div style={{ 
        position: "fixed", top: 0, left: 0, right: 0, height: 70, 
        background: "rgba(10,10,15,0.8)", backdropFilter: "blur(20px)", 
        display: "flex", alignItems: "center", justifyContent: "space-between", 
        padding: "0 48px", zIndex: 410, borderBottom: `1px solid ${bg.border}08` 
      }}>
        <div style={{ fontSize: 24, fontWeight: 900 }}>{isAr ? "الإحصائيات" : "Statistics"}</div>
        
        <div style={{ display: "flex", background: "rgba(255,255,255,0.03)", borderRadius: 12, padding: 4 }}>
          {["overview", "task", "focus"].map(t => (
            <button 
              key={t} onClick={() => setTab(t)}
              style={{
                padding: "8px 20px", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700,
                background: tab === t ? "rgba(255,255,255,0.08)" : "transparent",
                color: tab === t ? accent : bg.muted, cursor: "pointer"
              }}
            >
              {isAr ? (t === "overview" ? "نظرة عامة" : t === "task" ? "المهام" : "التركيز") : (t.charAt(0).toUpperCase() + t.slice(1))}
            </button>
          ))}
        </div>

        <button onClick={onClose} style={{ 
          background: accent, color: "#fff", border: "none", borderRadius: 8, 
          padding: "8px 24px", fontWeight: 800, cursor: "pointer" 
        }}>{isAr ? "تم" : "Done"}</button>
      </div>

      <div style={{ width: "100%" }}>
        {tab === "overview" && (
          <>
            <SummaryBar />
            
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.5fr 1fr", gap: 24, marginBottom: 24 }}>
              {/* Overview Metric Card */}
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 24, padding: 32, border: `1px solid ${bg.border}11` }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 24, opacity: 0.5 }}>{isAr ? "نظرة عامة" : "Overview"}</div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "1fr 1fr 1fr", gap: 20 }}>
                  <StatMetric val="0" label={isAr ? "إكمال اليوم" : "Today's Completion"} sub={isAr ? "0 من الأمس" : "0 from yesterday"} up />
                  <StatMetric val={todayPomo} label={isAr ? "بومو اليوم" : "Today's Pomo"} sub={isAr ? "0 من الأمس" : "0 from yesterday"} up />
                  <StatMetric val="0h0m" label={isAr ? "تركيز اليوم" : "Today's Focus"} sub={isAr ? "0 من الأمس" : "0 from yesterday"} up />
                  <StatMetric val={completedCount} label={isAr ? "إجمالي الإكمال" : "Total Completion"} />
                  <StatMetric val={totalPomo} label={isAr ? "إجمالي بومو" : "Total Pomos"} />
                  <StatMetric val={fmtF(totalFocusSecs)} label={isAr ? "إجمالي التركيز" : "Total Focus Duration"} />
                </div>
              </div>

              {/* Achievement Card */}
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 24, padding: 32, border: `1px solid ${bg.border}11`, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, opacity: 0.5 }}>{isAr ? "درجة إنجازي" : "My Achievement Score"}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ fontSize: 32, fontWeight: 900, color: "#f59e0b" }}>{achievementScore}</div>
                    <LucideIcon name="trophy" size={24} color="#f59e0b" />
                  </div>
                </div>
                <AreaChart data={chartData} color="#3b82f6" />
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(4, 1fr)", gap: 24, marginBottom: 24 }}>
              {[
                { title: isAr ? "منحنى الإكمال" : "Recent Completion" },
                { title: isAr ? "معدل الإكمال" : "Completion Rate" },
                { title: isAr ? "منحنى بومو" : "Recent Pomo" },
                { title: isAr ? "مدة التركيز" : "Focused Duration" }
              ].map((c, i) => (
                <div key={i} style={{ background: "rgba(255,255,255,0.03)", borderRadius: 24, padding: 20, border: `1px solid ${bg.border}11`, height: 160, display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, opacity: 0.5 }}>{c.title}</div>
                    <div style={{ fontSize: 9, padding: "3px 8px", borderRadius: 6, background: "rgba(255,255,255,0.05)", fontWeight: 700 }}>{isAr ? "يوم" : "Day"}</div>
                  </div>
                  <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.2 }}>
                    <LucideIcon name="line-chart" size={32} />
                  </div>
                </div>
              ))}
            </div>

            {/* Weekly Habit Status */}
            <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 24, padding: 24, border: `1px solid ${bg.border}11` }}>
               <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 16, opacity: 0.5 }}>{isAr ? "حالة العادات الأسبوعية" : "Weekly Habit Status"}</div>
               <div style={{ display: "flex", justifyContent: "space-around" }}>
                  {(isAr ? FOCUS_WEEKDAY_LABELS_AR : FOCUS_WEEKDAY_LABELS_EN).map(day => (
                    <div key={day} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                      <div style={{ width: 12, height: 12, borderRadius: 100, border: `2px solid ${bg.border}44` }} />
                      <div style={{ fontSize: 10, fontWeight: 700, color: bg.muted }}>{day}</div>
                    </div>
                  ))}
               </div>
            </div>
          </>
        )}

        {tab === "task" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
            {(() => {
              // --- Group Data By Date ---
              const doneTasks = (tasks || []).filter(t => t.done).map(t => ({ 
                id: t.id, 
                title: t.title, 
                sub: t.listLabel || (isAr ? "مهمة" : "Task"),
                date: t.completedOn || new Date().toISOString().slice(0, 10),
                time: t.completedAt ? fmtDateTime(t.completedAt, settings) : "-:-",
                type: "task" 
              }));

              const focusRecords = (records || []).map(r => {
                const parts = (r.label || "").split(" › ");
                const title = parts.pop();
                const sub = parts.filter(p => !["Home", "الرئيسية", "Courses", "الكورسات"].includes(p)).join(" › ");
                return {
                  id: r.id,
                  title: title || r.label,
                  sub: sub || (isAr ? "جلسة تركيز" : "Focus Session"),
                  date: new Date(r.startedAt).toISOString().slice(0, 10),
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
                  <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 24, padding: 24, border: `1px solid ${bg.border}11` }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                      <div style={{ fontSize: 13, fontWeight: 800, opacity: 0.5 }}>{isAr ? "التوجهات" : "Trends"}</div>
                      <div style={{ fontSize: 9, padding: "3px 8px", borderRadius: 6, background: "rgba(255,255,255,0.05)" }}>{isAr ? "أسبوع" : "Week"}</div>
                    </div>
                    <div style={{ height: 140, opacity: 0.1, display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="activity" size={48} /></div>
                  </div>
                  <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 24, padding: 24, border: `1px solid ${bg.border}11` }}>
                    <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 20, opacity: 0.5 }}>{isAr ? "أكثر أوقات التركيز" : "Most Focused Time"}</div>
                    <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 120 }}>
                       {Array.from({ length: 24 }).map((_, i) => (
                         <div key={i} style={{ flex: 1, height: `${Math.random() * 100}%`, background: accent + "55", borderRadius: 1 }} />
                       ))}
                    </div>
                  </div>
               </div>

              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 24, padding: 24, border: `1px solid ${bg.border}11` }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 20, opacity: 0.5 }}>{isAr ? "شبكة التركيز السنوية" : "Year Grids"}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(52, 1fr)", gap: 2, height: 80 }}>
                  {Array.from({ length: 52 * 7 }).map((_, i) => (
                    <div key={i} style={{ borderRadius: 1, background: Math.random() > 0.95 ? accent : "rgba(255,255,255,0.02)" }} />
                  ))}
                </div>
              </div>
            </div>

            <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: 24, padding: 24, border: `1px solid ${bg.border}11` }}>
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 24, opacity: 0.5 }}>{isAr ? "سجل التركيز" : "Focus Record"}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {records.length > 0 ? records.slice(0, 10).map(r => (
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
                  <div style={{ padding: 40, textAlign: "center", opacity: 0.1 }}><LucideIcon name="scroll" size={48} /></div>
                )}
              </div>
            </div>
          </div>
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
