// Stage 7 Batch B: custom focus timer presets. Bundled defaults come
// from the shared module; user presets are device-local via focusPresetsStore.
import React, { useState } from "react";
import { DEFAULT_FOCUS_PRESETS, totalCycleMinutes } from "@stride/shared";
import { useFocusPresets, addFocusPreset, deleteFocusPreset } from "../../utils/stores/focusPresetsStore";

export default function FocusPresetsCard({ lang, bg, accent, isMobile }) {
  const [custom, setCustom] = useFocusPresets();
  const [name, setName] = useState("");
  const [focusMin, setFocusMin] = useState("25");
  const [breakMin, setBreakMin] = useState("5");
  const [cycles, setCycles] = useState("4");
  const ar = lang === "ar";

  const card = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 12 };
  const input = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 10px", color: bg.text, fontSize: 13, outline: "none" };
  const btn = { border: "none", background: accent, color: "#fff", borderRadius: 8, padding: "7px 12px", fontSize: 12, cursor: "pointer", fontWeight: 700 };
  const row = (p, customOne) => (
    <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "7px 10px" }}>
      <span style={{ flex: 1, fontSize: 13, color: bg.text, fontWeight: 600 }}>{p.name}</span>
      <span style={{ fontSize: 11, color: bg.muted }}>{ar ? (<><bdi dir="ltr">{p.focusMinutes}/{p.breakMinutes} × {p.cycles}</bdi>{" · "}<bdi dir="ltr">{totalCycleMinutes(p)}</bdi>{" "}د</>) : (<>{p.focusMinutes}/{p.breakMinutes} × {p.cycles} · {totalCycleMinutes(p)}m</>)}</span>
      {customOne && (
        <button aria-label="delete" onClick={() => setCustom((l) => deleteFocusPreset(l || [], p.id))}
          style={{ border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", padding: 2, display: "inline-flex" }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
      )}
    </div>
  );

  const add = () => {
    const v = name.trim(); if (!v) return;
    setCustom((l) => addFocusPreset(l || [], { name: v, focusMinutes: Number(focusMin), breakMinutes: Number(breakMin), cycles: Number(cycles) }));
    setName("");
  };

  return (
    <div style={card} dir={ar ? "rtl" : "ltr"} data-testid="focus-presets-card">
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "إعدادات مؤقت التركيز" : "Focus timer presets"}</div>
        <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{ar ? "تركيز/استراحة × دورات. المخصّصة تُحفظ على هذا الجهاز فقط." : "Focus/break × cycles. Custom presets are stored on this device only."}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {DEFAULT_FOCUS_PRESETS.map((p) => row(p, false))}
        {(custom || []).map((p) => row(p, true))}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={ar ? "اسم الإعداد" : "Preset name"} style={{ ...input, flex: 1, minWidth: 120 }}
          onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
        <input value={focusMin} onChange={(e) => setFocusMin(e.target.value)} type="number" min="1" max="180" style={{ ...input, width: 64 }} title={ar ? "دقائق التركيز" : "Focus minutes"} />
        <input value={breakMin} onChange={(e) => setBreakMin(e.target.value)} type="number" min="0" max="60" style={{ ...input, width: 64 }} title={ar ? "دقائق الاستراحة" : "Break minutes"} />
        <input value={cycles} onChange={(e) => setCycles(e.target.value)} type="number" min="1" max="12" style={{ ...input, width: 56 }} title={ar ? "الدورات" : "Cycles"} />
        <button style={btn} onClick={add}>{ar ? "إضافة" : "Add"}</button>
      </div>
    </div>
  );
}
