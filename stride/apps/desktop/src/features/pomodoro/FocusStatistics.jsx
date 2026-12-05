import React, { useState, useMemo } from "react";
import { LucideIcon } from "../../components/common/LucideIcon";
import { fmtDateTime } from "../../utils/timeDisplay";
import { StatsOverviewPanel, FocusInsightsPanel } from "./StatsPanels";
import { statsSummaryCounts, weeklyHabitStrip, todayVsYesterday, localDayFns, weekStartFromSetting } from "@stride/shared";

export const FOCUS_WEEKDAY_LABELS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const FOCUS_WEEKDAY_LABELS_AR = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];

// Theme-aware overlay and readable-color helpers: light themes need dark tints and darker text,
// dark themes keep the same look as before (bg.text is near white there).
const toRgb = (h) => { const m = /^#([0-9a-f]{6})/i.exec(String(h || "")); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const toHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const lumOf = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratioOf = (a, b) => { const [x, y] = [lumOf(a), lumOf(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mixRgb = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
// fg moved toward `toward` until it reaches `min` against `on`.
function ensureContrast(fg, on, toward, min = 4.5) {
  const f = toRgb(fg), o = toRgb(on), t = toRgb(toward);
  if (!f || !o || !t) return fg;
  let c = f; for (let i = 0; i < 40 && ratioOf(c, o) < min; i++) c = mixRgb(c, t, 0.05);
  return toHex(c);
}
// Label color for a filled accent button: white or near-black, whichever reads better.
function labelOn(fill) {
  const f = toRgb(fill); if (!f) return "#fff";
  return ratioOf([255, 255, 255], f) >= ratioOf([11, 16, 32], f) ? "#fff" : "#0b1020";
}

export function FocusStatistics({ 
  onClose, accent, bg, isRTL, isMobile, settings, 
  records = [], todayPomo = 0, todayFocusSecs = 0, 
  totalPomo = 0, totalFocusSecs = 0, tasks = [], 
  habitDefs = [], habits = {}, habHist = {}, t 
}) {
  const [tab, setTab] = useState("overview"); // overview, task, focus
  const [period, setPeriod] = useState("day"); // day, week, month
  const isAr = isRTL;
  const ov = (a) => { const c = toRgb(bg.text); return c ? `rgba(${c[0]},${c[1]},${c[2]},${a})` : `rgba(255,255,255,${a})`; };
  const pageBg = toRgb(bg.bg) ? bg.bg : "#0a0a0f";
  const headBg = (() => { const c = toRgb(pageBg); return `rgba(${c[0]},${c[1]},${c[2]},0.8)`; })();
  // Contrast is measured on the page color with the card tint over it (the darkest/lightest surface text sits on).
  const refBg = (() => { const a = toRgb(pageBg), t = toRgb(bg.text); return toHex(mixRgb(a, t, 0.14)); })();
  const mutedC = ensureContrast(bg.muted, refBg, bg.text);
  const accentText = ensureContrast(accent, refBg, bg.text);
  const gold = ensureContrast("#f59e0b", refBg, bg.text);
  const doneFill = (() => { const f = toRgb(accent); if (!f) return accent; if (ratioOf([255, 255, 255], f) >= 4.5 || ratioOf([11, 16, 32], f) >= 4.5) return accent; let c = f; for (let i = 0; i < 40 && ratioOf([255, 255, 255], c) < 4.5; i++) c = mixRgb(c, [0, 0, 0], 0.05); return toHex(c); })();
  const headLabel = { color: mutedC };

  // --- Helpers ---
  const numF = (n) => (isAr ? String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(n));
  const fmtF = (s) => { 
    const safe = Math.max(0, Math.floor(Number(s) || 0)); 
    const h = Math.floor(safe / 3600), m = Math.floor((safe % 3600) / 60); 
    if (h > 0) return isAr ? `${numF(h)}س ${numF(m)}د` : `${h}h ${m}m`;
    return isAr ? `${numF(m)}د` : `${m}m`;
  };

  // --- Derived Data ---
  const summary = useMemo(() => statsSummaryCounts(tasks, records, habHist, localDayFns.dayOf), [tasks, records, habHist]);
  const completedCount = summary.completed;
  const habitIds = useMemo(() => (habitDefs || []).filter(h => h && h.id !== "recovery").map(h => h.id), [habitDefs]);
  const weekStrip = useMemo(
    () => weeklyHabitStrip(habitIds, habHist, localDayFns.dayOf(Date.now()), weekStartFromSetting(settings && settings.weekStart)),
    [habitIds, habHist, settings]
  );
  const achievementScore = 8210;

  const tvy = useMemo(
    () => todayVsYesterday({ tasks, records, today: localDayFns.dayOf(Date.now()), dayOfMs: localDayFns.dayOf, todayPomo, todayFocusSecs }),
    [tasks, records, todayPomo, todayFocusSecs]
  );
  const deltaText = (d, fmt) => {
    const body = fmt(Math.abs(d.delta));
    if (isAr) return d.delta > 0 ? `أكثر بـ ${body} من الأمس` : d.delta < 0 ? `أقل بـ ${body} من الأمس` : "مثل الأمس";
    return d.delta > 0 ? `+${body} from yesterday` : d.delta < 0 ? `-${body} from yesterday` : "Same as yesterday";
  };
  const chartData = useMemo(() => {
    return [0, 400, 1200, 3200, 5200, 6800, achievementScore]; // Sample growth
  }, []);

  // --- Components ---
  const SummaryBar = () => (
    <div style={{ 
      display: "flex", justifyContent: "space-between", alignItems: "center", 
      padding: "12px 20px", background: ov(0.02), 
      border: `1px solid ${bg.border}11`, borderRadius: 12, marginBottom: 24 
    }}>
      <div style={{ display: "flex", gap: 24, fontSize: 13, fontWeight: 700 }}>
        <div style={{ display: "flex", gap: 8 }}><span>{numF(summary.tasks)}</span> <span style={{ color: mutedC }}>{isAr ? (summary.tasks === 1 ? "مهمة" : "مهام") : (summary.tasks === 1 ? "Task" : "Tasks")}</span></div>
        <div style={{ display: "flex", gap: 8 }}><span>{numF(completedCount)}</span> <span style={{ color: mutedC }}>{isAr ? "مكتملة" : "Completed"}</span></div>
        <div style={{ display: "flex", gap: 8 }}><span>{numF(summary.lists)}</span> <span style={{ color: mutedC }}>{isAr ? (summary.lists === 1 ? "قائمة" : "قوائم") : (summary.lists === 1 ? "List" : "Lists")}</span></div>
        <div style={{ display: "flex", gap: 8 }}><span>{numF(summary.activeDays)}</span> <span style={{ color: mutedC }}>{isAr ? (summary.activeDays === 1 ? "يوم نشط" : "أيام نشطة") : (summary.activeDays === 1 ? "Active day" : "Active days")}</span></div>
      </div>
    </div>
  );

  const StatMetric = ({ val, label, sub, color = bg.text, up }) => (
    <div style={{ flex: 1, textAlign: "center", padding: "16px 0" }}>
      <div style={{ fontSize: 32, fontWeight: 900, color, marginBottom: 4 }}>{val}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: mutedC, marginBottom: 8 }}>{label}</div>
      {sub && (
        <div style={{ fontSize: 10, color: mutedC, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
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
        background: headBg, backdropFilter: "blur(20px)", 
        display: "flex", alignItems: "center", justifyContent: "space-between", 
        padding: "0 48px", zIndex: 410, borderBottom: `1px solid ${bg.border}08` 
      }}>
        <div style={{ fontSize: 24, fontWeight: 900 }}>{isAr ? "الإحصائيات" : "Statistics"}</div>
        
        <div style={{ display: "flex", background: ov(0.03), borderRadius: 12, padding: 4 }}>
          {["overview", "task", "focus"].map(t => (
            <button 
              key={t} onClick={() => setTab(t)}
              style={{
                padding: "8px 20px", border: "none", borderRadius: 10, fontSize: 13, fontWeight: 700,
                background: tab === t ? ov(0.08) : "transparent",
                color: tab === t ? accentText : mutedC, cursor: "pointer"
              }}
            >
              {isAr ? (t === "overview" ? "نظرة عامة" : t === "task" ? "المهام" : "التركيز") : (t.charAt(0).toUpperCase() + t.slice(1))}
            </button>
          ))}
        </div>

        <button onClick={onClose} style={{ 
          background: doneFill, color: labelOn(doneFill), border: "none", borderRadius: 8, 
          padding: "8px 24px", fontWeight: 800, cursor: "pointer" 
        }}>{isAr ? "تم" : "Done"}</button>
      </div>

      <div style={{ width: "100%" }}>
        {tab === "overview" && (
          <>
            <SummaryBar />
            
            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1.5fr 1fr", gap: 24, marginBottom: 24 }}>
              {/* Overview Metric Card */}
              <div style={{ background: ov(0.03), borderRadius: 24, padding: 32, border: `1px solid ${bg.border}11` }}>
                <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 24, ...headLabel }}>{isAr ? "نظرة عامة" : "Overview"}</div>
                <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "1fr 1fr 1fr", gap: 20 }}>
                  <StatMetric val={numF(tvy.completion.today)} label={isAr ? "إكمال اليوم" : "Today's Completion"} sub={deltaText(tvy.completion, numF)} up={tvy.completion.delta > 0} />
                  <StatMetric val={numF(tvy.pomo.today)} label={isAr ? "بومو اليوم" : "Today's Pomo"} sub={deltaText(tvy.pomo, numF)} up={tvy.pomo.delta > 0} />
                  <StatMetric val={fmtF(tvy.focusSec.today)} label={isAr ? "تركيز اليوم" : "Today's Focus"} sub={deltaText(tvy.focusSec, fmtF)} up={tvy.focusSec.delta > 0} />
                  <StatMetric val={numF(completedCount)} label={isAr ? "إجمالي الإكمال" : "Total Completion"} />
                  <StatMetric val={numF(totalPomo)} label={isAr ? "إجمالي بومو" : "Total Pomos"} />
                  <StatMetric val={fmtF(totalFocusSecs)} label={isAr ? "إجمالي التركيز" : "Total Focus Duration"} />
                </div>
              </div>

              {/* Achievement Card */}
              <div style={{ background: ov(0.03), borderRadius: 24, padding: 32, border: `1px solid ${bg.border}11`, display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, ...headLabel }}>{isAr ? "درجة إنجازي" : "My Achievement Score"}</div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ fontSize: 32, fontWeight: 900, color: gold }}>{achievementScore}</div>
                    <LucideIcon name="trophy" size={24} color={gold} />
                  </div>
                </div>
                <AreaChart data={chartData} color="#3b82f6" />
              </div>
            </div>

            <StatsOverviewPanel bg={bg} accent={accent} isAr={isAr} settings={settings} tasks={tasks} records={records} habits={habHist} />

            {/* Weekly Habit Status */}
            <div style={{ background: ov(0.03), borderRadius: 24, padding: 24, border: `1px solid ${bg.border}11` }}>
               <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 16, ...headLabel }}>{isAr ? "حالة العادات الأسبوعية" : "Weekly Habit Status"}</div>
               <div style={{ display: "flex", justifyContent: "space-around" }}>
                  {weekStrip.map(d => {
                    const label = (isAr ? FOCUS_WEEKDAY_LABELS_AR : FOCUS_WEEKDAY_LABELS_EN)[d.weekday];
                    const fill = d.state === "all" ? accent : d.state === "some" ? `${accent}66` : "transparent";
                    const ring = d.state === "none" || d.state === "future" ? `${mutedC}88` : accent;
                    const status = d.state === "all" ? (isAr ? "كل العادات" : "All habits") : d.state === "some" ? `${d.done}/${d.total}` : d.state === "future" ? (isAr ? "لم يأت بعد" : "Upcoming") : (isAr ? "بدون تسجيل" : "None logged");
                    return (
                      <div key={d.day} data-testid={`habit-day-${d.day}`} data-state={d.state} title={`${d.day}: ${status}`} aria-label={`${label}: ${status}`} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                        <div style={{ width: 14, height: 14, borderRadius: 100, border: `2px solid ${ring}`, background: fill, boxShadow: d.isToday ? `0 0 0 3px ${accent}33` : "none" }} />
                        <div style={{ fontSize: 10, fontWeight: d.isToday ? 900 : 700, color: d.isToday ? bg.text : mutedC }}>{label}</div>
                        {d.total > 0 && d.state !== "future" && <div dir="ltr" style={{ fontSize: 10, color: mutedC }}>{numF(d.done)}/{numF(d.total)}</div>}
                      </div>
                    );
                  })}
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
                       <div style={{ fontSize: 12, fontWeight: 800, color: mutedC, padding: "4px 12px", background: ov(0.03), borderRadius: 8 }}>{items.length} {isAr ? "إنجاز" : "items"}</div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
                      {items.map(it => (
                        <div key={it.id} style={{ 
                          background: ov(0.03), border: `1px solid ${bg.border}11`, 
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
                            <div style={{ fontSize: 11, fontWeight: 700, color: mutedC, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", opacity: 0.6 }}>{it.sub}</div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 12, fontWeight: 900, color: accent }}>{it.time}</div>
                            {it.duration && <div style={{ fontSize: 10, color: mutedC, opacity: 0.5 }}>{it.duration}</div>}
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
               <FocusInsightsPanel bg={bg} accent={accent} isAr={isAr} settings={settings} records={records} />
            </div>

            <div style={{ background: ov(0.03), borderRadius: 24, padding: 24, border: `1px solid ${bg.border}11` }}>
              <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 24, ...headLabel }}>{isAr ? "سجل التركيز" : "Focus Record"}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {records.length > 0 ? records.slice(0, 10).map(r => (
                  <div key={r.id} style={{ display: "flex", gap: 12, paddingBottom: 16, borderBottom: `1px solid ${bg.border}08` }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 2 }}>
                        <div style={{ fontSize: 10, color: mutedC, fontWeight: 700 }}>{fmtDateTime(r.startedAt, settings)}</div>
                        <div style={{ fontSize: 10, color: mutedC }}>{fmtF(r.durationSec)}</div>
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
