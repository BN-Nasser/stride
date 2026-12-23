// P04: achievements. Recomputed from the data the app already has (finished tasks,
// days in a row, focus time, notes, habit check-ins), so nothing extra is stored and
// a badge cannot drift away from what actually happened.
import React, { useMemo } from "react";
import { achievementLevel, achievementList, achievementScore, completionStats, habitValueDone } from "@stride/shared";

export default function AchievementsPanel({ cs, accent, isMobile, isAr, tasks, noteCount = 0, totalFocusSecs = 0, habHist = {}, habitDefs = [] }) {
  const done = useMemo(() => completionStats(tasks || []), [tasks]);
  const habitChecks = useMemo(() => {
    const targets = Object.fromEntries((habitDefs || []).map((h) => [h && h.id, h && h.target]));
    let n = 0;
    for (const day of Object.values(habHist || {})) {
      if (!day || typeof day !== "object") continue;
      for (const [id, value] of Object.entries(day)) {
        try { if (habitValueDone(value, targets[id])) n += 1; } catch { /* unknown value shape: skip the cell */ }
      }
    }
    return n;
  }, [habHist, habitDefs]);

  const list = useMemo(() => achievementList({
    tasksDone: done.tasksDone,
    bestDayDone: done.bestDayDone,
    streakDays: done.streakDays,
    focusMinutes: Math.floor(Math.max(0, Number(totalFocusSecs) || 0) / 60),
    notes: Math.max(0, Number(noteCount) || 0),
    habitChecks,
  }), [done, totalFocusSecs, noteCount, habitChecks]);

  const score = achievementScore(list);
  const level = achievementLevel(score);
  const unlocked = list.filter((a) => a.unlocked).length;

  const card = { background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, marginBottom: 24 };

  return (
    <section style={card} data-testid="achievements-panel" aria-label={isAr ? "الإنجازات" : "Achievements"}>
      <div style={{ display: "flex", alignItems: "baseline", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: cs.text, flex: 1 }}>{isAr ? "الإنجازات" : "Achievements"}</div>
        <bdi dir="ltr" style={{ fontSize: 12, color: cs.muted }}>
          {isAr ? `${unlocked} من ${list.length} · ${score} نقطة` : `${unlocked} of ${list.length} · ${score} points`}
        </bdi>
      </div>
      <div style={{ height: 6, borderRadius: 999, background: cs.surface, overflow: "hidden", marginBottom: 14 }} aria-hidden="true">
        <div style={{ width: `${Math.min(100, (level.intoLevel / 50) * 100)}%`, height: "100%", background: accent }} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fit,minmax(160px,1fr))", gap: 8 }}>
        {list.map((a) => (
          <div
            key={a.id}
            style={{
              border: `1px solid ${a.unlocked ? `${accent}88` : cs.border}`,
              background: a.unlocked ? `${accent}14` : cs.surface,
              borderRadius: 12,
              padding: "9px 10px",
              display: "flex",
              flexDirection: "column",
              gap: 4,
              opacity: a.unlocked ? 1 : 0.78,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 999, background: a.unlocked ? accent : cs.border, flex: "0 0 auto" }} />
              <span style={{ fontSize: 12.5, fontWeight: 700, color: cs.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{isAr ? a.labelAr : a.label}</span>
            </div>
            <div style={{ fontSize: 11, color: cs.muted }}>{isAr ? a.hintAr : a.hint}</div>
            <div style={{ height: 4, borderRadius: 999, background: cs.card, overflow: "hidden" }} aria-hidden="true">
              <div style={{ width: `${Math.min(100, (a.value / a.target) * 100)}%`, height: "100%", background: a.unlocked ? accent : `${accent}66` }} />
            </div>
            <bdi dir="ltr" style={{ fontSize: 10.5, color: cs.muted }}>{a.value}/{a.target}</bdi>
          </div>
        ))}
      </div>
    </section>
  );
}
