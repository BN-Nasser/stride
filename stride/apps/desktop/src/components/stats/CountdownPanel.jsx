// Stage 7b Batch 1 (V07): countdown / important dates panel. Data lives in
// the device-local countdownStore (stride_local_countdowns); the day math is
// the shared countdown module. No network, no sync.
import React, { useMemo, useState } from "react";
import {
  sortCountdowns,
  dayCount,
  turningAge,
  nextCountdownOccurrence,
} from "@stride/shared";
import { toDateKey } from "../../utils/helpers";
import {
  useCountdowns,
  COUNTDOWN_TYPES,
  COUNTDOWN_REPEATS,
  COUNTDOWN_SHOW_IN_TODAY,
} from "../../utils/stores/countdownStore";

const TYPE_LABELS = {
  countdown: ["Countdown", "عد تنازلي"],
  holiday: ["Holiday", "مناسبة"],
  birthday: ["Birthday", "عيد ميلاد"],
  anniversary: ["Anniversary", "ذكرى"],
};
const REPEAT_LABELS = { none: ["None", "بدون"], monthly: ["Monthly", "شهري"], yearly: ["Yearly", "سنوي"] };
const SHOW_LABELS = {
  never: ["Never", "أبدًا"],
  dayof: ["On the day", "يومها"],
  "3": ["3 days early", "قبلها بـ3 أيام"],
  "7": ["7 days early", "قبلها بـ7 أيام"],
  always: ["Always", "دائمًا"],
};

