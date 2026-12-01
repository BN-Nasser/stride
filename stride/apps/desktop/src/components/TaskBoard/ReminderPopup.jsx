import React, { useState } from "react";
import { LucideIcon } from "../icons/Icons";
import { fmtStoredTime } from "../../utils/timeDisplay";

// Item 1 (T10/T11/Y12): actionable reminder popup. OS notifications cannot
// carry buttons on Linux or Windows, so Done / Snooze / Start Focus live here.
const CODE_LABELS = {
  at_time: ["At time", "في الموعد"],
  "15m": ["15 min before", "قبل 15 دقيقة"],
  "60m": ["1 hour before", "قبل ساعة"],
  "1d": ["1 day before", "قبل يوم"],
  at_end: ["Time ended", "انتهى الوقت"],
};

export default function ReminderPopup({ alert, bg, accent, isRTL, settings, onDone, onStartFocus, onSnooze, onDismiss }) {
  const [snoozeOpen, setSnoozeOpen] = useState(false);
  if (!alert) return null;
  // 12h AM/PM by default; honors settings.timeFormat when the user picked 24h.
  const fmtSeg = (seg) => (/^\d{1,2}:\d{2}$/.test(seg) ? fmtStoredTime(seg, { ...(settings || {}), timeFormat: (settings && settings.timeFormat) || "12h" }) : seg);
  const codeLabel = (CODE_LABELS[alert.code] || ["Reminder", "تذكير"])[isRTL ? 1 : 0];
  const btn = {
    display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 9, cursor: "pointer",
    fontSize: 12, fontWeight: 700, padding: "7px 10px", border: `1px solid ${bg.border}`,
    background: bg.surface, color: bg.text, transition: "all .15s",
  };
  return (
    <div data-testid="reminder-popup" dir={isRTL ? "rtl" : "ltr"} style={{
      position: "fixed", bottom: 86, insetInlineEnd: 16, width: 340, maxWidth: "calc(100vw - 32px)",
      background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: 14,
      boxShadow: "0 20px 48px #0007", zIndex: 260, color: bg.text,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ width: 30, height: 30, borderRadius: 9, display: "inline-flex", alignItems: "center", justifyContent: "center", background: accent + "1e", border: `1px solid ${accent}44`, flexShrink: 0 }}>
          <LucideIcon name="bell" size={15} color={accent} />
        </span>
        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 0.4, color: bg.muted, textTransform: "uppercase" }}>
          {isRTL ? "تذكير" : "Reminder"}
        </span>
        <span data-testid="reminder-popup-code" style={{ fontSize: 10, fontWeight: 700, color: accent, background: accent + "1a", border: `1px solid ${accent}44`, borderRadius: 999, padding: "2px 8px" }}>
          {codeLabel}
        </span>
        <button data-testid="reminder-popup-close" onClick={onDismiss} aria-label={isRTL ? "إغلاق" : "Dismiss"} style={{ marginInlineStart: "auto", width: 26, height: 26, borderRadius: 7, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
          <LucideIcon name="x" size={13} />
        </button>
      </div>
      <div data-testid="reminder-popup-title" style={{ fontSize: 14, fontWeight: 800, marginBottom: 3, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{alert.title}</div>
      {alert.body ? (
        <div data-testid="reminder-popup-body" style={{ fontSize: 12, color: bg.muted, marginBottom: 10 }}>
          {String(alert.body).split(" • ").map((seg, i, arr) => (
            <React.Fragment key={i}><bdi>{fmtSeg(seg)}</bdi>{i < arr.length - 1 ? " • " : null}</React.Fragment>
          ))}
        </div>
      ) : <div style={{ marginBottom: 10 }} />}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button data-testid="reminder-popup-done" onClick={onDone} style={{ ...btn, background: accent, border: "none", color: "#101426" }}>
          <LucideIcon name="check" size={13} color="#101426" />
          <span>{isRTL ? "تم" : "Done"}</span>
        </button>
        <button data-testid="reminder-popup-focus" onClick={onStartFocus} style={btn}>
          <LucideIcon name="timer" size={13} color={accent} />
          <span>{isRTL ? "بدء التركيز" : "Start Focus"}</span>
        </button>
        <button data-testid="reminder-popup-snooze" onClick={() => setSnoozeOpen(v => !v)} style={{ ...btn, border: `1px solid ${snoozeOpen ? accent : bg.border}`, color: snoozeOpen ? accent : bg.text }}>
          <LucideIcon name="alarm-clock" size={13} color={snoozeOpen ? accent : bg.muted} />
          <span>{isRTL ? "تأجيل" : "Snooze"}</span>
        </button>
      </div>
      {snoozeOpen && (
        <div data-testid="reminder-popup-snooze-opts" style={{ display: "flex", gap: 6, marginTop: 8 }}>
          {[["10m", isRTL ? "10 د" : "10 min"], ["1h", isRTL ? "1 ساعة" : "1 hour"], ["tomorrow9", isRTL ? "غدًا 9:00" : "Tomorrow 9:00"]].map(([opt, label]) => (
            <button key={opt} data-testid={`reminder-popup-snooze-${opt}`} onClick={() => onSnooze(opt)} style={{ ...btn, flex: 1, justifyContent: "center", color: bg.text, border: `1px solid ${accent}55`, background: accent + "12" }}>
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
