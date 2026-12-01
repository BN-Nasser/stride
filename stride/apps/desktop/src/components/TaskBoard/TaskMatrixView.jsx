// Stage 7b Batch 1 (V06): Eisenhower matrix view. READ-ONLY first cut: the
// classification rules come from the shared DEFAULT_MATRIX_VIEW (important =
// priority high or urgent; urgent = due within 2 days, overdue counts).
// Editable saved rules and drag-to-reclassify (patchToReach) stay upstream
// until a rules-storage decision.
import React, { useMemo } from "react";
import { buildMatrix, DEFAULT_MATRIX_VIEW } from "@stride/shared";
import { toDateKey } from "../../utils/helpers";

const QUADRANTS = [
  { id: 1, en: "Do first", ar: "افعلها أولًا", hintEn: "Urgent and important", hintAr: "عاجلة ومهمة" },
  { id: 2, en: "Plan it", ar: "خطط لها", hintEn: "Important, not urgent", hintAr: "مهمة وغير عاجلة" },
  { id: 3, en: "Urgent", ar: "عاجلة", hintEn: "Urgent, not important", hintAr: "عاجلة وغير مهمة" },
  { id: 4, en: "Later", ar: "لاحقًا", hintEn: "Neither", hintAr: "لا عاجلة ولا مهمة" },
];

export default function TaskMatrixView({ tasks, bg, accent, isRTL, onSelectTask }) {
  const todayKey = toDateKey();
  const byId = useMemo(() => new Map((tasks || []).map((x) => [x.id, x])), [tasks]);
  const quadrants = useMemo(
    () =>
      buildMatrix(
        DEFAULT_MATRIX_VIEW,
        (tasks || []).map((tk) => ({
          id: tk.id,
          done: tk.status === "done" || tk.done === true,
          priority: tk.priority,
          dueDate: tk.dueDate,
          tags: tk.tags || [],
          folderId: tk.folderId,
        })),
        todayKey
      ),
    [tasks, todayKey]
  );

  return (
    <div>
      <div style={{ fontSize: 11, color: bg.muted, margin: "2px 0 8px" }}>
        {isRTL
          ? "القاعدة: مهمة = أولوية عالية، عاجلة = تستحق خلال يومين (المتأخرة عاجلة). التعديل بالسحب لاحقًا."
          : "Rules: important = high priority, urgent = due within 2 days (overdue counts). Drag editing comes later."}
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        {QUADRANTS.map((qd) => {
          const ids = quadrants[qd.id] || [];
          return (
            <div
              key={qd.id}
              data-testid={`matrix-q${qd.id}`}
              style={{
                background: bg.card,
                border: `1px solid ${bg.border}33`,
                borderRadius: 12,
                padding: 10,
                minHeight: 120,
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8 }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: qd.id === 1 ? "#ef4444" : qd.id === 2 ? accent : qd.id === 3 ? "#f59e0b" : bg.muted }}>
                    {isRTL ? qd.ar : qd.en}
                  </div>
                  <div style={{ fontSize: 10, color: bg.muted }}>{isRTL ? qd.hintAr : qd.hintEn}</div>
                </div>
                <div style={{ fontSize: 11, color: bg.muted }}>{ids.length}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                {ids.length === 0 && (
                  <div style={{ fontSize: 11, color: bg.muted, opacity: 0.6, padding: "8px 0" }}>
                    {isRTL ? "لا مهام" : "No tasks"}
                  </div>
                )}
                {ids.map((id) => {
                  const task = byId.get(id);
                  if (!task) return null;
                  return (
                    <button
                      key={id}
                      onClick={() => onSelectTask?.(task)}
                      style={{
                        textAlign: isRTL ? "right" : "left",
                        background: bg.surface,
                        border: `1px solid ${bg.border}22`,
                        borderRadius: 8,
                        padding: "6px 8px",
                        color: bg.text,
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      {task.title}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
