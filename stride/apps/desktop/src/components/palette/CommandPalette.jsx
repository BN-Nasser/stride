// P01: command palette overlay (Ctrl/Cmd+K). Actions come from the parent; ranking
// is the shared filterPaletteActions (en+ar). A non-empty query also offers a
// "create task" row that runs through the shared quickAdd parser, so dates,
// times, priorities and #tags behave exactly like the quick-add bar.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { filterPaletteActions, parseQuickAdd } from "@stride/shared";

export default function CommandPalette({ open, onClose, onRun, actions, createLabel, hint, placeholder, parseSummaryPrefix, priorityLabels, createGroupLabel, bg, accent, isRTL, seedQuery = "" }) {
  const [query, setQuery] = useState(seedQuery);
  const [sel, setSel] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery(seedQuery);
      setSel(0);
      const h = setTimeout(() => inputRef.current?.focus?.(), 30);
      return () => clearTimeout(h);
    }
  }, [open, seedQuery]);

  const results = useMemo(() => filterPaletteActions(actions, query), [actions, query]);
  const createRow = useMemo(() => {
    const q = query.trim();
    return q ? { action: { id: "__create", label: `${createLabel}: "${q.length > 60 ? q.slice(0, 60) + "…" : q}"`, group: "create", hint: "↵" }, score: 999 } : null;
  }, [query, createLabel]);
  // Display-only group heading: the create row carries the internal id "create"; show the localized label.
  const groupHead = (g) => (g === "create" && createGroupLabel ? createGroupLabel : g);
  const rows = useMemo(() => (createRow ? [createRow, ...results] : results), [createRow, results]);

  // Live parse summary (date/time/priority/tags the parser found), so the user
  // sees what a create would save before pressing Enter.
  const parsed = useMemo(() => {
    const q = query.trim();
    if (!q) return null;
    try {
      const r = parseQuickAdd(q, { now: new Date() });
      const bits = [];
      // In RTL, wrap numeric values in a left-to-right isolate so 2026-12-02 / 17:00 keep their digit order.
      const ltr = (s) => (isRTL ? "\u2066" + s + "\u2069" : s);
      if (r.dueDate) bits.push(`${parseSummaryPrefix.date}: ${ltr(r.dueDate)}`);
      if (r.dueTime) bits.push(`${parseSummaryPrefix.time}: ${ltr(r.dueTime)}`);
      if (r.priority) bits.push(`${parseSummaryPrefix.priority}: ${(priorityLabels && priorityLabels[r.priority]) || r.priority}`);
      if (r.tags.length) bits.push(r.tags.map((x) => "#" + x).join(" "));
      return bits.length ? bits.join("  ·  ") : null;
    } catch { return null; }
  }, [query, parseSummaryPrefix, priorityLabels, isRTL]);

  useEffect(() => { if (sel >= rows.length) setSel(Math.max(0, rows.length - 1)); }, [rows.length, sel]);

  if (!open) return null;
  const run = (row) => {
    if (!row) return;
    onRun(row.action.id, query.trim());
    onClose();
  };
  const onKey = (e) => {
    if (e.nativeEvent?.isComposing) return;
    if (e.key === "Escape") { e.preventDefault(); onClose(); }
    else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(rows.length - 1, s + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); run(rows[sel]); }
  };

  let lastGroup = null;
  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 1200, background: "rgba(0,0,0,0.45)", display: "flex", justifyContent: "center", alignItems: "flex-start", paddingTop: "12vh" }}>
      <div dir={isRTL ? "rtl" : "ltr"} onClick={(e) => e.stopPropagation()} style={{ width: "min(560px, 92vw)", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, boxShadow: "0 18px 50px rgba(0,0,0,0.5)", overflow: "hidden" }}>
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => { setQuery(e.target.value); setSel(0); }}
          onKeyDown={onKey}
          placeholder={placeholder}
          style={{ width: "100%", boxSizing: "border-box", background: "transparent", border: "none", outline: "none", color: bg.text, fontSize: 15, padding: "14px 16px", borderBottom: `1px solid ${bg.border}` }}
        />
        {parsed && <div style={{ padding: "6px 16px", fontSize: 12, color: bg.text, borderBottom: `1px solid ${bg.border}`, borderInlineStart: `3px solid ${accent}` }}>{parsed}</div>}
        <div style={{ maxHeight: "46vh", overflowY: "auto", padding: 6 }}>
          {rows.length === 0 && <div style={{ padding: "14px 16px", color: bg.muted, fontSize: 13 }}>{hint}</div>}
          {rows.map((row, i) => {
            const g = row.action.group;
            const head = g !== lastGroup ? groupHead(g) : null;
            lastGroup = g;
            const active = i === sel;
            return (
              <React.Fragment key={row.action.id}>
                {head && <div style={{ padding: "8px 10px 4px", fontSize: 11, fontWeight: 700, letterSpacing: 0.4, textTransform: "uppercase", color: bg.muted }}>{head}</div>}
                <div
                  onMouseEnter={() => setSel(i)}
                  onClick={() => run(row)}
                  style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 12px", borderRadius: 8, cursor: "pointer", fontSize: 14, color: bg.text, background: active ? bg.hover : "transparent" }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.action.label}</span>
                  {row.action.hint && <span style={{ fontSize: 11, color: active ? bg.text : bg.muted, flexShrink: 0 }}>{row.action.hint}</span>}
                </div>
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