export default function CountdownPanel({ lang, bg, accent, isMobile }) {
  const isAr = lang === "ar";
  const [countdowns, setCountdowns] = useCountdowns();
  const todayKey = toDateKey();

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(todayKey);
  const [type, setType] = useState("countdown");
  const [repeat, setRepeat] = useState("none");
  const [countUp, setCountUp] = useState(false);
  const [showInToday, setShowInToday] = useState("never");

  const sorted = useMemo(() => sortCountdowns(countdowns, todayKey), [countdowns, todayKey]);

  const field = {
    background: bg.surface,
    border: `1px solid ${bg.border}33`,
    borderRadius: 8,
    padding: "8px 10px",
    color: bg.text,
    fontSize: 13,
    outline: "none",
  };

  const add = () => {
    const clean = (title || "").trim();
    if (!clean || !date) return;
    const entry = {
      id: `cd_${Date.now()}`,
      title: clean,
      date,
      type,
      repeat: countUp ? "none" : repeat,
      showInToday,
    };
    if (countUp) entry.countUp = true;
    setCountdowns((p) => [entry, ...(Array.isArray(p) ? p : [])]);
    setTitle("");
  };

  const patch = (id, p) =>
    setCountdowns((list) => (Array.isArray(list) ? list.map((c) => (c.id === id ? { ...c, ...p } : c)) : list));
  const remove = (id) =>
    setCountdowns((list) => (Array.isArray(list) ? list.filter((c) => c.id !== id) : list));

  const countLabel = (c) => {
    const n = dayCount(c, todayKey);
    if (c.countUp) return isAr ? `${n} يوم منذ` : `${n} days since`;
    if (n === 0) return isAr ? "اليوم!" : "Today!";
    if (n > 0) return isAr ? `باقي ${n} يوم` : `${n} days left`;
    return isAr ? `منذ ${-n} يوم` : `${-n} days ago`;
  };

  return (
    <div>
      <div
        style={{
          background: "linear-gradient(145deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015))",
          borderRadius: 22,
          border: `1px solid ${bg.border}33`,
          padding: 20,
          marginBottom: 20,
        }}
      >
        <div style={{ fontSize: 13, fontWeight: 800, marginBottom: 12, opacity: 0.7, color: bg.text }}>
          {isAr ? "إضافة تاريخ مهم" : "Add an important date"}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={isAr ? "العنوان" : "Title"}
            style={{ ...field, flex: 2, minWidth: 140 }}
            data-testid="countdown-title"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ ...field, flex: 1, minWidth: 130 }}
            data-testid="countdown-date"
          />
          <select value={type} onChange={(e) => setType(e.target.value)} style={field} data-testid="countdown-type">
            {COUNTDOWN_TYPES.map((x) => (
              <option key={x} value={x}>{isAr ? TYPE_LABELS[x][1] : TYPE_LABELS[x][0]}</option>
            ))}
          </select>
          <select value={repeat} onChange={(e) => setRepeat(e.target.value)} style={field} disabled={countUp} data-testid="countdown-repeat">
            {COUNTDOWN_REPEATS.map((x) => (
              <option key={x} value={x}>{isAr ? REPEAT_LABELS[x][1] : REPEAT_LABELS[x][0]}</option>
            ))}
          </select>
          <select value={showInToday} onChange={(e) => setShowInToday(e.target.value)} style={field} title={isAr ? "الظهور في اليوم" : "Show in Today"} data-testid="countdown-show">
            {COUNTDOWN_SHOW_IN_TODAY.map((x) => (
              <option key={x} value={x}>{isAr ? SHOW_LABELS[x][1] : SHOW_LABELS[x][0]}</option>
            ))}
          </select>
          <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: bg.muted, cursor: "pointer" }}>
            <input type="checkbox" checked={countUp} onChange={(e) => setCountUp(e.target.checked)} data-testid="countdown-countup" />
            {isAr ? "عد تصاعدي" : "Count up"}
          </label>
          <button
            onClick={add}
            data-testid="countdown-add"
            style={{
              background: accent,
              color: "#fff",
              border: "none",
              borderRadius: 8,
              padding: "9px 16px",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {isAr ? "إضافة" : "Add"}
          </button>
        </div>
      </div>

      {sorted.length === 0 && (
        <div style={{ padding: 40, textAlign: "center", opacity: 0.4, fontSize: 13, color: bg.muted }}>
          {isAr ? "لا تواريخ مهمة بعد" : "No important dates yet"}
        </div>
      )}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 10 }}>
        {sorted.map((c) => {
          const age = turningAge(c, todayKey);
          return (
            <div
              key={c.id}
              data-testid={`countdown-${c.id}`}
              style={{
                background: "linear-gradient(145deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015))",
                borderRadius: 16,
                border: `1px solid ${bg.border}33`,
                padding: 14,
                opacity: c.archived ? 0.5 : 1,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 800, display: "flex", alignItems: "center", gap: 5, color: bg.text }}>
                    {c.pinned && (
                      <svg width="11" height="11" viewBox="0 0 24 24" fill={accent} stroke="none" aria-hidden="true">
                        <path d="M16 3l5 5-2.5 1.5-3.5 7-1.5-1.5-2 5.5L9 18l-4.5 2L7 15l-2.5-2.5 5.5-2L8.5 9 16 3z" />
                      </svg>
                    )}
                    {c.title}
                  </div>
                  <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>
                    {(isAr ? TYPE_LABELS[c.type][1] : TYPE_LABELS[c.type][0])}
                    {" · "}
                    {c.countUp ? c.date : nextCountdownOccurrence(c, todayKey)}
                    {age != null ? (isAr ? ` · تتم ${age}` : ` · turning ${age}`) : ""}
                  </div>
                </div>
                <div style={{ fontSize: 16, fontWeight: 900, color: accent, whiteSpace: "nowrap" }}>{countLabel(c)}</div>
              </div>
              <div style={{ display: "flex", gap: 6, marginTop: 10 }}>
                <button onClick={() => patch(c.id, { pinned: !c.pinned })} style={{ background: "none", border: "none", color: bg.muted, cursor: "pointer", fontSize: 11 }}>
                  {c.pinned ? (isAr ? "إلغاء التثبيت" : "Unpin") : (isAr ? "تثبيت" : "Pin")}
                </button>
                <button onClick={() => patch(c.id, { archived: !c.archived })} style={{ background: "none", border: "none", color: bg.muted, cursor: "pointer", fontSize: 11 }}>
                  {c.archived ? (isAr ? "استعادة" : "Unarchive") : (isAr ? "أرشفة" : "Archive")}
                </button>
                <button onClick={() => remove(c.id)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 11, marginInlineStart: "auto" }}>
                  {isAr ? "حذف" : "Delete"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
