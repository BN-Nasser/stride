// AuroraCard: shared rich card shell for the Today dashboard cards (approved
// preview 2026-12-05). Purely additive styling: straight 1px tinted border,
// soft aurora mesh in the card's accent colors, grain, top sheen, corner
// glows, colored outer shadow. No layout changes: the card stretches like a
// plain flex item and the content area fills its full height.
import React from "react";

const GRAIN = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.9'/%3E%3C/svg%3E";

export function AuroraCard({ a1 = "#4F8EF7", a2 = "#7C6FF7", radius = 20, pad = "24px 20px", isLight = false, isAr = false, style, innerStyle, children }) {
  const base = isLight
    ? "linear-gradient(160deg, #ffffff, #f4f6fd 60%, #eef1fb)"
    : "linear-gradient(160deg, #111a2e, #0d1526 60%, #0c1322)";
  return (
    <div style={{
      position: "relative", overflow: "hidden", borderRadius: radius,
      border: `1px solid ${a1}38`,
      background: `radial-gradient(120% 90% at 8% -10%, ${a1}26, transparent 55%), radial-gradient(110% 100% at 105% 115%, ${a2}1f, transparent 58%), radial-gradient(70% 60% at 85% -5%, ${a2}10, transparent 60%), ${base}`,
      boxShadow: `0 18px 44px -14px ${a1}33, 0 6px 18px rgba(0,0,0,${isLight ? 0.16 : 0.4})`,
      ...style,
    }}>
      <div style={{ position: "absolute", inset: 0, opacity: 0.05, pointerEvents: "none", backgroundImage: `url("${GRAIN}")` }} />
      <div style={{ position: "absolute", top: 0, left: "8%", right: "8%", height: 1, background: `linear-gradient(90deg, transparent, ${a1}aa, transparent)`, opacity: 0.6, pointerEvents: "none" }} />
      <div style={{ position: "absolute", width: 170, height: 170, top: -70, [isAr ? "left" : "right"]: -60, background: `${a1}1c`, borderRadius: "50%", filter: "blur(38px)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", width: 150, height: 150, bottom: -70, [isAr ? "right" : "left"]: -50, background: `${a2}16`, borderRadius: "50%", filter: "blur(38px)", pointerEvents: "none" }} />
      <div style={{ position: "relative", height: "100%", boxSizing: "border-box", padding: pad, ...innerStyle }}>
        {children}
      </div>
    </div>
  );
}
