// Stage 7 Batch A (O06/O07): saved filters bar. Device-local via
// savedFiltersStore; applying a filter emits its FilterGroup to the board.
import React, { useState } from "react";
import { queryToFilterGroup } from "@stride/shared";
import { useSavedFilters, addSavedFilter, renameSavedFilter, deleteSavedFilter } from "../../utils/stores/savedFiltersStore";

export default function SavedFiltersBar({ bg, accent, lang, search, activeId, onApply }) {
  const [savedFilters, setSavedFilters] = useSavedFilters();
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const ar = lang === "ar";

  const pill = (active) => ({
    display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 999,
    padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer",
    border: `1px solid ${active ? accent : bg.border}`, background: active ? `${accent}22` : bg.surface,
    color: active ? accent : bg.text, transition: "border-color 0.15s ease, background 0.15s ease",
  });
  const iconBtn = { border: "none", background: "transparent", cursor: "pointer", padding: 0, display: "inline-flex", color: "inherit", opacity: 0.75 };
  const input = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "5px 8px", color: bg.text, fontSize: 12, outline: "none", width: 130 };

  const canSave = !!(search || "").trim();
  const save = () => {
    const group = queryToFilterGroup((search || "").trim());
    const v = name.trim() || (search || "").trim().slice(0, 32);
    if (!group.rules.length || !v) return;
    setSavedFilters((p) => addSavedFilter(p || [], { name: v, group }));
    setNaming(false); setName("");
  };

  return (
    <div dir={ar ? "rtl" : "ltr"} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, margin: "2px 0 10px" }}>
      <span style={{ fontSize: 11, fontWeight: 700, color: bg.muted, letterSpacing: 0.3 }}>{ar ? "فلاتر محفوظة" : "Saved filters"}</span>
      {(savedFilters || []).map((f) => (
        <span key={f.id} style={pill(f.id === activeId)}>
          {editingId === f.id ? (
            <>
              <input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} style={{ ...input, width: 100 }}
                onKeyDown={(e) => { if (e.key === "Enter") { setSavedFilters((p) => renameSavedFilter(p || [], f.id, editName)); setEditingId(null); } if (e.key === "Escape") setEditingId(null); }} />
              <button style={iconBtn} aria-label="confirm" onClick={() => { setSavedFilters((p) => renameSavedFilter(p || [], f.id, editName)); setEditingId(null); }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
              </button>
            </>
          ) : (
            <>
              <span onClick={() => onApply(f.id === activeId ? null : f.group, f.id === activeId ? null : f.id)}>{f.name}</span>
              <button style={iconBtn} aria-label="rename" onClick={() => { setEditingId(f.id); setEditName(f.name); }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              </button>
              <button style={iconBtn} aria-label="delete" onClick={() => { setSavedFilters((p) => deleteSavedFilter(p || [], f.id)); if (f.id === activeId) onApply(null, null); }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
              </button>
            </>
          )}
        </span>
      ))}
      {canSave && !naming && (
        <button style={{ ...pill(false), borderStyle: "dashed" }} onClick={() => { setNaming(true); setName(""); }}>
          + {ar ? "حفظ البحث" : "Save search"}
        </button>
      )}
      {naming && (
        <span style={pill(false)}>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={ar ? "اسم الفلتر" : "Filter name"} style={input}
            onKeyDown={(e) => { if (e.key === "Enter") save(); if (e.key === "Escape") setNaming(false); }} />
          <button style={iconBtn} aria-label="save" onClick={save}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 6 9 17l-5-5"/></svg>
          </button>
        </span>
      )}
    </div>
  );
}
