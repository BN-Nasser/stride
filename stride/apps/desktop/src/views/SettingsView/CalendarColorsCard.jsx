// Stage 7 Batch B (V05): calendar color rules (list, then tag, then priority;
// first match wins) + per-list visibility. Device-local via
// calendarColorRulesStore; rendering is wired in CalendarView.
import React, { useState } from "react";
import { useCalendarColorRules, addColorRule, removeColorRule, toggleListVisible } from "../../utils/stores/calendarColorRulesStore";

const SWATCHES = ["#3b82f6", "#8b5cf6", "#ec4899", "#ef4444", "#f97316", "#eab308", "#22c55e", "#10b981", "#6b7280"];

export default function CalendarColorsCard({ lang, bg, accent, isMobile, folders }) {
  const [store, setStore] = useCalendarColorRules();
  const [kind, setKind] = useState("list");
  const [key, setKey] = useState("");
  const [color, setColor] = useState(SWATCHES[0]);
  const ar = lang === "ar";

  const card = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 12 };
  const select = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 10px", color: bg.text, fontSize: 12, outline: "none" };
  const btn = { border: "none", background: accent, color: "#fff", borderRadius: 8, padding: "7px 12px", fontSize: 12, cursor: "pointer", fontWeight: 700 };
  const allListIds = (folders || []).map((f) => f.id);

  const keyOptions = kind === "list" ? (folders || []).map((f) => ({ v: f.id, label: f.name }))
    : kind === "priority" ? ["none", "low", "medium", "high"].map((p) => ({ v: p, label: ar ? { none: "بدون", low: "منخفضة", medium: "متوسطة", high: "عالية" }[p] : p }))
    : null;

  const add = () => {
    const k = key.trim(); if (!k) return;
    setStore((s) => addColorRule(s, { kind, key: k, color }));
    setKey("");
  };

  return (
    <div style={card} dir={ar ? "rtl" : "ltr"} data-testid="calendar-colors-card">
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "ألوان التقويم" : "Calendar colors"}</div>
        <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{ar ? "القاعدة الأولى المطابقة تكسب: مسار ثم وسم ثم أولوية. تتزامن القواعد بين أجهزة هذا الحساب عندما يكون خيار \"قواعد ألوان التقويم\" مفعلاً في إعدادات المزامنة." : "First matching rule wins: track, then tag, then priority. Rules sync across this account's devices when \"Calendar color rules\" is on in Sync settings."}</div>
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <select value={kind} onChange={(e) => { setKind(e.target.value); setKey(""); }} style={select}>
          <option value="list">{ar ? "مسار" : "Track"}</option>
          <option value="tag">{ar ? "وسم" : "Tag"}</option>
          <option value="priority">{ar ? "أولوية" : "Priority"}</option>
        </select>
        {keyOptions ? (
          <select value={key} onChange={(e) => setKey(e.target.value)} style={{ ...select, minWidth: 110 }}>
            <option value="">{ar ? "اختر…" : "Pick…"}</option>
            {keyOptions.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
          </select>
        ) : (
          <input value={key} onChange={(e) => setKey(e.target.value)} placeholder={ar ? "اسم الوسم" : "tag name"} style={{ ...select, width: 100 }} />
        )}
        <span style={{ display: "inline-flex", gap: 4 }}>
          {SWATCHES.map((c) => (
            <button key={c} aria-label={c} onClick={() => setColor(c)}
              style={{ width: 16, height: 16, borderRadius: "50%", background: c, border: color === c ? `2px solid ${bg.text}` : "none", cursor: "pointer", padding: 0 }} />
          ))}
        </span>
        <button style={btn} onClick={add}>{ar ? "إضافة قاعدة" : "Add rule"}</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {(store.rules || []).map((r, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "6px 10px" }}>
            <span style={{ width: 12, height: 12, borderRadius: "50%", background: r.color }} />
            <span style={{ flex: 1, fontSize: 12, color: bg.text }}>{r.kind}: {r.kind === "list" ? ((folders || []).find((f) => f.id === r.key)?.name || r.key) : r.key}</span>
            <button aria-label="remove" onClick={() => setStore((s) => removeColorRule(s, i))}
              style={{ border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", padding: 2, display: "inline-flex" }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
            </button>
          </div>
        ))}
        {!(store.rules || []).length && <div style={{ fontSize: 12, color: bg.muted }}>{ar ? "لا قواعد؛ اللون الافتراضي حسب الأولوية." : "No rules; default priority colors apply."}</div>}
      </div>
      <div>
        <div style={{ fontSize: 12, fontWeight: 800, color: accent, marginBottom: 6 }}>{ar ? "المسارات الظاهرة" : "Visible tracks"}<span data-testid="visible-lists-device-only" style={{ fontSize: 11, fontWeight: 400, color: bg.muted, marginInlineStart: 8 }}>{ar ? "على هذا الجهاز فقط" : "This device only"}</span></div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {(folders || []).map((f) => {
            const on = store.visible === null || store.visible.includes(f.id);
            return (
              <label key={f.id} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: bg.text, cursor: "pointer" }}>
                <input type="checkbox" checked={on} onChange={() => setStore((s) => toggleListVisible(s, f.id, allListIds))} />
                {f.name}
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
