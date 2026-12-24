import React from "react";
import {
  TrashIcon,
  EditIcon,
  LucideIcon
} from "../../components/icons/Icons";

export function Sidebar({
  // UI/Data
  cs,
  accent,
  isMobile,
  isRTL,
  settings,
  t,
  ROOT_MY_LIFE_ID,
  // Tasks data
  allOpenTasks,
  todayOpenCount,
  next7OpenCount,
  inboxOpenCount,
  summaryCount,
  // Navigation state
  tab,
  activeFolderId,
  taskBoardPreset,
  // Folders data
  folders,
  folderChildrenMap,
  // Sidebar state
  sidebarAddingFolder,
  setSidebarAddingFolder,
  sidebarNewFolderName,
  setSidebarNewFolderName,
  sidebarFolderCollapsed,
  setSidebarFolderCollapsed,
  editingFolderId,
  setEditingFolderId,
  editingFolderName,
  setEditingFolderName,
  editingFolderColor,
  setEditingFolderColor,
  ACCENTS,
  // Filters state
  customFilters,
  setCustomFilters,
  addingFilter,
  setAddingFilter,
  newFilterName,
  setNewFilterName,
  newFilterPreset,
  setNewFilterPreset,
  editingFilterId,
  setEditingFilterId,
  editingFilterName,
  setEditingFilterName,
  // Tags state
  customTags,
  setCustomTags,
  addingTag,
  setAddingTag,
  newTagName,
  setNewTagName,
  editingTagId,
  setEditingTagId,
  editingTagName,
  setEditingTagName,
  topTaskTags,
  // Functions
  applyTaskPreset,
  setActiveFolderId,
  setTab,
  addFolder,
  deleteFolder,
  beginFolderRename,
  commitFolderRename,
  cancelFolderRename,
  openByFolder,
  statusOf,
  // Mobile drawer
  mobileDrawerOpen,
  setMobileDrawerOpen,
  // Folder sidebar
  folderSidebarOpen,
  setFolderSidebarOpen,
  newRootFolderName,
  setNewRootFolderName,
  selectedFolder,
  selectedFolderChildren,
  renderFolderTree,
  // Stats
  statsSubTab,
  setStatsSubTab,
  // Utils
  appIconBtnBase,
  tickTagColors,
  leftSidebarW,
}) {
  const isAr = settings.lang === "ar";

  // Sidebar content JSX
  const sidebarContent = (
    <>
      <style>{`.sidebar-modern button:hover{opacity:1!important}.sidebar-nav-item{transition:background 0.15s,color 0.15s}.sidebar-nav-item:hover{background:rgba(255,255,255,0.05)!important}.sidebar-section-btn{opacity:0;transition:opacity 0.15s}.sidebar-section:hover .sidebar-section-btn{opacity:0.7}.sidebar-row-actions{opacity:0;pointer-events:none;transition:opacity 0.15s}.sidebar-section:hover .sidebar-row-actions,.sidebar-section:focus-within .sidebar-row-actions{opacity:1;pointer-events:auto}`}</style>
      
      {/* Smart Lists */}
      <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
        {[
          { id: "all", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>, label: isAr ? "الكل" : "All", count: allOpenTasks.length, onClick: () => applyTaskPreset("all") },
          { id: "today", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>, label: isAr ? "اليوم" : "Today", count: todayOpenCount, onClick: () => applyTaskPreset("today") },
          { id: "next7", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>, label: isAr ? "الأسبوع" : "Next 7 Days", count: next7OpenCount, onClick: () => applyTaskPreset("next7") },
          { id: "inbox", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>, label: isAr ? "الوارد" : "Inbox", count: inboxOpenCount, onClick: () => applyTaskPreset("folder", ROOT_MY_LIFE_ID) },
          { id: "summary", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>, label: isAr ? "الملخص" : "Summary", count: summaryCount, onClick: () => { setTab("stats"); if (setStatsSubTab) setStatsSubTab("overview"); } },
        ].map(item => {
          const active = (item.id === "all" && taskBoardPreset?.key === "all") ||
                        (item.id === "today" && taskBoardPreset?.key === "today") ||
                        (item.id === "next7" && taskBoardPreset?.key === "next7") ||
                        (item.id === "inbox" && taskBoardPreset?.key === "folder" && taskBoardPreset?.value === ROOT_MY_LIFE_ID) ||
                        (item.id === "summary" && tab === "stats");

          return (
            <button key={`smart_${item.id}`} onClick={item.onClick} className="sidebar-nav-item" style={{ 
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 14px", 
              borderRadius: 8, border: "none", 
              background: active ? "rgba(79, 142, 247, 0.10)" : "transparent", 
              borderLeft: active ? "3px solid #4F8EF7" : "3px solid transparent",
              color: active ? "#4F8EF7" : "var(--text-primary)", 
              cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : "var(--font-size-base)", textAlign: "left", width: "100%", 
              fontWeight: active ? "var(--font-weight-semibold)" : "var(--font-weight-regular)", 
              transition: "all 0.15s ease"
            }}>
              <span style={{ display: "flex", alignItems: "center", gap: 11, overflow: "hidden" }}><span style={{ color: active ? "var(--accent-blue)" : "var(--text-secondary)", display: "flex", flexShrink: 0 }}>{item.icon}</span><span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</span></span>
              {item.count > 0 && <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: active ? "var(--accent-blue)" : "var(--text-secondary)", fontWeight: 500, minWidth: 18, textAlign: "right" }}>{item.count}</span>}
            </button>
          );
        })}
      </div>

      <div style={{ height: 1, background: "var(--border)", opacity: 0.3, margin: "8px 12px" }} />
      
      {/* Lists Section */}
      <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, padding: "0 14px", marginTop: 8 }}>
        <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: "var(--font-weight-bold)", textTransform: "uppercase", letterSpacing: "0.12em" }}>{isAr ? "القوائم" : "Lists"}</div>
        <button className="sidebar-section-btn" onClick={() => { setSidebarAddingFolder("__root__"); setSidebarNewFolderName(""); }} style={{ width: 28, height: 28, borderRadius: 7, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
          <LucideIcon name="plus" size={16} />
        </button>
      </div>
      
      {sidebarAddingFolder === "__root__" && (
        <div style={{ display: "flex", gap: 4, marginBottom: 6, padding: "0 6px" }}>
          <input autoFocus value={sidebarNewFolderName} onChange={e => setSidebarNewFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, null); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } } if (e.key === "Escape") { setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} placeholder={isAr ? "اسم القائمة" : "List name"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none" }} />
          <button onClick={() => { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, null); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 7, padding: "0 12px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer", fontWeight: 600 }}>Add</button>
          <button onClick={() => { setSidebarAddingFolder(null); setSidebarNewFolderName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 7, width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LucideIcon name="x" size={14} />
          </button>
        </div>
      )}
      
      <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
        {(() => {
          const renderSidebarFolders = (parentId, depth = 0) => {
            const children = folderChildrenMap.get(parentId ?? null) || [];
            return children.map(f => {
              const active = (tab === "tasks" || tab === "habits" || tab === "folder") && activeFolderId === f.id;
              const subChildren = folderChildrenMap.get(f.id) || [];
              const open = sidebarFolderCollapsed[f.id] !== true;
              const isEditing = editingFolderId === f.id;
              return (
                <div key={`sb_f_${f.id}`}>
                  <div className="sidebar-nav-item sidebar-section" style={{ 
                    display: "flex", alignItems: "flex-start", gap: 7, padding: "7px 10px", borderRadius: 8, border: "none", 
                    background: active ? "rgba(79, 142, 247, 0.08)" : "transparent", 
                    borderLeft: active ? "3px solid var(--accent-blue)" : "3px solid transparent",
                    marginLeft: depth * 12, cursor: "pointer", position: "relative",
                    transition: "all 0.15s ease"
                  }}
                    onContextMenu={e => { e.preventDefault(); if (f.id !== ROOT_MY_LIFE_ID) { beginFolderRename(f); } }}
                  >
                    {subChildren.length > 0 ? (
                      <button onClick={e => { e.stopPropagation(); setSidebarFolderCollapsed(p => ({ ...p, [f.id]: !p[f.id] })); }} style={{ width: 20, height: 20, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                        <LucideIcon name={open ? "chevron-down" : "chevron-right"} size={14} />
                      </button>
                    ) : (
                      <span style={{ width: 4, flexShrink: 0 }} />
                    )}
                    <svg width="15" height="15" viewBox="0 0 24 24" fill={isEditing ? (editingFolderColor || f.color || accent) : (f.color || accent)} style={{ flexShrink: 0, filter: `drop-shadow(0 2px 4px ${(isEditing ? (editingFolderColor || f.color || accent) : (f.color || accent))}44)` }}><path d="M10 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.9 21.1 6 20 6H12L10 4Z" /></svg>
                    {isEditing ? (
                      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6, minWidth: 0, marginRight: 8 }}>
                        <input autoFocus value={editingFolderName} onChange={e => setEditingFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }} onBlur={commitFolderRename} style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none" }} />
                        <div style={{ display: "flex", gap: 5, padding: "2px 2px 4px", flexWrap: "wrap" }}>
                          {(ACCENTS || [{ id: "pink", color: "#ec4899" }, { id: "blue", color: "#3b82f6" }, { id: "green", color: "#10b981" }, { id: "yellow", color: "#f59e0b" }, { id: "purple", color: "#8b5cf6" }, { id: "red", color: "#ef4444" }]).map(a => (
                            <button
                              key={`col_${a.id}`}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setEditingFolderColor(a.color);
                              }}
                              style={{
                                width: 14, height: 14, borderRadius: "50%", background: a.color,
                                border: (editingFolderColor || f.color) === a.color ? `2px solid ${cs.bg}` : `2px solid transparent`,
                                outline: (editingFolderColor || f.color) === a.color ? `2px solid ${a.color}` : "none",
                                cursor: "pointer", padding: 0,
                                boxShadow: (editingFolderColor || f.color) === a.color ? `0 0 6px ${a.color}88` : `none`
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => { setActiveFolderId(f.id); setTab("folder"); }} title={f.name} style={{ flex: 1, textAlign: "start", background: "transparent", border: "none", color: active ? accent : cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 13.5, cursor: "pointer", padding: 0, fontWeight: active ? 600 : 500, fontFamily: "inherit", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.35, minWidth: 0 }}>{f.name}</button>
                    )}
                    {openByFolder(f.id) > 0 && <span style={{ fontSize: 12, color: active ? accent : cs.muted, flexShrink: 0, fontWeight: 600, fontVariantNumeric: "tabular-nums", paddingTop: 2 }}>{openByFolder(f.id)}</span>}
                    <span className="sidebar-row-actions" style={{ position: "absolute", insetInlineEnd: 6, top: "50%", transform: "translateY(-50%)", display: "flex", gap: 2, background: "var(--bg-secondary)", borderRadius: 6, padding: "1px 2px" }}>
                    <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); setSidebarAddingFolder(f.id); setSidebarNewFolderName(""); }} style={{ width: 20, height: 20, borderRadius: 5, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={isAr ? "فولدر فرعي" : "Add subfolder"}>
                      <LucideIcon name="plus" size={12} />
                    </button>
                    {!isEditing && (
                      <>
                        <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); beginFolderRename(f); }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={isAr ? "تعديل" : "Edit"}>
                          <LucideIcon name="pencil" size={12} />
                        </button>
                        <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); if (confirm(isAr ? "حذف هذا الفولدر وكل محتوياته؟" : "Delete this folder and all contents?")) { deleteFolder(f.id); } }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={isAr ? "حذف" : "Delete"}>
                          <LucideIcon name="trash-2" size={12} />
                        </button>
                      </>
                    )}
                    </span>
                  </div>
                  {sidebarAddingFolder === f.id && (
                    <div style={{ display: "flex", gap: 4, marginTop: 2, marginLeft: (depth + 1) * 14 + 10, paddingRight: 6 }}>
                      <input autoFocus value={sidebarNewFolderName} onChange={e => setSidebarNewFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, f.id); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } } if (e.key === "Escape") { setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} placeholder={isAr ? "فولدر فرعي" : "Subfolder"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, padding: "5px 7px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
                      <button onClick={() => { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, f.id); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 5, padding: "0 8px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", fontWeight: 600 }}>Add</button>
                      <button onClick={() => { setSidebarAddingFolder(null); setSidebarNewFolderName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 5, padding: "0 8px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>×</button>
                    </div>
                  )}
                  {open && subChildren.length > 0 && renderSidebarFolders(f.id, depth + 1)}
                </div>
              );
            });
          };
          return renderSidebarFolders(null);
        })()}
      </div>

      {/* Filters Section: heading only once a filter exists or is being added */}
      {((customFilters || []).length === 0 && !addingFilter && (customTags || []).length === 0 && !(topTaskTags || []).length && !addingTag) && (
        <div style={{ display: "flex", gap: 6, margin: "10px 10px 4px" }}>
          <button type="button" onClick={() => { setAddingFilter(true); setNewFilterName(""); setNewFilterPreset("daily_focus"); }} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, minHeight: 32, border: `1px solid var(--border)`, borderRadius: 8, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>
            <LucideIcon name="plus" size={13} />{isAr ? "فلتر" : "Filter"}
          </button>
          <button type="button" onClick={() => { setAddingTag(true); setNewTagName(""); }} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 5, minHeight: 32, border: `1px solid var(--border)`, borderRadius: 8, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>
            <LucideIcon name="plus" size={13} />{isAr ? "وسم" : "Tag"}
          </button>
        </div>
      )}
      <div style={{ display: ((customFilters || []).length || addingFilter) ? "block" : "none", height: 1, background: "var(--border)", opacity: 0.3, margin: "12px 12px 8px" }} />
      <div className="sidebar-section" style={{ display: ((customFilters || []).length || addingFilter) ? "flex" : "none", alignItems: "center", justifyContent: "space-between", marginBottom: 6, padding: "0 14px" }}>
        <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: "var(--font-weight-bold)", textTransform: "uppercase", letterSpacing: "0.12em" }}>{isAr ? "الفلاتر" : "Filters"}</div>
        <button className="sidebar-section-btn" onClick={() => { setAddingFilter(true); setNewFilterName(""); setNewFilterPreset("daily_focus"); }} style={{ width: 20, height: 20, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
          <LucideIcon name="plus" size={14} />
        </button>
      </div>
      {addingFilter && (
        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 8, padding: "8px", background: cs.surface, borderRadius: 10, marginInline: 4 }}>
          <input autoFocus value={newFilterName} onChange={e => setNewFilterName(e.target.value)} placeholder={isAr ? "اسم الفلتر" : "Filter name"} style={{ background: cs.bg, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: 13, outline: "none" }} />
          <select value={newFilterPreset} onChange={e => setNewFilterPreset(e.target.value)} style={{ background: cs.bg, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: 13, outline: "none", appearance: "auto" }}>
            <option value="daily_focus">{isAr ? "تركيز اليوم" : "Today's Focus"}</option>
            <option value="today">{isAr ? "اليوم" : "Today"}</option>
            <option value="next7">{isAr ? "السبعة أيام القادمة" : "Next 7 Days"}</option>
            <option value="completed">{isAr ? "مكتمل" : "Completed"}</option>
            <option value="high_priority">{isAr ? "أولوية عالية" : "High Priority"}</option>
            <option value="no_date">{isAr ? "بدون تاريخ" : "No Date"}</option>
          </select>
          <div style={{ display: "flex", gap: 4 }}>
            <button onClick={() => { const v = newFilterName.trim(); if (v) { setCustomFilters(p => [...(p||[]), { id: `filter_${Date.now()}`, name: v, preset: newFilterPreset, icon: "search" }]); setAddingFilter(false); setNewFilterName(""); } }} style={{ flex: 1, border: "none", background: accent, color: "#fff", borderRadius: 7, padding: "7px 0", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>{isAr ? "إضافة" : "Add"}</button>
            <button onClick={() => { setAddingFilter(false); setNewFilterName(""); }} style={{ flex: 1, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, borderRadius: 7, padding: "7px 0", fontSize: 13, cursor: "pointer" }}>{isAr ? "إلغاء" : "Cancel"}</button>
          </div>
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
        {(customFilters || []).map(cf => {
          const active = taskBoardPreset?.key === cf.preset && taskBoardPreset?.filterId === cf.id;
          const isEditing = editingFilterId === cf.id;
          const presetIcons = { daily_focus: "target", today: "calendar", next7: "calendar-days", completed: "check-circle", high_priority: "alert-circle", no_date: "inbox" };
          return (
            <div key={cf.id} className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 8, border: "none", background: active ? accent + "18" : "transparent", position: "relative" }}>
              <div style={{ flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LucideIcon name={cf.icon || presetIcons[cf.preset] || "search"} size={14} color={active ? accent : cs.muted} />
              </div>
              {isEditing ? (
                <input autoFocus value={editingFilterName} onChange={e => setEditingFilterName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingFilterName.trim(); if (v) { setCustomFilters(p => (p||[]).map(x => x.id === cf.id ? { ...x, name: v } : x)); setEditingFilterId(null); } } if (e.key === "Escape") setEditingFilterId(null); }} onBlur={() => { const v = editingFilterName.trim(); if (v) { setCustomFilters(p => (p||[]).map(x => x.id === cf.id ? { ...x, name: v } : x)); } setEditingFilterId(null); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 }} />
              ) : (
                <button onClick={() => { applyTaskPreset(cf.preset); }} title={cf.name} style={{ flex: 1, textAlign: "start", background: "transparent", border: "none", color: active ? accent : cs.muted, fontSize: 13, cursor: "pointer", padding: 0, fontWeight: active ? 600 : 500, fontFamily: "inherit", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.35, minWidth: 0 }}>
                  {cf.name}
                </button>
              )}
              <span className="sidebar-row-actions" style={{ position: "absolute", insetInlineEnd: 6, top: "50%", transform: "translateY(-50%)", display: "flex", gap: 2, background: "var(--bg-secondary)", borderRadius: 6, padding: "1px 2px" }}>
              <button className="sidebar-section-btn" onClick={() => { setEditingFilterId(cf.id); setEditingFilterName(cf.name); }} style={{ width: 22, height: 22, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                <LucideIcon name="pencil" size={10} />
              </button>
              <button className="sidebar-section-btn" onClick={() => setCustomFilters(p => (p||[]).filter(x => x.id !== cf.id))} style={{ width: 22, height: 22, borderRadius: 4, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                <LucideIcon name="x" size={10} />
              </button>
              </span>
            </div>
          );
        })}
      </div>

      {/* Tags Section: heading only once a tag exists or is being added */}
      <div style={{ display: ((customTags || []).length || (topTaskTags || []).length || addingTag) ? "block" : "none", height: 1, background: "var(--border)", opacity: 0.3, margin: "12px 12px 8px" }} />
      <div className="sidebar-section" style={{ display: ((customTags || []).length || (topTaskTags || []).length || addingTag) ? "flex" : "none", alignItems: "center", justifyContent: "space-between", marginBottom: 6, padding: "0 14px" }}>
        <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: "var(--font-weight-bold)", textTransform: "uppercase", letterSpacing: "0.12em" }}>{isAr ? "الوسوم" : "Tags"}</div>
        <button className="sidebar-section-btn" onClick={() => { setAddingTag(true); setNewTagName(""); }} style={{ width: 20, height: 20, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
          <LucideIcon name="plus" size={14} />
        </button>
      </div>
      {addingTag && (
        <div style={{ display: "flex", gap: 4, marginBottom: 6, padding: "0 6px" }}>
          <input autoFocus value={newTagName} onChange={e => setNewTagName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = newTagName.trim(); if (v) { setCustomTags(p => [...(p||[]), { id: `tag_${Date.now()}`, name: v, color: tickTagColors[((customTags || []).length) % tickTagColors.length] }]); setAddingTag(false); setNewTagName(""); } } if (e.key === "Escape") { setAddingTag(false); setNewTagName(""); } }} placeholder={isAr ? "اسم الوسم" : "Tag name"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, padding: "6px 8px", color: cs.text, fontSize: 13, outline: "none" }} />
          <button onClick={() => { const v = newTagName.trim(); if (v) { setCustomTags(p => [...(p||[]), { id: `tag_${Date.now()}`, name: v, color: tickTagColors[((customTags || []).length) % tickTagColors.length] }]); setAddingTag(false); setNewTagName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 6, padding: "0 10px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>Add</button>
          <button onClick={() => { setAddingTag(false); setNewTagName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 6, width: 32, height: 32, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <LucideIcon name="x" size={14} />
          </button>
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
        {(() => {
          const customTagNames = new Set((customTags || []).map(t => t.name));
          const safeTopTags = (topTaskTags || []);
          const autoOnly = safeTopTags.filter(t => !customTagNames.has(t.name));
          const allDisplayTags = [...(customTags || []).map(ct => {
            const autoMatch = safeTopTags.find(at => at.name === ct.name);
            return { ...ct, count: autoMatch ? autoMatch.count : 0, isCustom: true };
          }), ...autoOnly.map(at => ({ ...at, id: `auto_${at.name}`, isCustom: false }))];
          
          return allDisplayTags.map(tag => {
            const active = taskBoardPreset?.key === "tag" && taskBoardPreset?.value === tag.name;
            const isEditing = editingTagId === tag.id;
            return (
              <div key={`tag_${tag.id}`} className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", borderRadius: 8, border: "none", background: active ? accent + "18" : "transparent", position: "relative" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: tag.color, display: "inline-block", flexShrink: 0, boxShadow: `0 0 6px ${tag.color}44` }} />
                {isEditing ? (
                  <input autoFocus value={editingTagName} onChange={e => setEditingTagName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingTagName.trim(); if (v) { setCustomTags(p => (p||[]).map(x => x.id === tag.id ? { ...x, name: v } : x)); setEditingTagId(null); } } if (e.key === "Escape") setEditingTagId(null); }} onBlur={() => { const v = editingTagName.trim(); if (v) { setCustomTags(p => (p||[]).map(x => x.id === tag.id ? { ...x, name: v } : x)); } setEditingTagId(null); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 }} />
                ) : (
                  <button onClick={() => { applyTaskPreset("tag", tag.name); }} title={tag.name} style={{ flex: 1, textAlign: "start", background: "transparent", border: "none", color: active ? accent : cs.muted, fontSize: 13, cursor: "pointer", padding: 0, fontWeight: active ? 600 : 500, fontFamily: "inherit", display: "block", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.35, minWidth: 0 }}>
                    {tag.name}
                  </button>
                )}
                {tag.isCustom && (
                  <span className="sidebar-row-actions" style={{ position: "absolute", insetInlineEnd: 6, top: "50%", transform: "translateY(-50%)", display: "flex", gap: 2, background: "var(--bg-secondary)", borderRadius: 6, padding: "1px 2px" }}>
                    <button className="sidebar-section-btn" onClick={() => { setEditingTagId(tag.id); setEditingTagName(tag.name); }} style={{ width: 22, height: 22, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                      <LucideIcon name="pencil" size={10} />
                    </button>
                    <button className="sidebar-section-btn" onClick={() => setCustomTags(p => (p||[]).filter(x => x.id !== tag.id))} style={{ width: 22, height: 22, borderRadius: 4, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                      <LucideIcon name="x" size={10} />
                    </button>
                  </span>
                )}
              </div>
            );
          });
        })()}
      </div>

      <div style={{ marginTop: "auto", paddingTop: 12, borderTop: `1px solid ${cs.border}33` }}>
         <button onClick={() => { setTab("stats"); if (setStatsSubTab) setStatsSubTab("task"); }} className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, border: "none", background: (tab === "stats" && statsSubTab === "task") ? accent + "18" : "transparent", color: (tab === "stats" && statsSubTab === "task") ? accent : cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, textAlign: "left", width: "100%" }}>
          <LucideIcon name="check-circle" size={16} color={(tab === "stats" && statsSubTab === "task") ? accent : cs.muted} />
          {isAr ? "مكتمل" : "Completed"}
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Folder Sidebar Drawer */}
      {folderSidebarOpen && (
        <div onClick={() => setFolderSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "#0008", zIndex: 180, display: "flex", justifyContent: isRTL ? "flex-start" : "flex-end" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "min(380px,92vw)", height: "100%", background: cs.card, borderLeft: isRTL ? "none" : `1px solid ${cs.border}`, borderRight: isRTL ? `1px solid ${cs.border}` : "none", padding: 14, overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{t.folders}</div>
             <button onClick={() => setFolderSidebarOpen(false)} style={{ width: 32, height: 32, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LucideIcon name="x" size={16} />
              </button>
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
              <input value={newRootFolderName} onChange={e => setNewRootFolderName(e.target.value)} placeholder={t.addFolder} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "9px 11px", color: cs.text, outline: "none", fontSize: isMobile ? "var(--mob-font-lg)" : 14 }} />
               <button onClick={() => { const v = (newRootFolderName || "").trim(); if (!v) return; addFolder(v, activeFolderId === "all" ? ROOT_MY_LIFE_ID : activeFolderId); setNewRootFolderName(""); }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", width: 42, height: 42, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <LucideIcon name="plus" size={20} />
              </button>
            </div>
            <div>{renderFolderTree()}</div>

            {selectedFolder && (
              <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${cs.border}33` }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Sections</div>
                  <div style={{ display: "flex", gap: 3 }}>
                    {[{ id: "tasks", label: "Tasks" }, { id: "courses", label: "Courses" }, { id: "habits", label: "Habits" }].map(s => (
                      <button key={s.id} onClick={() => { setTab("folder"); }} style={{ border: "none", background: "transparent", color: cs.muted, borderRadius: 6, padding: "3px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", transition: "color 0.15s" }}>{s.label}</button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, marginTop: 8 }}>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Subfolders ({selectedFolderChildren.length})</div>
                  <button onClick={() => setActiveFolderId(selectedFolder.id)} style={{ border: "none", background: "transparent", color: cs.muted, borderRadius: 6, padding: "3px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>+</button>
                </div>
                {selectedFolderChildren.map((f) => (
                  <div key={`sf_${f.id}`} style={{ display: "flex", alignItems: "center", gap: 6, background: cs.surface, border: `1px solid ${cs.border}22`, borderRadius: 8, padding: isMobile ? "12px 14px" : "8px 10px", marginBottom: 4 }}>
                    <svg width="15" height="15" viewBox="0 0 24 24" fill={f.color || accent} style={{ flexShrink: 0, filter: `drop-shadow(0 2px 4px ${(f.color || accent)}44)` }}><path d="M10 4H4C2.9 4 2 4.9 2 6V18C2 19.1 2.9 20 4 20H20C21.1 20 22 19.1 22 18V8C22 6.9 21.1 6 20 6H12L10 4Z" /></svg>
                    {editingFolderId === f.id ? (
                      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6, minWidth: 0, marginRight: 8 }}>
                        <input
                          autoFocus
                          value={editingFolderName}
                          onChange={e => setEditingFolderName(e.target.value)}
                          onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }}
                          style={{ width: "100%", background: cs.card, border: `1px solid ${accent}`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }}
                        />
                        <div style={{ display: "flex", gap: 5, padding: "2px 2px 4px", flexWrap: "wrap" }}>
                          {(ACCENTS || []).map(a => (
                            <button
                              key={`col_tree_${a.id}`}
                              type="button"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                setEditingFolderColor(a.color);
                              }}
                              style={{
                                width: 14, height: 14, borderRadius: "50%", background: a.color,
                                border: (editingFolderColor || f.color) === a.color ? `2px solid ${cs.bg}` : `2px solid transparent`,
                                outline: (editingFolderColor || f.color) === a.color ? `2px solid ${a.color}` : "none",
                                cursor: "pointer", padding: 0,
                                boxShadow: (editingFolderColor || f.color) === a.color ? `0 0 6px ${a.color}88` : `none`
                              }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => { setActiveFolderId(f.id); setTab("folder"); setFolderSidebarOpen(false); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: "pointer", padding: 0 }}>{f.name}</button>
                    )}
                    {editingFolderId === f.id ? (
                      <>
                         <button onClick={commitFolderRename} style={{ border: "none", background: accent, color: "#fff", borderRadius: 5, padding: "2px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", fontWeight: 600 }}>OK</button>
                        <button onClick={cancelFolderRename} style={{ ...appIconBtnBase, width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <LucideIcon name="x" size={12} />
                        </button>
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
      )}

      {/* Main Sidebar - Desktop */}
      {((!isMobile) || mobileDrawerOpen) && (
        <aside style={{ flexShrink: 0, background: "var(--bg-secondary)", borderInlineEnd: `1px solid var(--border)`, borderRadius: 0, padding: "12px 8px", position: "sticky", top: 0, height: "100vh", overflowY: "auto", overflowX: "hidden", paddingTop: 12, width: leftSidebarW }} className={isMobile ? "sidebar-modern mobile-drawer" : "sidebar-modern"}>
          {sidebarContent}
        </aside>
      )}
    </>
  );
}

