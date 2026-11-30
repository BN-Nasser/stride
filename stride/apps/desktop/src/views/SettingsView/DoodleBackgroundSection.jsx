import React, { useMemo } from "react";
import { BACKGROUND_TINTS, gallery, seriesSvg, seriesPlate, normalizeSeriesChoice } from "@stride/shared";
import { useBackgroundChoice, setBackgroundChoice, isDarkColor } from "../../hooks/useBackgroundChoice";

const dataUrl = (svg) => `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;
const MODES = [{ id: "auto", en: "Auto", ar: "تلقائي" }, { id: "dark", en: "Dark", ar: "داكن" }, { id: "light", en: "Light", ar: "فاتح" }];

/** Settings > Appearance: gallery of backgrounds grouped by category, with tint, mode and a dim slider. Per-device, not synced. */
export function DoodleBackgroundSection({ bg, accent, lang, isMobile }) {
  const choice = useBackgroundChoice();
  const ar = lang === "ar";
  const appIsDark = isDarkColor(bg && bg.bg);
  // Night Sketch renders in its own section (NightSketchSection), separate from the six classic groups.
  const groups = useMemo(() => gallery().filter((g) => g.series.id !== "sketch"), []);
  const thumbs = useMemo(() => {
    const out = {};
    for (const g of groups) for (const it of g.items) {
      const c = normalizeSeriesChoice({ ...choice, id: it.id });
      let svg = null; try { svg = seriesSvg(c, appIsDark); } catch { svg = null; }
      out[it.id] = { image: svg ? dataUrl(svg) : null, plate: seriesPlate(c, appIsDark) };
    }
    return out;
  }, [groups, choice.tint, choice.mode, appIsDark]);
  const fs = isMobile ? "var(--mob-font-base)" : 11;
  const chip = (on) => ({ fontSize: fs, padding: "5px 10px", borderRadius: 999, cursor: "pointer", border: `1px solid ${on ? accent : bg.border}`, background: on ? accent + "22" : "transparent", color: on ? accent : bg.text, fontWeight: 700 });
  return (
    <div data-testid="doodle-background-section" style={{ marginTop: 14 }}>
      <div style={{ fontSize: fs, color: bg.muted, marginBottom: 8 }}>{ar ? "الخلفيات (لهذا الجهاز فقط، لا تتم مزامنتها)" : "Backgrounds (this device only, not synced)"}</div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8 }}>
        {BACKGROUND_TINTS.map((t) => <button key={t.id} onClick={() => setBackgroundChoice({ tint: t.id })} style={chip(choice.tint === t.id)}>{ar ? t.ar : t.en}</button>)}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 8, alignItems: "center" }}>
        <button data-testid="doodle-bg-none" onClick={() => setBackgroundChoice({ id: "none" })} style={chip(choice.id === "none")}>{ar ? "بدون" : "None"}</button>
        {MODES.map((m) => <button key={m.id} onClick={() => setBackgroundChoice({ mode: m.id })} style={chip(choice.mode === m.id)}>{ar ? m.ar : m.en}</button>)}
        <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: fs, color: bg.muted, marginInlineStart: 8 }}>
          {ar ? "التعتيم" : "Dim"} {choice.dim}%
          <input type="range" min={0} max={60} step={1} value={choice.dim} onChange={(e) => setBackgroundChoice({ dim: Number(e.target.value) })} style={{ accentColor: accent, width: 120 }} />
        </label>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, maxHeight: 420, overflowY: "auto" }}>
        {groups.map((g) => (
          <div key={g.series.id}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, marginBottom: 6, color: bg.text }}>{ar ? g.series.ar : g.series.en}</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))", gap: 8 }}>
              {g.items.map((it) => {
                const active = choice.id === it.id; const th = thumbs[it.id] || {};
                return (
                  <button key={it.id} data-testid={"doodle-bg-" + it.id} onClick={() => setBackgroundChoice({ id: it.id })} style={{ textAlign: "start", padding: 5, borderRadius: 10, cursor: "pointer", background: active ? accent + "22" : "transparent", border: `1px solid ${active ? accent : bg.border}`, color: bg.text }}>
                    <div style={{ height: 56, borderRadius: 8, border: `1px solid ${bg.border}`, background: th.plate || bg.surface, backgroundImage: th.image || "none", backgroundSize: "cover", backgroundPosition: "center" }} />
                    <div style={{ fontSize: fs, fontWeight: 700, marginTop: 5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ar ? it.ar : it.en}</div>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
