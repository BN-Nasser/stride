// Stage 7 Batch A (O05): tag manager card. Device-local via tagDefsStore.
// Delete removes the DEFINITION only, unless the user explicitly confirms
// stripping the tag from tasks with the affected count stated (Rafiq rule 1).
import React, { useState } from "react";
import { TAG_COLORS, tagAncestors, isDescendant } from "@stride/shared";
import { useTagDefs, addTagDef, renameTagDef, setTagDefColor, toggleTagDefPinned, deleteTagDef } from "../../utils/stores/tagDefsStore";

const TAG_DOT = { red: "#ef4444", orange: "#f97316", yellow: "#eab308", green: "#22c55e", blue: "#3b82f6", purple: "#a855f7", pink: "#ec4899", gray: "#6b7280" };

export default function TagManager({ lang, bg, accent, isMobile, tasks, setTasks }) {
  const [tagDefs, setTagDefs] = useTagDefs();
  const [newName, setNewName] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [colorFor, setColorFor] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const ar = lang === "ar";

  const card = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 12 };
  const input = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 10px", color: bg.text, fontSize: 13, outline: "none", flex: 1, minWidth: 0 };
  const btn = { border: "none", background: accent, color: "#fff", borderRadius: 8, padding: "7px 12px", fontSize: 12, cursor: "pointer", fontWeight: 700 };
  const iconBtn = { border: "none", background: "transparent", cursor: "pointer", padding: 4, display: "inline-flex", color: bg.muted, borderRadius: 6 };

  const tasksWith = (name) => (tasks || []).filter((t) => (t.tags || []).some((x) => isDescendant(x, name)));

  const add = () => {
    const v = newName.trim(); if (!v) return;
    const chain = [...tagAncestors(v.replace(/^#+/, "")), v];
    setTagDefs((p) => chain.reduce((acc, n) => addTagDef(acc, n, null), p || []));
    setNewName("");
  };

  const confirmDelete = (strip) => {
    const def = deleteTarget; if (!def) return;
    if (strip && typeof setTasks === "function") {
      const ids = new Set(tasksWith(def.name).map((t) => t.id));
      setTasks((p) => (p || []).map((t) => (ids.has(t.id) ? { ...t, tags: (t.tags || []).filter((x) => !isDescendant(x, def.name)) } : t)));
    }
    setTagDefs((p) => deleteTagDef(p || [], def.id));
    setDeleteTarget(null);
  };

  return (
    <div style={card} dir={ar ? "rtl" : "ltr"} data-testid="tag-manager-card">
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "إدارة الوسوم" : "Tag manager"}</div>
        <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{ar ? "وسوم متداخلة بصيغة أ/ب، ألوان وتثبيت. تُحفظ على هذا الجهاز فقط." : "Nested tags as a/b, colors and pinning. Stored on this device only."}</div>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={ar ? "وسم جديد (مثل work/deep)" : "New tag (e.g. work/deep)"} style={input}
          onKeyDown={(e) => { if (e.key === "Enter") add(); }} />
        <button style={btn} onClick={add}>{ar ? "إضافة" : "Add"}</button>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {(tagDefs || []).map((def) => {
          // Stage 7b Batch 2 (Y08): second-level tags render indented under
          // their parent (defs are already sorted parent-first by sortTags).
          const depth = Math.min(4, def.name.split("/").length - 1);
          return (
          <div key={def.id} style={{ display: "flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "7px 10px", marginInlineStart: depth * 18 }}>
            {depth > 0 && <span style={{ color: bg.muted, fontSize: 11 }}>↳</span>}
            <span style={{ position: "relative", display: "inline-flex" }}>
              <button style={{ ...iconBtn, padding: 0 }} aria-label="color" onClick={() => setColorFor(colorFor === def.id ? null : def.id)}>
                <span style={{ width: 14, height: 14, borderRadius: "50%", display: "inline-block", background: TAG_DOT[def.color] || bg.border, border: `1px solid ${bg.border}` }} />
              </button>
              {colorFor === def.id && (
                <span style={{ position: "absolute", top: 20, [ar ? "right" : "left"]: 0, zIndex: 5, display: "flex", gap: 4, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: 5 }}>
                  {TAG_COLORS.map((c) => (
                    <button key={c} aria-label={c} onClick={() => { setTagDefs((p) => setTagDefColor(p || [], def.id, c)); setColorFor(null); }}
                      style={{ width: 14, height: 14, borderRadius: "50%", background: TAG_DOT[c], border: "none", cursor: "pointer", padding: 0 }} />
                  ))}
                </span>
              )}
            </span>
            {editingId === def.id ? (
              <input autoFocus value={editName} onChange={(e) => setEditName(e.target.value)} style={input}
                onKeyDown={(e) => { if (e.key === "Enter") { setTagDefs((p) => renameTagDef(p || [], def.id, editName)); setEditingId(null); } if (e.key === "Escape") setEditingId(null); }} />
            ) : (
              <span style={{ flex: 1, fontSize: 13, color: bg.text, fontWeight: 600 }}>#{def.name}</span>
            )}
            <button style={{ ...iconBtn, color: def.pinned ? accent : bg.muted }} aria-label="pin" onClick={() => setTagDefs((p) => toggleTagDefPinned(p || [], def.id))}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill={def.pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V5a1 1 0 0 1 1-1h1a1 1 0 0 0 0-2H7a1 1 0 0 0 0 2h1a1 1 0 0 1 1 1z"/></svg>
            </button>
            <button style={iconBtn} aria-label="rename" onClick={() => { setEditingId(def.id); setEditName(def.name); }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
            </button>
            <button style={{ ...iconBtn, color: "#ef4444" }} aria-label="delete" onClick={() => setDeleteTarget(def)}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
            </button>
          </div>
          );
        })}
        {!(tagDefs || []).length && <div style={{ fontSize: 12, color: bg.muted }}>{ar ? "لا وسوم بعد." : "No tags yet."}</div>}
      </div>
      {deleteTarget && (
        <div style={{ border: `1px solid #ef444455`, background: "#ef444411", borderRadius: 10, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontSize: 12, color: bg.text, fontWeight: 700 }}>
            {ar
              ? `حذف تعريف #${deleteTarget.name}؟ ${tasksWith(deleteTarget.name).length} مهمة تستخدمه.`
              : `Delete the #${deleteTarget.name} definition? ${tasksWith(deleteTarget.name).length} task(s) use it.`}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button style={btn} onClick={() => confirmDelete(false)}>{ar ? "حذف التعريف فقط" : "Delete definition only"}</button>
            {tasksWith(deleteTarget.name).length > 0 && typeof setTasks === "function" && (
              <button style={{ ...btn, background: "#ef4444" }} onClick={() => confirmDelete(true)}>
                {ar ? `حذف التعريف وإزالته من ${tasksWith(deleteTarget.name).length} مهمة` : `Delete + strip from ${tasksWith(deleteTarget.name).length} task(s)`}
              </button>
            )}
            <button style={{ ...btn, background: bg.surface, color: bg.text, border: `1px solid ${bg.border}` }} onClick={() => setDeleteTarget(null)}>{ar ? "إلغاء" : "Cancel"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
