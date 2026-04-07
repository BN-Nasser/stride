import React from "react";
import { LucideIcon } from "./components/common/LucideIcon";

export function LeftSidebar({
  isMobile, mobileDrawerOpen, setMobileDrawerOpen, cs, accent, settings,
  allOpenTasks, todayOpenCount, next7OpenCount, inboxOpenCount, summaryCount,
  tab, activeFolderId, setActiveFolderId, taskBoardPreset, applyTaskPreset, ROOT_MY_LIFE_ID,
  sidebarAddingFolder, setSidebarAddingFolder, sidebarNewFolderName, setSidebarNewFolderName, addFolder,
  folderChildrenMap, sidebarFolderCollapsed, setSidebarFolderCollapsed, editingFolderId, editingFolderName, setEditingFolderName, commitFolderRename, cancelFolderRename, setTab, openByFolder, beginFolderRename, deleteFolder,
  customFilters, setCustomFilters, addingFilter, setAddingFilter, newFilterName, setNewFilterName, newFilterPreset, setNewFilterPreset, editingFilterId, setEditingFilterId, editingFilterName, setEditingFilterName, setTaskBoardPreset,
  customTags, setCustomTags, addingTag, setAddingTag, newTagName, setNewTagName, editingTagId, setEditingTagId, editingTagName, setEditingTagName, topTaskTags,
  tasks, statusOf, ACCENTS, setIconTarget, editingFolderColor, setEditingFolderColor, editingFolderIcon, setEditingFolderIcon,
  dailyFocusCount, overdueOpenCount, folders, folderPages, activeFolderPageId, setActiveFolderPageId, t
}) {
  const [sidebarSearch, setSidebarSearch] = React.useState("");
  const tickTagColors = ["#8b5cf6", "#94a3b8", "#ec4899", "#fca5a5", "#22c55e", "#3b82f6", "#f59e0b"];

  const isAr = settings?.lang === "ar";

  const FilterItem = ({ filter, isActive, onClick }) => (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center",
        gap: 9, width: "100%",
        padding: "8px 10px", borderRadius: 9,
        border: "none",
        background: isActive ? accent + "18" : "transparent",
        color: isActive ? accent : cs.muted,
        cursor: "pointer", fontSize: 13,
        fontWeight: isActive ? 700 : 500,
        transition: "all 0.15s",
        textAlign: "left"
      }}
      onMouseEnter={e => {
        if (!isActive)
          e.currentTarget.style.background = cs.surface;
      }}
      onMouseLeave={e => {
        if (!isActive)
          e.currentTarget.style.background = "transparent";
      }}
    >
      <span style={{ display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <LucideIcon name={filter.icon} size={18} color={isActive ? accent : cs.muted} strokeWidth={2} />
      </span>
      <span style={{ flex: 1, whiteSpace: "nowrap",
        overflow: "hidden", textOverflow: "ellipsis" }}>
        {filter.label}
      </span>
      {filter.count > 0 && (
        <span style={{
          fontSize: 11, fontWeight: 700,
          color: isActive ? accent : cs.muted,
          background: isActive ? accent + "22" : cs.surface,
          padding: "1px 7px", borderRadius: 99,
          minWidth: 22, textAlign: "center",
          flexShrink: 0
        }}>
          {filter.count}
        </span>
      )}
    </button>
  );

  const renderFolderItems = (parentId = null, depth = 0) => {
    const children = (folders || []).filter(
      f => (f.parentId ?? null) === parentId && (!sidebarSearch || f.name.toLowerCase().includes(sidebarSearch.toLowerCase()))
    );
    return children.map(folder => {
      const count = openByFolder(folder.id);
      const isActive = (tab === "tasks" || tab === "folder") && activeFolderId === folder.id;
      const hasSubfolders = (folders || []).some(
        f => f.parentId === folder.id
      );
      const hasPages = (folderPages || []).filter(p => (p.folderId || ROOT_MY_LIFE_ID) === folder.id).length > 0;
      const hasChildren = hasSubfolders || hasPages;
      const isCollapsed = sidebarFolderCollapsed[folder.id];
      const isEditing = editingFolderId === folder.id;

      return (
        <div key={folder.id} onContextMenu={e => { e.preventDefault(); if (folder.id !== ROOT_MY_LIFE_ID) { beginFolderRename(folder); } }}>
          <div className="sidebar-section" style={{
            display: "flex", alignItems: "center",
            gap: 6, paddingLeft: 10 + depth * 14, position: "relative"
          }}>
            {hasChildren && (
              <button
                onClick={() => setSidebarFolderCollapsed(p => ({
                  ...p, [folder.id]: !p[folder.id]
                }))}
                style={{
                  width: 16, height: 16, borderRadius: 4,
                  border: "none", background: "transparent",
                  color: cs.muted, cursor: "pointer",
                  fontSize: 9, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center"
                }}
              >
                <LucideIcon name={isCollapsed ? "chevron-right" : "chevron-down"} size={14} color={cs.muted} />
              </button>
            )}
            {!hasChildren && (
              <div style={{ width: 16, flexShrink: 0 }} />
            )}

            {isEditing ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5, padding: "4px 0" }}>
                <input autoFocus value={editingFolderName} onChange={e => setEditingFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }} style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none" }} />
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <button onClick={(e) => { e.stopPropagation(); setIconTarget({ type: "folder_editing" }); }} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                    <LucideIcon name={editingFolderIcon || "folder"} size={20} color={accent} />
                  </button>
                  <div style={{ display: "flex", gap: 4 }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", background: cs.bg + "88", padding: 6, borderRadius: 8, border: `1px solid ${cs.border}44` }}>
                    {(ACCENTS || []).map(a => (
                      <button key={a.id} onClick={(e) => { e.stopPropagation(); setEditingFolderColor(a.color); }} 
                        style={{ 
                          width: 20, height: 20, borderRadius: "50%", background: a.color, 
                          border: editingFolderColor === a.color ? `2px solid #fff` : "none", 
                          cursor: "pointer", transition: "all 0.2s",
                          transform: editingFolderColor === a.color ? "scale(1.15)" : "scale(1)",
                          boxShadow: editingFolderColor === a.color ? `0 0 10px ${a.color}88` : "none" 
                        }} 
                      />
                    ))}
                  </div>
                  </div>
                </div>
              </div>
            ) : (
              <button
                onClick={() => {
                  setActiveFolderId(folder.id);
                  if (folder.id === ROOT_MY_LIFE_ID) {
                    applyTaskPreset("folder", folder.id);
                  } else {
                    setTab("folder");
                    setTaskBoardPreset(null);
                  }
                  if (isCollapsed) {
                    setSidebarFolderCollapsed(p => ({ ...p, [folder.id]: false }));
                  } else if (hasChildren && activeFolderId === folder.id) {
                    setSidebarFolderCollapsed(p => ({ ...p, [folder.id]: true }));
                  }
                }}
                style={{
                  flex: 1, display: "flex", alignItems: "center",
                  gap: 7, padding: "7px 6px", borderRadius: 8,
                  border: "none",
                  background: isActive ? accent + "18" : "transparent",
                  color: isActive ? accent : cs.muted,
                  cursor: "pointer", fontSize: 12,
                  fontWeight: isActive ? 700 : 500, textAlign: "left"
                }}
              >
                {folder.iconKey ? (
                  <LucideIcon name={folder.iconKey} size={16} color={isActive ? accent : cs.muted} />
                ) : (
                  <span style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: folder.color, flexShrink: 0
                  }} />
                )}
                <span style={{ flex: 1, whiteSpace: "nowrap",
                  overflow: "hidden", textOverflow: "ellipsis" }}>
                  {folder.name}
                </span>
                {count > 0 && (
                  <span style={{
                    fontSize: 11,
                    color: isActive ? accent : cs.muted,
                    background: isActive ? accent + "22" : cs.surface,
                    padding: "1px 7px", borderRadius: 99,
                    flexShrink: 0
                  }}>{count}</span>
                )}
              </button>
            )}

            <button onClick={e => { e.stopPropagation(); setSidebarAddingFolder(folder.id); setSidebarNewFolderName(""); }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "فولدر فرعي" : "Add subfolder"}>
              <LucideIcon name="plus" size={14} />
            </button>
            {!isEditing && (
              <>
                <button onClick={e => { e.stopPropagation(); beginFolderRename(folder); }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "تعديل" : "Edit"}>
                  <LucideIcon name="pencil" size={12} />
                </button>
                {folder.id !== ROOT_MY_LIFE_ID && (
                  <button onClick={e => { e.stopPropagation(); if (window.confirm(settings.lang === "ar" ? "حذف هذا الفولدر وكل محتوياته؟" : "Delete this folder and all contents?")) { deleteFolder(folder.id); } }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "حذف" : "Delete"}>
                    <LucideIcon name="trash-2" size={14} />
                  </button>
                )}
              </>
            )}

          </div>
          {sidebarAddingFolder === folder.id && (
            <div style={{ display: "flex", gap: 4, marginTop: 2, marginLeft: (depth + 1) * 14 + 10, paddingRight: 6 }}>
              <input autoFocus value={sidebarNewFolderName} onChange={e => setSidebarNewFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, folder.id); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } } if (e.key === "Escape") { setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} placeholder={settings.lang === "ar" ? "فولدر فرعي" : "Subfolder"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, padding: "5px 7px", color: cs.text, fontSize: 13, outline: "none" }} />
              <button onClick={() => { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, folder.id); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 5, padding: "0 8px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>Add</button>
              <button onClick={() => { setSidebarAddingFolder(null); setSidebarNewFolderName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 5, width: 22, height: 22, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><LucideIcon name="x" size={14} /></button>
            </div>
          )}
          {!isCollapsed && hasChildren &&
            renderFolderItems(folder.id, depth + 1)
          }
          {!isCollapsed && (folderPages || []).filter(p => (p.folderId || ROOT_MY_LIFE_ID) === folder.id).length > 0 && (
            <div style={{ marginTop: 2 }}>
              {(folderPages || []).filter(p => (p.folderId || ROOT_MY_LIFE_ID) === folder.id).map(page => {
                const isSystemPageMatch = page.pageType === tab && (folder.id === ROOT_MY_LIFE_ID || page.folderId === null);
                const isPageActive = (activeFolderId === folder.id && activeFolderPageId === page.id && tab === "folder") || isSystemPageMatch;
                
                let icon = page.iconKey || "◆";

                return (
                  <button
                    key={page.id}
                    onClick={() => {
                      setActiveFolderId(folder.id);
                      setActiveFolderPageId(page.id);
                      if (["courses", "habits", "notes", "tasks"].includes(page.pageType)) {
                        setTab(page.pageType);
                      } else {
                        setTab("folder");
                      }
                      setTaskBoardPreset(null);
                    }}
                    style={{
                      display: "flex", alignItems: "center", gap: 8,
                      padding: "5px 6px", borderRadius: 6, border: "none",
                      marginLeft: 24 + depth * 14,
                      width: `calc(100% - ${24 + depth * 14}px)`,
                      background: isPageActive ? accent + "18" : "transparent",
                      color: isPageActive ? accent : cs.muted,
                      cursor: "pointer", fontSize: 12, fontWeight: isPageActive ? 600 : 500,
                      textAlign: "left", marginBottom: 2, transition: "background 0.15s, color 0.15s"
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, opacity: isPageActive ? 1 : 0.6, transform: "translateY(1px)" }}>
                      <LucideIcon name={page.iconKey || "file"} size={12} />
                    </span>
                    <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {settings?.lang === "ar" ? (page.nameAr || page.name) : (page.nameEn || page.name)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    });
  };

  const customTagNames = new Set((customTags || []).map(t => t.name));
  const safeTopTags = topTaskTags || [];
  const autoOnly = safeTopTags.filter(t => !customTagNames.has(t.name));
  const allDisplayTags = [...(customTags || []).map(ct => {
    const autoMatch = safeTopTags.find(at => at.name === ct.name);
    return { ...ct, count: autoMatch ? autoMatch.count : 0, isCustom: true };
  }), ...autoOnly.map(at => ({ ...at, id: `auto_${at.name}`, isCustom: false }))].filter(t => !sidebarSearch || t.name.toLowerCase().includes(sidebarSearch.toLowerCase()));

  const safeAllOpenTasks = allOpenTasks || [];
  const SMART_FILTERS_SOURCE = [
    { id: "all", icon: "clipboard-list", label: isAr ? "الكل" : "All", count: safeAllOpenTasks.length }, 
    { id: "today", icon: "calendar-days", label: isAr ? "اليوم" : "Today", count: todayOpenCount },
    { id: "next7", icon: "calendar-range", label: isAr ? "الـ 7 أيام القادمة" : "Next 7 Days", count: next7OpenCount },
    { id: "inbox", icon: "inbox", label: isAr ? "صندوق الوريد" : "Inbox", count: inboxOpenCount },
    { id: "daily_focus", icon: "zap", label: isAr ? "تركيز يومي" : "Daily Focus", count: dailyFocusCount },
    { id: "high_priority", icon: "alert-octagon", label: isAr ? "أولوية قصوى" : "High Priority", count: safeAllOpenTasks.filter(tsk => tsk.priority === "high").length },
    { id: "overdue", icon: "clock-alert", label: isAr ? "متأخرات" : "Overdue", count: overdueOpenCount },
    { id: "pinned", icon: "pin", label: isAr ? "مثبت" : "Pinned", count: safeAllOpenTasks.filter(tsk => tsk.pinned).length },
  ];

  const SMART_FILTERS = SMART_FILTERS_SOURCE.filter(f => !sidebarSearch || f.label.toLowerCase().includes(sidebarSearch.toLowerCase()));

  return (
    <aside style={{ background: cs.bg, borderInlineEnd: `1px solid ${cs.border}22`, borderRadius: 0, padding: "12px 0 12px 8px", position: "sticky", top: 0, height: "100vh", overflowY: "auto", overflowX: "hidden", paddingTop: 12 }} className={isMobile ? "sidebar-modern mobile-drawer" : "sidebar-modern"}>
      <style>{`.sidebar-modern button:hover{opacity:1!important}.sidebar-nav-item{transition:background 0.15s,color 0.15s}.sidebar-nav-item:hover{background:${cs.surface}!important}.sidebar-section-btn{opacity:0;transition:opacity 0.15s}.sidebar-section:hover .sidebar-section-btn{opacity:0.7}`}</style>
      
      <div style={{ padding: "0 6px" }}>
        
        {/* PREMIUM SIDEBAR SEARCH */}
        <div style={{ marginBottom: 16, padding: "0 4px" }}>
          <div style={{ position: "relative", display: "flex", alignItems: "center", background: cs.surface + "33", border: `1px solid ${cs.border}15`, borderRadius: 12, padding: "6px 10px", backdropFilter: "blur(4px)" }}>
            <LucideIcon name="search" size={14} color={cs.muted} />
            <input 
              value={sidebarSearch}
              onChange={e => setSidebarSearch(e.target.value)}
              placeholder={isAr ? "بحث في القوائم..." : "Search lists..."}
              style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: 13, marginLeft: isRTL ? 0 : 8, marginRight: isRTL ? 8 : 0, fontWeight: 500 }}
            />
            {sidebarSearch && (
               <button onClick={() => setSidebarSearch("")} style={{ border:"none", background:"transparent", cursor:"pointer", color: cs.muted }}>
                 <LucideIcon name="x" size={12} />
               </button>
            )}
          </div>
        </div>

        {/* SMART FILTERS */}
        {SMART_FILTERS.length > 0 && (
          <>
            <div style={{
              fontSize: 10, fontWeight: 700,
              color: cs.muted, letterSpacing: "0.08em",
              textTransform: "uppercase",
              padding: "4px 10px 6px"
            }}>
              {isAr ? "فهارس ذكية" : "Smart Filters"}
            </div>

            {SMART_FILTERS.map(filter => {
              let isActive = taskBoardPreset?.key === filter.id;
              if (filter.id === "all" && tab === "tasks" && activeFolderId === "all" && !taskBoardPreset) isActive = true;
              if (filter.id === "inbox" && tab === "tasks" && activeFolderId === ROOT_MY_LIFE_ID && !taskBoardPreset) isActive = true;
              if (filter.id === "today" && tab === "today") isActive = true;

              return (
                <FilterItem
                  key={filter.id}
                  filter={filter}
                  isActive={isActive}
                  onClick={() => {
                    if (filter.id === "today") setTab("today");
                    else if (filter.id === "inbox") {
                      applyTaskPreset("folder", ROOT_MY_LIFE_ID);
                    } else if (filter.id === "all") {
                      applyTaskPreset("all");
                    } else {
                      applyTaskPreset(filter.id);
                    }
                  }}
                />
              );
            })}
          </>
        )}

        {/* Divider */}
        <div style={{
          height: 1, background: cs.border + "44",
          margin: "8px 10px"
        }} />

        {/* LISTS — الفولدرات */}
        <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 10px 6px" }}>
          <div style={{
            fontSize: 10, fontWeight: 700,
            color: cs.muted, letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}>
            Lists
          </div>
            <button className="sidebar-section-btn" onClick={() => { setSidebarAddingFolder("__root__"); setSidebarNewFolderName(""); }} style={{ width: 24, height: 24, borderRadius: 7, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
              <LucideIcon name="plus" size={16} />
            </button>
        </div>

        {/* Add ROOT Folder inline */}
        {sidebarAddingFolder === "__root__" && (
          <div style={{ display: "flex", gap: 4, marginBottom: 6, padding: "0 6px" }}>
            <input autoFocus value={sidebarNewFolderName} onChange={e => setSidebarNewFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, null); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } } if (e.key === "Escape") { setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} placeholder={settings.lang === "ar" ? "اسم القائمة" : "List name"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none" }} />
            <button onClick={() => { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, null); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 7, padding: "0 12px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer", fontWeight: 600 }}>Add</button>
            <button onClick={() => { setSidebarAddingFolder(null); setSidebarNewFolderName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 7, width: 28, height: 28, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><LucideIcon name="x" size={16} /></button>
          </div>
        )}

        {/* عرض الفولدرات بشكل شجري */}
        {renderFolderItems()}

        {/* Divider */}
        <div style={{
          height: 1, background: cs.border + "44",
          margin: "8px 10px"
        }} />

        {/* TAGS */}
        {allDisplayTags.length > 0 && (
          <>
            <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "4px 10px 6px" }}>
              <div style={{
                fontSize: 10, fontWeight: 700,
                color: cs.muted, letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}>
                Tags
              </div>
              <button className="sidebar-section-btn" onClick={() => { setAddingTag(true); setNewTagName(""); }} style={{ width: 20, height: 20, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>
                <LucideIcon name="plus" size={14} />
              </button>
            </div>
            
            {addingTag && (
              <div style={{ display: "flex", gap: 4, marginBottom: 6, padding: "0 6px" }}>
                <input autoFocus value={newTagName} onChange={e => setNewTagName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = newTagName.trim(); if (v) { setCustomTags(p => [...p, { id: `tag_${Date.now()}`, name: v, color: tickTagColors[((customTags || []).length) % tickTagColors.length] }]); setAddingTag(false); setNewTagName(""); } } if (e.key === "Escape") { setAddingTag(false); setNewTagName(""); } }} placeholder={settings.lang === "ar" ? "اسم الوسم" : "Tag name"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, padding: "6px 8px", color: cs.text, fontSize: 13, outline: "none" }} />
                <button onClick={() => { const v = newTagName.trim(); if (v) { setCustomTags(p => [...p, { id: `tag_${Date.now()}`, name: v, color: tickTagColors[((customTags || []).length) % tickTagColors.length] }]); setAddingTag(false); setNewTagName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 6, padding: "0 10px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>Add</button>
                <button onClick={() => { setAddingTag(false); setNewTagName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 6, width: 24, height: 24, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}><LucideIcon name="x" size={14} /></button>
              </div>
            )}

            {allDisplayTags.map(tag => {
              const isActive = taskBoardPreset?.key === "tag"
                && taskBoardPreset?.value === tag.name;
              const isEditing = editingTagId === tag.id;
              
              return (
                <div key={`tag_${tag.id}`} className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", borderRadius: 8, border: "none", background: isActive ? accent + "18" : "transparent" }}>
                  <span style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: tag.color, flexShrink: 0,
                    boxShadow: `0 0 4px ${tag.color}88`
                  }} />
                  {isEditing ? (
                    <input autoFocus value={editingTagName} onChange={e => setEditingTagName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingTagName.trim(); if (v) { setCustomTags(p => p.map(x => x.id === tag.id ? { ...x, name: v } : x)); setEditingTagId(null); } } if (e.key === "Escape") setEditingTagId(null); }} onBlur={() => { const v = editingTagName.trim(); if (v) { setCustomTags(p => p.map(x => x.id === tag.id ? { ...x, name: v } : x)); } setEditingTagId(null); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 }} />
                  ) : (
                    <button
                      onClick={() => applyTaskPreset("tag", tag.name)}
                      style={{
                        flex: 1, textAlign: "left", background: "transparent", border: "none", 
                        color: isActive ? accent : cs.muted, cursor: "pointer", fontSize: 12,
                        fontWeight: isActive ? 700 : 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap"
                      }}
                    >
                      #{tag.name}
                    </button>
                  )}
                  {tag.count > 0 && (
                    <span style={{
                      fontSize: 11, color: isActive ? accent : cs.muted,
                      background: isActive ? accent + "22" : cs.surface,
                      padding: "1px 7px", borderRadius: 99
                    }}>{tag.count}</span>
                  )}
                  {tag.isCustom && (
                    <>
                      <button className="sidebar-section-btn" onClick={() => { setEditingTagId(tag.id); setEditingTagName(tag.name); }} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                        <LucideIcon name="pencil" size={10} />
                      </button>
                      <button className="sidebar-section-btn" onClick={() => setCustomTags(p => p.filter(x => x.id !== tag.id))} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>
                        <LucideIcon name="trash-2" size={10} />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
            <div style={{
              height: 1, background: cs.border + "44",
              margin: "8px 10px"
            }} />
          </>
        )}

        {/* MY FILTERS */}
        <div className="sidebar-section" style={{
          display: "flex", alignItems: "center",
          justifyContent: "space-between",
          padding: "4px 10px 6px"
        }}>
          <span style={{
            fontSize: 10, fontWeight: 700,
            color: cs.muted, letterSpacing: "0.08em",
            textTransform: "uppercase"
          }}>My Filters</span>
          <button
            className="sidebar-section-btn"
            onClick={() => setAddingFilter(true)}
            style={{
              width: 20, height: 20, borderRadius: 6,
              border: `1px solid ${cs.border}`,
              background: "transparent", color: cs.muted,
              cursor: "pointer",
              display: "flex", alignItems: "center",
              justifyContent: "center"
            }}
          >
            <LucideIcon name="plus" size={14} />
          </button>
        </div>

        {/* Add filter form */}
        {addingFilter && (
          <div style={{
            margin: "6px 6px 6px",
            background: cs.surface,
            border: `1px solid ${cs.border}`,
            borderRadius: 10, padding: 10
          }}>
            <input
              autoFocus
              value={newFilterName}
              onChange={e => setNewFilterName(e.target.value)}
              placeholder="Filter name..."
              style={{
                width: "100%", background: cs.card,
                border: `1px solid ${accent}44`,
                borderRadius: 7, padding: "7px 10px",
                color: cs.text, fontSize: 12, outline: "none",
                marginBottom: 6
              }}
            />
            <select
              value={newFilterPreset}
              onChange={e => setNewFilterPreset(e.target.value)}
              style={{
                width: "100%", background: cs.card,
                border: `1px solid ${cs.border}`,
                borderRadius: 7, padding: "6px 8px",
                color: cs.text, fontSize: 12, marginBottom: 6
              }}
            >
              <option value="all">All tasks</option>
              <option value="today">Today</option>
              <option value="daily_focus">Daily Focus</option>
              <option value="high_priority">High Priority</option>
              <option value="next7">Next 7 Days</option>
            </select>
            <div style={{ display: "flex", gap: 4 }}>
              <button onClick={() => { const v = newFilterName.trim(); if (v) { setCustomFilters(p => [...(p || []), { id: `filter_${Date.now()}`, name: v, preset: newFilterPreset }]); setAddingFilter(false); setNewFilterName(""); } }} style={{ flex: 1, border: "none", background: accent, color: "#fff", borderRadius: 7, padding: "7px 0", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>{settings.lang === "ar" ? "إضافة" : "Add"}</button>
              <button onClick={() => { setAddingFilter(false); setNewFilterName(""); }} style={{ flex: 1, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, borderRadius: 7, padding: "7px 0", fontSize: 13, cursor: "pointer" }}>{settings.lang === "ar" ? "إلغاء" : "Cancel"}</button>
            </div>
          </div>
        )}

        {(customFilters || []).map(filter => {
          const isActive = taskBoardPreset?.key === filter.preset
            && taskBoardPreset?.filterId === filter.id;
          const isEditing = editingFilterId === filter.id;
          return (
            <div key={filter.id} className="sidebar-nav-item sidebar-section" style={{
              display: "flex", alignItems: "center",
              gap: 6, padding: "0 4px", borderRadius: 8,
              background: isActive ? accent + "18" : "transparent"
            }}>
              {isEditing ? (
                <input autoFocus value={editingFilterName} onChange={e => setEditingFilterName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingFilterName.trim(); if (v) { setCustomFilters(p => p.map(x => x.id === filter.id ? { ...x, name: v } : x)); setEditingFilterId(null); } } if (e.key === "Escape") setEditingFilterId(null); }} onBlur={() => { const v = editingFilterName.trim(); if (v) { setCustomFilters(p => p.map(x => x.id === filter.id ? { ...x, name: v } : x)); } setEditingFilterId(null); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 }} />
              ) : (
                <button
                  onClick={() => { applyTaskPreset(filter.preset || "all"); setTaskBoardPreset(p => ({ ...p, filterId: filter.id })); }}
                  style={{
                    flex: 1, display: "flex", alignItems: "center",
                    gap: 8, padding: "7px 6px", borderRadius: 8,
                    border: "none",
                    background: "transparent",
                    color: isActive ? accent : cs.muted,
                    cursor: "pointer", fontSize: 12,
                    fontWeight: isActive ? 700 : 500, textAlign: "left"
                  }}
                >
                  <LucideIcon name="star" size={14} color={isActive ? accent : cs.muted} />
                  <span>{filter.name}</span>
                </button>
              )}
              <button className="sidebar-section-btn" onClick={() => { setEditingFilterId(filter.id); setEditingFilterName(filter.name); }} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}><LucideIcon name="pencil" size={10} /></button>
              <button
                className="sidebar-section-btn"
                onClick={() => setCustomFilters(p =>
                  p.filter(f => f.id !== filter.id)
                )}
                style={{
                  width: 20, height: 20, borderRadius: 5,
                  border: "none", background: "transparent",
                  color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0
                }}
              >
                <LucideIcon name="x" size={14} />
              </button>
            </div>
          );
        })}

        {/* Divider */}
        <div style={{
          height: 1, background: cs.border + "44",
          margin: "8px 10px"
        }} />

        {/* Completed & Trash */}
        {[
          { icon: "check-circle", label: "Completed",
            count: (tasks || []).filter(t => statusOf(t) === "done").length,
            action: () => applyTaskPreset("completed") },
          { icon: "ban", label: "Won't Do", count: 0,
            action: () => {} },
          { icon: "trash-2", label: "Trash", count: 0,
            action: () => {} }
        ].map((item, i) => (
          <button key={i} onClick={item.action} className="sidebar-nav-item" style={{
            display: "flex", alignItems: "center", gap: 9,
            width: "100%", padding: "8px 10px", borderRadius: 9,
            border: "none", background: "transparent",
            color: cs.muted, cursor: "pointer", fontSize: 12,
            fontWeight: 500, textAlign: "left"
          }}>
            <LucideIcon name={item.icon} size={16} />
            <span style={{ flex: 1 }}>{item.label}</span>
            {item.count > 0 && (
              <span style={{
                fontSize: 11, color: cs.muted,
                background: cs.surface,
                padding: "1px 7px", borderRadius: 99
              }}>{item.count}</span>
            )}
          </button>
        ))}
      </div>
    </aside>
  );
}
