// Stage 7 Batch B (T09): custom repeat editor, restyled to the approved mock
// (2026-12-05): freq chips, every-N, weekday chips in week-start-Saturday
// order, due/completion chips, end chips, live localized preview + summary.
// Logic stays in packages/shared utils/repeat.ts (normalizeRule, describeRule,
// previewDates); this component keeps the same props contract as before
// (value, onChange, baseDate, bg, accent, lang) so TaskAddBar is unchanged.
import React from "react";
import { previewDates, describeRule, normalizeRule } from "@stride/shared";
import { LucideIcon } from "../icons/Icons";
import { isDarkHex } from "../../utils/helpers";

// Weekday chips are Saturday-first (product week start). WeekdayNum: 0=Sun..6=Sat.
const WEEKDAY_ORDER = [6, 0, 1, 2, 3, 4, 5];
const EN_DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const AR_DAYS_SHORT = ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
const EN_DAYS_FULL = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function RepeatEditor({ value, onChange, baseDate, bg, accent, lang }) {
  const ar = lang === "ar";
  const rule = normalizeRule(value);
  const freq = rule?.freq || "weekly";
  const interval = rule?.interval || 1;
  const mode = rule?.mode || "due";
  const endKind = rule?.until ? "until" : typeof rule?.remaining === "number" ? "count" : "never";

  const emit = (patch) => {
    const merged = { freq, interval, mode, ...(rule || {}), ...patch };
    const next = { freq: merged.freq, interval: merged.interval, mode: merged.mode };
    if (merged.freq === "weekly" && Array.isArray(merged.byWeekday) && merged.byWeekday.length) next.byWeekday = merged.byWeekday;
    if (merged.freq === "monthly") {
      if (merged.byNthWeekday) next.byNthWeekday = merged.byNthWeekday;
      else if (merged.byMonthDay !== undefined) next.byMonthDay = merged.byMonthDay;
    }
    if (merged.until) next.until = merged.until;
    else if (typeof merged.remaining === "number") next.remaining = merged.remaining;
    onChange(normalizeRule(next) || next);
  };

  const h4 = { margin: "10px 4px 0", fontSize: 12, color: bg.muted, fontWeight: 700 };
  const row = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginTop: 6 };
  const input = { background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 9, padding: "7px 10px", color: bg.text, fontSize: 12, outline: "none", colorScheme: isDarkHex(bg.bg) ? "dark" : "light" };
  const chip = (on) => ({
    padding: "7px 14px", borderRadius: 999, border: `1px solid ${on ? accent : bg.border}`,
    background: on ? accent + "22" : bg.surface, color: on ? accent : bg.muted,
    cursor: "pointer", fontSize: 12.5, fontWeight: on ? 700 : 400,
  });
  const dayNames = ar ? AR_DAYS_SHORT : EN_DAYS_SHORT;

  const base = baseDate || new Date().toISOString().slice(0, 10);
  const previews = rule ? previewDates(rule, base, 3) : [];
  const fmtPreview = (k) => {
    const d = new Date(`${k}T12:00:00`);
    return d.toLocaleDateString(ar ? "ar-EG" : "en-US", { weekday: "long", day: "numeric", month: "long" });
  };
  const desc = rule ? describeRule(rule, ar ? "ar" : "en") : "";

  const freqChips = [
    { id: "daily", label: ar ? "يومي" : "Daily" },
    { id: "weekly", label: ar ? "أسبوعي" : "Weekly" },
    { id: "monthly", label: ar ? "شهري" : "Monthly" },
    { id: "yearly", label: ar ? "سنوي" : "Yearly" },
  ];
  const unitLabel = freq === "daily" ? (ar ? "يوم" : "day(s)") : freq === "weekly" ? (ar ? "أسبوع" : "week(s)") : freq === "monthly" ? (ar ? "شهر" : "month(s)") : (ar ? "سنة" : "year(s)");

  if (!rule) {
    return (
      <button data-testid="repeat-editor-open" onClick={() => onChange({ freq: "weekly", interval: 1 })} style={{ gridColumn: "1 / -1", display: "inline-flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px dashed ${bg.border}88`, borderRadius: 12, padding: "9px 12px", color: bg.muted, cursor: "pointer", fontSize: 12 }}>
        <LucideIcon name="repeat" size={14} color={accent} />
        <span>{ar ? "تكرار مخصص (سنوي، بعد الإنجاز، كل ن...)" : "Custom repeat (yearly, after completion, every N...)"}</span>
      </button>
    );
  }

  return (
    <div data-testid="repeat-editor" style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: "14px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "تكرار المهمة" : "Task repeat"}</div>
        <button onClick={() => onChange(null)} title={ar ? "إزالة التكرار المخصص" : "Remove custom repeat"} style={{ border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "inline-flex", padding: 2, fontSize: 16 }}>
          <LucideIcon name="x" size={14} />
        </button>
      </div>
      <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{desc ? `"${desc}"` : ""}</div>

      <div style={h4}>{ar ? "يكرر" : "Repeats"}</div>
      <div style={row}>
        {freqChips.map((f) => (
          <button key={f.id} type="button" data-testid={`repeat-freq-${f.id}`} onClick={() => emit({ freq: f.id })} style={chip(freq === f.id)}>{f.label}</button>
        ))}
      </div>

      <div style={h4}>{ar ? "كل" : "Every"}</div>
      <div style={row}>
        <input type="number" min="1" max="99" value={interval} onChange={(e) => emit({ interval: Math.max(1, Math.min(99, Math.floor(Number(e.target.value) || 1))) })} style={{ ...input, width: 56, textAlign: "center" }} data-testid="repeat-interval" />
        <span style={{ fontSize: 12.5, color: bg.muted }}>{unitLabel}</span>
      </div>

      {freq === "weekly" && (
        <>
          <div style={h4}>{ar ? "الأيام" : "On days"}</div>
          <div style={row}>
            {WEEKDAY_ORDER.map((d) => {
              const on = (rule.byWeekday || []).includes(d);
              return (
                <button key={d} type="button" data-testid={`repeat-day-${d}`} onClick={() => {
                  const cur = rule.byWeekday || [];
                  const next = on ? cur.filter((x) => x !== d) : [...cur, d].sort((a, b) => a - b);
                  emit({ byWeekday: next.length ? next : undefined });
                }} style={chip(on)}>{dayNames[d]}</button>
              );
            })}
          </div>
        </>
      )}

      {freq === "monthly" && (
        <>
          <div style={h4}>{ar ? "في" : "On"}</div>
          <div style={row}>
            <select value={rule.byNthWeekday ? "nth" : "day"} onChange={(e) => emit(e.target.value === "nth" ? { byNthWeekday: { n: 1, weekday: 1 }, byMonthDay: undefined } : { byMonthDay: 1, byNthWeekday: undefined })} style={input}>
              <option value="day">{ar ? "يوم من الشهر" : "day of month"}</option>
              <option value="nth">{ar ? "الأسبوع ن من الشهر" : "nth weekday"}</option>
            </select>
            {!rule.byNthWeekday && (
              <select value={rule.byMonthDay === -1 ? "-1" : String(rule.byMonthDay || 1)} onChange={(e) => emit({ byMonthDay: Number(e.target.value) })} style={input}>
                {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={String(i + 1)}>{i + 1}</option>)}
                <option value="-1">{ar ? "آخر يوم" : "last day"}</option>
              </select>
            )}
            {rule.byNthWeekday && (
              <>
                <select value={String(rule.byNthWeekday.n)} onChange={(e) => emit({ byNthWeekday: { ...rule.byNthWeekday, n: Number(e.target.value) } })} style={input}>
                  {[1, 2, 3, 4].map((n) => <option key={n} value={String(n)}>{ar ? `الأسبوع ${n}` : `#${n}`}</option>)}
                  <option value="-1">{ar ? "الأخير" : "last"}</option>
                </select>
                <select value={String(rule.byNthWeekday.weekday)} onChange={(e) => emit({ byNthWeekday: { ...rule.byNthWeekday, weekday: Number(e.target.value) } })} style={input}>
                  {EN_DAYS_FULL.map((_, i) => <option key={i} value={String(i)}>{dayNames[i]}</option>)}
                </select>
              </>
            )}
          </div>
        </>
      )}

      <div style={h4}>{ar ? "يحسب التاريخ الجاي من" : "Next date counts from"}</div>
      <div style={row}>
        <button type="button" data-testid="repeat-mode-due" onClick={() => emit({ mode: "due" })} style={chip(mode === "due")}>{ar ? "تاريخ الاستحقاق" : "Due date"}</button>
        <button type="button" data-testid="repeat-mode-completion" onClick={() => emit({ mode: "completion" })} style={chip(mode === "completion")}>{ar ? "يوم ما أخلصها" : "Completion day"}</button>
      </div>

      <div style={h4}>{ar ? "ينتهي" : "Ends"}</div>
      <div style={row}>
        {[
          { id: "never", label: ar ? "أبدًا" : "Never" },
          { id: "until", label: ar ? "في تاريخ" : "On a date" },
          { id: "count", label: ar ? "بعد عدد مرات" : "After N times" },
        ].map((e) => (
          <button key={e.id} type="button" data-testid={`repeat-end-${e.id}`} onClick={() => {
            if (e.id === "until") emit({ until: base, remaining: undefined });
            else if (e.id === "count") emit({ remaining: 4, until: undefined });
            else emit({ until: undefined, remaining: undefined });
          }} style={chip(endKind === e.id)}>{e.label}</button>
        ))}
        {endKind === "until" && <input type="date" value={rule.until || ""} onChange={(e) => emit({ until: e.target.value || undefined })} style={input} data-testid="repeat-until" />}
        {endKind === "count" && (
          <>
            <input type="number" min="1" max="99" value={(rule.remaining ?? 4) + 1} onChange={(e) => emit({ remaining: Math.max(0, Math.min(98, Math.floor(Number(e.target.value) || 1) - 1)) })} style={{ ...input, width: 70 }} data-testid="repeat-count" />
            <span style={{ fontSize: 11, color: bg.muted }}>{ar ? "مرات إجمالاً" : "times total"}</span>
          </>
        )}
      </div>

      {previews.length > 0 && (
        <div data-testid="repeat-preview" style={{ marginTop: 14, background: bg.bg, border: `1px solid ${accent}55`, borderRadius: 12, padding: "12px 14px" }}>
          <div style={{ fontSize: 12.5, color: accent, fontWeight: 700, marginBottom: 6 }}>{ar ? "المعاينة - الجاي" : "Preview - coming up"}</div>
          <div style={{ fontSize: 12, color: bg.text }}>{previews.map(fmtPreview).join(" · ")}</div>
        </div>
      )}
      {desc && (
        <div data-testid="repeat-summary" style={{ fontSize: 12, color: "#3ecf8e", marginTop: 10 }}>
          {(ar ? "يتكرر " : "Repeats ") + (ar ? desc : desc.charAt(0).toLowerCase() + desc.slice(1))}
        </div>
      )}
    </div>
  );
}
