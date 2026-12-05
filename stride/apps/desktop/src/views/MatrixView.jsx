import React, { useMemo } from "react";
import { buildMatrix, matrixViewFromPrefs, MATRIX_PRIORITIES, MATRIX_URGENT_DAYS, QUADRANTS } from "@stride/shared";
import { toDateKey } from "../utils/helpers";
import { useMatrixPrefs } from "../utils/stores/modulesStore";

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PRIO_EN = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
const PRIO_AR = { low: "منخفضة", medium: "متوسطة", high: "عالية", urgent: "عاجلة" };
const PRIO_DOT = { low: "#64748b", medium: "#3b82f6", high: "#f59e0b", urgent: "#ef4444" };
// Overdue date color that stays readable on the chip surface in light and dark themes.
const _lum = (h) => { const m = /^#([0-9a-f]{6})/i.exec(String(h || "")); if (!m) return null; const c = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const _ratio = (a, b) => { const x = _lum(a), y = _lum(b); if (x == null || y == null) return 0; const [hi, lo] = x > y ? [x, y] : [y, x]; return (hi + 0.05) / (lo + 0.05); };
const overdueColor = (surface) => (_ratio("#f87171", surface) >= 4.5 ? "#f87171" : "#b91c1c");

const TONE = { 1: "#ef4444", 2: "#3b82f6", 3: "#f59e0b", 4: "#64748b" };

// Eisenhower matrix: open tasks sorted into four boxes by two rules (what is important, what is urgent).
// Read only: it never edits a task or a due date. Clicking a task opens it in the side panel.
export function MatrixView({ cs, accent, isMobile, settings, tasks, setSidebarSelection }) {
  const isAr = settings && settings.lang === "ar";
  const [prefs, setPrefs] = useMatrixPrefs();
  const view = useMemo(() => matrixViewFromPrefs(prefs), [prefs]);
  const today = toDateKey(new Date());
  const open = useMemo(() => (tasks || []).filter((t) => t && !t.done), [tasks]);
  const byId = useMemo(() => new Map(open.map((t) => [t.id, t])), [open]);
  const q = useMemo(() => buildMatrix(view, open, today), [view, open, today]);
  const num = (n) => (isAr ? String(n).replace(/\d/g, (d) => AR_DIGITS[d]) : String(n));
  const sel = { background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "6px 8px", color: cs.text, fontSize: 12, fontWeight: 700 };
  const urgentLabel = (d) => (d === 0 ? (isAr ? "اليوم أو متأخرة" : "Today or overdue") : isAr ? (d === 1 ? "خلال يوم" : d === 2 ? "خلال يومين" : `خلال ${num(d)} أيام`) : `Within ${d} day${d === 1 ? "" : "s"}`);

  return (
    <div dir={isAr ? "rtl" : "ltr"} data-testid="matrix-view" style={{ display: "flex", flexDirection: "column", gap: 16, padding: isMobile ? 0 : "8px 4px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 22, fontWeight: 900, color: cs.text }}>{isAr ? "مصفوفة أيزنهاور" : "Eisenhower matrix"}</div>
          <div style={{ fontSize: 12, color: cs.muted, marginTop: 2 }}>{isAr ? "مهامك المفتوحة مرتبة حسب الأهمية والاستعجال. للعرض فقط، لا تغيّر أي مهمة." : "Your open tasks sorted by importance and urgency. View only, it never changes a task."}</div>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 11, color: cs.muted, fontWeight: 700 }}>
            {isAr ? "مهمة إذا الأولوية" : "Important when priority is"}
            <select data-testid="matrix-important" value={prefs.importantAtLeast} onChange={(e) => setPrefs({ importantAtLeast: e.target.value })} style={sel}>
              {MATRIX_PRIORITIES.map((p) => <option key={p} value={p}>{(isAr ? PRIO_AR : PRIO_EN)[p]}{p === "urgent" ? "" : isAr ? " أو أعلى" : " or higher"}</option>)}
            </select>
          </label>
          <label style={{ display: "flex", flexDirection: "column", gap: 3, fontSize: 11, color: cs.muted, fontWeight: 700 }}>
            {isAr ? "عاجلة إذا الموعد" : "Urgent when due"}
            <select data-testid="matrix-urgent" value={prefs.urgentDays} onChange={(e) => setPrefs({ urgentDays: Number(e.target.value) })} style={sel}>
              {MATRIX_URGENT_DAYS.map((d) => <option key={d} value={d}>{urgentLabel(d)}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
        {[1, 2, 3, 4].map((n) => {
          const ids = q[n];
          const meta = QUADRANTS[n];
          return (
            <section key={n} data-testid={`matrix-q${n}`} aria-label={isAr ? meta.ar : meta.en} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderTop: `3px solid ${TONE[n]}`, borderRadius: 16, padding: 16, minHeight: 190, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                <div>
                  <div style={{ fontSize: 15, fontWeight: 800, color: cs.text }}>{isAr ? meta.ar : meta.en}</div>
                  <div style={{ fontSize: 11, color: cs.muted }}>{isAr ? meta.hintAr : meta.hintEn}</div>
                </div>
                <div style={{ fontSize: 20, fontWeight: 900, color: cs.text }}>{num(ids.length)}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, overflowY: "auto", maxHeight: 280 }}>
                {ids.length === 0 && <div style={{ fontSize: 12, color: cs.muted, padding: "10px 0" }}>{isAr ? "لا توجد مهام هنا." : "No tasks here."}</div>}
                {ids.map((id) => {
                  const t = byId.get(id);
                  if (!t) return null;
                  const p = ["low", "medium", "high", "urgent"].includes(t.priority) ? t.priority : "low";
                  return (
                    <button key={id} type="button" onClick={() => setSidebarSelection && setSidebarSelection({ type: "task", id })}
                      style={{ display: "flex", alignItems: "center", gap: 8, textAlign: "start", background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 10, padding: "8px 10px", color: cs.text, cursor: "pointer", fontSize: 13 }}>
                      <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 99, background: PRIO_DOT[p], flexShrink: 0 }} />
                      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600 }}>{t.title || (isAr ? "بدون عنوان" : "Untitled")}</span>
                      {t.dueDate && <span dir="ltr" style={{ fontSize: 11, color: t.dueDate < today ? overdueColor(cs.surface) : cs.muted, flexShrink: 0 }}>{t.dueDate}</span>}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
