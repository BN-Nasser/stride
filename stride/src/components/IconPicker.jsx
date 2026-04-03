import { useState, useMemo } from "react";
import { LucideIcon } from "./common/LucideIcon";
import { ICON_POOL } from "../config/appData";

export function IconPicker({ current, onSelect, onClose, t, iconLibrary }) {
  const [search, setSearch] = useState("");

  const categorizedIcons = useMemo(() => {
    // If it's a flat array, put it in a default category
    const base = { ...ICON_POOL };
    if (iconLibrary && iconLibrary.length > 0) {
      base["My Icons"] = iconLibrary;
    }
    return base;
  }, [iconLibrary]);

  const filteredIcons = useMemo(() => {
    const term = search.toLowerCase().trim();
    if (!term) return null; // No filter, show categories

    const flat = [];
    Object.values(categorizedIcons).forEach(icons => {
      icons.forEach(ic => {
        if (ic.toLowerCase().includes(term)) {
          if (!flat.includes(ic)) flat.push(ic);
        }
      });
    });
    return flat;
  }, [categorizedIcons, search]);

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000a", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#0d1525", border: "1px solid #1a2235", borderRadius: 24, padding: 24, width: "min(460px,100%)", maxHeight: "85vh", display: "flex", flexDirection: "column", boxShadow: "0 20px 50px rgba(0,0,0,0.5)" }}>
        
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div style={{ fontWeight: 800, fontSize: 20, color: "#fff" }}>{t.iconPicker}</div>
          <button onClick={onClose} style={{ background: "transparent", border: "none", color: "#64748b", cursor: "pointer", padding: 4 }}>
            <LucideIcon name="x" size={20} />
          </button>
        </div>

        <div style={{ position: "relative", marginBottom: 20 }}>
          <input
            autoFocus
            placeholder={t.searchTasks || "Search icons..."}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%", background: "#1a2235", border: "1px solid #2a354f", borderRadius: 12,
              padding: "12px 12px 12px 40px", color: "#fff", outline: "none", fontSize: 14,
              transition: "border-color 0.2s"
            }}
          />
          <div style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", color: "#64748b" }}>
            <LucideIcon name="search" size={16} />
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", paddingRight: 4 }}>
          {filteredIcons ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10 }}>
              {filteredIcons.map((ic, idx) => (
                <IconButton key={`${ic}_${idx}`} ic={ic} current={current} onSelect={onSelect} />
              ))}
              {filteredIcons.length === 0 && <div style={{ gridColumn: "1/-1", textAlign: "center", color: "#64748b", padding: 20 }}>No icons found</div>}
            </div>
          ) : (
            Object.entries(categorizedIcons).map(([cat, icons]) => (
              <div key={cat} style={{ marginBottom: 24 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#3b82f6", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 12, display: "flex", alignItems: "center", gap: 8 }}>
                  {cat} <div style={{ height: 1, flex: 1, background: "linear-gradient(90deg, #1e293b, transparent)" }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 10 }}>
                  {icons.map((ic, idx) => (
                    <IconButton key={`${ic}_${idx}`} ic={ic} current={current} onSelect={onSelect} />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ marginTop: 20, paddingTop: 16, borderTop: "1px solid #1a2235", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 13, color: "#64748b", display: "flex", alignItems: "center", gap: 8 }}>
            Current: <LucideIcon name={current} size={18} color="#3b82f6" />
            <span style={{ color: "#94a3b8", fontWeight: 500 }}>{current}</span>
          </div>
          <button onClick={onClose} style={{ background: "#1a2235", border: "none", borderRadius: 10, color: "#e2e8f0", padding: "8px 20px", cursor: "pointer", fontWeight: 600 }}>{t.cancel}</button>
        </div>
      </div>
    </div>
  );
}

function IconButton({ ic, current, onSelect }) {
  return (
    <button
      onClick={() => onSelect(ic)}
      style={{
        display: "flex", alignItems: "center", justifyContent: "center",
        background: ic === current ? "rgba(59, 130, 246, 0.1)" : "#1a2235",
        border: `2px solid ${ic === current ? "#3b82f6" : "transparent"}`,
        borderRadius: 14, padding: "12px", cursor: "pointer", transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
        boxShadow: ic === current ? "0 4px 12px rgba(59, 130, 246, 0.2)" : "none"
      }}
      onMouseEnter={(e) => {
        if (ic !== current) e.currentTarget.style.borderColor = "#334155";
        e.currentTarget.style.transform = "scale(1.05)";
      }}
      onMouseLeave={(e) => {
        if (ic !== current) e.currentTarget.style.borderColor = "transparent";
        e.currentTarget.style.transform = "scale(1)";
      }}
    >
      <LucideIcon name={ic} size={22} color={ic === current ? "#3b82f6" : "#94a3b8"} />
    </button>
  );
}
