import React, { useMemo, useState } from "react";
import { buildStatsPanel, buildFocusPanel, localDayFns, weekStartFromSetting, STATS_RANGES } from "@stride/shared";

// Statistics overview and Focus statistics panels. The numbers come from the shared view models
// (statsPanels.ts); this file only draws them. Weeks start on the day chosen in Settings (Saturday by default).

const WD_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const WD_AR = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

// Colors are derived from the active theme so text stays at 4.5:1 and graphics at 3:1 in light and dark.
const toRgb = (h) => { const m = /^#([0-9a-f]{6})$/i.exec(String(h || "")); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const toHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const lumOf = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lumOf(a), lumOf(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// Moves color toward the theme text color until it reaches min contrast against the page background.
const ensure = (color, pages, text, min) => { let c = color; for (let i = 0; i < 40 && pages.some((p) => ratio(c, p) < min); i++) c = mix(c, text, 0.05); return c; };
function useTone(bg, accent) {
  return useMemo(() => {
    const page = toRgb(bg.bg) || [10, 14, 26];
    const text = toRgb(bg.text) || (lumOf(page) > 0.5 ? [15, 23, 42] : [238, 242, 255]);
    const acc = toRgb(accent) || [79, 142, 247];
    const light = lumOf(page) > 0.5;
    const tint = (a) => `rgba(${text.map(Math.round).join(",")},${a})`;
    const card = mix(page, text, 0.03), under = [page, card];
    const low = toHex(ensure(mix(page, acc, 0.55), under, text, 3));
    const high = toHex(ensure(acc, under, text, 4.5));
    const lo = toRgb(low), hi = toRgb(high);
    const heat = [tint(0.06), ...[0, 1, 2, 3].map((i) => toHex(mix(lo, hi, i / 3)))];
    let pill = acc; for (let i = 0; i < 40 && ratio([255, 255, 255], pill) < 4.5 && ratio([11, 16, 32], pill) < 4.5; i++) pill = mix(pill, [0, 0, 0], 0.05);
    const onAccent = ratio([255, 255, 255], pill) >= ratio([11, 16, 32], pill) ? "#fff" : "#0b1020";
    const muted = toHex(ensure(toRgb(bg.muted) || text, [mix(page, text, 0.08)], text, 4.5));
    return {
      bg: { ...bg, muted }, tint, low, high, heat, onAccent, pill: toHex(pill),
      teal: toHex(ensure([59, 155, 176], under, text, 3)),
      green: toHex(ensure([76, 163, 111], under, text, 3)),
      up: light ? "#047857" : "#10b981",
      down: light ? "#b91c1c" : "#f87171",
    };
  }, [bg.bg, bg.text, bg.muted, accent]);
}
const cardStyle = (bg, tn) => ({ background: tn.tint(0.03), borderRadius: 24, padding: 24, border: `1px solid ${bg.border}11` });
const titleStyle = (bg) => ({ fontSize: 13, fontWeight: 800, color: bg.muted });

function useFmt(isAr) {
  return useMemo(() => {
    const num = (n) => (isAr ? String(n).replace(/\d/g, (d) => AR_DIGITS[d]) : String(n));
    const dur = (sec) => {
      const m = Math.floor(Math.max(0, Number(sec) || 0) / 60);
      const h = Math.floor(m / 60);
      if (h > 0) return isAr ? `${num(h)}س ${num(m % 60)}د` : `${h}h ${m % 60}m`;
      return isAr ? `${num(m)}د` : `${m}m`;
    };
    return { num, dur };
  }, [isAr]);
}

function Bars({ items, color, hiColor, height = 120, bg, label, value, hi }) {
  const max = Math.max(1, ...items.map(value));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: height + 22 }}>
      {items.map((it, i) => {
        const v = value(it);
        return (
          <div key={it.key || i} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "stretch", justifyContent: "flex-end", height: "100%" }} title={String(v)}>
            <div style={{ height: v > 0 ? Math.max(3, Math.round((v / max) * height)) : 0, background: hi(it) ? hiColor : color, borderRadius: 6 }} />
            <div style={{ fontSize: 10, fontWeight: 700, lineHeight: "16px", height: 16, color: bg.muted, textAlign: "center", marginTop: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}><bdi dir="ltr">{label(it)}</bdi></div>
          </div>
        );
      })}
    </div>
  );
}

