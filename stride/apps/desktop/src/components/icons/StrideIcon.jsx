import React from "react";
import { iconById } from "@stride/shared";

/** Renders one icon from the Stride set (24x24 grid, round-cap stroke, currentColor). Returns null for an unknown id. */
export function StrideIcon({ id, size = 18, color = "currentColor", strokeWidth, style, className = "" }) {
  const def = iconById(id);
  if (!def) return null;
  const sw = (s) => (strokeWidth && s ? (s / 1.8) * strokeWidth : s);
  const common = (s) => (s ? { stroke: color, strokeWidth: sw(s) } : {});
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round" style={style} className={className} aria-hidden="true">
      {def.shapes.map((s, i) => {
        const fill = s.fill === "currentColor" ? color : s.fill || "none";
        if (s.t === "path") return <path key={i} d={s.d} fill={fill} {...common(s.sw)} />;
        if (s.t === "circle") return <circle key={i} cx={s.x} cy={s.y} r={s.r} fill={fill} {...common(s.sw)} />;
        if (s.t === "rect") return <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill={fill} {...common(s.sw)} />;
        if (s.t === "line") return <line key={i} x1={s.x1} y1={s.y1} x2={s.x2} y2={s.y2} {...common(s.sw)} />;
        if (s.t === "poly") return <polygon key={i} points={s.pts} fill={fill} {...common(s.sw)} />;
        return null;
      })}
    </svg>
  );
}
