import React from "react";
import { LucideIcon } from "./icons/Icons";
import { Glyph } from "./common/Glyph";

export function FolderTree({
  parentId, depth, folderChildren, folderCollapsed, setFolderCollapsed,
  editingFolderId, editingFolderName, setEditingFolderName,
  commitFolderRename, cancelFolderRename, cs, accent, isMobile,
  setActiveFolderId, setTab, setFolderSidebarOpen, activeFolderId,
  startAddChildFolder, beginFolderRename, ROOT_MY_LIFE_ID, deleteFolder,
  addingChildForId, newChildFolderName, setNewChildFolderName,
  commitAddChildFolder, cancelAddChildFolder, settings, renderFolderTree,
  ACCENTS, setIconTarget, editingFolderColor, setEditingFolderColor,
  editingFolderIcon, setEditingFolderIcon
}) {
  return folderChildren(parentId).map(f => {
    const children = folderChildren(f.id);
    const open = !folderCollapsed[f.id];
    const isEditing = editingFolderId === f.id;
    return (
      <div key={f.id} style={{ marginBottom: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 8px", borderRadius: 8, background: cs.surface, border: `1px solid ${cs.border}`, marginLeft: depth * 12 }}>
          <button onClick={() => setFolderCollapsed(p => ({ ...p, [f.id]: !(p?.[f.id]) }))} style={{ width: 20, height: 20, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer" }}>{children.length ? (open ? "▾" : "▸") : "•"}</button>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: f.color, display: "inline-block" }} />
          {isEditing ? (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
              <input autoFocus value={editingFolderName} onChange={e => setEditingFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }} style={{ width: "100%", background: cs.card, border: `1px solid ${accent}`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }} />
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button onClick={(e) => { e.stopPropagation(); setIconTarget({ type: "folder_editing" }); }} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 6, width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 14 }}><LucideIcon name={editingFolderIcon || "folder"} size={14} color={cs.muted} /></button>
                <div style={{ display: "flex", gap: 3 }}>
                  {(ACCENTS || []).map(a => (
                    <button key={a.id} onClick={(e) => { e.stopPropagation(); setEditingFolderColor(a.color); }} style={{ width: 14, height: 14, borderRadius: "50%", background: a.color, border: editingFolderColor === a.color ? `2px solid ${cs.text}` : "none", cursor: "pointer", boxShadow: editingFolderColor === a.color ? `0 0 0 1px ${a.color}` : "none" }} />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <button onClick={() => { setActiveFolderId(f.id); setTab("folder"); setFolderSidebarOpen(false); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: activeFolderId === f.id ? accent : cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", padding: 0, fontWeight: activeFolderId === f.id ? 700 : 500 }}>{f.name}</button>
          )}
          <button onClick={() => startAddChildFolder(f.id)} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer" }}>+</button>
          {isEditing ? (
            <>
              <button aria-label="Save name" title="Save name" onClick={commitFolderRename} style={{ width: 24, height: 22, borderRadius: 6, border: `1px solid ${accent}`, background: accent + "22", color: accent, cursor: "pointer", fontSize: 11 }}><Glyph name="check" size={12} /></button>
              <button aria-label="Cancel rename" title="Cancel rename" onClick={cancelFolderRename} style={{ width: 24, height: 22, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer", fontSize: 11 }}><Glyph name="close" size={12} /></button>
            </>
          ) : (
            <button aria-label="Rename folder" title="Rename folder" onClick={() => beginFolderRename(f)} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer" }}><Glyph name="edit" size={12} /></button>
          )}
          {f.id !== ROOT_MY_LIFE_ID && <button onClick={() => deleteFolder(f.id)} style={{ width: 22, height: 22, borderRadius: 6, border: "1px solid #7f1d1d", background: "#7f1d1d22", color: "#ef4444", cursor: "pointer" }}>×</button>}
        </div>
        {addingChildForId === f.id && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 6, marginTop: 6, marginLeft: depth * 12 }}>
            <input
              autoFocus
              value={newChildFolderName}
              onChange={e => setNewChildFolderName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") commitAddChildFolder(); if (e.key === "Escape") cancelAddChildFolder(); }}
              placeholder={settings.lang === "ar" ? "اسم فولدر فرعي" : "Subfolder name"}
              style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "6px 8px", color: cs.text, fontSize: 11, outline: "none" }}
            />
            <button onClick={commitAddChildFolder} style={{ border: `1px solid ${accent}`, background: accent + "22", color: accent, borderRadius: 7, padding: "0 10px", fontSize: 11, cursor: "pointer", fontWeight: 700 }}>Add</button>
            <button onClick={cancelAddChildFolder} style={{ border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, borderRadius: 7, padding: "0 10px", fontSize: 11, cursor: "pointer" }}>×</button>
          </div>
        )}
        {open && children.length > 0 && <div style={{ marginTop: 6 }}>{renderFolderTree(f.id, depth + 1)}</div>}
      </div>
    );
  });
}

