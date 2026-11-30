import React from "react";
import { TrashIcon } from "../icons/Icons";

export default function TaskToolbar({
  search, setSearch, t, bg, isRTL, viewMode, setViewMode,
  uiMode, setUiMode, requestNotificationPermission, accent, iconBtnBase,
  smartFilter, setSmartFilter, pillStyle,
  statusFilter, setStatusFilter, dueFilter, setDueFilter,
  folderFilter, setFolderFilter, onActiveFolderChange, folders,
  sortBy, setSortBy, groupBy, setGroupBy, openCount, doneCount, completeFiltered, clearCompleted, fieldStyle
}) {
  return (
    <>
      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
        <div style={{ flex: 1, position: "relative", minWidth: 120 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t.taskSearch} style={{ width: "100%", background: bg.card, border: `1px solid ${bg.border}22`, borderRadius: 8, padding: "7px 10px 7px 30px", color: bg.text, outline: "none", fontSize: 12 }} />
          <svg style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", opacity: 0.4 }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={bg.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        </div>
        <div style={{ display: "flex", gap: 2 }}>
          {[
            { id: "list", label: t.list, icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg> },
            { id: "calendar", label: t.calendar, icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg> },
            { id: "kanban", label: "Kanban", icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="5" height="18" rx="1" /><rect x="10" y="3" width="5" height="12" rx="1" /><rect x="17" y="3" width="5" height="8" rx="1" /></svg> },
            { id: "timeline", label: "Timeline", icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="2" x2="12" y2="22" /><polyline points="17 7 12 2 7 7" /><line x1="4" y1="12" x2="20" y2="12" /></svg> },
          ].map(v => (
            <button key={v.id} title={v.label} onClick={() => setViewMode(v.id)} style={{ ...iconBtnBase, width: 30, height: 30, borderRadius: 7, background: viewMode === v.id ? accent + "18" : "transparent", color: viewMode === v.id ? accent : bg.muted }}>{v.icon}</button>
          ))}
        </div>
        <div style={{ width: 1, height: 18, background: bg.border + "44" }} />
        <button onClick={() => setUiMode(m => m === "simple" ? "pro" : "simple")} title={uiMode === "simple" ? t.proView : t.simpleView} style={{ ...iconBtnBase, width: "auto", padding: "4px 10px", gap: 5, borderRadius: 7, fontSize: 11, fontWeight: 600, color: uiMode === "pro" ? accent : bg.muted, background: uiMode === "pro" ? accent + "14" : "transparent" }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V10M6 20V4M18 20v-4" /></svg>
          <span>{uiMode === "simple" ? "Pro" : "Simple"}</span>
        </button>
        <button onClick={requestNotificationPermission} title={t.enableNotify} style={{ ...iconBtnBase, width: 28, height: 28 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
        </button>
      </div>

      {/* Smart Filters */}
      <div style={{ display: "flex", gap: 2, marginBottom: 6, flexWrap: "wrap", alignItems: "center" }}>
        {(uiMode === "simple" ? [
          { id: "all", label: t.all }, { id: "today", label: t.todayOnly }, { id: "daily_focus", label: t.dailyTasks }
        ] : [
          { id: "all", label: t.all }, { id: "today", label: t.todayOnly }, { id: "daily_focus", label: t.dailyTasks },
          { id: "next7", label: "Next 7" }, { id: "upcoming", label: t.upcoming }, { id: "overdue", label: t.overdue },
          { id: "due_soon", label: t.dueSoon }, { id: "high", label: t.highPriority }, { id: "repeating", label: t.repeating }, { id: "pinned", label: t.pinned }
        ]).map(f => (
          <button key={f.id} onClick={() => setSmartFilter(f.id)} style={pillStyle(smartFilter === f.id)}>{f.label}</button>
        ))}
      </div>

      {/* Status & Due Filters + Sort (Pro mode) */}
      {uiMode === "pro" && (
        <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 1, background: bg.card, borderRadius: 8, padding: 2 }}>
            {[{ id: "open", label: t.open }, { id: "done", label: t.done }, { id: "wontdo", label: "Won't Do" }, { id: "trash", label: "Trash" }, { id: "all", label: t.all }].map(f => (
              <button key={f.id} onClick={() => setStatusFilter(f.id)} style={{ padding: "4px 10px", borderRadius: 6, border: "none", background: statusFilter === f.id ? accent + "22" : "transparent", color: statusFilter === f.id ? accent : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: statusFilter === f.id ? 600 : 400, transition: "all 0.15s" }}>{f.label}</button>
            ))}
          </div>
          <div style={{ width: 1, height: 16, background: bg.border + "44" }} />
          <div style={{ display: "flex", gap: 1, background: bg.card, borderRadius: 8, padding: 2 }}>
            {[{ id: "all", label: t.all }, { id: "today", label: t.todayOnly }, { id: "upcoming", label: t.upcoming }, { id: "overdue", label: t.overdue }].map(f => (
              <button key={f.id} onClick={() => setDueFilter(f.id)} style={{ padding: "4px 10px", borderRadius: 6, border: "none", background: dueFilter === f.id ? accent + "22" : "transparent", color: dueFilter === f.id ? accent : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: dueFilter === f.id ? 600 : 400, transition: "all 0.15s" }}>{f.label}</button>
            ))}
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 4, alignItems: "center" }}>
            <select value={folderFilter} onChange={e => { setFolderFilter(e.target.value); onActiveFolderChange?.(e.target.value); }} style={{ ...fieldStyle, padding: "4px 8px", fontSize: 11 }}>
              <option value="all">{t.all}</option>
              {(folders || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ ...fieldStyle, padding: "4px 8px", fontSize: 11 }}>
              <option value="created_desc">{t.createdNewest}</option><option value="due_asc">{t.dueEarliest}</option><option value="priority_desc">{t.highPriority}</option><option value="title_asc">{t.titleAZ}</option>
            </select>
            {/* Stage 7 Batch C (Z25): group-by menu (device-local preference). */}
            <select value={groupBy || "none"} onChange={e => setGroupBy(e.target.value)} title={isRTL ? "تجميع" : "Group by"} style={{ ...fieldStyle, padding: "4px 8px", fontSize: 11 }}>
              <option value="none">{isRTL ? "بدون تجميع" : "No grouping"}</option>
              <option value="list">{isRTL ? "تجميع: قائمة" : "Group: list"}</option>
              <option value="tag">{isRTL ? "تجميع: وسوم" : "Group: tag"}</option>
              <option value="priority">{isRTL ? "تجميع: أولوية" : "Group: priority"}</option>
              <option value="dueDate">{isRTL ? "تجميع: تاريخ" : "Group: due date"}</option>
              <option value="created">{isRTL ? "تجميع: يوم الإنشاء" : "Group: created day"}</option>
            </select>
          </div>
          <div style={{ fontSize: 10, color: bg.muted }}>{openCount} open · {doneCount} done</div>
          <button onClick={completeFiltered} title={t.completeAll} style={{ ...iconBtnBase, width: 24, height: 24, fontSize: 11 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          </button>
          <button onClick={clearCompleted} title={t.clearDone} style={{ ...iconBtnBase, width: 24, height: 24, color: "#ef4444" }}><TrashIcon size={12} color="#ef4444" /></button>
        </div>
      )}
    </>
  );
}
