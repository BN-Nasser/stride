import React, { useMemo } from "react";
import { buildGraphNodes } from "../utils/graphNodes";

const COLUMN_ORDER = ["course", "session", "task", "subtask", "habit"];
const TYPE_COLORS = { course: "#3b82f6", session: "#f59e0b", task: "#22c55e", subtask: "#84cc16", habit: "#a855f7" };
const TYPE_R = { course: 11, session: 8, task: 10, subtask: 7, habit: 10 };

// Deterministic column layout of the real nodes (see utils/graphNodes):
// every drawn node is a real task/course/session/habit/subtask and every
// line is a real containment or shared-tag relation.
export function GraphView({
  progress, bg, accent, courses, habits, todayHabits, tasks, graphSettings, isRTL,
}) {
  const { nodes, links, counts, prefs } = useMemo(
    () => buildGraphNodes({ tasks, courses, habits, prefs: graphSettings, progress, todayHabits }),
    [tasks, courses, habits, graphSettings, progress, todayHabits]
  );

  const columns = COLUMN_ORDER.filter(type => nodes.some(n => n.type === type));
  const perColumn = columns.map(type => nodes.filter(n => n.type === type));
  const maxRows = Math.max(1, ...perColumn.map(col => col.length));
  const height = Math.max(460, Math.min(760, maxRows * 52 + 90));
  const W = 1000;
  const pos = new Map();
  perColumn.forEach((col, ci) => {
    const x = columns.length === 1 ? W / 2 : 90 + (ci * (W - 220)) / (columns.length - 1);
    col.forEach((node, i) => {
      const y = col.length === 1 ? height / 2 : 56 + (i * (height - 112)) / Math.max(1, col.length - 1);
      pos.set(node.id, { x, y });
    });
  });
  const labelOf = (node) => node.label.length > 26 ? node.label.slice(0, 25) + "…" : node.label;

  return (
    <div data-testid="graph-view" data-node-count={counts.total} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "6px 8px" }}>
      {prefs.showCompletionPanel && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, padding: "4px 2px 2px" }}>
          {[
            { k: "task", l: isRTL ? "مهام" : "Tasks" },
            { k: "course", l: isRTL ? "كورسات" : "Courses" },
            { k: "session", l: isRTL ? "جلسات" : "Sessions" },
            { k: "habit", l: isRTL ? "عادات" : "Habits" },
            { k: "subtask", l: isRTL ? "مهام فرعية" : "Subtasks" },
          ].filter(x => counts[x.k] > 0).map(x => (
            <span key={x.k} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: bg.muted, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "4px 8px", fontVariantNumeric: "tabular-nums" }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: TYPE_COLORS[x.k], flexShrink: 0 }} />
              {x.l} {counts[x.k]}
            </span>
          ))}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: bg.muted, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "4px 8px", fontVariantNumeric: "tabular-nums" }}>
            {isRTL ? "منجز" : "Done"} {counts.done} / {counts.total}
          </span>
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${height}`} style={{ width: "100%", height: "auto", display: "block" }} role="img" aria-label={isRTL ? "رسم العقد" : "Graph"}>
        {links.map((l, i) => {
          const a = pos.get(l.source); const b = pos.get(l.target);
          if (!a || !b) return null;
          return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={l.kind === "tag" ? accent : bg.border} strokeWidth={l.kind === "tag" ? 1.6 : 1.2} strokeDasharray={l.kind === "tag" ? "5 4" : undefined} opacity={0.85} />;
        })}
        {nodes.map(node => {
          const p = pos.get(node.id);
          const color = node.done ? "#16a34a" : TYPE_COLORS[node.type];
          const r = TYPE_R[node.type] || 9;
          return (
            <g key={node.id}>
              <circle cx={p.x} cy={p.y} r={r} fill={color} fillOpacity={node.done ? 0.35 : 0.9} stroke={color} strokeWidth={2} />
              {node.done && <path d={`M ${p.x - 4} ${p.y} l 3 3 l 5 -6`} fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" />}
              <text x={p.x} y={p.y + r + 15} textAnchor="middle" fontSize={12} fontWeight={600} fill={bg.text}>{labelOf(node)}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
