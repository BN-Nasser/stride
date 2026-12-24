import React from "react";
import { EditIcon, TrashIcon, LucideIcon } from "../icons/Icons";
import { ResizeHandle } from "../common/ResizeHandle";
import { panelWidth } from "../../utils/panelWidths";

export const FolderSidebarPanel = React.memo(({
  folderSidebarOpen,
  setFolderSidebarOpen,
  isRTL,
  sideNavPosition,
  cs,
  t,
  isMobile,
  newRootFolderName,
  setNewRootFolderName,
  activeFolderId,
  ROOT_MY_LIFE_ID,
  addFolder,
  renderFolderTree,
  selectedFolder,
  setTab,
  setActiveFolderPageId,
  selectedFolderChildren,
  editingFolderId,
  editingFolderName,
  setEditingFolderName,
  commitFolderRename,
  cancelFolderRename,
  setActiveFolderId,
  beginFolderRename,
  deleteFolder,
  appIconBtnBase,
  accent,
  ACCENTS,
  setIconTarget,
  editingFolderColor,
  setEditingFolderColor,
  editingFolderIcon,
  setEditingFolderIcon,
  settings,
  setPanelWidth
}) => {
  if (!folderSidebarOpen) return null;

  return (
    <div onClick={() => setFolderSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "#0008", zIndex: 180, display: "flex", justifyContent: isRTL ? "flex-start" : "flex-end" }}>
      <div onClick={e => e.stopPropagation()} style={{ position: "relative", width: `min(${panelWidth(settings, "folderDrawer")}px,92vw)`, height: "100%", background: cs.card, borderLeft: isRTL ? "none" : `1px solid ${cs.border}`, borderRight: isRTL ? `1px solid ${cs.border}` : "none", padding: 14, overflowY: "auto" }}>
        {!isMobile && setPanelWidth && <ResizeHandle name="folderDrawer" width={panelWidth(settings, "folderDrawer")} onWidthChange={(w) => setPanelWidth("folderDrawer", w)} edge="inline-start" isAr={isRTL} color={cs.border} accent={accent} />}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <div style={{ fontSize: 16, fontWeight: 700 }}>{t.folders}</div>
          <button onClick={() => setFolderSidebarOpen(false)} style={{ width: 32, height: 32, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15 }}>×</button>
        </div>
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <input value={newRootFolderName} onChange={e => setNewRootFolderName(e.target.value)} placeholder={t.addFolder} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "9px 11px", color: cs.text, outline: "none", fontSize: isMobile ? "var(--mob-font-lg)" : 14 }} />
          <button onClick={() => { const v = (newRootFolderName || "").trim(); if (!v) return; addFolder(v, activeFolderId === "all" ? ROOT_MY_LIFE_ID : activeFolderId); setNewRootFolderName(""); }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "0 14px", fontWeight: 700, cursor: "pointer", fontSize: 16 }}>+</button>
        </div>
        <div>{renderFolderTree(null)}</div>

        {selectedFolder && (
          <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${cs.border}33` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Sections</div>
              <div style={{ display: "flex", gap: 3 }}>
                {[{ id: "tasks", label: "Tasks" }, { id: "courses", label: "Courses" }, { id: "habits", label: "Habits" }].map(s => (
                  <button key={s.id} onClick={() => { setTab("folder"); setActiveFolderPageId(s.id); }} style={{ border: "none", background: "transparent", color: cs.muted, borderRadius: 6, padding: "3px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", transition: "color 0.15s" }}>{s.label}</button>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, marginTop: 8 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Subfolders ({selectedFolderChildren.length})</div>
              <button onClick={() => setActiveFolderId(selectedFolder.id)} style={{ border: "none", background: "transparent", color: cs.muted, borderRadius: 6, padding: "3px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>+</button>
            </div>
            {selectedFolderChildren.map((f) => (
              <div key={`sf_${f.id}`} style={{ display: "flex", alignItems: "center", gap: 6, background: cs.surface, border: `1px solid ${cs.border}22`, borderRadius: 8, padding: isMobile ? "12px 14px" : "8px 10px", marginBottom: 4 }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color, display: "inline-block" }} />
                {editingFolderId === f.id ? (
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
                    <input autoFocus value={editingFolderName} onChange={e => setEditingFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }} style={{ width: "100%", background: cs.card, border: `1px solid ${accent}`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                      <button onClick={(e) => { e.stopPropagation(); setIconTarget({ type: "folder_editing" }); }} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", fontSize: 16 }}><LucideIcon name={editingFolderIcon || "folder"} size={16} color={cs.muted} /></button>
                      <div style={{ display: "flex", gap: 4 }}>
                        {(ACCENTS || []).map(a => (
                          <button key={a.id} onClick={(e) => { e.stopPropagation(); setEditingFolderColor(a.color); }} style={{ width: 16, height: 16, borderRadius: "50%", background: a.color, border: editingFolderColor === a.color ? `2px solid ${cs.text}` : "none", cursor: "pointer", boxShadow: editingFolderColor === a.color ? `0 0 0 1px ${a.color}` : "none" }} />
                        ))}
                      </div>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => { setActiveFolderId(f.id); setTab("folder"); setFolderSidebarOpen(false); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: "pointer", padding: 0 }}>{f.name}</button>
                )}
                {editingFolderId === f.id ? (
                  <>
                    <button onClick={commitFolderRename} style={{ border: "none", background: accent, color: "#fff", borderRadius: 5, padding: "2px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", fontWeight: 600 }}>OK</button>
                    <button onClick={cancelFolderRename} style={{ ...appIconBtnBase, width: 18, height: 18, fontSize: 10 }}>×</button>
                  </>
                ) : (
                  <button onClick={() => beginFolderRename(f)} style={{ ...appIconBtnBase, width: 24, height: 24 }} title="Edit"><EditIcon size={12} color={cs.muted} /></button>
                )}
                {f.id !== ROOT_MY_LIFE_ID && <button onClick={() => deleteFolder(f.id)} style={{ ...appIconBtnBase, width: 24, height: 24, color: "#ef4444" }} title="Delete"><TrashIcon size={12} color="#ef4444" /></button>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});
