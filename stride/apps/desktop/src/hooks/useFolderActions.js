export function useFolderActions(S, CA, HA) {
  const {
    setFolders, folders, setTasks, setHabitDefs, setCourseDefs, ROOT_MY_LIFE_ID,
    ROOT_MY_LIFE_NAME, ACCENTS, editingFolderId, setEditingFolderId,
    editingFolderName, setEditingFolderName, sidebarTaskTitle, setSidebarTaskTitle,
    sidebarHabitName, setSidebarHabitName, sidebarCourseName, setSidebarCourseName,
    selectedFolder, TODAY, newFolderPageName, setNewFolderPageName, PAGE_TYPES,
    isRTL, setFolderPages, setActiveFolderPageId, folderPages, editingPageId, setEditingPageId,
    editingPageName, setEditingPageName, setFolderPageItems, folderPageItems,
    setFolderSwipePage, setCoreFolderPages, CORE_FOLDER_PAGES_DEFAULT,
    folderCustomPages, folderPageKey, folderPageItemInput, setFolderPageItemInput,
    accent, addingChildForId, setAddingChildForId, newChildFolderName, setNewChildFolderName,
    activeFolderId, setActiveFolderId, activeFolderPageId, settings,
    editingFolderColor, setEditingFolderColor, editingFolderIcon, setEditingFolderIcon
  } = S;

  const { addCourse } = CA;
  const { addHabit } = HA;

  const addFolder = (name, parentId = ROOT_MY_LIFE_ID) => {
    const id = `folder_${Date.now()}`;
    const accentList = Array.isArray(ACCENTS) && ACCENTS.length > 0 ? ACCENTS : [{ color: "#3b82f6" }];
    const color = accentList[Math.floor(Math.random() * accentList.length)].color;
    setFolders(p => [...p, { id, name, color, parentId }]);
  };

  const renameFolder = (fid, name, color, iconKey) => setFolders(p => (p || []).map(f => f.id === fid ? { ...f, name, color: color || f.color, iconKey: iconKey || f.iconKey } : f));

  const deleteFolder = (fid) => {
    if (fid === ROOT_MY_LIFE_ID) return;
    const idsToDelete = new Set([fid]);
    let changed = true;
    while (changed) {
      changed = false;
      (folders || []).forEach(f => {
        if (f.parentId && idsToDelete.has(f.parentId) && !idsToDelete.has(f.id)) {
          idsToDelete.add(f.id);
          changed = true;
        }
      });
    }
    const now = Date.now();
    setFolders(p => (p || []).map(f => idsToDelete.has(f.id) ? { ...f, trashedAt: now } : f));
    setTasks(p => (p || []).map(task => idsToDelete.has(task.folderId) && task.status !== "trash" ? { ...task, status: "trash", prevStatus: task.status || (task.done ? "done" : "open"), trashedAt: now } : task));
    setHabitDefs(p => (p || []).map(h => idsToDelete.has(h.folderId || ROOT_MY_LIFE_ID) ? { ...h, trashedAt: now } : h));
    setCourseDefs(p => (p || []).map(c => idsToDelete.has(c.folderId || ROOT_MY_LIFE_ID) ? { ...c, trashedAt: now } : c));
  };

  const beginFolderRename = (folder) => {
    if (!folder) return;
    setEditingFolderId(folder.id);
    setEditingFolderName(folder.name || "");
    setEditingFolderColor(folder.color || "");
    setEditingFolderIcon(folder.iconKey || "");
  };

  const commitFolderRename = () => {
    const fid = editingFolderId;
    const nextName = (editingFolderName || "").trim();
    if (!fid) {
      setEditingFolderName("");
      setEditingFolderColor("");
      setEditingFolderIcon("");
      return;
    }
    if (nextName) renameFolder(fid, nextName, editingFolderColor, editingFolderIcon);
    setEditingFolderId(null);
    setEditingFolderName("");
    setEditingFolderColor("");
    setEditingFolderIcon("");
  };

  const cancelFolderRename = () => {
    setEditingFolderId(null);
    setEditingFolderName("");
  };

  const addSidebarTask = (targetPageId) => {
    const v = (sidebarTaskTitle || "").trim();
    if (!v || !selectedFolder) return;
    const finalPageId = targetPageId || activeFolderPageId;
    setTasks(p => [{ id: `task_${Date.now()}`, title: v, folderId: selectedFolder.id, pageId: finalPageId, priority: "medium", taskType: "personal", startDate: TODAY, dueDate: TODAY, dueTime: "", repeat: "none", reminder: "none", estimateMin: 25, tags: [], subtasks: [], note: "", location: "", pinned: false, done: false, createdAt: Date.now() }, ...(p || [])]);
    setSidebarTaskTitle("");
  };

  const addSidebarHabit = () => {
    const v = (sidebarHabitName || "").trim();
    if (!v || !selectedFolder) return;
    addHabit(v, selectedFolder.id);
    setSidebarHabitName("");
  };

  const addSidebarCourse = () => {
    const v = (sidebarCourseName || "").trim();
    if (!v || !selectedFolder) return;
    addCourse(v, selectedFolder.id);
    setSidebarCourseName("");
  };

  const addFolderCustomPage = (type = "tasks") => {
    const v = (newFolderPageName || "").trim();
    const pt = PAGE_TYPES.find(x => x.id === type) || PAGE_TYPES[0];
    const finalName = v || (isRTL ? pt.nameAr : pt.nameEn);
    const page = {
      id: `page_${Date.now()}`,
      name: finalName,
      nameAr: pt.nameAr,
      nameEn: pt.nameEn,
      folderId: activeFolderId || ROOT_MY_LIFE_ID,
      pageType: type
    };
    setFolderPages(p => [...(p || []), page]);
    setActiveFolderPageId(page.id);
    setNewFolderPageName("");
  };

  const beginRenameFolderPage = (page) => {
    if (!page) return;
    setEditingPageId(page.id);
    setEditingPageName(page.name || "");
  };

  const commitRenameFolderPage = () => {
    const pid = editingPageId;
    const v = (editingPageName || "").trim();
    if (!pid || !v) return;
    if (pid === "habits" || pid === "courses") {
      const langKey = settings.lang === "ar" ? "nameAr" : "nameEn";
      setCoreFolderPages(prev => ({
        ...(prev || {}),
        [pid]: { ...(prev?.[pid] || CORE_FOLDER_PAGES_DEFAULT[pid]), [langKey]: v },
      }));
    } else {
      setFolderPages(prev => (prev || []).map(p => p.id === pid ? { ...p, name: v } : p));
    }
    setEditingPageId(null);
    setEditingPageName("");
  };

  const cancelRenameFolderPage = () => {
    setEditingPageId(null);
    setEditingPageName("");
  };

  const deleteFolderCustomPage = (pageId) => {
    if (!pageId) return;
    const key = `${activeFolderId || ROOT_MY_LIFE_ID}__${pageId}`;
    setFolderPages(prev => (prev || []).filter(p => p.id !== pageId));
    setFolderPageItems(prev => {
      const next = { ...(prev || {}) };
      delete next[key];
      return next;
    });
    if (activeFolderPageId === pageId) {
      const remaining = folderCustomPages.filter(p => p.id !== pageId);
      const nextId = remaining[0]?.id || "";
      setActiveFolderPageId(nextId);
    }
  };

  const restoreCoreFolderPages = () => {
    setCoreFolderPages(prev => ({
      tasks: { ...(prev?.tasks || CORE_FOLDER_PAGES_DEFAULT.tasks), enabled: true },
      habits: { ...(prev?.habits || CORE_FOLDER_PAGES_DEFAULT.habits), enabled: true },
      courses: { ...(prev?.courses || CORE_FOLDER_PAGES_DEFAULT.courses), enabled: true },
    }));
  };

  const reorderFolderPages = (fromId, toId) => {
    if (fromId === toId) return;
    setFolderPages(prev => {
      const arr = [...(prev || [])];
      const fi = arr.findIndex(p => p.id === fromId), ti = arr.findIndex(p => p.id === toId);
      if (fi < 0 || ti < 0) return prev;
      const [m] = arr.splice(fi, 1);
      arr.splice(ti, 0, m);
      return arr;
    });
  };

  const addFolderPageItem = (kind) => {
    // For milestones the input comes from sidebarTaskTitle; for others from folderPageItemInput
    const isMilestone = kind === 'milestone';
    const raw = isMilestone ? (S.sidebarTaskTitle || "") : (folderPageItemInput || "");
    const v = raw.trim();
    if (!v) return;
    const today = new Date().toISOString().slice(0, 10);
    setFolderPageItems(p => ({
      ...(p || {}),
      [folderPageKey]: [{
        id: `fitem_${Date.now()}`,
        text: v,
        kind: kind || 'item',
        date: today,
        done: false,
        iconKey: "default",
        color: accent,
        sessions: [{ name: "First Section", subs: [] }]
      }, ...((p || {})[folderPageKey] || [])],
    }));
    if (isMilestone) {
      setSidebarTaskTitle("");
    } else {
      setFolderPageItemInput("");
    }
  };

  const deleteFolderPageItem = (itemId, toggleDone) => {
    if (toggleDone !== undefined) {
      // Toggle the done state instead of deleting
      setFolderPageItems(p => ({
        ...(p || {}),
        [folderPageKey]: ((p || {})[folderPageKey] || []).map(x =>
          x.id === itemId ? { ...x, done: toggleDone } : x
        ),
      }));
      return;
    }
    setFolderPageItems(p => ({
      ...(p || {}),
      [folderPageKey]: (((p || {})[folderPageKey] || []).filter(x => x.id !== itemId)),
    }));
  };

  const reorderFolderPageItems = (pageKey, fromIdx, toIdx) => {
    setFolderPageItems(prev => {
      const list = [...(prev[pageKey] || [])];
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [m] = list.splice(fromIdx, 1);
      list.splice(toIdx, 0, m);
      return { ...prev, [pageKey]: list };
    });
  };

  const startAddChildFolder = (parentId) => {
    setAddingChildForId(parentId);
    setNewChildFolderName("");
  };

  const commitAddChildFolder = () => {
    const parentId = addingChildForId;
    const v = (newChildFolderName || "").trim();
    if (!parentId || !v) return;
    addFolder(v, parentId);
    setAddingChildForId(null);
    setNewChildFolderName("");
  };

  const cancelAddChildFolder = () => {
    setAddingChildForId(null);
    setNewChildFolderName("");
  };

  return {
    addFolder, renameFolder, deleteFolder, beginFolderRename, commitFolderRename, cancelFolderRename,
    addSidebarTask, addSidebarHabit, addSidebarCourse, addFolderCustomPage,
    beginRenameFolderPage, commitRenameFolderPage, cancelRenameFolderPage, deleteFolderCustomPage,
    restoreCoreFolderPages, reorderFolderPages, addFolderPageItem, deleteFolderPageItem,
    reorderFolderPageItems, startAddChildFolder, commitAddChildFolder, cancelAddChildFolder
  };
}
