// Stage 7b Batch 2 (T08/T09): rich repeat rule editor. Edits a shared
// RepeatRule (packages/shared utils/repeat.ts): yearly + completion-based
// repeats, every-N, weekday sets, monthly by day or nth weekday, end by date
// or count. Shows the shared plain-language description and a live preview of
// the next dates (shared previewDates). All colors are theme tokens.
import React from "react";
import { previewDates, describeRule, normalizeRule } from "@stride/shared";
import { LucideIcon } from "../icons/Icons";
import { isDarkHex } from "../../utils/helpers";

const EN_DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const AR_DAYS = ["أح", "إث", "ثل", "أر", "خم", "جم", "سب"];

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

  const row = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };
  const label = { fontSize: 11, color: bg.muted, fontWeight: 700, minWidth: 64 };
  const input = { background: bg.surface, border: `1px solid ${bg.border}66`, borderRadius: 10, padding: "7px 10px", color: bg.text, fontSize: 12, outline: "none", colorScheme: isDarkHex(bg.bg) ? "dark" : "light" };
  const chip = (on) => ({ padding: "5px 9px", borderRadius: 999, border: `1px solid ${on ? accent : bg.border}66`, background: on ? accent + "22" : bg.surface, color: on ? accent : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: 700 });
  const dayNames = ar ? AR_DAYS : EN_DAYS;

  const previews = rule ? previewDates(rule, baseDate || new Date().toISOString().slice(0, 10), 5) : [];
  const desc = rule ? describeRule(rule, ar ? "ar" : "en") : "";

  if (!rule) {
    return (
      <button onClick={() => onChange({ freq: "weekly", interval: 1 })} style={{ gridColumn: "1 / -1", display: "inline-flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px dashed ${bg.border}88`, borderRadius: 12, padding: "9px 12px", color: bg.muted, cursor: "pointer", fontSize: 12 }}>
        <LucideIcon name="repeat" size={14} color={accent} />
        <span>{ar ? "تكرار مخصص (سنوي، بعد الإنجاز، كل ن...)" : "Custom repeat (yearly, after completion, every N...)"}</span>
      </button>
    );
  }

  return (
    <div data-testid="repeat-editor" style={{ gridColumn: "1 / -1", display: "flex", flexDirection: "column", gap: 8, background: bg.surface + "88", border: `1px solid ${bg.border}44`, borderRadius: 14, padding: 12 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ fontSize: 12, fontWeight: 800, color: bg.text }}>{ar ? "تكرار مخصص" : "Custom repeat"}</div>
        <button onClick={() => onChange(null)} title={ar ? "إزالة التكرار المخصص" : "Remove custom repeat"} style={{ border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "inline-flex", padding: 2 }}>
          <LucideIcon name="x" size={14} />
        </button>
      </div>

      <div style={row}>
        <span style={label}>{ar ? "كل" : "Every"}</span>
        <input type="number" min="1" max="99" value={interval} onChange={(e) => emit({ interval: Math.max(1, Math.min(99, Math.floor(Number(e.target.value) || 1))) })} style={{ ...input, width: 60 }} />
        <select value={freq} onChange={(e) => emit({ freq: e.target.value })} style={input}>
          <option value="daily">{ar ? "يوم" : "day(s)"}</option>
          <option value="weekly">{ar ? "أسبوع" : "week(s)"}</option>
          <option value="monthly">{ar ? "شهر" : "month(s)"}</option>
          <option value="yearly">{ar ? "سنة" : "year(s)"}</option>
        </select>
        <select value={mode} onChange={(e) => emit({ mode: e.target.value })} style={input}>
          <option value="due">{ar ? "من تاريخ الاستحقاق" : "from due date"}</option>
          <option value="completion">{ar ? "بعد الإنجاز" : "after completion"}</option>
        </select>
      </div>

      {freq === "weekly" && (
        <div style={row}>
          <span style={label}>{ar ? "الأيام" : "On"}</span>
          {dayNames.map((d, i) => {
            const on = Array.isArray(rule.byWeekday) && rule.byWeekday.includes(i);
            return (
              <button key={i} style={chip(on)} onClick={() => {
                const cur = Array.isArray(rule.byWeekday) ? rule.byWeekday : [];
                const next = on ? cur.filter((x) => x !== i) : [...cur, i].sort((a, b) => a - b);
                emit({ byWeekday: next.length ? next : undefined });
              }}>{d}</button>
            );
          })}
        </div>
      )}

      {freq === "monthly" && (
        <div style={row}>
          <span style={label}>{ar ? "في" : "On"}</span>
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
                {dayNames.map((d, i) => <option key={i} value={String(i)}>{d}</option>)}
              </select>
            </>
          )}
        </div>
      )}

      <div style={row}>
        <span style={label}>{ar ? "الانتهاء" : "Ends"}</span>
        <select value={endKind} onChange={(e) => {
          const k = e.target.value;
          if (k === "until") emit({ until: baseDate || new Date().toISOString().slice(0, 10), remaining: undefined });
          else if (k === "count") emit({ remaining: 4, until: undefined });
          else emit({ until: undefined, remaining: undefined });
        }} style={input}>
          <option value="never">{ar ? "أبدًا" : "Never"}</option>
          <option value="until">{ar ? "في تاريخ" : "On date"}</option>
          <option value="count">{ar ? "بعد عدد مرات" : "After count"}</option>
        </select>
        {endKind === "until" && <input type="date" value={rule.until || ""} onChange={(e) => emit({ until: e.target.value || undefined })} style={input} />}
        {endKind === "count" && <input type="number" min="1" max="99" value={(rule.remaining ?? 4) + 1} onChange={(e) => emit({ remaining: Math.max(0, Math.min(98, Math.floor(Number(e.target.value) || 1) - 1)) })} style={{ ...input, width: 70 }} />}
        {endKind === "count" && <span style={{ fontSize: 11, color: bg.muted }}>{ar ? "مرات إجمالاً" : "times total"}</span>}
      </div>

      <div style={{ borderTop: `1px solid ${bg.border}33`, paddingTop: 8, display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ fontSize: 12, color: bg.text, fontWeight: 700 }}>{desc}</div>
        {previews.length > 0 && (
          <div style={{ fontSize: 11, color: bg.muted }}>
            {ar ? "المواعيد القادمة: " : "Next: "}{previews.join(" · ")}
          </div>
        )}
      </div>
    </div>
  );
}
