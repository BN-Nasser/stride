import React, { useState, useMemo } from 'react';
import { GlassPanel, FolderIcon } from "./Shared.jsx";
import { FOLDER_COLORS } from "./constants.js";
import { LucideIcon } from "../icons/Icons.jsx";

export default function Sidebar({
  folders, notesList, ROOT_NOTES_FOLDER_ID, isAr, accent, bg,
  isSidebarCollapsed, setIsSidebarCollapsed,
  activeFolderId, setActiveFolderId,
  
  // Folder UI state
  expandedFolders, setExpandedFolders,
  contextMenuFolderId, setContextMenuFolderId,
  renamingFolderId, setRenamingFolderId,
  renamingFolderName, setRenamingFolderName,
  creatingSubfolderId, setCreatingSubfolderId,
  creatingSubfolderName, setCreatingSubfolderName,
  movingFolderId, setMovingFolderId,
  showNewFolderInput, setShowNewFolderInput,
  newFolderName, setNewFolderName,
  
  // Folder Actions
  createFolder, folderChildren, countNotesInFolder, toggleFolderExpand,
  renameFolder, changeFolderColor, addSubfolder, moveFolderTo, deleteFolderAction,
  patchNote, getEligibleMoveTargets
}) {

  if (isSidebarCollapsed) return null;

  const renderFolderContextMenu = (f) => {
    if (contextMenuFolderId !== f.id) return null;

    if (movingFolderId === f.id) {
      const targets = getEligibleMoveTargets(f.id);
      return (
        <div className="folder-ctx-menu" onClick={e => e.stopPropagation()} style={{
          position: "absolute", top: "100%", right: 0, zIndex: 9999, width: 200,
          background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12,
          boxShadow: "0 10px 40px rgba(0,0,0,0.6)", padding: 6, maxHeight: 220, overflowY: "auto"
        }}>
          <div style={{ fontSize: 11, color: bg.muted, padding: "4px 10px", fontWeight: 700, marginBottom: 2 }}>
            {isAr ? "نقل إلى..." : "Move to..."}
          </div>
          <button onClick={() => { moveFolderTo(f.id, ROOT_NOTES_FOLDER_ID); }} style={{
            width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
            textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8
          }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
            <LucideIcon name="library" size={14} color={accent} />
            {isAr ? "كل الملاحظات" : "All Notes (Root)"}
          </button>
          {targets.filter(tf => tf.id !== ROOT_NOTES_FOLDER_ID).map(tf => (
            <button key={tf.id} onClick={() => moveFolderTo(f.id, tf.id)} style={{
              width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
              textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8
            }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              <LucideIcon name="folder" size={14} color={tf.color || accent} />
              {tf.name}
            </button>
          ))}
          <div style={{ borderTop: `1px solid ${bg.border}44`, marginTop: 4, paddingTop: 4 }}>
            <button onClick={() => setMovingFolderId(null)} style={{
              width: "100%", background: "transparent", border: "none", color: bg.muted, padding: "6px 10px",
              textAlign: "center", cursor: "pointer", borderRadius: 8, fontSize: 12
            }}>← {isAr ? "رجوع" : "Back"}</button>
          </div>
        </div>
      );
    }

    return (
      <div className="folder-ctx-menu" onClick={e => e.stopPropagation()} style={{
        position: "absolute", top: "100%", right: 0, zIndex: 9999, width: 220,
        background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12,
        boxShadow: "0 10px 40px rgba(0,0,0,0.6)", padding: 6
      }}>
        <div style={{ padding: "6px 8px" }}>
          <div style={{ fontSize: 11, color: bg.muted, fontWeight: 700, marginBottom: 8, paddingLeft: 2 }}>{isAr ? "لون المجلد" : "Folder Color"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
            {FOLDER_COLORS.map(color => (
              <button
                key={color}
                onClick={(e) => {
                  e.stopPropagation();
                  changeFolderColor(f.id, color);
                }}
                style={{
                  width: 24, height: 24, padding: 0,
                  borderRadius: "50%",
                  background: color,
                  border: `2px solid ${(f.color || "#3b82f6") === color ? "#fff" : "transparent"}`,
                  cursor: "pointer",
                  transition: "transform 0.15s, box-shadow 0.15s",
                  boxShadow: (f.color || "#3b82f6") === color ? `0 0 8px ${color}88` : "none"
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = "scale(1.15)"; e.currentTarget.style.boxShadow = `0 4px 12px ${color}66`; }}
                onMouseLeave={e => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = (f.color || "#3b82f6") === color ? `0 0 8px ${color}88` : "none"; }}
              />
            ))}
          </div>
        </div>
        <div style={{ borderTop: `1px solid ${bg.border}33`, margin: "8px 0" }} />
        <button onClick={() => { setRenamingFolderId(f.id); setRenamingFolderName(f.name); setContextMenuFolderId(null); }} style={{
          width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
          textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8
        }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          <LucideIcon name="pencil" size={13} />
          {isAr ? "إعادة تسمية" : "Rename"}
        </button>
        <button onClick={() => { setCreatingSubfolderId(f.id); setCreatingSubfolderName(""); setContextMenuFolderId(null); setExpandedFolders(prev => new Set([...prev, f.id])); }} style={{
          width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
          textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8
        }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          <LucideIcon name="plus-circle" size={13} />
          {isAr ? "مجلد فرعي" : "Add Subfolder"}
        </button>
        <button onClick={() => setMovingFolderId(f.id)} style={{
          width: "100%", background: "transparent", border: "none", color: bg.text, padding: "8px 10px",
          textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8
        }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,0.06)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          <LucideIcon name="folder-input" size={13} />
          {isAr ? "نقل إلى..." : "Move to..."}
        </button>
        <div style={{ borderTop: `1px solid ${bg.border}33`, margin: "4px 0" }} />
        <button onClick={() => deleteFolderAction(f.id)} style={{
          width: "100%", background: "transparent", border: "none", color: "#ef4444", padding: "8px 10px",
          textAlign: "left", cursor: "pointer", borderRadius: 8, fontSize: 13, display: "flex", alignItems: "center", gap: 8
        }} onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.1)"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
          <LucideIcon name="trash-2" size={13} color="#ef4444" />
          {isAr ? "حذف" : "Delete"}
        </button>
      </div>
    );
  };

  const renderFolderItem = (f, depth = 0) => {
    const isSelected = activeFolderId === f.id;
    const children = folderChildren(f.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedFolders.has(f.id);
    const noteCount = countNotesInFolder(f.id);
    const isRenaming = renamingFolderId === f.id;
    const isCreatingSub = creatingSubfolderId === f.id;
    const isRoot = f.id === ROOT_NOTES_FOLDER_ID;

    return (
      <div key={f.id} style={{ marginLeft: depth * 14 }}>
        <div 
          onClick={() => setActiveFolderId(f.id)}
          onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.background = `${accent}33`; }}
          onDragLeave={(e) => { e.currentTarget.style.background = isSelected ? `${accent}15` : "transparent"; }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.style.background = isSelected ? `${accent}15` : "transparent";
            const noteId = e.dataTransfer.getData("noteId");
            if (noteId) patchNote(noteId, { folderId: f.id });
          }}
          style={{ 
            display: "flex", alignItems: "center", gap: 6, padding: "7px 10px", borderRadius: 10, cursor: "pointer",
            background: isSelected ? `${accent}15` : "transparent",
            borderRight: isSelected ? `3px solid ${accent}` : "none",
            transition: "all 0.2s",
            marginBottom: 1,
            position: "relative"
          }}
          onMouseEnter={e => !isSelected && (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
          onMouseLeave={e => !isSelected && (e.currentTarget.style.background = "transparent")}
        >
          {hasChildren ? (
            <button onClick={(e) => toggleFolderExpand(f.id, e)} style={{
              background: "transparent", border: "none", cursor: "pointer", padding: 0, width: 16, height: 16,
              color: bg.muted, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0
            }}>
              <LucideIcon name={isExpanded ? "chevron-down" : "chevron-right"} size={12} />
            </button>
          ) : (
            <span style={{ width: 16, flexShrink: 0 }} />
          )}
          <FolderIcon color={f.color} size={16} />
          {isRenaming ? (
            <input
              autoFocus
              value={renamingFolderName}
              onChange={e => setRenamingFolderName(e.target.value)}
              onKeyDown={e => {
                if (e.key === "Enter") renameFolder(f.id, renamingFolderName);
                if (e.key === "Escape") setRenamingFolderId(null);
              }}
              onBlur={() => renameFolder(f.id, renamingFolderName)}
              onClick={e => e.stopPropagation()}
              style={{
                flex: 1, background: "rgba(0,0,0,0.3)", border: `1px solid ${accent}`, borderRadius: 6,
                padding: "2px 6px", fontSize: 12, color: bg.text, outline: "none", minWidth: 0
              }}
            />
          ) : (
            <span title={f.name} style={{ flex: 1, minWidth: 0, fontSize: 12.5, fontWeight: isSelected ? 600 : 500, color: isSelected ? bg.text : bg.muted, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere", lineHeight: 1.35 }}>
              {f.name}
            </span>
          )}
          {noteCount > 0 && !isRenaming && (
            <span style={{
              fontSize: 10, color: bg.muted, background: "rgba(255,255,255,0.06)", borderRadius: 10,
              padding: "1px 6px", fontWeight: 600, flexShrink: 0
            }}>
              {noteCount}
            </span>
          )}
          {!isRoot && !isRenaming && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                setContextMenuFolderId(prev => prev === f.id ? null : f.id);
                setMovingFolderId(null);
              }}
              style={{
                opacity: isSelected || contextMenuFolderId === f.id ? 0.8 : 0,
                background: "transparent", border: "none", cursor: "pointer", fontSize: 14, color: bg.muted,
                padding: "0 2px", flexShrink: 0, transition: "opacity 0.2s"
              }}
              onMouseEnter={e => e.currentTarget.style.opacity = 1}
            >
               <LucideIcon name="more-horizontal" size={14} />
            </button>
          )}
          {renderFolderContextMenu(f)}
        </div>
        {isExpanded && children.map(c => renderFolderItem(c, depth + 1))}
        {isCreatingSub && isExpanded && (
          <div style={{ marginLeft: (depth + 1) * 14 + 22, padding: "4px 0" }}>
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <LucideIcon name="folder" size={12} />
              <input
                autoFocus
                value={creatingSubfolderName}
                onChange={e => setCreatingSubfolderName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") addSubfolder(f.id, creatingSubfolderName);
                  if (e.key === "Escape") { setCreatingSubfolderId(null); setCreatingSubfolderName(""); }
                }}
                onBlur={() => { if (creatingSubfolderName.trim()) addSubfolder(f.id, creatingSubfolderName); else { setCreatingSubfolderId(null); setCreatingSubfolderName(""); } }}
                placeholder={isAr ? "اسم المجلد..." : "Folder name..."}
                style={{
                  flex: 1, background: "rgba(0,0,0,0.3)", border: `1px solid ${accent}`, borderRadius: 6,
                  padding: "4px 8px", fontSize: 12, color: bg.text, outline: "none"
                }}
              />
            </div>
          </div>
        )}
        {isCreatingSub && !isExpanded && (
          <div style={{ marginLeft: (depth + 1) * 14 + 22, padding: "4px 0" }}>
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <LucideIcon name="folder" size={14} color={accent} />
              <input
                autoFocus
                value={creatingSubfolderName}
                onChange={e => setCreatingSubfolderName(e.target.value)}
                onKeyDown={e => {
                  if (e.key === "Enter") addSubfolder(f.id, creatingSubfolderName);
                  if (e.key === "Escape") { setCreatingSubfolderId(null); setCreatingSubfolderName(""); }
                }}
                onBlur={() => { if (creatingSubfolderName.trim()) addSubfolder(f.id, creatingSubfolderName); else { setCreatingSubfolderId(null); setCreatingSubfolderName(""); } }}
                placeholder={isAr ? "اسم المجلد..." : "Folder name..."}
                style={{
                  flex: 1, background: "rgba(0,0,0,0.3)", border: `1px solid ${accent}`, borderRadius: 6,
                  padding: "4px 8px", fontSize: 12, color: bg.text, outline: "none"
                }}
              />
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <GlassPanel style={{ width: "100%", flexShrink: 0, display: "flex", flexDirection: "column", padding: 12, height: "100%", overflow: "hidden" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <div style={{ fontSize: 11, fontWeight: 800, color: accent, letterSpacing: 1.5 }}>STRIDE NOTES</div>
        <button onClick={() => setIsSidebarCollapsed(true)} style={{ background: "transparent", border: "none", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <LucideIcon name="chevron-left" size={18} />
        </button>
      </div>

      <button
        onClick={() => setShowNewFolderInput(prev => !prev)}
        style={{
          width: "100%", background: showNewFolderInput ? `${accent}22` : "rgba(255,255,255,0.04)",
          border: `1px dashed ${showNewFolderInput ? accent : bg.border + "55"}`, borderRadius: 10,
          padding: "7px 10px", color: showNewFolderInput ? accent : bg.muted, cursor: "pointer",
          fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 6,
          marginBottom: 8, transition: "all 0.2s"
        }}
      >
        <LucideIcon name="plus" size={14} /> {isAr ? "مجلد جديد" : "New Folder"}
      </button>

      {showNewFolderInput && (
        <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
          <input
            autoFocus
            value={newFolderName}
            onChange={e => setNewFolderName(e.target.value)}
            onKeyDown={e => {
              if (e.key === "Enter") createFolder(null, newFolderName);
              if (e.key === "Escape") { setShowNewFolderInput(false); setNewFolderName(""); }
            }}
            placeholder={isAr ? "اسم المجلد..." : "Folder name..."}
            style={{ flex: 1, background: "rgba(0,0,0,0.2)", border: `1px solid ${accent}55`, borderRadius: 8, padding: "6px 10px", fontSize: 12, color: bg.text, outline: "none" }}
          />
          <button onClick={() => createFolder(null, newFolderName)} style={{ width: 30, background: accent, border: "none", borderRadius: 8, color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LucideIcon name="check" size={16} color="#fff" />
          </button>
        </div>
      )}

      <div className="custom-scrollbar" style={{ flex: 1, overflowY: "auto" }}>
        <div 
          onClick={() => setActiveFolderId(ROOT_NOTES_FOLDER_ID)} 
          onDragOver={(e) => { e.preventDefault(); e.currentTarget.style.background = `${accent}33`; }}
          onDragLeave={(e) => { e.currentTarget.style.background = activeFolderId === ROOT_NOTES_FOLDER_ID ? `${accent}15` : "transparent"; }}
          onDrop={(e) => {
            e.preventDefault();
            e.currentTarget.style.background = activeFolderId === ROOT_NOTES_FOLDER_ID ? `${accent}15` : "transparent";
            const noteId = e.dataTransfer.getData("noteId");
            if (noteId) patchNote(noteId, { folderId: ROOT_NOTES_FOLDER_ID });
          }}
          style={{
            display: "flex", alignItems: "center", gap: 8, padding: "9px 10px", borderRadius: 10, cursor: "pointer",
            background: activeFolderId === ROOT_NOTES_FOLDER_ID ? `${accent}15` : "transparent",
            marginBottom: 4,
            borderRight: activeFolderId === ROOT_NOTES_FOLDER_ID ? `3px solid ${accent}` : "none"
          }}
          onMouseEnter={e => activeFolderId !== ROOT_NOTES_FOLDER_ID && (e.currentTarget.style.background = "rgba(255,255,255,0.05)")}
          onMouseLeave={e => activeFolderId !== ROOT_NOTES_FOLDER_ID && (e.currentTarget.style.background = "transparent")}
        >
          <span style={{ width: 16 }} />
          <span style={{ fontSize: 14 }}><FolderIcon color="#3b82f6" size={16} /></span>
          <span style={{ fontSize: 12, fontWeight: 700, flex: 1 }}>{isAr ? "كل الملاحظات" : "All Notes"}</span>
          <span style={{ fontSize: 10, color: bg.muted, background: "rgba(255,255,255,0.06)", borderRadius: 10, padding: "1px 6px", fontWeight: 600 }}>
            {notesList.length}
          </span>
        </div>

        {folderChildren(null).filter(f => f.id !== ROOT_NOTES_FOLDER_ID).map(f => renderFolderItem(f))}
      </div>
    </GlassPanel>
  );
}
