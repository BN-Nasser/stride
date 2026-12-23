// Shared flat card shell for the Today dashboard cards: one surface, one
// hairline border, no mesh, glow or grain. The accent only tints the border.
import React from "react";

export function AuroraCard({ a1 = "#4F8EF7", radius = 12, pad = "24px 20px", isLight = false, style, innerStyle, children }) {
  return (
    <div style={{
      position: "relative", overflow: "hidden", borderRadius: radius,
      border: `1px solid ${a1}45`,
      background: "var(--bg-card)",
      ...style,
    }}>
      <div style={{ position: "relative", height: "100%", boxSizing: "border-box", padding: pad, ...innerStyle }}>
        {children}
      </div>
    </div>
  );
}
