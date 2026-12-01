import React, { useState } from "react";
import { readReminderPrefs, writeReminderPrefs, setQuietHoursInPrefs } from "../../utils/stores/reminderPrefsStore";

// Item 1 (T10/T11/Y12): device-local quiet hours for the constant reminder nag.
// Stored under stride_local_ so it never syncs; defaults to 22:00 to 08:00.
const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const fromHHMM = (v, fb) => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(v || ""));
  return m ? Number(m[1]) * 60 + Number(m[2]) : fb;
};

export default function ReminderQuietRow({ bg, isRTL }) {
  const [prefs, setPrefs] = useState(() => readReminderPrefs());
  const q = prefs.quiet;
  const update = (patch) => {
    const next = writeReminderPrefs(setQuietHoursInPrefs(prefs, { ...q, ...patch }));
    setPrefs(next);
  };
  const inputStyle = {
    background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "5px 7px",
    color: bg.text, fontSize: 12, colorScheme: "auto",
  };
  return (
    <div data-testid="reminder-quiet-row" dir={isRTL ? "rtl" : "ltr"} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 9px", fontSize: 12, flexWrap: "wrap" }}>
      <label style={{ display: "flex", alignItems: "center", gap: 8, color: bg.text, cursor: "pointer" }}>
        <input data-testid="reminder-quiet-enabled" type="checkbox" checked={q.enabled} onChange={e => update({ enabled: e.target.checked })} />
        <span>{isRTL ? "ساعات الهدوء للتذكير المستمر" : "Quiet hours for constant reminders"}</span>
      </label>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, color: bg.muted }}>
        <input data-testid="reminder-quiet-start" type="time" value={toHHMM(q.startMin)} disabled={!q.enabled} onChange={e => update({ startMin: fromHHMM(e.target.value, q.startMin) })} style={inputStyle} />
        <span>{isRTL ? "إلى" : "to"}</span>
        <input data-testid="reminder-quiet-end" type="time" value={toHHMM(q.endMin)} disabled={!q.enabled} onChange={e => update({ endMin: fromHHMM(e.target.value, q.endMin) })} style={inputStyle} />
      </span>
    </div>
  );
}
