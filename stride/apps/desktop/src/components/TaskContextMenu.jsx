import { TrashIcon, LucideIcon } from "./icons/Icons";
import { toDateKey } from "../utils/helpers";
import { trashTask, setFlowState } from "../utils/premiumTabs";
import { normalizeFolderSections, moveTaskToSection } from "@stride/shared";

export function TaskContextMenu({
  taskCtxMenu,
  setTaskCtxMenu,
  tasks,
  setTasks,
  cs,
  accent,
  isMobile,
  lang,
  taskCtxCal,
  setTaskCtxCal,
  taskCtxCalMonth,
  setTaskCtxCalMonth,
  taskCtxCalMode,
  setTaskCtxCalMode,
  taskCtxConfirm,
  setTaskCtxConfirm,
  taskCtxSubMenu,
  setTaskCtxSubMenu,
  folders,
  allTagEntries,
  setSidebarSelection,
  setTab,
  setNotes,
  setOpenSubtaskId,
  setPomodoroActive,
  setPomodoroEnd,
  setPomodoroSec,
  setPomodoroTaskId,
  pomodoroCore
}) {
  if (!taskCtxMenu) return null;
  const task = (tasks || []).find(t => t.id === taskCtxMenu.id);
  if (!task) return null;

  const isAr = lang === "ar";
  const menuW = taskCtxCal ? 500 : 240;
  const isBottomHalf = taskCtxMenu.y > window.innerHeight * 0.6;
  const left = Math.min(taskCtxMenu.x, window.innerWidth - menuW - 12);
  const posStyle = {
    position: "fixed", left,
    ...(isBottomHalf ? { bottom: window.innerHeight - taskCtxMenu.y } : { top: taskCtxMenu.y }),
    display: "flex", zIndex: 10000, maxHeight: "90vh"
  };
  const itemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "background 0.12s" };
  const dangerStyle = { ...itemStyle, color: "#ef4444" };
  const subMenuStyle = { position: "absolute", left: "100%", top: 0, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: 4, minWidth: 180, boxShadow: "0 8px 24px #0006", zIndex: 210 };
  const priorities = ["high", "medium", "low", "none"];
  const priColors = { high: "#ef4444", medium: "#f59e0b", low: "#3b82f6", none: cs.muted };
  const priLabels = { high: isAr ? "عالية" : "High", medium: isAr ? "متوسطة" : "Medium", low: isAr ? "منخفضة" : "Low", none: isAr ? "بدون" : "None" };
  const sectionLabel = (txt) => (<div style={{ padding: "6px 14px 2px", fontSize: 11, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{txt}</div>);
  const divider = () => (<div style={{ height: 1, background: cs.border + "44", margin: "4px 10px" }} />);

  const updateTask = (id, patch) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, ...patch } : x));
  const moveTaskToDate = (id, dateKey) => updateTask(id, { dueDate: dateKey });
  const pinTask = id => setTasks(p => (p || []).map(x => x.id === id ? { ...x, pinned: !x.pinned } : x));
  const setTaskStatus = (id, st) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, status: st, done: st === "done" } : x));
  const duplicateTask = tsk => setTasks(p => [{ ...tsk, id: `task_${Date.now()}` }, ...(p || [])]);
  const deleteTask = id => setTasks(p => (p || []).map(x => x.id === id ? trashTask(x) : x));
  const renameTask = (id, oldTitle) => {
    const newTitle = window.prompt(isAr ? "أدخل العنوان الجديد:" : "Enter new title:", oldTitle);
    if (newTitle && newTitle.trim()) updateTask(id, { title: newTitle.trim() });
  };

  const buildCal = () => {
    const m = taskCtxCalMonth;
    const yr = m.getFullYear(), mo = m.getMonth();
    const firstDay = new Date(yr, mo, 1).getDay();
    const daysInMonth = new Date(yr, mo + 1, 0).getDate();
    const daysInPrevMonth = new Date(yr, mo, 0).getDate();
    const todayKey = toDateKey();
    const selKey = task.dueDate || "";
    const weeks = [];
    let day = 1 - firstDay;
    for (let w = 0; w < 6; w++) {
      const row = [];
      for (let d = 0; d < 7; d++, day++) {
        const isCurrentMonth = day >= 1 && day <= daysInMonth;
        const displayDay = day < 1 ? daysInPrevMonth + day : day > daysInMonth ? day - daysInMonth : day;
        const dateKey = isCurrentMonth ? `${yr}-${String(mo + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
        const isToday = dateKey === todayKey;
        const isSel = !!dateKey && dateKey === selKey;
        row.push({ displayDay, dateKey, isCurrentMonth, isToday, isSel });
      }
      weeks.push(row);
      if (day > daysInMonth) break;
    }
    return weeks;
  };

  const monthLabel = taskCtxCalMonth.toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "short", year: "numeric" });
  const dayNames = isAr ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["S", "M", "T", "W", "T", "F", "S"];

  return (
    <div onClick={e => e.stopPropagation()} style={posStyle}>
      <div style={{ width: 240, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: taskCtxCal ? "14px 0 0 14px" : "14px", padding: "6px 0", boxShadow: taskCtxCal ? "none" : "0 12px 40px #000a", overflowY: "auto" }}>
        {sectionLabel(isAr ? "التاريخ" : "Date")}
        <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px 6px" }}>
          <button onClick={() => { moveTaskToDate(task.id, toDateKey()); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: task.dueDate === toDateKey() ? accent + "22" : "transparent", color: task.dueDate === toDateKey() ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "اليوم" : "Today"}>
            <LucideIcon name="sun" size={16} />
          </button>
          <button onClick={() => { const tmrw = new Date(); tmrw.setDate(tmrw.getDate() + 1); moveTaskToDate(task.id, tmrw.toISOString().slice(0, 10)); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "غداً" : "Tomorrow"}>
            <LucideIcon name="sunrise" size={16} />
          </button>
          <button onClick={() => { const nw = new Date(); const day = nw.getDay(); const diff = day === 0 ? 1 : (8 - day); nw.setDate(nw.getDate() + diff); moveTaskToDate(task.id, nw.toISOString().slice(0, 10)); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "الأسبوع القادم" : "Next Week"}>
            <LucideIcon name="calendar-days" size={16} />
          </button>
          <button onClick={() => { setTaskCtxCal(c => !c); if (!taskCtxCal && task.dueDate) { const d = new Date(task.dueDate + "T00:00:00"); if (!isNaN(d)) setTaskCtxCalMonth(d); } }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${taskCtxCal ? accent : cs.border}`, background: taskCtxCal ? accent + "22" : "transparent", color: taskCtxCal ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "تقويم" : "Calendar"}>
            <LucideIcon name="calendar" size={16} />
          </button>
        </div>
        {divider()}
        {sectionLabel(isAr ? "الأولوية" : "Priority")}
         <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px 6px" }}>
          {priorities.map(p => (
            <button key={p} onClick={() => { updateTask(task.id, { priority: p }); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${task.priority === p ? priColors[p] : cs.border}`, background: task.priority === p ? priColors[p] + "18" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={priLabels[p]}>
              <LucideIcon name="flag" size={16} color={priColors[p]} fill={task.priority === p ? priColors[p] : "none"} />
            </button>
          ))}
        </div>
        {divider()}
        {sectionLabel(isAr ? "هدف التركيز" : "Focus Goal")}
        <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px 6px" }}>
          {[1, 2, 4, 6, 8].map(g => (
            <button key={g} onClick={() => { updateTask(task.id, { pomoGoal: g }); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${task.pomoGoal === g ? accent : cs.border}`, background: task.pomoGoal === g ? accent + "18" : "transparent", color: task.pomoGoal === g ? accent : cs.text, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 2 }} title={`${g} Pomodoros`}>
               <LucideIcon name="timer" size={14} color={task.pomoGoal === g ? accent : cs.muted} />
               <span style={{ fontSize: 10, fontWeight: 700 }}>{g}</span>
            </button>
          ))}
          <button onClick={() => { updateTask(task.id, { pomoGoal: null }); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${!task.pomoGoal ? accent : cs.border}`, background: !task.pomoGoal ? accent + "18" : "transparent", color: !task.pomoGoal ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "بدون" : "None"}>
             <LucideIcon name="minus" size={14} color={!task.pomoGoal ? accent : cs.muted} />
          </button>
        </div>
        {divider()}
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { 
          const newSubId = `sub_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
          setTasks(p => (p || []).map(x => x.id === task.id ? { ...x, subtasks: [...(x.subtasks || []), { id: newSubId, title: "", done: false, subtasks: [], note: "", dueDate: "", priority: "none" }] } : x));
          setTaskCtxMenu(null); 
          setSidebarSelection({ type: "task", id: task.id }); 
          if(setOpenSubtaskId) setOpenSubtaskId(newSubId);
        }} style={itemStyle}>
          <LucideIcon name="plus" size={16} />
          <span>{isAr ? "إضافة مهمة فرعية" : "Add Subtask"}</span>
        </button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { pinTask(task.id); setTaskCtxMenu(null); }} style={itemStyle}>
          <LucideIcon name="pin" size={16} fill={task.pinned ? "currentColor" : "none"} />
          <span>{task.pinned ? (isAr ? "إلغاء التثبيت" : "Unpin") : (isAr ? "تثبيت" : "Pin")}</span>
        </button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { setTaskStatus(task.id, "wontdo"); setTaskCtxMenu(null); }} style={itemStyle}>
          <LucideIcon name="ban" size={16} />
          <span>{isAr ? "لن أفعل" : "Won't Do"}</span>
        </button>
        {divider()}
        <div style={{ position: "relative" }} onMouseEnter={() => setTaskCtxSubMenu("move")} onMouseLeave={() => setTaskCtxSubMenu(null)}>
          <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <LucideIcon name="folder-input" size={16} />
              <span>{isAr ? "نقل إلى" : "Move to"}</span>
            </span>
            <LucideIcon name="chevron-right" size={14} color={cs.muted} />
          </button>
          {taskCtxSubMenu === "move" && (
            <div style={subMenuStyle}>
              {(folders || []).filter(f => f.id !== task.folderId).slice(0, 15).map(f => (
                <button key={f.id} onClick={() => { updateTask(task.id, { folderId: f.id, sectionId: null, sectionOrder: null }); setTaskCtxMenu(null); }} style={itemStyle}><span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color || accent, flexShrink: 0 }} /><span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span></button>
              ))}
            </div>
          )}
        </div>
        {/* Item 3: move to section. Keyboard accessible: the parent button opens
            the section list on click and focus, not only on hover; every entry is
            a real button. The list expands INLINE (indented, inside the menu
            column) because the menu's scroll column clips absolute flyouts that
            extend past its width. Shown when the task's folder has sections or
            the task is currently sectioned (so it can move back to No section). */}
        {(() => {
          const taskFolder = (folders || []).find(f => f.id === task.folderId);
          const taskSections = normalizeFolderSections(taskFolder?.sections);
          if (taskSections.length === 0 && !task.sectionId) return null;
          const open = taskCtxSubMenu === "section";
          return (
            <div onMouseEnter={() => setTaskCtxSubMenu("section")}>
              <button
                onClick={() => setTaskCtxSubMenu(open ? null : "section")}
                onFocus={() => setTaskCtxSubMenu("section")}
                onKeyDown={e => { if (e.key === "Escape") setTaskCtxSubMenu(null); }}
                aria-haspopup="menu"
                aria-expanded={open}
                onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between" }}>
                <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <LucideIcon name="rows-3" size={16} />
                  <span>{isAr ? "نقل إلى قسم" : "Move to section"}</span>
                </span>
                <LucideIcon name={open ? "chevron-down" : "chevron-right"} size={14} color={cs.muted} />
              </button>
              {open && (
                <div role="menu" style={{ margin: "2px 0 4px", paddingInlineStart: 18, borderInlineStart: `2px solid ${cs.border}`, marginInlineStart: 14, display: "flex", flexDirection: "column", gap: 2 }}>
                  <button onClick={() => { setTasks(p => moveTaskToSection(p || [], task.id, null)); setTaskCtxMenu(null); }} style={itemStyle}>
                    <span style={{ width: 14, textAlign: "center", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: !task.sectionId ? accent : cs.muted }}>{!task.sectionId ? "✓" : ""}</span>
                    <span>{isAr ? "بدون قسم" : "No section"}</span>
                  </button>
                  {taskSections.map(s => (
                    <button key={s.id} onClick={() => { setTasks(p => moveTaskToSection(p || [], task.id, s.id)); setTaskCtxMenu(null); }} style={itemStyle}>
                      <span style={{ width: 14, textAlign: "center", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: task.sectionId === s.id ? accent : cs.muted }}>{task.sectionId === s.id ? "✓" : ""}</span>
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })()}
        <div style={{ position: "relative" }} onMouseEnter={() => setTaskCtxSubMenu("tags")} onMouseLeave={() => setTaskCtxSubMenu(null)}>
          <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <LucideIcon name="tag" size={16} />
              <span>{isAr ? "الوسوم" : "Tags"}</span>
            </span>
            <LucideIcon name="chevron-right" size={14} color={cs.muted} />
          </button>
          {taskCtxSubMenu === "tags" && (
            <div style={subMenuStyle}>
              {allTagEntries.length === 0 && <div style={{ padding: isMobile ? "12px 14px" : "8px 10px", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted }}>{isAr ? "لا توجد وسوم" : "No tags"}</div>}
              {[...new Set(allTagEntries)].slice(0, 15).map(tag => {
                const has = (task.tags || []).includes(tag);
                return (
                  <button key={tag} onClick={() => { const tgs = task.tags || []; updateTask(task.id, { tags: has ? tgs.filter(tg => tg !== tag) : [...tgs, tag] }); }} style={itemStyle}><span style={{ width: 14, textAlign: "center", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: has ? accent : cs.muted }}>{has ? "✓" : ""}</span><span>#{tag}</span></button>
                );
              })}
            </div>
          )}
        </div>
        {divider()}
         <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { 
          if(pomodoroCore) {
            pomodoroCore.setViewMode("pomo");
            pomodoroCore.setSelectedItem({ type: "task", id: task.id, label: (isAr ? "مهام > " : "Tasks > ") + task.title, icon: "clipboard-list" });
          }
          if (setTab) setTab("pomodoro"); setTaskCtxMenu(null); 
        }} style={{ ...itemStyle, justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <LucideIcon name="timer" size={16} />
            <span>{isAr ? "بدء بومودورو" : "Start Pomodoro"}</span>
          </span>
          <LucideIcon name="chevron-right" size={14} color={cs.muted} />
        </button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { 
          if(pomodoroCore) {
            pomodoroCore.setViewMode("stopwatch");
            pomodoroCore.setSelectedItem({ type: "task", id: task.id, label: (isAr ? "مهام > " : "Tasks > ") + task.title, icon: "clipboard-list" });
          }
          if (setTab) setTab("pomodoro"); setTaskCtxMenu(null); 
        }} style={{ ...itemStyle, justifyContent: "space-between" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <LucideIcon name="clock" size={16} />
            <span>{isAr ? "بدء ستوب واتش" : "Start Stopwatch"}</span>
          </span>
          <LucideIcon name="chevron-right" size={14} color={cs.muted} />
        </button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { renameTask(task.id, task.title); setTaskCtxMenu(null); }} style={itemStyle}>
          <LucideIcon name="type" size={16} />
          <span>{isAr ? "إعادة تسمية" : "Rename"}</span>
        </button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { duplicateTask(task); setTaskCtxMenu(null); }} style={itemStyle}>
          <LucideIcon name="copy" size={16} />
          <span>{isAr ? "تكرار" : "Duplicate"}</span>
        </button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { const info = `${task.title}${task.dueDate ? `\nLucideIcon[calendar]: ${task.dueDate}` : ""}${task.note ? `\n${task.note}` : ""}`; navigator.clipboard.writeText(info).catch(() => { }); setTaskCtxMenu(null); }} style={itemStyle}>
          <LucideIcon name="link" size={16} />
          <span>{isAr ? "نسخ الرابط" : "Copy Link"}</span>
        </button>
        <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { setNotes(prev => { const store = (prev && typeof prev === "object" && !Array.isArray(prev) && Array.isArray(prev.notes)) ? prev : { version: 2, folders: prev?.folders || [{ id: "notes_root", name: "All Notes", parentId: null, createdAt: new Date().toISOString().slice(0, 10) }], notes: Array.isArray(prev) ? prev : [] }; const newNote = { id: `note_${Date.now()}`, title: task.title, content: task.note || "", folderId: "notes_root", createdAt: new Date().toISOString().slice(0, 10), updatedAt: Date.now() }; return { ...store, notes: [newNote, ...store.notes] }; }); setTab("notes"); setTaskCtxMenu(null); }} style={itemStyle}>
          <LucideIcon name="file-text" size={16} />
          <span>{isAr ? "تحويل إلى ملاحظة" : "Convert to Note"}</span>
        </button>
        {divider()}
        {taskCtxConfirm === "delete" ? (
          <div style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#ef4444", fontWeight: 600 }}>{isAr ? "هل أنت متأكد؟" : "Are you sure?"}</span>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => { deleteTask(task.id); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: "#ef4444", color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "نعم" : "Yes"}</button>
              <button onClick={() => setTaskCtxConfirm(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "لا" : "No"}</button>
            </div>
          </div>
        ) : (
          <button onMouseEnter={e => e.currentTarget.style.background = "#ef444418"} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => setTaskCtxConfirm("delete")} style={dangerStyle}><TrashIcon size={16} color="#ef4444" /><span>{isAr ? "حذف" : "Delete"}</span></button>
        )}
      </div>
      {taskCtxCal && (
        <div style={{ width: 260, background: cs.card, borderLeft: `1px solid ${cs.border}`, border: `1px solid ${cs.border}`, borderRadius: "0 14px 14px 0", padding: "8px 0", boxShadow: "4px 12px 40px #000a", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "0 8px", flex: 1 }}>
            {buildCal().map((week, wi) => (
              <div key={wi} style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 1 }}>
                {week.map((cell, di) => (<button key={di} onClick={() => { if (cell.dateKey) { moveTaskToDate(task.id, cell.dateKey); setTaskCtxMenu(null); } }} style={{ width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", border: "none", borderRadius: cell.isSel ? "50%" : 6, background: cell.isSel ? accent : cell.isToday ? accent + "22" : "transparent", color: cell.isSel ? "#fff" : cell.isToday ? accent : cell.isCurrentMonth ? cs.text : cs.muted + "66", cursor: cell.isCurrentMonth ? "pointer" : "default", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: cell.isToday || cell.isSel ? 700 : 400, margin: "1px auto", transition: "background 0.12s" }}>{cell.displayDay}</button>))}
              </div>
            ))}
          </div>
          {divider()}
          <div style={{ display: "flex", gap: 8, padding: "8px 12px" }}>
            <button onClick={() => { updateTask(task.id, { dueDate: "", dueTime: "", reminder: null, repeat: null, timezone: null }); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "مسح" : "Clear"}</button>
            <button onClick={() => setTaskCtxMenu(null)} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
