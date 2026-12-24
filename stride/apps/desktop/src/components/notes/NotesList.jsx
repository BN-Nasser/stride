import React, { useState, useMemo } from 'react';
import { GlassPanel } from "./Shared.jsx";
import { LucideIcon } from "../icons/Icons.jsx";

export default function NotesList({
  isSidebarCollapsed, setIsSidebarCollapsed,
  search, setSearch,
  createNote, deleteNote,
  filtered, active, setActive,
  isAr, accent, bg, activeFolderId
}) {
  return (
    <GlassPanel style={{ width: "100%", flexShrink: 0, display: "flex", flexDirection: "column", padding: 10, height: "100%", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
        {isSidebarCollapsed && <button onClick={() => setIsSidebarCollapsed(false)} style={{ background: "transparent", border: "none", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <LucideIcon name="chevron-right" size={18} />
        </button>}
        <div style={{ position: "relative", flex: 1 }}>
          <input 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
            placeholder={isAr ? "بحث..." : "Search..."} 
            style={{ width: "100%", background: "rgba(0,0,0,0.2)", border: `1px solid ${bg.border}55`, borderRadius: 10, padding: "8px 10px 8px 32px", fontSize: 13, color: bg.text }} 
          />
          <div style={{ position: "absolute", left: 10, top: 10, opacity: 0.5 }}>
            <LucideIcon name="search" size={14} />
          </div>
        </div>
        <button 
          onClick={createNote} 
          style={{ width: 34, height: 34, background: accent, border: "none", borderRadius: 10, color: "#fff", cursor: "pointer", boxShadow: `0 4px 12px ${accent}44`, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
        >
          <LucideIcon name="plus" size={18} color="#fff" />
        </button>
      </div>

      <div className="custom-scrollbar notes-list-scroll" style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6 }}>
        {activeFolderId === null ? (
          <div style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, padding: "8px 10px", color: bg.muted, fontSize: 13 }}>
            <LucideIcon name="folder" size={16} />
            <span>{isAr ? "اختر مجلداً لعرض الملاحظات" : "Select a folder to view notes"}</span>
          </div>
        ) : filtered.length === 0 ? (
          <div data-testid="notes-empty" style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 44, padding: "8px 10px", color: bg.muted, fontSize: 13 }}>
            <LucideIcon name="file-text" size={16} />
            <span style={{ flex: 1 }}>{isAr ? "لا توجد ملاحظات" : "No notes found"}</span>
            <button type="button" onClick={createNote} style={{ padding: "5px 9px", borderRadius: 8, border: "none", background: accent, color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{isAr ? "ملاحظة جديدة" : "New note"}</button>
          </div>
        ) : null}
        {filtered.map(n => {
          const isSelected = active === n.id;
          const snippet = n.html.replace(/<[^>]+>/g, ' ').slice(0, 60);
          return (
            <div 
              key={n.id} 
              onClick={() => setActive(n.id)}
              className={`note-item ${isSelected ? 'selected' : ''}`}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("noteId", n.id);
                e.currentTarget.style.opacity = '0.5';
              }}
              onDragEnd={(e) => {
                e.currentTarget.style.opacity = '1';
              }}
              style={{ 
                padding: 9, borderRadius: 9, cursor: "pointer", position: "relative",
                background: isSelected ? "rgba(255,255,255,0.06)" : "transparent",
                border: `1px solid ${isSelected ? `${accent}44` : "rgba(255,255,255,0.04)"}`,
                boxShadow: isSelected ? `0 4px 20px rgba(0,0,0,0.2)` : "none",
                transition: "all 0.2s"
              }}
              onMouseEnter={e => !isSelected && (e.currentTarget.style.background = "rgba(255,255,255,0.03)")}
              onMouseLeave={e => !isSelected && (e.currentTarget.style.background = "transparent")}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <LucideIcon name={n.icon || "file-text"} size={16} />
                <div style={{ flex: 1, fontWeight: 700, fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", color: isSelected ? accent : bg.text }}>{n.title}</div>
                <button 
                  className="delete-note-btn"
                  onClick={(e) => deleteNote(n.id, e)} 
                  style={{ 
                    background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", 
                    display: "flex", alignItems: "center", justifyContent: "center"
                  }}
                >
                  <LucideIcon name="x" size={14} color="#ef4444" />
                </button>
              </div>
              <div style={{ fontSize: 11, color: bg.muted, lineHeight: 1.4, height: 30, overflow: "hidden" }}>{snippet || "..."}</div>
              <div style={{ fontSize: 10, color: bg.muted, marginTop: 6, textAlign: isAr ? "left" : "right", opacity: 0.5 }}>{n.created}</div>
            </div>
          );
        })}
      </div>
    </GlassPanel>
  );
}
