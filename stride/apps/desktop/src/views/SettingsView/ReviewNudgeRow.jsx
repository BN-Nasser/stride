// MOH-130: the daily plan nudge. The week starts Saturday and Friday is the
// weekend, so Friday is off by default and can be switched on. The desktop app
// has no background scheduler, so the nudge is a catch-up: the first time the app
// is open after that time on an allowed day it shows once; if the app was closed
// at that time nothing is lost, it shows on the next open.
import React from "react";
import { normalizeReviewReminder } from "@stride/shared";
import { fmtClock } from "../../utils/timeDisplay";

const DAYS = [
  { d: 6, en: "Sat", ar: "سبت" },
  { d: 0, en: "Sun", ar: "أحد" },
  { d: 1, en: "Mon", ar: "اثن" },
  { d: 2, en: "Tue", ar: "ثلا" },
  { d: 3, en: "Wed", ar: "أرب" },
  { d: 4, en: "Thu", ar: "خمي" },
  { d: 5, en: "Fri", ar: "جمع" },
];

const toHHMM = (min) => `${String(Math.floor(Math.max(0, Math.min(1439, min)) / 60)).padStart(2, "0")}:${String(Math.max(0, Math.min(1439, min)) % 60).padStart(2, "0")}`;
const fromHHMM = (value, fallback) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(value || ""));
  if (!m) return fallback;
  return Math.max(0, Math.min(1439, Number(m[1]) * 60 + Number(m[2])));
};

export default function ReviewNudgeRow({ bg, accent, isRTL, settings, setSettings, isMobile }) {
  const ar = isRTL === true || (settings && settings.lang) === "ar";
  // synced with the account, so the same nudge follows him to every device
  const cfg = normalizeReviewReminder(settings?.reviewNudge);
  const setCfg = (next) => setSettings?.((prev) => {
    const base = normalizeReviewReminder((prev || {}).reviewNudge);
    return { ...(prev || {}), reviewNudge: normalizeReviewReminder(typeof next === "function" ? next(base) : next) };
  });

  const toggleDay = (d) => setCfg((c) => {
    const on = c.weekdays.includes(d);
    // an empty list means every day in the model, so never let the last day be removed
    if (on && c.weekdays.length <= 1) return c;
    return { ...c, weekdays: on ? c.weekdays.filter((x) => x !== d) : [...c.weekdays, d].sort((a, b) => a - b) };
  });

  const chip = (day) => {
    const on = cfg.weekdays.includes(day.d);
    return (
      <button
        key={day.d}
        type="button"
        onClick={() => toggleDay(day.d)}
        aria-pressed={on}
        aria-label={ar ? day.ar : day.en}
        style={{ border: `1px solid ${on ? accent : bg.border}`, background: on ? `${accent}22` : bg.surface, color: on ? accent : bg.muted, borderRadius: 999, padding: "4px 9px", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}
      >
        {ar ? day.ar : day.en}
      </button>
    );
  };

  return (
    <div data-testid="review-nudge-row" dir={ar ? "rtl" : "ltr"} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px 11px", display: "flex", flexDirection: "column", gap: 8 }}>
      <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
        <span>{ar ? "تذكير خطة اليوم" : "Daily plan nudge"}</span>
        <input
          data-testid="review-nudge-enabled"
          type="checkbox"
          checked={cfg.enabled}
          onChange={(e) => setCfg((c) => ({ ...c, enabled: e.target.checked }))}
        />
      </label>

      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 12, color: bg.muted }}>
        <span>{ar ? "الوقت" : "Time"}</span>
        <input
          type="time"
          value={toHHMM(cfg.timeMin)}
          disabled={!cfg.enabled}
          onChange={(e) => setCfg((c) => ({ ...c, timeMin: fromHHMM(e.target.value, c.timeMin) }))}
          style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", color: bg.text, fontSize: 12.5 }}
        />
        <bdi dir="ltr" style={{ color: bg.text, fontWeight: 700 }}>{fmtClock(cfg.timeMin, settings)}</bdi>
      </div>

      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", opacity: cfg.enabled ? 1 : 0.55 }}>{DAYS.map(chip)}</div>

      <div style={{ fontSize: 11, color: bg.muted }}>
        {ar
          ? "الأسبوع يبدأ السبت والويك اند الجمعة بس، فالجمعة مقفولة إلا لو شغلتها. التطبيق ملهوش مجدول في الخلفية، فالتذكير بيظهر أول مرة تفتح التطبيق بعد الوقت ده، ومش بيضيع لو كان مقفول."
          : "The week starts Saturday and Friday is the weekend, so Friday is off unless you switch it on. There is no background scheduler, so the nudge appears the first time you open the app after that time, and nothing is lost if the app was closed."}
      </div>
    </div>
  );
}
