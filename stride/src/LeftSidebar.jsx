import React from "react";

export function LeftSidebar({
  isMobile, mobileDrawerOpen, setMobileDrawerOpen, cs, accent, settings,
  allOpenTasks, todayOpenCount, next7OpenCount, inboxOpenCount, summaryCount,
  tab, activeFolderId, setActiveFolderId, taskBoardPreset, applyTaskPreset, ROOT_MY_LIFE_ID,
  sidebarAddingFolder, setSidebarAddingFolder, sidebarNewFolderName, setSidebarNewFolderName, addFolder,
  folderChildrenMap, sidebarFolderCollapsed, setSidebarFolderCollapsed, editingFolderId, editingFolderName, setEditingFolderName, commitFolderRename, cancelFolderRename, setTab, openByFolder, beginFolderRename, deleteFolder,
  customFilters, setCustomFilters, addingFilter, setAddingFilter, newFilterName, setNewFilterName, newFilterPreset, setNewFilterPreset, editingFilterId, setEditingFilterId, editingFilterName, setEditingFilterName, setTaskBoardPreset,
  customTags, setCustomTags, addingTag, setAddingTag, newTagName, setNewTagName, editingTagId, setEditingTagId, editingTagName, setEditingTagName, topTaskTags,
  tasks, statusOf
}) {
  const folderChildren = (pid) => folderChildrenMap.get(pid ?? null) || [];
  const tickTagColors = ["#8b5cf6", "#94a3b8", "#ec4899", "#fca5a5", "#22c55e", "#3b82f6", "#f59e0b"];

  const renderSidebarFolders = (parentId, depth = 0) => {
    const children = folderChildren(parentId);
    return children.map(f => {
      const active = (tab === "tasks" || tab === "habits" || tab === "folder") && activeFolderId === f.id;
      const subChildren = folderChildrenMap.get(f.id) || [];
      const open = sidebarFolderCollapsed[f.id] !== true;
      const isEditing = editingFolderId === f.id;
      return (
        <div key={`sb_f_${f.id}`}>
          <div className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 12px", borderRadius: 9, border: "none", background: active ? accent + "18" : "transparent", marginLeft: depth * 16, cursor: "pointer", position: "relative" }}
            onContextMenu={e => { e.preventDefault(); if (f.id !== ROOT_MY_LIFE_ID) { beginFolderRename(f); } }}
          >
            {subChildren.length > 0 ? (
              <button onClick={e => { e.stopPropagation(); setSidebarFolderCollapsed(p => ({ ...p, [f.id]: !p[f.id] })); }} style={{ width: 20, height: 20, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>{open ? "▾" : "▸"}</button>
            ) : (
              <span style={{ width: 16, flexShrink: 0 }} />
            )}
            <span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color, display: "inline-block", flexShrink: 0, boxShadow: `0 0 6px ${f.color}44` }} />
            {isEditing ? (
              <input autoFocus value={editingFolderName} onChange={e => setEditingFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }} onBlur={commitFolderRename} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none", minWidth: 0 }} />
            ) : (
              <button onClick={() => { setActiveFolderId(f.id); setTab("folder"); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: active ? accent : cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: "pointer", padding: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: active ? 600 : 400 }}>{f.name}</button>
            )}
            {openByFolder(f.id) > 0 && <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: active ? accent : cs.muted, flexShrink: 0, fontWeight: 500 }}>{openByFolder(f.id)}</span>}
            <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); setSidebarAddingFolder(f.id); setSidebarNewFolderName(""); }} style={{ width: 20, height: 20, borderRadius: 5, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "فولدر فرعي" : "Add subfolder"}>+</button>
            {!isEditing && (
              <>
                <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); beginFolderRename(f); }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "تعديل" : "Edit"}>✎</button>
                <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); if (window.confirm(settings.lang === "ar" ? "حذف هذا الفولدر وكل محتوياته؟" : "Delete this folder and all contents?")) { deleteFolder(f.id); } }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "حذف" : "Delete"}>×</button>
              </>
            )}
          </div>
          {sidebarAddingFolder === f.id && (
            <div style={{ display: "flex", gap: 4, marginTop: 2, marginLeft: (depth + 1) * 14 + 10, paddingRight: 6 }}>
              <input autoFocus value={sidebarNewFolderName} onChange={e => setSidebarNewFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, f.id); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } } if (e.key === "Escape") { setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} placeholder={settings.lang === "ar" ? "فولدر فرعي" : "Subfolder"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, padding: "5px 7px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
              <button onClick={() => { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, f.id); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 5, padding: "0 8px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", fontWeight: 600 }}>Add</button>
              <button onClick={() => { setSidebarAddingFolder(null); setSidebarNewFolderName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 5, padding: "0 8px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>×</button>
            </div>
          )}
          {open && subChildren.length > 0 && renderSidebarFolders(f.id, depth + 1)}
        </div>
      );
    });
  };

  const customTagNames = new Set((customTags || []).map(t => t.name));
  const autoOnly = topTaskTags.filter(t => !customTagNames.has(t.name));
  const allDisplayTags = [...(customTags || []).map(ct => {
    const autoMatch = topTaskTags.find(at => at.name === ct.name);
    return { ...ct, count: autoMatch ? autoMatch.count : 0, isCustom: true };
  }), ...autoOnly.map(at => ({ ...at, id: `auto_${at.name}`, isCustom: false }))];

  return (
    <aside style={{ background: cs.bg, borderInlineEnd: `1px solid ${cs.border}22`, borderRadius: 0, padding: "12px 8px", position: "sticky", top: 0, height: "100vh", overflowY: "auto", overflowX: "hidden", paddingTop: 12 }} className={isMobile ? "sidebar-modern mobile-drawer" : "sidebar-modern"}>
      <style>{`.sidebar-modern button:hover{opacity:1!important}.sidebar-nav-item{transition:background 0.15s,color 0.15s}.sidebar-nav-item:hover{background:${cs.surface}!important}.sidebar-section-btn{opacity:0;transition:opacity 0.15s}.sidebar-section:hover .sidebar-section-btn{opacity:0.7}`}</style>
      
      <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
        {[
          { id: "all", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>, label: settings.lang === "ar" ? "الكل" : "All", count: allOpenTasks.length, onClick: () => applyTaskPreset("all") },
          { id: "today", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>, label: settings.lang === "ar" ? "اليوم" : "Today", count: todayOpenCount, onClick: () => applyTaskPreset("today") },
          { id: "next7", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>, label: settings.lang === "ar" ? "الأسبوع" : "Next 7 Days", count: next7OpenCount, onClick: () => applyTaskPreset("next7") },
          { id: "inbox", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>, label: "Inbox", count: inboxOpenCount, onClick: () => applyTaskPreset("folder", ROOT_MY_LIFE_ID) },
          { id: "summary", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>, label: settings.lang === "ar" ? "الملخص" : "Summary", count: summaryCount, onClick: () => applyTaskPreset("summary") },
        ].map(item => {
          const active = (item.id === "today" && tab === "today") || (item.id === "summary" && tab === "stats") || (item.id === "inbox" && tab === "tasks" && activeFolderId === ROOT_MY_LIFE_ID) || (item.id === "all" && tab === "tasks" && activeFolderId === "all") || (item.id === "next7" && taskBoardPreset?.key === "next7");
          return (
            <button key={`smart_${item.id}`} onClick={item.onClick} className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 14px", borderRadius: 10, border: "none", background: active ? accent + "18" : "transparent", color: active ? accent : cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15, textAlign: "left", width: "100%", fontWeight: active ? 600 : 400, letterSpacing: "-0.01em" }}>
              <span style={{ display: "flex", alignItems: "center", gap: 11, overflow: "hidden" }}><span style={{ color: active ? accent : cs.muted, display: "flex", flexShrink: 0 }}>{item.icon}</span><span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</span></span>
              {item.count > 0 && <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: active ? accent : cs.muted, fontWeight: 500, minWidth: 18, textAlign: "right" }}>{item.count}</span>}
            </button>
          );
        })}
      </div>

      <div style={{ height: 1, background: cs.border + "44", margin: "4px 8px 8px" }} />
      
      <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, padding: "0 12px" }}>
        <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>{settings.lang === "ar" ? "القوائم" : "Lists"}</div>
        <button className="sidebar-section-btn" onClick={() => { setSidebarAddingFolder("__root__"); setSidebarNewFolderName(""); }} style={{ width: 28, height: 28, borderRadius: 7, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>+</button>
      </div>
      {sidebarAddingFolder === "__root__" && (
        <div style={{ display: "flex", gap: 4, marginBottom: 6, padding: "0 6px" }}>
          <input autoFocus value={sidebarNewFolderName} onChange={e => setSidebarNewFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, null); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } } if (e.key === "Escape") { setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} placeholder={settings.lang === "ar" ? "اسم القائمة" : "List name"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none" }} />
          <button onClick={() => { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, null); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 7, padding: "0 12px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer", fontWeight: 600 }}>Add</button>
          <button onClick={() => { setSidebarAddingFolder(null); setSidebarNewFolderName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 7, padding: "0 12px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }}>×</button>
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
        {renderSidebarFolders(null)}
      </div>

      {((customFilters || []).length > 0 || addingFilter) && (
        <>
          <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4, padding: "0 10px" }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>{settings.lang === "ar" ? "الفلاتر" : "Filters"}</div>
            <button className="sidebar-section-btn" onClick={() => { setAddingFilter(true); setNewFilterName(""); setNewFilterPreset("daily_focus"); }} style={{ width: 20, height: 20, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>+</button>
          </div>
          {addingFilter && (
            <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 8, padding: "8px", background: cs.surface, borderRadius: 10, marginInline: 4 }}>
              <input autoFocus value={newFilterName} onChange={e => setNewFilterName(e.target.value)} placeholder={settings.lang === "ar" ? "اسم الفلتر" : "Filter name"} style={{ background: cs.bg, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: 13, outline: "none" }} />
              <select value={newFilterPreset} onChange={e => setNewFilterPreset(e.target.value)} style={{ background: cs.bg, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: 13, outline: "none", appearance: "auto" }}>
                <option value="daily_focus">{settings.lang === "ar" ? "تركيز اليوم" : "Today's Focus"}</option>
                <option value="today">{settings.lang === "ar" ? "اليوم" : "Today"}</option>
                <option value="next7">{settings.lang === "ar" ? "السبعة أيام القادمة" : "Next 7 Days"}</option>
                <option value="completed">{settings.lang === "ar" ? "مكتمل" : "Completed"}</option>
                <option value="high_priority">{settings.lang === "ar" ? "أولوية عالية" : "High Priority"}</option>
                <option value="no_date">{settings.lang === "ar" ? "بدون تاريخ" : "No Date"}</option>
              </select>
              <div style={{ display: "flex", gap: 4 }}>
                <button onClick={() => { const v = newFilterName.trim(); if (v) { setCustomFilters(p => [...p, { id: `filter_${Date.now()}`, name: v, preset: newFilterPreset, icon: "🔍" }]); setAddingFilter(false); setNewFilterName(""); } }} style={{ flex: 1, border: "none", background: accent, color: "#fff", borderRadius: 7, padding: "7px 0", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>{settings.lang === "ar" ? "إضافة" : "Add"}</button>
                <button onClick={() => { setAddingFilter(false); setNewFilterName(""); }} style={{ flex: 1, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, borderRadius: 7, padding: "7px 0", fontSize: 13, cursor: "pointer" }}>{settings.lang === "ar" ? "إلغاء" : "Cancel"}</button>
              </div>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
            {(customFilters || []).map(cf => {
              const active = taskBoardPreset?.key === cf.preset && taskBoardPreset?.filterId === cf.id;
              const isEditing = editingFilterId === cf.id;
              const presetIcons = { daily_focus: "🎯", today: "📅", next7: "📆", completed: "✅", high_priority: "🔴", no_date: "📭" };
              return (
                <div key={cf.id} className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 8, border: "none", background: active ? accent + "18" : "transparent" }}>
                  <span style={{ fontSize: 13, flexShrink: 0 }}>{presetIcons[cf.preset] || "🔍"}</span>
                  {isEditing ? (
                    <input autoFocus value={editingFilterName} onChange={e => setEditingFilterName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingFilterName.trim(); if (v) { setCustomFilters(p => p.map(x => x.id === cf.id ? { ...x, name: v } : x)); setEditingFilterId(null); } } if (e.key === "Escape") setEditingFilterId(null); }} onBlur={() => { const v = editingFilterName.trim(); if (v) { setCustomFilters(p => p.map(x => x.id === cf.id ? { ...x, name: v } : x)); } setEditingFilterId(null); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 }} />
                  ) : (
                    <button onClick={() => { applyTaskPreset(cf.preset); setTaskBoardPreset(p => ({ ...p, filterId: cf.id })); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: active ? accent : cs.muted, fontSize: 13, cursor: "pointer", padding: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: active ? 600 : 500 }}>
                      {cf.name}
                    </button>
                  )}
                  <button className="sidebar-section-btn" onClick={() => { setEditingFilterId(cf.id); setEditingFilterName(cf.name); }} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>✎</button>
                  <button className="sidebar-section-btn" onClick={() => setCustomFilters(p => p.filter(x => x.id !== cf.id))} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>×</button>
                </div>
              );
            })}
          </div>
        </>
      )}

      {allDisplayTags.length > 0 && (
        <>
          <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4, padding: "0 10px" }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>{settings.lang === "ar" ? "الوسوم" : "Tags"}</div>
            <button className="sidebar-section-btn" onClick={() => { setAddingTag(true); setNewTagName(""); }} style={{ width: 20, height: 20, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>+</button>
          </div>
          {addingTag && (
            <div style={{ display: "flex", gap: 4, marginBottom: 6, padding: "0 6px" }}>
              <input autoFocus value={newTagName} onChange={e => setNewTagName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = newTagName.trim(); if (v) { setCustomTags(p => [...p, { id: `tag_${Date.now()}`, name: v, color: tickTagColors[((customTags || []).length) % tickTagColors.length] }]); setAddingTag(false); setNewTagName(""); } } if (e.key === "Escape") { setAddingTag(false); setNewTagName(""); } }} placeholder={settings.lang === "ar" ? "اسم الوسم" : "Tag name"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, padding: "6px 8px", color: cs.text, fontSize: 13, outline: "none" }} />
              <button onClick={() => { const v = newTagName.trim(); if (v) { setCustomTags(p => [...p, { id: `tag_${Date.now()}`, name: v, color: tickTagColors[((customTags || []).length) % tickTagColors.length] }]); setAddingTag(false); setNewTagName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 6, padding: "0 10px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>Add</button>
              <button onClick={() => { setAddingTag(false); setNewTagName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 6, padding: "0 10px", fontSize: 12, cursor: "pointer" }}>×</button>
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
            {allDisplayTags.map(tag => {
              const active = taskBoardPreset?.key === "tag" && taskBoardPreset?.value === tag.name;
              const isEditing = editingTagId === tag.id;
              return (
                <div key={`tag_${tag.id}`} className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", borderRadius: 8, border: "none", background: active ? accent + "18" : "transparent" }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: tag.color, display: "inline-block", flexShrink: 0, boxShadow: `0 0 6px ${tag.color}44` }} />
                  {isEditing ? (
                    <input autoFocus value={editingTagName} onChange={e => setEditingTagName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingTagName.trim(); if (v) { setCustomTags(p => p.map(x => x.id === tag.id ? { ...x, name: v } : x)); setEditingTagId(null); } } if (e.key === "Escape") setEditingTagId(null); }} onBlur={() => { const v = editingTagName.trim(); if (v) { setCustomTags(p => p.map(x => x.id === tag.id ? { ...x, name: v } : x)); } setEditingTagId(null); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 }} />
                  ) : (
                    <button onClick={() => applyTaskPreset("tag", tag.name)} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: active ? accent : cs.muted, fontSize: 13, cursor: "pointer", padding: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: active ? 600 : 500 }}>{tag.name}</button>
                  )}
                  {tag.count > 0 && <span style={{ fontSize: 12, color: active ? accent : cs.muted, flexShrink: 0, fontWeight: 500 }}>{tag.count}</span>}
                  {tag.isCustom && (
                    <>
                      <button className="sidebar-section-btn" onClick={() => { setEditingTagId(tag.id); setEditingTagName(tag.name); }} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>✎</button>
                      <button className="sidebar-section-btn" onClick={() => setCustomTags(p => p.filter(x => x.id !== tag.id))} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>×</button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      <div style={{ height: 1, background: cs.border + "44", margin: "4px 8px 8px" }} />
      <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
        <button onClick={() => applyTaskPreset("completed")} className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "7px 10px", borderRadius: 8, border: "none", background: taskBoardPreset?.key === "completed" ? accent + "18" : "transparent", color: taskBoardPreset?.key === "completed" ? accent : cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, textAlign: "left", width: "100%", fontWeight: taskBoardPreset?.key === "completed" ? 600 : 400 }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg><span>{settings.lang === "ar" ? "مكتمل" : "Completed"}</span></span>
          {(tasks || []).filter(x => statusOf(x) === "done").length > 0 && <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 500 }}>{(tasks || []).filter(x => statusOf(x) === "done").length}</span>}
        </button>
        <button className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 10px", borderRadius: 8, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, textAlign: "left", width: "100%" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
          <span>{settings.lang === "ar" ? "لن أفعل" : "Won't Do"}</span>
        </button>
        <button className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 10px", borderRadius: 8, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, textAlign: "left", width: "100%" }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
          <span>{settings.lang === "ar" ? "المهملات" : "Trash"}</span>
        </button>
      </div>
    </aside>
  );
}
