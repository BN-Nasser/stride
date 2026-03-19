import React from "react";
import { SCENIC_BACKGROUNDS } from "../config/backgrounds";

export function BgPattern({ style, bg, customBackgrounds, parallaxOffset = 0 }) {
  const customItem = (customBackgrounds || []).find(item => item?.id === style);
  const scenicItem = SCENIC_BACKGROUNDS[style];
  const scenicSrc = customItem?.image || customItem?.dataUrl || customItem?.url || scenicItem?.image;
  if (scenicSrc) {
    const layer = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0 };
    return (
      <>
        <div style={{ ...layer, opacity: 0.96, backgroundImage: `url(${scenicSrc})`, backgroundSize: "cover", backgroundPosition: "center", transform: `translateY(${Math.round(parallaxOffset)}px) scale(1.045)`, transformOrigin: "center top", transition: "transform 120ms linear" }} />
        <div style={{ ...layer, opacity: 0.26, background: `linear-gradient(180deg, ${bg.bg}44 0%, ${bg.bg}cc 82%)` }} />
      </>
    );
  }
  if (style === "solid") return null;
  const s = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0, opacity: 0.4 };
  if (style === "grid") return <div style={{ ...s, backgroundImage: `linear-gradient(${bg.border} 1px,transparent 1px),linear-gradient(90deg,${bg.border} 1px,transparent 1px)`, backgroundSize: "40px 40px" }} />;
  if (style === "dots") return <div style={{ ...s, backgroundImage: `radial-gradient(circle,${bg.border} 1px,transparent 1px)`, backgroundSize: "24px 24px" }} />;
  if (style === "circuit") return (
    <svg style={{ ...s, width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="circ" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
        <path d="M10 40 H30 M50 40 H70 M40 10 V30 M40 50 V70" stroke={bg.border} strokeWidth="1" fill="none" />
        <circle cx="40" cy="40" r="3" fill={bg.border} />
        <circle cx="10" cy="40" r="2" fill={bg.border} />
        <circle cx="70" cy="40" r="2" fill={bg.border} />
        <circle cx="40" cy="10" r="2" fill={bg.border} />
        <circle cx="40" cy="70" r="2" fill={bg.border} />
      </pattern></defs>
      <rect width="100%" height="100%" fill="url(#circ)" />
    </svg>
  );
  if (style === "noise") return <div style={{ ...s, backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.15'/%3E%3C/svg%3E\")", backgroundSize: "256px 256px" }} />;
  const atmosphere = {
    city_cairo: "radial-gradient(circle at 10% 0%, #f59e0b66 0%, transparent 48%), linear-gradient(135deg, #1f2937 0%, #0f172a 100%)",
    city_london: "radial-gradient(circle at 70% 10%, #94a3b866 0%, transparent 52%), linear-gradient(135deg, #334155 0%, #0f172a 100%)",
    city_losangeles: "radial-gradient(circle at 85% 5%, #fb718566 0%, transparent 50%), linear-gradient(135deg, #7c2d12 0%, #1f2937 100%)",
    city_moscow: "radial-gradient(circle at 20% 8%, #93c5fd55 0%, transparent 48%), linear-gradient(135deg, #1e293b 0%, #111827 100%)",
    city_newyork: "radial-gradient(circle at 50% 0%, #60a5fa55 0%, transparent 45%), linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    city_sanfrancisco: "radial-gradient(circle at 15% 0%, #22d3ee55 0%, transparent 46%), linear-gradient(135deg, #0f172a 0%, #0f766e 100%)",
    city_seoul: "radial-gradient(circle at 80% 0%, #f472b655 0%, transparent 45%), linear-gradient(135deg, #312e81 0%, #1f2937 100%)",
    city_shanghai: "radial-gradient(circle at 25% 5%, #a78bfa55 0%, transparent 48%), linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)",
    city_sydney: "radial-gradient(circle at 60% 0%, #38bdf855 0%, transparent 48%), linear-gradient(135deg, #0c4a6e 0%, #082f49 100%)",
    city_tokyo: "radial-gradient(circle at 90% 0%, #fb718555 0%, transparent 48%), linear-gradient(135deg, #4c1d95 0%, #111827 100%)",
    season_spring: "radial-gradient(circle at 30% 0%, #86efac55 0%, transparent 55%), linear-gradient(135deg, #14532d 0%, #0f172a 100%)",
    season_summer: "radial-gradient(circle at 70% 0%, #fbbf2455 0%, transparent 55%), linear-gradient(135deg, #7c2d12 0%, #0f172a 100%)",
    season_autumn: "radial-gradient(circle at 40% 0%, #fb923c55 0%, transparent 52%), linear-gradient(135deg, #7c2d12 0%, #1f2937 100%)",
    season_winter: "radial-gradient(circle at 50% 0%, #bae6fd55 0%, transparent 52%), linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)",
    photo_architecture: "linear-gradient(135deg, #111827 0%, #374151 100%)",
    photo_bw: "linear-gradient(135deg, #111111 0%, #3f3f46 100%)",
    photo_desert: "linear-gradient(135deg, #92400e 0%, #1f2937 100%)",
    photo_greenery: "linear-gradient(135deg, #14532d 0%, #052e16 100%)",
    photo_swallow: "linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%)",
    photo_dawn: "linear-gradient(135deg, #be123c 0%, #7c2d12 100%)",
    photo_blossom: "linear-gradient(135deg, #9d174d 0%, #312e81 100%)",
    photo_frozen: "linear-gradient(135deg, #0c4a6e 0%, #1e293b 100%)",
    photo_meadow: "linear-gradient(135deg, #166534 0%, #1f2937 100%)",
    photo_silence: "linear-gradient(135deg, #334155 0%, #020617 100%)",
  };
  if (atmosphere[style]) return <div style={{ ...s, opacity: 0.55, background: atmosphere[style] }} />;
  return null;
}
