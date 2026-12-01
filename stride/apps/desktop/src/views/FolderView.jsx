import React from "react";
import { TabIcon, MoreIcon, LucideIcon } from "../components/icons/Icons";
import { countSubDeep, flatSubsDeep, flattenSubtasks, calculateProgressDeep } from "../utils/subtasks";

export function FolderView({
  cs, accent, isMobile, settings, t, icons, PAGE_TYPES, isRTL,
  activeFolderId, setActiveFolderId, ROOT_MY_LIFE_ID, selectedFolder, folderChildrenMap,
  courseDefs, habitDefs, folderViewPages, currentFolderPage,
  activeFolderPageId, setActiveFolderPageId, tasks, statusOf,
  toggleTaskDone, openTaskCtxMenu, appIconBtnBase,
  setSidebarAddingFolder, setSidebarNewFolderName, beginFolderRename, beginRenameFolderPage,
  editingPageId, setEditingPageId, editingPageName, setEditingPageName,
  commitRenameFolderPage, cancelRenameFolderPage,
  addFolderCustomPage, deleteFolderCustomPage,
  sidebarAddingPage, setSidebarAddingPage,
  newFolderPageName, setNewFolderPageName,
  folderPageNotebooks, setFolderPageNotebooks,
  tasksWithSubtasks, expSubtaskTaskId, setExpSubtaskTaskId,
  newCourseInlineName, setNewCourseInlineName, addInlineCourse,
  renderCourseCard, folderPageItemInput, setFolderPageItemInput,
  addFolderPageItem, folderPageList, openSubtaskId, setOpenSubtaskId,
  deleteFolderPageItem, setIconTarget, setSidebarSelection,
  sidebarTaskTitle, setSidebarTaskTitle, addSidebarTask,
  newHabitInlineName, setNewHabitInlineName, addInlineHabit,
  todayH, getHabitIcon, toggleHab, TODAY,
  toggleSubtask, addSubtaskToTask,
  removeSubtaskFromTask, patchSubtaskInTask, updateTask,
  setFolderPages, setFolderPageItems, folders,
  progress, subProg,
  editingFolderId, editingFolderName, setEditingFolderName,
  commitFolderRename, cancelFolderRename,
  editingFolderColor, setEditingFolderColor,
  editingFolderIcon, setEditingFolderIcon,
  ACCENTS
}) {
  const [expandedTaskIds, setExpandedTaskIds] = React.useState(new Set());
  const [expandedSubIds, setExpandedSubIds] = React.useState(new Set());
  
  const [hoveredSubId, setHoveredSubId] = React.useState(null);
  const [renamingSubId, setRenamingSubId] = React.useState(null);
  const [renameSubValue, setRenameSubValue] = React.useState("");
  
  const [addingSubSubId, setAddingSubSubId] = React.useState(null);
  const [addingSubSubValue, setAddingSubSubValue] = React.useState("");

  const [renamingTaskId, setRenamingTaskId] = React.useState(null);
  const [renameTaskValue, setRenameTaskValue] = React.useState("");

  const [pageMenuId, setPageMenuId] = React.useState(null);
  const [pageMenuPos, setPageMenuPos] = React.useState({ x: 0, y: 0 });
  const [showMoveMenu, setShowMoveMenu] = React.useState(null);

  React.useEffect(() => {
    if (!pageMenuId) return;
    const close = () => {
      setPageMenuId(null);
      setShowMoveMenu(null);
    };
    const timer = setTimeout(() => document.addEventListener("click", close), 0);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("click", close);
    };
  }, [pageMenuId]);

  const handleAddPage = () => {
    const newPage = {
      id: `page_${Date.now()}`,
      name: settings.lang === "ar" ? "صفحة جديدة" : "New Page",
      nameAr: "صفحة جديدة",
      nameEn: "New Page",
      folderId: activeFolderId,
      pageType: "tasks"
    };
    setFolderPages(prev => [...(prev || []), newPage]);
    setActiveFolderPageId(newPage.id);
    setEditingPageId(newPage.id);
    setEditingPageName(newPage.name);
  };

  const toggleTaskExpand = (taskId) => {
    setExpandedTaskIds(prev => {
      const next = new Set(prev);
      if (next.has(taskId)) {
        next.delete(taskId);
      } else {
        next.add(taskId);
      }
      return next;
    });
  };

  const toggleSubExpand = (subId) => {
    setExpandedSubIds(prev => {
      const next = new Set(prev);
      next.has(subId) ? next.delete(subId) : next.add(subId);
      return next;
    });
  };

  const calcProgress = (subtasks) => {
    if (!Array.isArray(subtasks) || !subtasks.length) return null;
    const flatten = (arr) => (Array.isArray(arr) ? arr : []).flatMap(s => 
      s && Array.isArray(s.subtasks) && s.subtasks.length ? [s, ...flatten(s.subtasks)] : [s]
    );
    const all = flatten(subtasks).filter(s => s && (s.title || "").trim() !== "");
    if (!all.length) return null;
    const done = all.filter(s => s.done).length;
    return { done, total: all.length, pct: Math.round(done / Math.max(all.length, 1) * 100) };
  };

  const renderSubtasks = (subtasks, taskId, depth = 0) => {
    const validSubs = (subtasks || []).filter(s => s != null);
    if (!validSubs.length && addingSubSubId === null) return null;
    
    return (
      <>
        {validSubs.map(sub => {
          const hasSubs = sub.subtasks?.length > 0;
          const isExpanded = expandedSubIds.has(sub.id);
          const isRenaming = renamingSubId === sub.id;
          const isHovered = hoveredSubId === sub.id;

          return (
            <div key={sub.id}
              id={`sub_${sub.id}`}
              onMouseEnter={() => setHoveredSubId(sub.id)}
              onMouseLeave={() => setHoveredSubId(null)}
            >
              <div style={{
                display: "flex", alignItems: "center", gap: 6, padding: "6px 10px",
                paddingLeft: 12 + depth * 20, borderRadius: 8, marginBottom: 2,
                background: isHovered ? cs.border + "11" : (!sub.done && depth === 0 ? accent + "0d" : "transparent"),
                borderLeft: depth > 0 ? `2px solid ${accent}33` : "none",
                marginLeft: depth > 0 ? 8 : 0, transition: "background 0.3s"
              }}>
                {hasSubs ? (
                  <button onClick={() => toggleSubExpand(sub.id)} style={{ width: 18, height: 18, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <LucideIcon name={isExpanded ? "chevron-down" : "chevron-right"} size={12} />
                  </button>
                ) : (
                  <div style={{ width: 18, flexShrink: 0 }} />
                )}

                 <button
                  onClick={(e) => { e.stopPropagation(); toggleSubtask(taskId, sub.id); }}
                  style={{ width: 20, height: 20, borderRadius: "50%", flexShrink: 0, border: `2px solid ${sub.done ? "#10b981" : cs.border}`, background: sub.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s" }}
                >
                  {sub.done && <LucideIcon name="check" size={12} strokeWidth={3} />}
                </button>

                {isRenaming ? (
                  <input
                    autoFocus
                    value={renameSubValue}
                    onChange={e => setRenameSubValue(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") {
                        patchSubtaskInTask(taskId, sub.id, { title: renameSubValue });
                        setRenamingSubId(null);
                      }
                      if (e.key === "Escape") setRenamingSubId(null);
                    }}
                    onBlur={() => {
                      if (renameSubValue.trim()) patchSubtaskInTask(taskId, sub.id, { title: renameSubValue });
                      setRenamingSubId(null);
                    }}
                    style={{ flex: 1, background: cs.bg, border: `1px solid ${accent}`, borderRadius: 4, padding: "2px 6px", color: cs.text, fontSize: 13, outline: "none" }}
                  />
                ) : (
                  <span 
                    onClick={() => {
                      setSidebarSelection({ type: "task", id: taskId, subId: sub.id });
                      setOpenSubtaskId(sub.id);
                    }}
                    onDoubleClick={() => {
                      setRenamingSubId(sub.id);
                      setRenameSubValue(sub.title || "");
                    }}
                    style={{ flex: 1, fontSize: 13, color: sub.done ? cs.muted : cs.text, textDecoration: sub.done ? "line-through" : "none", opacity: sub.done ? 0.6 : 1, cursor: "pointer" }}
                  >
                    {sub.title || (settings.lang === "ar" ? "[بدون عنوان]" : "[Untitled]")}
                  </span>
                )}

                 {isHovered && !isRenaming && (
                  <div style={{ display: "flex", gap: 3 }}>
                    <button onClick={() => { setRenamingSubId(sub.id); setRenameSubValue(sub.title); }} style={{ background: "transparent", border: "none", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>
                      <LucideIcon name="pencil" size={12} />
                    </button>
                    <button onClick={() => { setAddingSubSubId(sub.id); setAddingSubSubValue(""); }} style={{ background: "transparent", border: "none", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>
                      <LucideIcon name="plus" size={12} />
                    </button>
                    <button onClick={() => removeSubtaskFromTask(taskId, sub.id)} style={{ background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>
                      <LucideIcon name="trash-2" size={12} color="#ef4444" />
                    </button>
                  </div>
                )}
              </div>
              
              {addingSubSubId === sub.id && (
                <div style={{ paddingLeft: 12 + (depth + 1) * 20, marginTop: 4, marginBottom: 8 }}>
                  <input
                    autoFocus
                    placeholder="Add sub-subtask..."
                    value={addingSubSubValue}
                    onChange={e => setAddingSubSubValue(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter" && addingSubSubValue.trim()) {
                        const newSub = { id: `sub_${Date.now()}`, title: addingSubSubValue.trim(), done: false, subtasks: [] };
                        patchSubtaskInTask(taskId, sub.id, { subtasks: [...(sub.subtasks || []), newSub] });
                        setAddingSubSubValue("");
                        setAddingSubSubId(null);
                        setExpandedSubIds(prev => new Set([...prev, sub.id]));
                      }
                      if (e.key === "Escape") { setAddingSubSubId(null); setAddingSubSubValue(""); }
                    }}
                    style={{ width: "90%", background: cs.bg, border: `1px solid ${accent}44`, borderRadius: 7, padding: "5px 8px", color: cs.text, fontSize: 12, outline: "none" }}
                  />
                </div>
              )}

              {hasSubs && isExpanded && renderSubtasks(sub.subtasks, taskId, depth + 1)}
            </div>
          );
        })}
      </>
    );
  };

  const activePage = currentFolderPage || folderViewPages[0];
  const isCoursesPage = activePage?.pageType === "courses" || activePage?.id === "courses_v21" || activePage?.name?.toLowerCase()?.includes("course") || activePage?.name?.includes("كورس") || activePage?.name?.includes("كورسات");

  const children = folderChildrenMap.get(activeFolderId) || [];
  const folderCourses = (courseDefs || []).filter(c => {
    if (c.folderId === null || c.folderId === "global") return false;
    const cid = c.folderId || ROOT_MY_LIFE_ID;
    const aid = activeFolderId || ROOT_MY_LIFE_ID;
    if (aid === ROOT_MY_LIFE_ID) {
      if (cid !== ROOT_MY_LIFE_ID && cid !== "folder_content") return false;
    } else {
      if (cid !== aid) return false;
    }
    if (activePage?.pageType === 'courses') return true;
    if (c.pageId) return c.pageId === activePage?.id;
    return isCoursesPage;
  });
  const activeFolderCourses = folderCourses.filter(c => !c.done).sort((a,b) => (a.locked === b.locked ? 0 : a.locked ? 1 : -1));
  const completedFolderCourses = folderCourses.filter(c => c.done).sort((a,b) => (a.locked === b.locked ? 0 : a.locked ? 1 : -1));
  const folderHabits = (habitDefs || []).filter(h => h.folderId === activeFolderId || (activeFolderId === ROOT_MY_LIFE_ID && (h.folderId === "folder_content" || h.folderId === ROOT_MY_LIFE_ID)));



  const calculateCourseProgress = () => {
    let total = 0;
    let done = 0;
    (folderCourses || []).forEach(c => {
      const pData = progress[c.id];
      (c.sessions || []).forEach((sess, si) => {
        if (!sess) return;
        const isSessDone = Array.isArray(pData) ? pData.includes(si) : (pData || 0) > si;
        const subTasks = (sess?.subtasks || sess?.subs || []).filter(Boolean);
        const res = calculateProgressDeep(subTasks);
        
        if (res.total === 0) {
          total += 1;
          if (isSessDone || sess.done) done += 1;
        } else {
          total += res.total;
          done += isSessDone ? res.total : res.done;
        }
      });
    });
    const pct = total ? Math.round((done / total) * 100) : 0;
    return { total, done, pct };
  };


  return (
    <div style={{ padding: 0, ...(isMobile ? {} : { paddingInlineStart: 0, paddingInlineEnd: 10 }) }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flex: 1 }}>
            {editingFolderId === activeFolderId ? (
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <input
                    autoFocus
                    value={editingFolderName}
                    onChange={e => setEditingFolderName(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === "Enter") commitFolderRename();
                      if (e.key === "Escape") cancelFolderRename();
                    }}
                    style={{ flex: 1, background: cs.bg, border: `2px solid ${accent}`, borderRadius: 12, padding: "8px 14px", color: cs.text, fontSize: isMobile ? 22 : 20, fontWeight: 700, outline: "none" }}
                  />
                  <button onClick={commitFolderRename} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 16px", fontWeight: 700, cursor: "pointer", fontSize: 14 }}>{settings.lang === "ar" ? "حفظ" : "Save"}</button>
                  <button onClick={cancelFolderRename} style={{ ...appIconBtnBase, width: 36, height: 36, display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="x" size={18} /></button>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <button
                    onClick={(e) => { e.stopPropagation(); setIconTarget({ type: "folder_editing" }); }}
                    style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, width: 42, height: 42, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                  >
                    <LucideIcon name={editingFolderIcon || "folder"} size={22} />
                  </button>
                  <div style={{ display: "flex", gap: 6 }}>
                    {(ACCENTS || []).map(a => (
                      <button
                        key={a.id}
                        onClick={(e) => { e.stopPropagation(); setEditingFolderColor(a.color); }}
                        style={{ width: 22, height: 22, borderRadius: "50%", background: a.color, border: editingFolderColor === a.color ? `3px solid ${cs.text}` : "none", cursor: "pointer", boxShadow: editingFolderColor === a.color ? `0 0 0 1px ${a.color}` : "none" }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "baseline", gap: 12 }}>
                <div style={{ fontSize: "var(--font-size-xl)", fontWeight: "var(--font-weight-bold)", color: "var(--text-primary)", letterSpacing: "-0.02em" }}>{selectedFolder?.name || (settings.lang === "ar" ? "قائمة" : "List")}</div>
                <button onClick={() => beginFolderRename(selectedFolder)} style={{ opacity: 0.6, cursor: "pointer", background: "transparent", border: "none", color: "var(--text-secondary)", transition: "opacity 0.2s" }} onMouseEnter={e => e.currentTarget.style.opacity = 1} onMouseLeave={e => e.currentTarget.style.opacity = 0.6} title="Edit Folder"><LucideIcon name="pencil" size={16} /></button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* 1. SUBFOLDERS (GRID) */}
        {children.length > 0 && (
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fill, minmax(200px, 1fr))", gap: 14 }}>
            {children.map(f => (
              <button
                key={f.id}
                onClick={() => setActiveFolderId(f.id)}
                onContextMenu={e => { e.preventDefault(); beginFolderRename(f); }}
                className="folder-card"
                style={{
                  display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12, padding: "24px 20px", background: cs.card, border: `1px solid ${cs.border}33`, borderRadius: 20, cursor: "pointer", textAlign: "left", transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)", boxShadow: "0 6px 16px rgba(0,0,0,0.04)"
                }}
              >
                <div style={{ width: 14, height: 14, borderRadius: "50%", background: f.color || accent, boxShadow: `0 0 12px ${f.color || accent}66` }} />
                <div style={{ fontWeight: 700, fontSize: isMobile ? 17 : 16, color: cs.text, overflow: "hidden", textOverflow: "ellipsis", width: "100%", whiteSpace: "nowrap" }}>{f.name}</div>
                <div style={{ fontSize: 12, color: cs.muted, fontWeight: 500 }}>{(tasks || []).filter(t => t.folderId === f.id && !t.done).length} {t.tasks}</div>
              </button>
            ))}
            <button
              onClick={() => { setSidebarAddingFolder(activeFolderId); setSidebarNewFolderName(""); }}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: "24px 20px", background: "transparent", border: `2px dashed ${cs.border}66`, borderRadius: 20, cursor: "pointer", color: cs.muted, transition: "all 0.2s" }}
            >
              <LucideIcon name="plus" size={24} />
              <span style={{ fontSize: 13, fontWeight: 600 }}>{settings.lang === "ar" ? "مجلد جديد" : "New Folder"}</span>
            </button>
          </div>
        )}

        {/* 2. PAGES (TABS) & ADD PAGE BUTTON */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "none" }}>
            {folderViewPages.map(p => {
              const isActive = activePage?.id === p.id;
              const isEditing = editingPageId === p.id;
              return (
                <div key={p.id} style={{ position: "relative", display: "flex", alignItems: "center" }}>
                  {isEditing ? (
                    <div style={{ display: "flex", gap: 4, background: cs.card, padding: "4px 8px", borderRadius: 12, border: `1px solid ${accent}` }}>
                      <input
                        autoFocus
                        value={editingPageName}
                        onChange={e => setEditingPageName(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") commitRenameFolderPage(); if (e.key === "Escape") cancelRenameFolderPage(); }}
                        style={{ background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 14, width: 80 }}
                      />
                      <button onClick={commitRenameFolderPage} style={{ background: "transparent", border: "none", color: accent, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="check" size={16} strokeWidth={4} /></button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", background: isActive ? accent : cs.card, borderRadius: 12, border: `1px solid ${isActive ? accent : cs.border}33`, transition: "all 0.2s", padding: "0 10px", position: "relative" }}>
                      {(() => {
                        const pt = PAGE_TYPES.find(x => x.id === (p.pageType || 'tasks')) || PAGE_TYPES[0];
                        return (
                          <div style={{ marginRight: -10, marginLeft: 4, transform: 'scale(0.8)', opacity: isActive ? 1 : 0.7 }}>
                            <TabIcon id={pt.id} size={16} icons={icons} />
                          </div>
                        );
                      })()}
                      <button 
                        onClick={() => setActiveFolderPageId(p.id)} 
                        onContextMenu={e => { e.preventDefault(); beginRenameFolderPage(p); }} 
                        onDoubleClick={() => { 
                          setEditingPageId(p.id); 
                          setEditingPageName(settings.lang === "ar" ? (p.nameAr || p.name) : (p.nameEn || p.name)); 
                        }}
                        style={{ padding: "10px 14px", fontSize: 14, fontWeight: 700, background: "transparent", border: "none", color: isActive ? "#fff" : cs.text, whiteSpace: "nowrap", cursor: "pointer" }}
                      >
                        {editingPageId === p.id ? (
                          <input
                            autoFocus
                            value={editingPageName}
                            onChange={e => setEditingPageName(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === "Enter") commitRenameFolderPage();
                              if (e.key === "Escape") cancelRenameFolderPage();
                            }}
                            onBlur={commitRenameFolderPage}
                            onClick={e => e.stopPropagation()}
                            style={{
                              background: "transparent",
                              border: "none",
                              borderBottom: `2px solid ${isActive ? "#fff" : accent}`,
                              color: isActive ? "#fff" : cs.text,
                              fontSize: 14,
                              fontWeight: 800,
                              outline: "none",
                              width: 80,
                              padding: "0 2px"
                            }}
                          />
                        ) : (
                          <span>{settings.lang === "ar" ? (p.nameAr || p.name) : (p.nameEn || p.name)}</span>
                        )}
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          const rect = e.currentTarget.getBoundingClientRect();
                          setPageMenuPos({ x: rect.left, y: rect.bottom + 8 });
                          setPageMenuId(p.id === pageMenuId ? null : p.id);
                        }} 
                        style={{ background: "transparent", border: "none", color: isActive ? "#fff" : cs.muted, cursor: "pointer", opacity: 0.8, fontSize: 16, padding: "0 4px", display: "flex", alignItems: "center" }}
                      >
                        <LucideIcon name="more-horizontal" size={16} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button onClick={handleAddPage} style={{ width: 38, height: 38, borderRadius: 12, background: cs.card, border: `1px solid ${cs.border}55`, color: accent, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", flexShrink: 0 }}>
            <LucideIcon name="plus" size={18} />
          </button>
        </div>

        {/* PAGE MENU (RENDERED OUTSIDE OVERFLOW) */}
        {pageMenuId && (() => {
          const p = folderViewPages.find(x => x.id === pageMenuId);
          if (!p) return null;
          return (
            <div
              onClick={e => e.stopPropagation()}
              style={{
                position: "fixed",
                top: pageMenuPos.y,
                left: pageMenuPos.x,
                minWidth: 180,
                background: cs.card,
                border: `1px solid ${cs.border}`,
                borderRadius: 12,
                padding: 6,
                zIndex: 9999,
                boxShadow: "0 12px 30px rgba(0,0,0,0.4)",
                animation: "scaleIn 0.15s ease-out"
              }}
            >
              <button onClick={() => { setEditingPageId(p.id); setEditingPageName(settings.lang === "ar" ? (p.nameAr || p.name) : (p.nameEn || p.name)); setPageMenuId(null); }} style={menuItemStyle}>
                <LucideIcon name="pencil" size={14} />
                <span>{settings.lang === "ar" ? "إعادة تسمية" : "Rename"}</span>
              </button>

              <button onClick={() => {
                const copyId = `page_${Date.now()}`;
                const oldName = settings.lang === "ar" ? (p.nameAr || p.name) : (p.nameEn || p.name);
                const copy = {
                  ...p,
                  id: copyId,
                  name: `${oldName} (${settings.lang === "ar" ? "نسخة" : "copy"})`,
                  nameAr: `${p.nameAr || p.name} (نسخة)`,
                  nameEn: `${p.nameEn || p.name} (copy)`,
                };
                setFolderPages(prev => [...(prev || []), copy]);
                const oldKey = `${p.folderId}__${p.id}`;
                const newKey = `${p.folderId}__${copyId}`;
                setFolderPageItems(prev => ({
                  ...(prev || {}),
                  [newKey]: [...((prev || {})[oldKey] || [])]
                }));
                if (folderPageNotebooks && folderPageNotebooks[oldKey]) {
                  setFolderPageNotebooks(prev => ({
                    ...(prev || {}),
                    [newKey]: prev[oldKey]
                  }));
                }
                setPageMenuId(null);
              }} style={menuItemStyle}>
                <LucideIcon name="copy" size={14} />
                <span>{settings.lang === "ar" ? "تكرار" : "Duplicate"}</span>
              </button>

              <div style={{ position: "relative" }}>
                <button
                  onClick={(e) => { e.stopPropagation(); setShowMoveMenu(showMoveMenu === p.id ? null : p.id); }}
                  style={{ ...menuItemStyle, justifyContent: "space-between" }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <LucideIcon name="folder-input" size={14} />
                    <span>{settings.lang === "ar" ? "نقل إلى..." : "Move to..."}</span>
                  </div>
                  <LucideIcon name="chevron-right" size={14} />
                </button>
                {showMoveMenu === p.id && (
                  <div style={{
                    position: "absolute",
                    left: isRTL ? "auto" : "100%",
                    right: isRTL ? "100%" : "auto",
                    top: 0,
                    minWidth: 160,
                    background: cs.card,
                    border: `1px solid ${cs.border}`,
                    borderRadius: 12,
                    padding: 6,
                    zIndex: 10000,
                    boxShadow: "0 12px 30px rgba(0,0,0,0.4)",
                    maxHeight: 200,
                    overflowY: "auto",
                    animation: "fadeIn 0.2s ease-out"
                  }}>
                    {(folders || []).filter(f => f.id !== activeFolderId).map(f => (
                      <button
                        key={f.id}
                        onClick={() => {
                          setFolderPages(prev => (prev || []).map(page =>
                            page.id === p.id ? { ...page, folderId: f.id } : page
                          ));
                          setPageMenuId(null);
                          setShowMoveMenu(null);
                        }}
                        style={menuItemStyle}
                      >
                        <LucideIcon name="folder" size={14} />
                        <span>{f.name}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ height: 1, background: cs.border, margin: "6px 2px", opacity: 0.3 }} />

              <button onClick={() => { deleteFolderCustomPage(p.id); setPageMenuId(null); }} style={{ ...menuItemStyle, color: "#ef4444" }}>
                <LucideIcon name="trash-2" size={14} color="#ef4444" />
                <span>{settings.lang === "ar" ? "حذف" : "Delete"}</span>
              </button>
            </div>
          );
        })()}

        {/* 3. ACTIVE PAGE CONTENT */}
        <div style={{ flex: 1, position: "relative" }}>

          {(() => {
            if (!activePage) return null;
            const type = isCoursesPage ? 'courses' : (activePage.pageType || 'tasks');

            if (type === 'tasks' || type === 'courses') {
              const cp = calculateCourseProgress();
              const gradColor = cp.pct >= 80 ? '#22c55e' : cp.pct >= 40 ? '#f59e0b' : accent;
              
              const folderPageTasks = (tasks || []).filter(x => statusOf(x) === "open" && x.folderId === activeFolderId && x.pageId === activePage.id);
              const allFolderTasks = (tasks || []).filter(x => x.folderId === activeFolderId && !x.deleted && x.pageId === activePage.id);
              const doneTasksCount = allFolderTasks.filter(x => x.done).length;
              const totalTasksCount = allFolderTasks.length;
              const tasksPct = totalTasksCount ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0;
              const taskGradColor = tasksPct >= 80 ? '#22c55e' : tasksPct >= 40 ? '#f59e0b' : accent;

              return (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  {(activeFolderCourses.length > 0) && (
                    <div style={{ background: cs.card, borderRadius: 20, padding: '20px 24px', border: `1px solid ${cs.border}22`, display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: cs.muted, letterSpacing: 1, textTransform: 'uppercase' }}>{settings.lang === 'ar' ? 'نسبة الإنجاز الكلية للكورسات' : 'Courses Progress'}</div>
                          <div style={{ fontSize: 36, fontWeight: 900, color: gradColor, lineHeight: 1.1 }}>{cp.pct}%</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <LucideIcon name="target" size={28} color={gradColor} />
                          <div style={{ fontSize: 13, color: cs.muted, fontWeight: 600, marginTop: 4 }}>{cp.done}/{cp.total} {settings.lang === 'ar' ? 'مهام' : 'tasks'}</div>
                        </div>
                      </div>
                      <div style={{ height: 10, background: "var(--border)", borderRadius: 10, overflow: 'hidden', opacity: 0.6 }}>
                        <div style={{ height: '100%', width: `${cp.pct}%`, background: `linear-gradient(90deg, var(--accent-blue), var(--accent-purple))`, borderRadius: 10, transition: 'width 0.8s' }} />
                      </div>
                    </div>
                  )}

                  {/* Integrated Courses for My Life folder */}
                  {activeFolderCourses.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: cs.muted, letterSpacing: 1, textTransform: 'uppercase', paddingLeft: 4, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <LucideIcon name="library" size={14} color={cs.muted} />
                        <span>{settings.lang === 'ar' ? 'الكورسات النشطة' : 'Active Courses'}</span>
                      </div>
                      {activeFolderCourses.map(renderCourseCard)}
                      <div style={{ height: 1, background: cs.border + '22', margin: '8px 0' }} />
                    </div>
                  )}

                  {/* Completed Courses */}
                  {completedFolderCourses.length > 0 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16, opacity: 0.8 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: cs.muted, letterSpacing: 1, textTransform: 'uppercase', paddingLeft: 4, display: 'flex', alignItems: 'center', gap: 8 }}>
                        <LucideIcon name="check-circle" size={14} color="#10b981" />
                        <span>{settings.lang === 'ar' ? 'كورسات مكتملة' : 'Completed Courses'}</span>
                        <div style={{ flex: 1, height: 1, background: cs.border + '22' }} />
                      </div>
                      {completedFolderCourses.map(c => (
                        <div key={c.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderRadius: 14, background: cs.bg, border: `1px solid ${cs.border}22` }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 36, height: 36, borderRadius: 10, background: c.color + '15', color: c.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <LucideIcon name={c.iconKey || "book"} size={18} />
                            </div>
                            <div>
                              <div style={{ fontSize: 15, fontWeight: 700, color: cs.muted, textDecoration: 'line-through' }}>{settings.lang === "ar" ? c.nameAr : c.nameEn}</div>
                              <div style={{ fontSize: 12, color: cs.muted, marginTop: 2 }}>{c.sessions.length} {settings.lang === 'ar' ? 'سكشن' : 'sessions'}</div>
                            </div>
                          </div>
                          <button onClick={() => undoCourseCompletion(c.id)} style={{ padding: '6px 14px', borderRadius: 8, background: 'transparent', border: `1px solid ${cs.border}`, color: cs.text, fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
                            {settings.lang === 'ar' ? 'تراجع' : 'Undo'}
                          </button>
                        </div>
                      ))}
                      <div style={{ height: 1, background: cs.border + '22', margin: '8px 0' }} />
                    </div>
                  )}

                  {/* Progress Header For Tasks */}
                  {totalTasksCount > 0 && (
                    <div style={{ background: cs.card, borderRadius: 20, padding: '20px 24px', border: `1px solid ${cs.border}22`, display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: cs.muted, letterSpacing: 1, textTransform: 'uppercase' }}>{settings.lang === 'ar' ? 'نسبة الإنجاز للمهام' : 'Tasks Progress'}</div>
                          <div style={{ fontSize: 36, fontWeight: 900, color: taskGradColor, lineHeight: 1.1 }}>{tasksPct}%</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <LucideIcon name="target" size={28} color={taskGradColor} />
                          <div style={{ fontSize: 12, color: cs.muted, marginTop: 4 }}>{doneTasksCount}/{totalTasksCount} {settings.lang === 'ar' ? 'مهمة' : 'tasks'}</div>
                        </div>
                      </div>
                      <div style={{ height: 10, background: cs.border + '44', borderRadius: 10, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${tasksPct}%`, background: `linear-gradient(90deg, ${taskGradColor}bb, ${taskGradColor})`, borderRadius: 10, transition: 'width 0.5s ease' }} />
                      </div>
                    </div>
                  )}


                  {folderPageTasks.map(task => {
                    const hasSubs = task.subtasks?.length > 0;
                    const isExpanded = expandedTaskIds.has(task.id);
                    const prog = calcProgress(task.subtasks);
                    const isDone = task.done;

                    return (
                      <div key={task.id} style={{
                        background: "var(--bg-card)",
                        border: "1px solid var(--border)",
                        borderRadius: 10,
                        marginBottom: 8,
                        overflow: "hidden",
                        opacity: isDone ? 0.5 : 1,
                        transition: "all 0.2s ease"
                      }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 12px" }}>
                          {hasSubs ? (
                            <button
                              onClick={() => toggleTaskExpand(task.id)}
                              style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${cs.border}33`, background: isExpanded ? accent + "18" : "transparent", color: isExpanded ? accent : cs.muted, cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
                            >
                              <LucideIcon name={isExpanded ? "chevron-down" : "chevron-right"} size={14} />
                            </button>
                          ) : (
                            <div style={{ width: 22, flexShrink: 0 }} />
                          )}

                          <button onClick={(e) => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${task.done ? "#10b981" : accent}`, background: task.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s", boxShadow: task.done ? "0 0 8px #10b98144" : "none" }}>
                            {task.done && <LucideIcon name="check" size={12} strokeWidth={3} />}
                          </button>

                          <div style={{ position: "relative", flexShrink: 0 }}>
                            <button 
                              onClick={() => setIconTarget({ type: "task", id: task.id })}
                              style={{ 
                                width: 32, height: 32, borderRadius: 8,
                                background: "var(--bg-secondary)", border: "1px solid var(--border)",
                                display: "flex", alignItems: "center", justifyContent: "center",
                                cursor: "pointer", transition: "all 0.2s"
                              }}
                            >
                              <LucideIcon name={task.iconKey || "clipboard-list"} size={16} color="var(--text-secondary)" />
                            </button>
                            {task.iconKey && (
                              <button
                                onClick={(e) => { e.stopPropagation(); updateTask(task.id, { iconKey: null }); }}
                                style={{
                                  position: "absolute", top: -4, right: -4, width: 14, height: 14,
                                  borderRadius: "50%", background: "#ef4444", color: "#fff",
                                  border: "none", fontSize: 9, cursor: "pointer",
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  boxShadow: "0 1px 3px rgba(0,0,0,0.3)"
                                }}
                              >
                                <LucideIcon name="x" size={8} />
                              </button>
                            )}
                          </div>

                          <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 10 }}>
                            {renamingTaskId === task.id ? (
                              <input
                                autoFocus
                                value={renameTaskValue}
                                onChange={e => setRenameTaskValue(e.target.value)}
                                onKeyDown={e => {
                                  if (e.key === "Enter" && renameTaskValue.trim()) {
                                    updateTask(task.id, { title: renameTaskValue.trim() });
                                    setRenamingTaskId(null);
                                  }
                                  if (e.key === "Escape") setRenamingTaskId(null);
                                }}
                                onBlur={() => setRenamingTaskId(null)}
                                style={{ flex: 1, width: "100%", background: cs.bg, border: `1px solid ${accent}`, borderRadius: 7, padding: "3px 8px", color: cs.text, fontSize: 14, fontWeight: 600, outline: "none" }}
                              />
                            ) : (
                              <div 
                                onDoubleClick={() => { setRenamingTaskId(task.id); setRenameTaskValue(task.title); }}
                                style={{ fontSize: "var(--font-size-base)", fontWeight: "var(--font-weight-semibold)", color: isDone ? "var(--text-muted)" : "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", cursor: "pointer" }}
                              >
                                {task.title}
                              </div>
                            )}
                            
                            {task.dueDate && (
                               <div style={{ fontSize: 10, color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase", background: "var(--bg-secondary)", padding: "2px 8px", borderRadius: 20, border: "1px solid var(--border)" }}>
                                 {new Date(task.dueDate).toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { month: 'short', day: 'numeric', year: 'numeric' })}
                               </div>
                            )}
                            
                            {prog && (
                              <div style={{ flex: 1, height: 4, background: cs.border + "11", borderRadius: 99, position: "relative", overflow: "hidden" }}>
                                <div style={{ 
                                  height: "100%", width: `${prog.pct}%`, 
                                  background: prog.pct === 100 ? "linear-gradient(90deg, #10b981, #34d399)" : `linear-gradient(90deg, ${accent}, ${accent}dd)`, 
                                  borderRadius: 99, transition: "width 0.6s cubic-bezier(0.4, 0, 0.2, 1)",
                                  boxShadow: `0 0 8px ${prog.pct === 100 ? "#10b981" : accent}44`
                                }} />
                              </div>
                            )}
                          </div>

                          {prog && (
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 0, minWidth: 44 }}>
                              <span style={{ fontSize: 13, fontWeight: 800, color: prog.pct === 100 ? "#10b981" : accent, textShadow: `0 0 10px ${prog.pct === 100 ? "#10b981" : accent}33` }}>{prog.pct}%</span>
                              <span style={{ fontSize: 10, color: cs.muted, fontWeight: 600, opacity: 0.8 }}>{prog.done}/{prog.total}</span>
                            </div>
                          )}

                          <button onClick={e => openTaskCtxMenu(e, task.id)} style={{ ...appIconBtnBase, width: 28, height: 28 }}><MoreIcon size={14} color={cs.muted} /></button>
                        </div>

                        {isExpanded && (
                          <div style={{ borderTop: `1px solid ${cs.border}11`, padding: "6px 8px 8px", background: cs.bg + "44" }}>
                            {renderSubtasks(task.subtasks, task.id)}
                            <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px 0", marginTop: 4 }}>
                              <div style={{ width: 18 }} />
                              <div style={{ width: 18, height: 18, borderRadius: "50%", border: `2px dashed ${accent}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: accent, flexShrink: 0 }}>
                                <LucideIcon name="plus" size={12} />
                              </div>
                              <input
                                placeholder={settings.lang === "ar" ? "أضف مهمة فرعية..." : "Add subtask..."}
                                onKeyDown={e => {
                                  if (e.key === "Enter" && e.target.value.trim()) {
                                    addSubtaskToTask(task.id, e.target.value.trim());
                                    e.target.value = "";
                                  }
                                }}
                                style={{ flex: 1, background: "transparent", border: "none", color: cs.text, fontSize: 13, outline: "none" }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {folderPageTasks.length === 0 && activeFolderCourses.length === 0 && completedFolderCourses.length === 0 && (
                    <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>
                      {settings.lang === "ar" ? "لا توجد عناصر. أضف كورسات أو مهام للبدء!" : "No items yet. Add courses or tasks to begin!"}
                    </div>
                  )}

                </div>
              );
            }


            if (type === 'notebook') return (<div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}><textarea value={folderPageNotebooks[activePage.id] || ""} onChange={e => setFolderPageNotebooks(p => ({ ...p, [activePage.id]: e.target.value }))} placeholder={settings.lang === "ar" ? "ابدأ الكتابة هنا..." : "Start writing here..."} style={{ flex: 1, minHeight: 300, background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 16, padding: 20, color: cs.text, fontSize: 16, lineHeight: 1.6, outline: "none", resize: "none" }} /></div>);

            if (type === 'goal') {
              const goalKey = `${activeFolderId}__${activePage.id}`;
              const goalItems = folderPageList; // items already filtered by page key
              const milestones = goalItems.filter(it => it.kind === 'milestone');
              const checkIns = goalItems.filter(it => it.kind === 'checkin');
              const doneMilestones = milestones.filter(m => m.done).length;
              const totalMilestones = milestones.length;
              const pct = totalMilestones ? Math.round((doneMilestones / totalMilestones) * 100) : 0;
              const gradColor = pct >= 80 ? '#22c55e' : pct >= 40 ? '#f59e0b' : accent;

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {/* Progress Header */}
                  <div style={{ background: cs.card, borderRadius: 20, padding: '20px 24px', border: `1px solid ${cs.border}22`, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: cs.muted, letterSpacing: 1, textTransform: 'uppercase' }}>{settings.lang === 'ar' ? 'نسبة الإنجاز' : 'Progress'}</div>
                        <div style={{ fontSize: 36, fontWeight: 900, color: gradColor, lineHeight: 1.1 }}>{pct}%</div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <LucideIcon name="target" size={28} color={gradColor} />
                        <div style={{ fontSize: 12, color: cs.muted, marginTop: 4 }}>{doneMilestones}/{totalMilestones} {settings.lang === 'ar' ? 'مراحل' : 'milestones'}</div>
                      </div>
                    </div>
                    <div style={{ height: 10, background: cs.border + '44', borderRadius: 10, overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: `linear-gradient(90deg, ${gradColor}bb, ${gradColor})`, borderRadius: 10, transition: 'width 0.5s ease' }} />
                    </div>
                  </div>

                  {/* Daily Check-in */}
                  <div style={{ background: cs.card, borderRadius: 16, padding: 16, border: `1px solid ${cs.border}22` }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: cs.text, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
                      <LucideIcon name="calendar-check" size={16} color={accent} />
                      <span>{settings.lang === 'ar' ? 'تسجيل يومي' : 'Daily Check-in'}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        value={folderPageItemInput}
                        onChange={e => setFolderPageItemInput(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && folderPageItemInput.trim()) {
                            addFolderPageItem('checkin');
                          }
                        }}
                        placeholder={settings.lang === 'ar' ? 'ماذا فعلت اليوم؟...' : 'What did you do today?...'}
                        style={{ flex: 1, background: cs.bg, border: `1px solid ${cs.border}33`, borderRadius: 10, padding: '8px 12px', color: cs.text, fontSize: 14, outline: 'none' }}
                      />
                      <button
                        onClick={() => addFolderPageItem('checkin')}
                        style={{ background: accent, border: 'none', borderRadius: 10, color: '#fff', padding: '8px 14px', cursor: 'pointer', fontWeight: 700, fontSize: 18 }}
                      >
                        <LucideIcon name="plus" size={18} />
                      </button>
                    </div>
                    {checkIns.length > 0 && (
                      <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 150, overflowY: 'auto' }}>
                        {[...checkIns].reverse().map(ci => (
                          <div key={ci.id} style={{ display: 'flex', alignItems: 'center', gap: 8, background: cs.bg, borderRadius: 10, padding: '8px 12px', fontSize: 13 }}>
                            <LucideIcon name="check-circle-2" size={14} color="#10b981" />
                            <span style={{ flex: 1, color: cs.text }}>{ci.text}</span>
                            <span style={{ fontSize: 10, color: cs.muted, flexShrink: 0 }}>{ci.date || TODAY}</span>
                            <button onClick={() => deleteFolderPageItem(ci.id)} style={{ background: 'transparent', border: 'none', color: cs.muted, cursor: 'pointer', display: "flex", alignItems: "center", justifyContent: "center" }}>
                              <LucideIcon name="x" size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Milestones */}
                  <div style={{ background: cs.card, borderRadius: 16, padding: 16, border: `1px solid ${cs.border}22` }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: cs.text, marginBottom: 10, display: "flex", alignItems: "center", gap: 8 }}>
                      <LucideIcon name="flag" size={16} color={accent} />
                      <span>{settings.lang === 'ar' ? 'المراحل' : 'Milestones'}</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                      <input
                        value={sidebarTaskTitle}
                        onChange={e => setSidebarTaskTitle(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === 'Enter' && sidebarTaskTitle.trim()) addFolderPageItem('milestone');
                        }}
                        placeholder={settings.lang === 'ar' ? 'أضف مرحلة...' : 'Add a milestone...'}
                        style={{ flex: 1, background: cs.bg, border: `1px solid ${cs.border}33`, borderRadius: 10, padding: '8px 12px', color: cs.text, fontSize: 14, outline: 'none' }}
                      />
                      <button
                        onClick={() => addFolderPageItem('milestone')}
                        style={{ background: accent, border: 'none', borderRadius: 10, color: '#fff', padding: '8px 14px', cursor: 'pointer', fontWeight: 700, fontSize: 18 }}
                      >
                        <LucideIcon name="plus" size={18} />
                      </button>
                    </div>
                    {milestones.length === 0 && (
                      <div style={{ textAlign: 'center', padding: '20px 0', color: cs.muted, fontSize: 13 }}>
                        {settings.lang === 'ar' ? 'لا توجد مراحل بعد' : 'No milestones yet'}
                      </div>
                    )}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {milestones.map(m => (
                        <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10, background: m.done ? accent + '11' : cs.bg, borderRadius: 12, padding: '10px 14px', border: `1px solid ${m.done ? accent + '44' : cs.border + '22'}`, transition: 'all 0.2s' }}>
                          <button
                            onClick={() => deleteFolderPageItem(m.id, !m.done)}
                            style={{ width: 22, height: 22, borderRadius: '50%', border: `2px solid ${m.done ? accent : cs.border}`, background: m.done ? accent : 'transparent', cursor: 'pointer', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', transition: 'all 0.2s' }}
                          >
                            {m.done && <LucideIcon name="check" size={12} strokeWidth={3} />}
                          </button>
                          <span style={{ flex: 1, fontSize: 14, color: m.done ? cs.muted : cs.text, textDecoration: m.done ? 'line-through' : 'none' }}>{m.text}</span>
                          <button onClick={() => deleteFolderPageItem(m.id)} style={{ background: 'transparent', border: 'none', color: cs.muted, cursor: 'pointer', opacity: 0.5, display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <LucideIcon name="x" size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }



            if (type === 'review') return (<div style={{ display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", flex: 1, paddingBottom: 20 }}><div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 12, padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}><input value={folderPageItemInput} onChange={e => setFolderPageItemInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addFolderPageItem()} placeholder={settings.lang === "ar" ? "مثال: عاصمة مصر | القاهرة" : "Example: Capital of Egypt | Cairo"} style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} />                  <button onClick={addFolderPageItem} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="plus" size={18} /></button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12 }}>
                  {folderPageList.map(item => {
                    const parts = item.text.split('|');
                    const q = parts[0].trim();
                    const a = parts[1] ? parts[1].trim() : "";
                    const isRevealed = openSubtaskId === item.id;
                    return (
                      <div key={item.id} style={{ background: cs.card, padding: 20, borderRadius: 20, border: `1px solid ${isRevealed ? accent : cs.border}44`, cursor: 'default' }}>
                        <div style={{ fontSize: 14, color: accent, fontWeight: 700, marginBottom: 8, opacity: 0.8 }}>{settings.lang === 'ar' ? 'البطاقة' : 'Flashcard'}</div>
                        <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 12, color: cs.text }}>{q}</div>
                        <div onClick={() => setOpenSubtaskId(isRevealed ? null : item.id)} style={{ padding: 16, background: isRevealed ? accent + "08" : cs.bg, borderRadius: 14, minHeight: 60, color: isRevealed ? cs.text : cs.muted, fontSize: 15, border: `1px dashed ${isRevealed ? accent : cs.border}66`, cursor: "pointer", transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {isRevealed ? a : (settings.lang === "ar" ? "اضغط للإظهار..." : "Click to show answer...")}
                        </div>
                        <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                          <button onClick={() => deleteFolderPageItem(item.id)} style={{ width: 44, height: 44, background: cs.border + "44", border: "none", borderRadius: 12, color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <LucideIcon name="trash-2" size={18} />
                          </button>
                          <button onClick={() => { setOpenSubtaskId(null); }} style={{ flex: 1, background: accent, border: "none", borderRadius: 12, color: "#fff", padding: "10px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                            {settings.lang === "ar" ? "تمت المراجعة بنجاح" : "Mark as Reviewed"} <LucideIcon name="check-circle" size={16} />
                          </button>
                        </div>
                      </div>
                    );
                  })}{folderPageList.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد بطاقات مراجعة" : "No revision cards yet"}</div>}</div></div>);

            return (
              <div style={{ background: cs.bg, borderRadius: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, background: cs.card, borderRadius: 16, padding: "10px 16px", marginBottom: 16, border: `1px solid ${cs.border}22` }}><input value={folderPageItemInput} onChange={e => setFolderPageItemInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addFolderPageItem()} placeholder={settings.lang === "ar" ? "أضف عنصراً جديداً..." : "Add a new item..."} style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} /><button onClick={addFolderPageItem} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="plus" size={18} /></button></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>{folderPageList.map(item => { const sess = item.sessions || []; let tU = 0, dU = 0; sess.forEach(s => { const sub = (s?.subtasks || s?.subs || []).filter(Boolean); if (sub.length > 0) { tU += sub.length; dU += sub.filter(x => x.done).length; } else { tU += 1; if (s?.done) dU += 1; } }); const pRatio = tU ? (dU / tU) * 100 : 0; const fIcon = icons[item.iconKey] || "file-text"; return (<div key={item.id} style={{ background: cs.card, padding: "18px", borderRadius: 18, border: `1px solid ${cs.border}22`, cursor: "pointer", transition: "transform 0.1s" }} onClick={() => setSidebarSelection({ type: "page_item", itemId: item.id, item })}><div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 12 }}><div onClick={(e) => { e.stopPropagation(); setIconTarget({ type: "page_item", id: item.id }); }} style={{ width: 48, height: 48, borderRadius: 14, background: (item.color || accent) + "15", display: "flex", alignItems: "center", justifyContent: "center", color: item.color || accent }}><LucideIcon name={fIcon} size={24} /></div><div style={{ flex: 1 }}><div style={{ fontWeight: 800, fontSize: 17, color: cs.text }}>{item.text}</div><div style={{ fontSize: 13, color: cs.muted, fontWeight: 500 }}>{dU}/{tU} {settings.lang === "ar" ? "مهام" : "tasks"}</div></div><button onClick={(e) => { e.stopPropagation(); deleteFolderPageItem(item.id); }} style={{ background: "transparent", border: "none", color: cs.muted, cursor: "pointer", padding: 8, display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name="x" size={16} /></button></div><div style={{ height: 6, background: cs.border + "44", borderRadius: 10, overflow: "hidden", border: `1px solid ${cs.border}11` }}><div style={{ height: "100%", width: `${pRatio}%`, background: item.color || accent, boxShadow: `0 0 10px ${(item.color || accent)}66`, transition: "width 0.5s ease-out" }} /></div></div>); })}{folderPageList.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد عناصر مضاف" : "No items added yet"}</div>}</div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
}

const menuItemStyle = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  width: "100%",
  padding: "10px 12px",
  borderRadius: 8,
  border: "none",
  background: "transparent",
  color: "inherit",
  cursor: "pointer",
  fontSize: 13,
  fontWeight: 600,
  textAlign: "left",
  transition: "background 0.2s"
};