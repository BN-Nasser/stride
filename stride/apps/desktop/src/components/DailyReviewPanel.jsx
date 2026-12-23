// MOH-130: plan the day and review it. Read-only on purpose - the shared model
// (planDay/reviewDay) only counts and orders, so nothing here moves or edits a task.
import React, { useMemo, useState } from "react";
import { planDay, reviewDay } from "@stride/shared";

const fmtMinutes = (min, ar) => {
  const m = Math.max(0, Math.round(min || 0));
  if (m < 60) return ar ? `${m} د` : `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  if (!rest) return ar ? `${h} س` : `${h} h`;
  return ar ? `${h} س ${rest} د` : `${h} h ${rest} min`;
};

export default function DailyReviewPanel({ tasks, day, cs, accent, isMobile, lang, capacityMin = 480, nudge = null }) {
  const ar = lang === "ar";
  const [mode, setMode] = useState(null); // null | "plan" | "review"
  const plan = useMemo(() => planDay(tasks || [], day, capacityMin), [tasks, day, capacityMin]);
  const review = useMemo(() => reviewDay(tasks || [], day), [tasks, day]);

  const card = { background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 16, padding: isMobile ? 12 : 14, marginBottom: 14 };
  const pill = (id, label) => {
    const on = mode === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => setMode(on ? null : id)}
        aria-pressed={on}
        style={{ border: `1px solid ${on ? accent : cs.border}`, background: on ? `${accent}22` : cs.surface, color: on ? accent : cs.text, borderRadius: 999, padding: "5px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}
      >
        {label}
      </button>
    );
  };
  const stat = (label, value, tone) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 74 }}>
      <bdi dir="ltr" style={{ fontSize: 16, fontWeight: 800, color: tone || cs.text }}>{value}</bdi>
      <span style={{ fontSize: 11, color: cs.muted }}>{label}</span>
    </div>
  );
  const row = (t, extra) => (
    <div key={t.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 0", borderTop: `1px solid ${cs.border}55` }}>
      <span style={{ flex: 1, fontSize: 12.5, color: cs.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</span>
      {extra ? <span style={{ fontSize: 11, color: cs.muted }}>{extra}</span> : null}
    </div>
  );

  return (
    <section style={card} aria-label={ar ? "خطة اليوم والمراجعة" : "Plan and review your day"} data-testid="daily-review-panel">
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 120 }}>
          <div style={{ fontSize: 13.5, fontWeight: 800, color: cs.text }}>{ar ? "يومك" : "Your day"}</div>
          <div style={{ fontSize: 11, color: cs.muted }}>{ar ? "خطّط قبل ما تبدأ، وراجع قبل ما تقفل." : "Plan before you start, review before you stop."}</div>
        </div>
        {pill("plan", ar ? "خطّط" : "Plan")}
        {pill("review", ar ? "راجع" : "Review")}
      </div>

      {nudge && nudge.open && mode === null && (
        <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", background: `${accent}14`, border: `1px solid ${accent}55`, borderRadius: 10, padding: "8px 10px" }} data-testid="review-nudge">
          <span style={{ flex: 1, minWidth: 140, fontSize: 12.5, color: cs.text }}>
            {ar ? "وقت ما تخطّط يومك؟" : "Time to plan your day?"}
          </span>
          <button type="button" onClick={() => { setMode("plan"); nudge.dismiss(); }}
            style={{ border: "none", background: accent, color: "#fff", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>
            {ar ? "خطّط" : "Plan"}
          </button>
          <button type="button" onClick={() => nudge.dismiss()}
            style={{ border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, borderRadius: 8, padding: "6px 10px", fontSize: 12, cursor: "pointer" }}>
            {ar ? "بعدين" : "Not now"}
          </button>
        </div>
      )}

      {mode === "plan" && (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 6 }}>
            {stat(ar ? "متأخر" : "Overdue", plan.overdue.length, plan.overdue.length ? "#ef4444" : cs.text)}
            {stat(ar ? "النهاردة" : "Due today", plan.dueToday.length)}
            {stat(ar ? "الوقت المخطط" : "Planned", fmtMinutes(plan.plannedMin, ar))}
            {stat(ar ? "فاضي" : "Room left", fmtMinutes(Math.max(0, plan.capacityMin - plan.plannedMin), ar))}
          </div>
          {plan.overByMin > 0 && (
            <div style={{ fontSize: 11.5, color: "#f59e0b", marginBottom: 6 }}>
              {ar ? `أكتر من طاقتك بـ ${fmtMinutes(plan.overByMin, true)}` : `Over your ${fmtMinutes(plan.capacityMin, false)} by ${fmtMinutes(plan.overByMin, false)}`}
            </div>
          )}
          {[...plan.overdue, ...plan.dueToday].slice(0, 5).map((t) => row(t, t.estimateMin ? fmtMinutes(t.estimateMin, ar) : null))}
          {plan.overdue.length + plan.dueToday.length === 0 && (
            <div style={{ fontSize: 12, color: cs.muted, padding: "6px 0" }}>{ar ? "مفيش حاجة متأخرة ولا مستحقة النهاردة." : "Nothing overdue and nothing due today."}</div>
          )}
          {plan.candidates.length > 0 && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 11, color: cs.muted, marginBottom: 2 }}>{ar ? "ممكن تضيفه للنهاردة" : "Maybe add to today"}</div>
              {plan.candidates.slice(0, 3).map((t) => row(t))}
            </div>
          )}
          {plan.unestimated > 0 && (
            <div style={{ fontSize: 11, color: cs.muted, marginTop: 6 }}>
              {ar ? `${plan.unestimated} مهمة من غير تقدير وقت، فالرقم أقل من الحقيقة.` : `${plan.unestimated} of these have no time estimate, so the total is a floor.`}
            </div>
          )}
        </div>
      )}

      {mode === "review" && (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 8 }}>
            {stat(ar ? "خلصت" : "Done", review.completed.length, accent)}
            {stat(ar ? "لسه مفتوح" : "Still open", review.stillOpen.length)}
            {stat(ar ? "نسبة الإنجاز" : "Completion", `${review.completionPct}%`)}
          </div>
          <div style={{ height: 6, borderRadius: 999, background: cs.surface, overflow: "hidden", marginBottom: 8 }} aria-hidden="true">
            <div style={{ width: `${Math.max(0, Math.min(100, review.completionPct))}%`, height: "100%", background: accent }} />
          </div>
          {review.completed.slice(0, 3).map((t) => row(t))}
          {review.stillOpen.length > 0 && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontSize: 11, color: cs.muted, marginBottom: 2 }}>{ar ? "لسه محتاج شغل" : "Still needs work"}</div>
              {review.stillOpen.slice(0, 3).map((t) => row(t))}
            </div>
          )}
          {review.completed.length + review.stillOpen.length === 0 && (
            <div style={{ fontSize: 12, color: cs.muted }}>{ar ? "مفيش حاجة مسجلة على اليوم ده." : "Nothing was planned for this day."}</div>
          )}
        </div>
      )}
    </section>
  );
}
