import React from "react";

export function IconPicker({ current, onSelect, onClose, t, iconLibrary }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000a", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#0d1525", border: "1px solid #1a2235", borderRadius: 20, padding: 20, width: "min(400px,100%)", maxHeight: "80vh", overflow: "auto" }}>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{t.iconPicker}</div>
        <div style={{ fontSize: 11, color: "#64748b", marginBottom: 14 }}>Current: {current}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: 6 }}>
          {(iconLibrary || []).map((ic, idx) => (
            <button key={`${ic}_${idx}`} onClick={() => onSelect(ic)} style={{
              fontSize: 22, background: ic === current ? "#1e3a5f" : "transparent",
              border: `1px solid ${ic === current ? "#3b82f6" : "transparent"}`,
              borderRadius: 8, padding: "6px", cursor: "pointer", transition: "all 0.15s",
            }}>{ic}</button>
          ))}
        </div>
        <button onClick={onClose} style={{ marginTop: 14, width: "100%", background: "#1a2235", border: "none", borderRadius: 10, color: "#94a3b8", padding: 10, cursor: "pointer", fontWeight: 600 }}>{t.cancel}</button>
      </div>
    </div>
  );
}
