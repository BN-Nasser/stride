import { reminderSnoozeUntilFor } from "@stride/shared";
import { fmtStoredTime } from "../../utils/timeDisplay";

// Item 1 follow-up (touch 53): pure model for the actionable reminder popup.
// All labels and the Done / Snooze / Start Focus intents live here so node
// tests can exercise them directly; the JSX component only renders them.
// Real click simulation is NOT RUN (no DOM library in the repo, by decision).

export const CODE_LABELS = {
  at_time: ["At time", "في الموعد"],
  "15m": ["15 min before", "قبل 15 دقيقة"],
  "60m": ["1 hour before", "قبل ساعة"],
  "1d": ["1 day before", "قبل يوم"],
  at_end: ["Time ended", "انتهى الوقت"],
};

// Snooze choices offered by the popup, in display order.
export const SNOOZE_OPTIONS = [
  ["10m", "10 min", "10 د"],
  ["1h", "1 hour", "1 ساعة"],
  ["tomorrow9", "Tomorrow 9:00", "غدًا 9:00"],
];

export function codeLabelFor(code, isRTL) {
  return (CODE_LABELS[code] || ["Reminder", "تذكير"])[isRTL ? 1 : 0];
}

export function snoozeOptionLabel(opt, isRTL) {
  const row = SNOOZE_OPTIONS.find(([o]) => o === opt);
  return row ? (isRTL ? row[2] : row[1]) : null;
}

// Body segments render wrapped in bdi so times and places keep their
// direction inside RTL alerts.
export function popupBodySegments(body) {
  return String(body).split(" • ");
}

// 12h AM/PM by default; honors settings.timeFormat when the user picked 24h.
export function fmtBodySegment(seg, settings) {
  if (!/^\d{1,2}:\d{2}$/.test(seg)) return seg;
  const s = settings || {};
  return fmtStoredTime(seg, { ...s, timeFormat: (s && s.timeFormat) || "12h" });
}

// Pure intents for the three actions. The host applies the side effects
// (toggle task, start focus, persist snooze + re-arm the reminded set).
export function popupDoneAction(alert) {
  return { type: "done", taskId: alert.taskId };
}

export function popupFocusAction(alert) {
  return { type: "focus", taskId: alert.taskId };
}

export function popupSnoozeAction(alert, opt, nowMs) {
  return { type: "snooze", key: alert.key, opt, untilMs: reminderSnoozeUntilFor(opt, nowMs), rearmKey: alert.key };
}
