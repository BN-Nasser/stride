import React from "react";
import { TabIcon, MoreIcon } from "../components/icons/Icons";
import { countSubDeep, flatSubsDeep } from "../utils/subtasks";

export function FolderView({
  cs, accent, isMobile, settings, t, icons, PAGE_TYPES,
  activeFolderId, ROOT_MY_LIFE_ID, selectedFolder, folderChildrenMap,
  courseDefs, habitDefs, folderViewPages, currentFolderPage,
  activeFolderPageId, setActiveFolderPageId, tasks, statusOf,
  toggleTaskDone, openTaskCtxMenu, appIconBtnBase,
  setSidebarAddingFolder, setSidebarNewFolderName, beginFolderRename,
  editingPageId, editingPageName, setEditingPageName,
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
  todayH, getHabitIcon, toggleHab, TODAY
}) {
  const children = folderChildrenMap.get(activeFolderId) || [];
  const folderCourses = (courseDefs || []).filter(c => (c.folderId || ROOT_MY_LIFE_ID) === (activeFolderId || ROOT_MY_LIFE_ID));
  const folderHabits = (habitDefs || []).filter(h => (h.folderId || ROOT_MY_LIFE_ID) === (activeFolderId || ROOT_MY_LIFE_ID));
  const activePage = currentFolderPage || folderViewPages[0];

  return (
    <>
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div style={{ fontSize: isMobile ? 26 : 22, fontWeight: 800, color: cs.text, letterSpacing: "-0.02em" }}>{selectedFolder?.name || (settings.lang === "ar" ? "قائمة" : "List")}</div>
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
              <span style={{ fontSize: 28 }}>+</span>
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
                      <button onClick={commitRenameFolderPage} style={{ background: "transparent", border: "none", color: accent, cursor: "pointer", fontWeight: 800 }}>✓</button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", background: isActive ? accent : cs.card, borderRadius: 12, border: `1px solid ${isActive ? accent : cs.border}33`, transition: "all 0.2s", padding: "0 10px" }}>
                      {(() => {
                        const pt = PAGE_TYPES.find(x => x.id === (p.pageType || 'tasks')) || PAGE_TYPES[0];
                        return (
                          <div style={{ marginRight: -10, marginLeft: 4, transform: 'scale(0.8)', opacity: isActive ? 1 : 0.7 }}>
                            <TabIcon id={pt.id} size={16} icons={icons} />
                          </div>
                        );
                      })()}
                      <button onClick={() => setActiveFolderPageId(p.id)} onContextMenu={e => { e.preventDefault(); beginRenameFolderPage(p); }} style={{ padding: "10px 14px", fontSize: 14, fontWeight: 700, background: "transparent", border: "none", color: isActive ? "#fff" : cs.text, whiteSpace: "nowrap", cursor: "pointer" }}>
                        {settings.lang === "ar" ? (p.nameAr || p.name) : (p.nameEn || p.name)}
                      </button>
                      <button onClick={() => deleteFolderCustomPage(p.id)} style={{ background: "transparent", border: "none", color: isActive ? "#fff" : cs.muted, cursor: "pointer", opacity: 0.6, fontSize: 16, padding: "0 4px" }}>×</button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <button onClick={() => { setNewFolderPageName(""); setSidebarAddingPage(activeFolderId); }} style={{ width: 38, height: 38, borderRadius: 12, background: cs.card, border: `1px solid ${cs.border}55`, color: accent, fontSize: 22, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.2s", flexShrink: 0 }}>+</button>
        </div>

        {/* 3. ACTIVE PAGE CONTENT */}
        <div style={{ flex: 1, position: "relative" }}>
          {sidebarAddingPage === activeFolderId && (
            <div style={{ position: "absolute", top: 10, left: 10, right: 10, background: cs.surface, border: `1px solid ${cs.border}55`, borderRadius: 24, padding: "20px", boxShadow: "0 20px 50px rgba(0,0,0,0.3)", zIndex: 1000, display: "flex", flexDirection: "column", gap: 16, backdropFilter: "blur(10px)", animation: "fadeIn 0.2s ease-out" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ fontSize: 16, fontWeight: 800, color: cs.text }}>{settings.lang === "ar" ? "اختر نوع الصفحة" : "Choose Page Type"}</div>
                <button onClick={() => setSidebarAddingPage(null)} style={{ background: cs.card, border: "none", color: cs.muted, cursor: "pointer", width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
              </div>
              <div style={{ display: "flex", flexDirection: "row", gap: 12, justifyContent: "space-between", margin: "8px 0" }}>
                {PAGE_TYPES.filter(pt => ["tasks","notebook","habits","goal","review"].includes(pt.id)).map(pt => (
                  <button key={pt.id} onClick={() => { addFolderCustomPage(pt.id); setSidebarAddingPage(null); }} onMouseOver={e => e.currentTarget.style.border = `2px solid ${pt.color}`} onMouseOut={e => e.currentTarget.style.border = `1.5px solid ${cs.border}55`} style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 7, padding: "18px 8px 14px 8px", borderRadius: 14, border: `1.5px solid ${cs.border}55`, background: cs.card, cursor: "pointer", boxShadow: "none", transition: "border 0.18s, background 0.18s", outline: "none" }}>
                    <div style={{ width: 44, height: 44, borderRadius: 12, background: pt.color + "22", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, color: pt.color, marginBottom: 2, boxShadow: "none" }}>{pt.icon}</div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: pt.color }}>{settings.lang === "ar" ? pt.nameAr : pt.nameEn}</span>
                    <span style={{ fontSize: 11, color: cs.muted, marginTop: 2, textAlign: "center", minHeight: 18, lineHeight: 1.3 }}>{settings.lang === "ar" ? pt.descAr : pt.descEn}</span>
                  </button>
                ))}
              </div>
              <div style={{ position: "relative" }}>
                <input autoFocus placeholder={settings.lang === "ar" ? "اسم الصفحة (اختياري)..." : "Page name (optional)..."} value={newFolderPageName} onChange={e => setNewFolderPageName(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && newFolderPageName.trim()) { addFolderCustomPage(); setSidebarAddingPage(null); } if (e.key === "Escape") setSidebarAddingPage(null); }} style={{ width: "100%", background: cs.card, border: `1px solid ${cs.border}22`, color: cs.text, outline: "none", fontSize: 14, padding: "12px 16px", borderRadius: 14, boxSizing: "border-box" }} />
              </div>
            </div>
          )}

          {(() => {
            if (!activePage) return null;
            const type = activePage.pageType || 'tasks';

            if (type === 'tasks') {
              return (
                <>
                  <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 12, padding: 14, marginBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
                    <input value={sidebarTaskTitle} onChange={e => setSidebarTaskTitle(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { addSidebarTask(); } }} placeholder={settings.lang === "ar" ? "أضف مهمة جديدة..." : "Add a new task..."} style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} />
                    <button onClick={addSidebarTask} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700 }}>+</button>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, overflowY: "auto", flex: 1, paddingBottom: 20 }}>
                    {(tasks || []).filter(x => statusOf(x) === "open" && x.folderId === activeFolderId).map(task => (
                      <div key={`ft_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ display: "flex", alignItems: "center", gap: 12, background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 14, padding: "14px 16px", cursor: "pointer", transition: "all 0.15s" }}>
                        <button onClick={e => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${task.priority === "high" ? "#ef4444" : task.priority === "medium" ? "#f59e0b" : cs.border}`, background: "transparent", cursor: "pointer", flexShrink: 0 }} />
                        <div style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: 15 }}>{task.title}</div>
                        <button onClick={e => openTaskCtxMenu(e, task.id)} style={{ ...appIconBtnBase, width: 28, height: 28 }}><MoreIcon size={14} color={cs.muted} /></button>
                      </div>
                    ))}
                    {(tasks || []).filter(x => statusOf(x) === "open" && x.folderId === activeFolderId).length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد مهام حالياً" : "No open tasks"}</div>}
                  </div>
                </>
              );
            }

            if (type === 'habits') {
              return (
                <>
                  <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 12, padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
                    <input value={newHabitInlineName} onChange={e => setNewHabitInlineName(e.target.value)} onKeyDown={e => e.key === "Enter" && addInlineHabit()} placeholder={settings.lang === "ar" ? "أضف عادة جديدة..." : "Add a new habit..."} style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} />
                    <button onClick={addInlineHabit} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700 }}>+</button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8, overflowY: "auto", flex: 1, paddingBottom: 20 }}>
                    {folderHabits.map(h => (
                      <div key={h.id} onClick={() => setSidebarSelection({ type: "habit", id: h.id })} style={{ display: "flex", alignItems: "center", gap: 14, background: cs.card, padding: "16px", borderRadius: 16, border: `1px solid ${cs.border}22`, cursor: "pointer" }}>
                        <div style={{ fontSize: 24, width: 44, height: 44, borderRadius: 12, background: h.color + "15", display: "flex", alignItems: "center", justifyContent: "center", color: h.color }}>{getHabitIcon(h.iconKey)}</div>
                        <div style={{ flex: 1, fontWeight: 700, fontSize: 16 }}>{h.name}</div>
                        <button onClick={e => { e.stopPropagation(); toggleHab(h.id, TODAY); }} style={{ width: 28, height: 28, borderRadius: "50%", border: `2px solid ${todayH[h.id] ? h.color : cs.border}`, background: todayH[h.id] ? h.color : "transparent", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, transition: "all 0.2s" }}>{todayH[h.id] ? "✓" : ""}</button>
                      </div>
                    ))}
                    {folderHabits.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد عادات مضافة" : "No habits added yet"}</div>}
                  </div>
                </>
              );
            }

            if (type === 'notebook') return (<div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}><textarea value={folderPageNotebooks[activePage.id] || ""} onChange={e => setFolderPageNotebooks(p => ({ ...p, [activePage.id]: e.target.value }))} placeholder={settings.lang === "ar" ? "ابدأ الكتابة هنا..." : "Start writing here..."} style={{ flex: 1, minHeight: 300, background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 16, padding: 20, color: cs.text, fontSize: 16, lineHeight: 1.6, outline: "none", resize: "none" }} /></div>);

            if (type === 'goal') return (<div style={{ background: cs.card, padding: 20, borderRadius: 20, border: `1px solid ${cs.border}22` }}><div style={{ fontSize: 14, color: cs.muted, marginBottom: 8 }}>{settings.lang === "ar" ? "نسبة الإنجاز" : "Completion Progress"}</div><div style={{ height: 12, background: cs.border + "44", borderRadius: 10, overflow: "hidden", marginBottom: 12 }}><div style={{ height: "100%", width: "45%", background: "linear-gradient(90deg, #f97316, #fb923c)", borderRadius: 10 }} /></div><div style={{ fontSize: 18, fontWeight: 800 }}>45% Done</div><div style={{ marginTop: 20, padding: 12, background: cs.bg, borderRadius: 12, border: `1px solid ${cs.border}11`, fontSize: 13, color: cs.text }}>{settings.lang === "ar" ? "🎯 هل اشتغلت على هدفك اليوم؟" : "🎯 Did you work on your goal today?"}</div></div>);

            if (type === 'courses') return (<div style={{ display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", flex: 1, paddingBottom: 20 }}>{tasksWithSubtasks.length > 0 && (<div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 16, padding: 16 }}><div style={{ fontSize: 15, fontWeight: 800, marginBottom: 12, display: "flex", justifyContent: "space-between", color: cs.text }}><span>{settings.lang === "ar" ? "مهام فرعية" : "Tasks with Subtasks"}</span><span style={{ color: cs.muted }}>{tasksWithSubtasks.length}</span></div><div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{tasksWithSubtasks.map(task => { const sc = countSubDeep(task.subtasks); const pct = Math.round(sc.done / Math.max(sc.total, 1) * 100); const isExp = expSubtaskTaskId === task.id; return (<div key={`f_subhub_${task.id}`} style={{ background: cs.bg, border: `1px solid ${cs.border}11`, borderRadius: 12, padding: 12 }}><button onClick={() => setExpSubtaskTaskId(isExp ? null : task.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}><div style={{ flex: 1, textAlign: "left" }}><div style={{ fontSize: 14, fontWeight: 700 }}>{task.title}</div><div style={{ fontSize: 12, color: cs.muted }}>{sc.done}/{sc.total} • {pct}%</div></div><div style={{ fontSize: 16 }}>{isExp ? "▲" : "▼"}</div></button><div style={{ height: 4, background: cs.border + "44", borderRadius: 10, overflow: "hidden", marginTop: 8 }}><div style={{ height: "100%", width: `${pct}%`, background: accent, borderRadius: 10 }} /></div>{isExp && (<div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>{flatSubsDeep(task.subtasks).map(sub => (<div key={sub.id} style={{ fontSize: 13, color: sub.done ? cs.muted : cs.text, textDecoration: sub.done ? "line-through" : "none", marginLeft: sub._depth * 16, display: "flex", alignItems: "center", gap: 8 }}><span>{sub.done ? "✓" : "○"}</span>{sub.title}</div>))}</div>)}</div>); })}</div></div>)}<div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 16, padding: 14, display: "flex", alignItems: "center", gap: 10 }}><input value={newCourseInlineName} onChange={e => setNewCourseInlineName(e.target.value)} onKeyDown={e => e.key === "Enter" && addInlineCourse()} placeholder={settings.lang === "ar" ? "أضف كورس جديد..." : "Add a new course..."} style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} /><button onClick={addInlineCourse} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700 }}>+</button></div><div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{folderCourses.map(renderCourseCard)}{folderCourses.length === 0 && (<div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد كورسات مضافة" : "No courses added yet"}</div>)}</div></div>);

            if (type === 'review') return (<div style={{ display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", flex: 1, paddingBottom: 20 }}><div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 12, padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}><input value={folderPageItemInput} onChange={e => setFolderPageItemInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addFolderPageItem()} placeholder={settings.lang === "ar" ? "مثال: عاصمة مصر | القاهرة" : "Example: Capital of Egypt | Cairo"} style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} /><button onClick={addFolderPageItem} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", fontWeight: 700 }}>+</button></div><div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12 }}>{folderPageList.map(item => { const parts = item.text.split('|'); const q = parts[0].trim(); const a = parts[1] ? parts[1].trim() : ""; const isRevealed = openSubtaskId === item.id; return (<div key={item.id} style={{ background: cs.card, padding: 20, borderRadius: 20, border: `1px solid ${isRevealed ? accent : cs.border}44`, cursor: 'default' }}><div style={{ fontSize: 14, color: accent, fontWeight: 700, marginBottom: 8, opacity: 0.8 }}>{settings.lang === 'ar' ? 'البطاقة' : 'Flashcard'}</div><div style={{ fontWeight: 800, fontSize: 18, marginBottom: 12, color: cs.text }}>{q}</div><div onClick={() => setOpenSubtaskId(isRevealed ? null : item.id)} style={{ padding: 16, background: isRevealed ? accent + "08" : cs.bg, borderRadius: 14, minHeight: 60, color: isRevealed ? cs.text : cs.muted, fontSize: 15, border: `1px dashed ${isRevealed ? accent : cs.border}66`, cursor: "pointer", transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: isRevealed ? 'flex-start' : 'center' }}>{isRevealed ? a : (settings.lang === "ar" ? "اضغط للإظهار..." : "Click to show answer...")}</div><div style={{ display: "flex", gap: 8, marginTop: 16 }}><button onClick={() => deleteFolderPageItem(item.id)} style={{ width: 44, height: 44, background: cs.border + "44", border: "none", borderRadius: 12, color: cs.muted, cursor: "pointer" }}>✕</button><button onClick={() => { setOpenSubtaskId(null); }} style={{ flex: 1, background: accent, border: "none", borderRadius: 12, color: "#fff", padding: "10px", fontWeight: 700, cursor: "pointer" }}>{settings.lang === "ar" ? "تمت المراجعة بنجاح ✅" : "Mark as Reviewed ✅"}</button></div></div>); })}{folderPageList.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد بطاقات مراجعة" : "No revision cards yet"}</div>}</div></div>);

            return (
              <div style={{ background: cs.bg, borderRadius: 16 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, background: cs.card, borderRadius: 16, padding: "10px 16px", marginBottom: 16, border: `1px solid ${cs.border}22` }}><input value={folderPageItemInput} onChange={e => setFolderPageItemInput(e.target.value)} onKeyDown={e => e.key === "Enter" && addFolderPageItem()} placeholder={settings.lang === "ar" ? "أضف عنصراً جديداً..." : "Add a new item..."} style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} /><button onClick={addFolderPageItem} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", fontWeight: 700 }}>+</button></div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>{folderPageList.map(item => { const sess = item.sessions || []; let tU = 0, dU = 0; sess.forEach(s => { const sub = s.subs || []; if (sub.length > 0) { tU += sub.length; dU += sub.filter(x => x.done).length; } else { tU += 1; if (s.done) dU += 1; } }); const pRatio = tU ? (dU / tU) * 100 : 0; const fIcon = icons[item.iconKey] || "📄"; return (<div key={item.id} style={{ background: cs.card, padding: "18px", borderRadius: 18, border: `1px solid ${cs.border}22`, cursor: "pointer", transition: "transform 0.1s" }} onClick={() => setSidebarSelection({ type: "page_item", itemId: item.id, item })}><div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 12 }}><div onClick={(e) => { e.stopPropagation(); setIconTarget({ type: "page_item", id: item.id }); }} style={{ fontSize: 24, width: 48, height: 48, borderRadius: 14, background: (item.color || accent) + "15", display: "flex", alignItems: "center", justifyContent: "center", color: item.color || accent }}>{fIcon}</div><div style={{ flex: 1 }}><div style={{ fontWeight: 800, fontSize: 17, color: cs.text }}>{item.text}</div><div style={{ fontSize: 13, color: cs.muted, fontWeight: 500 }}>{dU}/{tU} {settings.lang === "ar" ? "مهام" : "tasks"}</div></div><button onClick={(e) => { e.stopPropagation(); deleteFolderPageItem(item.id); }} style={{ background: "transparent", border: "none", color: cs.muted, cursor: "pointer", padding: 8 }}>✕</button></div><div style={{ height: 6, background: cs.border + "44", borderRadius: 10, overflow: "hidden", border: `1px solid ${cs.border}11` }}><div style={{ height: "100%", width: `${pRatio}%`, background: item.color || accent, boxShadow: `0 0 10px ${(item.color || accent)}66`, transition: "width 0.5s ease-out" }} /></div></div>); })}{folderPageList.length === 0 && <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد عناصر مضاف" : "No items added yet"}</div>}</div>
              </div>
            );
          })()}
        </div>
      </div>
    </>
  );
}