function Delta({ d, isAr, text, num, bg, tn }) {
  if (!d || d.pct === null || d.pct === 0) return <div style={{ fontSize: 11, color: bg.muted, marginTop: 4 }}>&nbsp;</div>;
  const up = d.abs > 0;
  return (
    <div style={{ fontSize: 11, fontWeight: 700, marginTop: 4, color: up ? tn.up : tn.down }}>
      <svg aria-hidden="true" width="9" height="9" viewBox="0 0 10 10" style={{ marginInlineEnd: 4 }}><polygon points={up ? "5,1 9.5,9 0.5,9" : "0.5,1 9.5,1 5,9"} fill="currentColor" /></svg>{num(Math.abs(d.pct))}% {text}
    </div>
  );
}

export function StatsOverviewPanel({ bg, accent, isAr, settings, tasks = [], records = [], habits = {} }) {
  const { num, dur } = useFmt(isAr);
  const tn = useTone(bg, accent);
  bg = tn.bg;
  const [range, setRange] = useState("week");
  const [custom, setCustom] = useState({ from: "", to: "" });
  const today = localDayFns.dayOf(Date.now());
  const weekStart = weekStartFromSetting(settings && settings.weekStart);
  const p = useMemo(
    () => buildStatsPanel({ tasks, records, habitDays: habits, today, range, weekStart, custom: custom.from && custom.to ? custom : undefined }),
    [tasks, records, habits, today, range, weekStart, custom]
  );
  const names = isAr ? WD_AR : WD_EN;
  const tabLabel = { week: isAr ? "هذا الأسبوع" : "This week", days30: isAr ? "٣٠ يوم" : "30 days", year: isAr ? "هذه السنة" : "This year", custom: isAr ? "مخصص" : "Custom" };
  const vs = range === "week" ? (isAr ? "عن الأسبوع السابق" : "vs previous week") : (isAr ? "عن الفترة السابقة" : "vs previous period");
  const barLabel = (b) => (p.barUnit === "month" ? num(b.key.slice(5)) : names[b.weekday]);
  const cards = [
    { k: "completed", label: isAr ? "المهام المنجزة" : "Tasks completed", val: num(p.completed), d: p.completedDelta },
    { k: "created", label: isAr ? "المهام المضافة" : "Tasks created", val: num(p.created) },
    { k: "focus", label: isAr ? "وقت التركيز" : "Focus time", val: dur(p.focusSec), d: p.focusDelta },
    { k: "habits", label: isAr ? "تسجيلات العادات" : "Habit check-ins", val: num(p.habitLogs) },
  ];
  const unitWord = p.barUnit === "month" ? (isAr ? "شهريا" : "per month") : (isAr ? "يوميا" : "per day");
  return (
    <div data-testid="stats-overview-panel" dir={isAr ? "rtl" : "ltr"} style={{ marginBottom: 24 }}>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16, alignItems: "center" }}>
        {STATS_RANGES.map((r) => (
          <button key={r} data-testid={`stats-range-${r}`} onClick={() => setRange(r)} style={{ padding: "8px 16px", borderRadius: 999, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 700, background: range === r ? tn.pill : tn.tint(0.06), color: range === r ? tn.onAccent : bg.muted }}>{tabLabel[r]}</button>
        ))}
        {range === "custom" && (
          <>
            <input type="date" aria-label={isAr ? "من" : "From"} value={custom.from} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} style={{ background: tn.tint(0.06), border: `1px solid ${bg.muted}`, borderRadius: 10, padding: "6px 8px", color: "inherit" }} />
            <input type="date" aria-label={isAr ? "إلى" : "To"} value={custom.to} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} style={{ background: tn.tint(0.06), border: `1px solid ${bg.muted}`, borderRadius: 10, padding: "6px 8px", color: "inherit" }} />
          </>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16, marginBottom: 16 }}>
        {cards.map((c) => (
          <div key={c.k} data-testid={`stats-card-${c.k}`} style={{ ...cardStyle(bg, tn), padding: 20 }}>
            <div style={{ fontSize: 12, fontWeight: 700, color: bg.muted }}>{c.label}</div>
            <div style={{ fontSize: 30, fontWeight: 900, marginTop: 6 }}>{c.val}</div>
            {c.d ? <Delta d={c.d} isAr={isAr} text={vs} num={num} bg={bg} tn={tn} /> : null}
          </div>
        ))}
      </div>
      {p.empty && (
        <div data-testid="stats-empty" style={{ ...cardStyle(bg, tn), textAlign: "center", color: bg.muted, marginBottom: 16 }}>
          {isAr ? "لا توجد بيانات في هذه الفترة بعد." : "No data in this period yet."}
        </div>
      )}
      <div style={{ ...cardStyle(bg, tn), marginBottom: 16 }}>
        <div style={{ ...titleStyle(bg), marginBottom: 16 }}>{(isAr ? "المنجز " : "Completed ") + unitWord}</div>
        <Bars items={p.bars} bg={bg} color={tn.low} hiColor={tn.high} height={130} label={barLabel} value={(b) => b.completed} hi={(b) => b.best} />
        {p.bestDay && (
          <div style={{ fontSize: 12, color: bg.muted, marginTop: 14 }}>
            {isAr ? "أفضل يوم" : "Best day"}: {names[new Date(p.bestDay + "T00:00:00Z").getUTCDay()]} <bdi dir="ltr">{p.bestDay}</bdi> · {num(p.bestDayCount)} {isAr ? (p.bestDayCount === 1 ? "مهمة" : "مهام") : (p.bestDayCount === 1 ? "task" : "tasks")}
          </div>
        )}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
        <div style={cardStyle(bg, tn)}>
          <div style={{ ...titleStyle(bg), marginBottom: 16 }}>{(isAr ? "التركيز (دقيقة) " : "Focus (min) ") + unitWord}</div>
          <Bars items={p.bars} bg={bg} color={tn.teal} hiColor={tn.teal} height={90} label={barLabel} value={(b) => Math.round(b.focusSec / 60)} hi={() => false} />
        </div>
        <div style={cardStyle(bg, tn)}>
          <div style={{ ...titleStyle(bg), marginBottom: 16 }}>{(isAr ? "تسجيلات العادات " : "Habit check-ins ") + unitWord}</div>
          <Bars items={p.bars} bg={bg} color={tn.green} hiColor={tn.green} height={90} label={barLabel} value={(b) => b.habitLogs} hi={() => false} />
        </div>
      </div>
    </div>
  );
}

