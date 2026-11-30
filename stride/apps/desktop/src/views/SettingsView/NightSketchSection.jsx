import React, { useMemo } from "react";
import { BACKGROUND_SERIES, seriesItems, seriesSvg, seriesPlate, normalizeSeriesChoice } from "@stride/shared";
import { useBackgroundChoice, setBackgroundChoice, isDarkColor } from "../../hooks/useBackgroundChoice";
import { SKETCH_SURFACES, useSketchScope, sketchMasterOn, sketchExceptionCount, setSketchMaster, setSketchSurface } from "../../hooks/backgroundScope";

const dataUrl = (svg) => `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`;

function Switch({ on, onClick, accent, border }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} style={{ position: "relative", width: 30, height: 17, borderRadius: 999, border: `1px solid ${on ? accent : border}`, background: on ? accent + "55" : "transparent", cursor: "pointer", padding: 0, flexShrink: 0 }}>
      <span style={{ position: "absolute", top: 2, insetInlineStart: on ? 14 : 2, width: 11, height: 11, borderRadius: 999, background: on ? accent : border, transition: "inset-inline-start 0.15s ease" }} />
    </button>
  );
}

/** Settings > Appearance: the Night Sketch panel (own tab next to Classic). One entry
 *  per design; dark/light follows the resolved app theme at render; no mode chips or
 *  tint row here by design; the dim slider stays in the shared controls. The "Show on"
 *  card is the master + per-surface exceptions scope (stride_sketch_surfaces_v1). */
export function NightSketchSection({ bg, accent, lang, isMobile }) {
  const choice = useBackgroundChoice();
  const scope = useSketchScope();
  const ar = lang === "ar";
  const appIsDark = isDarkColor(bg && bg.bg);
  const def = useMemo(() => BACKGROUND_SERIES.find((s) => s.id === "sketch"), []);
  const items = useMemo(() => seriesItems("sketch"), []);
  const thumbs = useMemo(() => {
    const out = {};
    for (const it of items) {
      const c = normalizeSeriesChoice({ ...choice, id: it.id });
      let svg = null; try { svg = seriesSvg(c, appIsDark); } catch { svg = null; }
      out[it.id] = { image: svg ? dataUrl(svg) : null, plate: seriesPlate(c, appIsDark) };
    }
    return out;
  }, [items, choice.tint, choice.mode, appIsDark]);
  const fs = isMobile ? "var(--mob-font-base)" : 11;
  if (!def) return null;
  const master = sketchMasterOn(scope);
  const exceptions = sketchExceptionCount(scope);
  return (
    <div data-testid="night-sketch-section" style={{ marginTop: 14 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))", gap: 8 }}>
        {items.map((it) => {
          const active = choice.id === it.id; const th = thumbs[it.id] || {};
          return (
            <button key={it.id} data-testid={"sketch-bg-" + it.id} onClick={() => setBackgroundChoice({ id: it.id })} style={{ textAlign: "start", padding: 5, borderRadius: 10, cursor: "pointer", background: active ? accent + "22" : "transparent", border: `1px solid ${active ? accent : bg.border}`, color: bg.text }}>
              <div style={{ height: 56, borderRadius: 8, border: `1px solid ${bg.border}`, background: th.plate || bg.surface, backgroundImage: th.image || "none", backgroundSize: "cover", backgroundPosition: "center" }} />
              <div style={{ fontSize: fs, fontWeight: 700, marginTop: 5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{ar ? it.ar : it.en}</div>
            </button>
          );
        })}
      </div>
      <div data-testid="sketch-scope-card" style={{ marginTop: 10, padding: "10px 12px", borderRadius: 12, border: `1px solid ${bg.border}`, background: bg.surface }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div>
            <div style={{ fontSize: fs, fontWeight: 800, color: bg.text }}>{ar ? "يظهر في" : "Show on"}</div>
            <div style={{ fontSize: fs, color: bg.muted, marginTop: 2 }}>
              {ar ? "كل التطبيق" : "Whole app"}{!master && exceptions > 0 ? (ar ? ` — إلا ${exceptions} شاشات` : ` — except ${exceptions}`) : ""}
            </div>
          </div>
          <Switch on={master} onClick={() => setSketchMaster(!master)} accent={accent} border={bg.border} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: "6px 14px", marginTop: 8 }}>
          {SKETCH_SURFACES.map((s) => (
            <div key={s.id} data-testid={"sketch-scope-" + s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
              <span style={{ fontSize: fs, color: bg.text }}>{ar ? s.ar : s.en}</span>
              <Switch on={!!scope[s.id]} onClick={() => setSketchSurface(s.id, !scope[s.id])} accent={accent} border={bg.border} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