export function FocusInsightsPanel({ bg, accent, isAr, settings, records = [] }) {
  const { num, dur } = useFmt(isAr);
  const tn = useTone(bg, accent);
  bg = tn.bg;
  const [unit, setUnit] = useState("week");
  const today = localDayFns.dayOf(Date.now());
  const weekStart = weekStartFromSetting(settings && settings.weekStart);
  const f = useMemo(() => buildFocusPanel({ records, today, unit, weekStart }), [records, today, unit, weekStart]);
  const unitLabel = { week: isAr ? "أسبوع" : "Week", month: isAr ? "شهر" : "Month", year: isAr ? "سنة" : "Year" };
  const bucketLabel = (b) => (unit === "week" ? b.from.slice(5) : unit === "month" ? b.from.slice(0, 7) : b.from.slice(0, 4)); // dates stay in western digits so the order never flips in Arabic
  const hh = (h) => `${String(h).padStart(2, "0")}:00`;
  return (
    <div data-testid="focus-insights-panel" dir={isAr ? "rtl" : "ltr"} style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div style={cardStyle(bg, tn)}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={titleStyle(bg)}>{isAr ? "ساعات التركيز" : "Focus hours"}</div>
          <div style={{ display: "flex", gap: 6 }}>
            {["week", "month", "year"].map((u) => (
              <button key={u} data-testid={`focus-unit-${u}`} onClick={() => setUnit(u)} style={{ padding: "4px 12px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 11, fontWeight: 700, background: unit === u ? tn.pill : tn.tint(0.06), color: unit === u ? tn.onAccent : bg.muted }}>{unitLabel[u]}</button>
            ))}
          </div>
        </div>
        <Bars items={f.trend} bg={bg} color={tn.low} hiColor={tn.high} height={110} label={bucketLabel} value={(b) => Math.round(b.sec / 60)} hi={(b) => b === f.trend[f.trend.length - 1]} />
        <div style={{ fontSize: 12, color: bg.muted, marginTop: 12 }}>{isAr ? "الإجمالي" : "Total"}: {dur(f.totalSec)} · {num(f.sessions)} {isAr ? "جلسة" : "sessions"}</div>
      </div>

      <div style={cardStyle(bg, tn)}>
        <div style={{ ...titleStyle(bg), marginBottom: 16 }}>{isAr ? "أكثر أوقات التركيز (آخر ٩٠ يوما)" : "Most focused time (last 90 days)"}</div>
        <div dir="ltr" style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 100 }}>
          {f.hours.map((s, h) => (
            <div key={h} title={`${hh(h)} ${dur(s)}`} style={{ flex: 1, height: f.hoursMax ? `${Math.max(s > 0 ? 4 : 0, (s / f.hoursMax) * 100)}%` : 0, background: h === f.peakHour ? tn.high : tn.low, borderRadius: 2 }} />
          ))}
        </div>
        <div dir="ltr" style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: bg.muted, marginTop: 6 }}><span>00</span><span>06</span><span>12</span><span>18</span><span>23</span></div>
        <div data-testid="focus-peak" style={{ fontSize: 12, color: bg.muted, marginTop: 10 }}>
          {f.peakHour === null ? (isAr ? "لا توجد جلسات بعد." : "No sessions yet.") : <>{isAr ? "الذروة" : "Peak"}: <bdi dir="ltr">{hh(f.peakHour)}–{hh((f.peakHour + 1) % 24)}</bdi></>}
        </div>
      </div>

      <div style={cardStyle(bg, tn)}>
        <div style={{ ...titleStyle(bg), marginBottom: 16 }}>{isAr ? "جدول الأمس" : "Yesterday"} <bdi dir="ltr">{f.yesterday}</bdi></div>
        <div dir="ltr" style={{ position: "relative", height: 22, borderRadius: 8, background: tn.tint(0.06) }}>
          {f.timeline.map((s, i) => (
            <div key={i} title={`${dur(s.sec)}`} style={{ position: "absolute", top: 0, bottom: 0, left: `${(s.startMin / 1440) * 100}%`, width: `${Math.max(0.4, ((s.endMin - s.startMin) / 1440) * 100)}%`, background: tn.high, borderRadius: 4 }} />
          ))}
        </div>
        <div dir="ltr" style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: bg.muted, marginTop: 6 }}><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
        {f.timeline.length === 0 && <div style={{ fontSize: 12, color: bg.muted, marginTop: 8 }}>{isAr ? "لا توجد جلسات." : "No sessions."}</div>}
      </div>

      <div style={cardStyle(bg, tn)}>
        <div style={{ ...titleStyle(bg), marginBottom: 16 }}>{isAr ? "شبكة السنة" : "Year grid"} <bdi dir="ltr">{f.year}</bdi></div>
        <div dir="ltr" data-testid="focus-year-grid" style={{ display: "grid", gridTemplateRows: "repeat(7, 1fr)", gridAutoFlow: "column", gridAutoColumns: "1fr", gap: 3, height: 110 }}>
          {Array.from({ length: f.gridLeadBlanks }).map((_, i) => <div key={`b${i}`} />)}
          {f.grid.map((c) => (
            <div key={c.day} title={`${c.day} ${dur(c.sec)}`} style={{ borderRadius: 2, background: tn.heat[c.level] || tn.heat[0] }} />
          ))}
        </div>
      </div>
    </div>
  );
}
