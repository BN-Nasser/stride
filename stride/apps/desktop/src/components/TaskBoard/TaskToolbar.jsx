import React, { useState } from "react";
import { TrashIcon } from "../icons/Icons";
import { isSmartListVisible } from "@stride/shared";
import { SMART_LIST_IDS } from "../../utils/stores/smartListStore";

const MODE_LABELS = {
  show: ["Show", "إظهار"],
  hide: ["Hide", "إخفاء"],
  showIfNotEmpty: ["If not empty", "إن لم تكن فارغة"],
};

// Labels here mirror the chip labels below so the visibility popover names
// each list the way the user sees it.
function smartChipLabel(id, t, isRTL) {
  switch (id) {
    case "today": return t.todayOnly;
    case "daily_focus": return t.dailyTasks;
    case "tomorrow": return isRTL ? "غدًا" : "Tomorrow";
    case "next7": return isRTL ? "القادمة 7" : "Next 7";
    case "upcoming": return t.upcoming;
    case "overdue": return t.overdue;
    case "due_soon": return t.dueSoon;
    case "high": return t.highPriority;
    case "repeating": return t.repeating;
    case "pinned": return t.pinned;
    default: return id;
  }
}

export default function TaskToolbar({
  search, setSearch, t, bg, isRTL, viewMode, setViewMode,
  uiMode, setUiMode, requestNotificationPermission, accent, iconBtnBase,
  smartFilter, setSmartFilter, pillStyle,
  smartModes, setSmartModes, smartCounts,
  statusFilter, setStatusFilter, dueFilter, setDueFilter,
  folderFilter, setFolderFilter, onActiveFolderChange, folders,
  sortBy, setSortBy, groupBy, setGroupBy, openCount, doneCount, completeFiltered, clearCompleted, fieldStyle
}) {
  const [visibilityOpen, setVisibilityOpen] = useState(false);
  return (
    <>
      {/* Toolbar */}
      <div className="stride-task-toolbar" style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
        <div style={{ flex: 1, position: "relative", minWidth: 120 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t.taskSearch} style={{ width: "100%", background: bg.card, border: `1px solid ${bg.border}22`, borderRadius: 8, padding: "7px 10px 7px 30px", color: bg.text, outline: "none", fontSize: 12 }} />
          <svg style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", opacity: 0.4 }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={bg.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        </div>
        <div style={{ display: "flex", gap: 2 }}>
          {[
            { id: "list", label: t.list, icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg> },
            { id: "calendar", label: t.calendar, icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg> },
            { id: "kanban", label: isRTL ? "لوحة" : "Kanban", icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="5" height="18" rx="1" /><rect x="10" y="3" width="5" height="12" rx="1" /><rect x="17" y="3" width="5" height="8" rx="1" /></svg> },
            { id: "timeline", label: isRTL ? "خط زمني" : "Timeline", icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="2" x2="12" y2="22" /><polyline points="17 7 12 2 7 7" /><line x1="4" y1="12" x2="20" y2="12" /></svg> },
            { id: "matrix", label: isRTL ? "مصفوفة" : "Matrix", icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="8" height="8" rx="1" /><rect x="13" y="3" width="8" height="8" rx="1" /><rect x="3" y="13" width="8" height="8" rx="1" /><rect x="13" y="13" width="8" height="8" rx="1" /></svg> },
          ].map(v => (
            <button key={v.id} title={v.label} aria-label={v.label} aria-pressed={viewMode === v.id} onClick={() => setViewMode(v.id)} style={{ ...iconBtnBase, width: "auto", height: 30, padding: "0 8px", gap: 5, borderRadius: 7, fontSize: 11, fontWeight: 600, background: viewMode === v.id ? accent + "18" : "transparent", color: viewMode === v.id ? accent : bg.muted }}>{v.icon}<span>{v.label}</span></button>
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
          { id: "tomorrow", label: isRTL ? "غدًا" : "Tomorrow" },
          { id: "next7", label: isRTL ? "القادمة 7" : "Next 7" }, { id: "upcoming", label: t.upcoming }, { id: "overdue", label: t.overdue },
          { id: "due_soon", label: t.dueSoon }, { id: "high", label: t.highPriority }, { id: "repeating", label: t.repeating }, { id: "pinned", label: t.pinned }
        ]).filter(f => f.id === "all" || !smartModes || isSmartListVisible(smartModes[f.id], smartCounts?.[f.id] ?? 0)).map(f => (
          <button key={f.id} onClick={() => setSmartFilter(f.id)} style={pillStyle(smartFilter === f.id)}>
            {f.label}
            {smartCounts && smartCounts[f.id] != null && <span style={{ opacity: 0.6, fontSize: "0.85em", marginInlineStart: 4 }}>{smartCounts[f.id]}</span>}
          </button>
        ))}
        {smartModes && setSmartModes && (
          <span style={{ position: "relative", marginInlineStart: "auto" }}>
            <button
              title={isRTL ? "إظهار المسارات الذكية" : "Smart track visibility"}
              onClick={() => setVisibilityOpen(v => !v)}
              style={{ ...iconBtnBase, width: 26, height: 26, borderRadius: 7, color: visibilityOpen ? accent : bg.muted }}
            >
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
            </button>
            {visibilityOpen && (
              <div style={{ position: "absolute", top: "calc(100% + 6px)", insetInlineEnd: 0, zIndex: 40, background: bg.card, border: `1px solid ${bg.border}44`, borderRadius: 10, padding: 10, minWidth: 220, boxShadow: "0 8px 24px rgba(0,0,0,0.35)" }} data-testid="smart-visibility-popover">
                <div style={{ fontSize: 11, fontWeight: 700, color: bg.muted, marginBottom: 8 }}>{isRTL ? "المسارات الذكية" : "Smart tracks"}</div>
                {SMART_LIST_IDS.map(id => (
                  <div key={id} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <div style={{ flex: 1, fontSize: 12, color: bg.text }}>{smartChipLabel(id, t, isRTL)}</div>
                    <select
                      value={smartModes[id] || "show"}
                      onChange={e => setSmartModes(prev => ({ ...(prev && typeof prev === "object" && !Array.isArray(prev) ? prev : {}), [id]: e.target.value }))}
                      style={{ background: bg.surface, border: `1px solid ${bg.border}33`, borderRadius: 6, padding: "3px 6px", color: bg.text, fontSize: 11, outline: "none" }}
                    >
                      {["show", "hide", "showIfNotEmpty"].map(m => <option key={m} value={m}>{isRTL ? MODE_LABELS[m][1] : MODE_LABELS[m][0]}</option>)}
                    </select>
                  </div>
                ))}
              </div>
            )}
          </span>
        )}
      </div>

      {/* Status & Due Filters + Sort (Pro mode) */}
      {uiMode === "pro" && (
        <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 1, background: bg.card, borderRadius: 8, padding: 2 }}>
            {[{ id: "open", label: t.open }, { id: "done", label: t.done }, { id: "wontdo", label: isRTL ? "لن أفعلها" : "Won't Do" }, { id: "trash", label: isRTL ? "المهملات" : "Trash" }, { id: "all", label: t.all }].map(f => (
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
              <option value="manual">{isRTL ? "ترتيب يدوي" : "Manual order"}</option><option value="created_desc">{t.createdNewest}</option><option value="due_asc">{t.dueEarliest}</option><option value="priority_desc">{t.highPriority}</option><option value="title_asc">{t.titleAZ}</option>
            </select>
            {/* Stage 7 Batch C (Z25): group-by menu (device-local preference). */}
            <select value={groupBy || "none"} onChange={e => setGroupBy(e.target.value)} title={isRTL ? "تجميع" : "Group by"} style={{ ...fieldStyle, padding: "4px 8px", fontSize: 11 }}>
              <option value="none">{isRTL ? "بدون تجميع" : "No grouping"}</option>
              <option value="list">{isRTL ? "تجميع: مسار" : "Group: track"}</option>
              <option value="tag">{isRTL ? "تجميع: وسوم" : "Group: tag"}</option>
              <option value="priority">{isRTL ? "تجميع: أولوية" : "Group: priority"}</option>
              <option value="dueDate">{isRTL ? "تجميع: تاريخ" : "Group: due date"}</option>
              <option value="created">{isRTL ? "تجميع: يوم الإنشاء" : "Group: created day"}</option>
            </select>
          </div>
          <div style={{ fontSize: 10, color: bg.muted }}>{openCount} {isRTL ? "مفتوحة" : "open"} · {doneCount} {isRTL ? "منجزة" : "done"}</div>
          <button onClick={completeFiltered} title={t.completeAll} style={{ ...iconBtnBase, width: 24, height: 24, fontSize: 11 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          </button>
          <button onClick={clearCompleted} title={t.clearDone} style={{ ...iconBtnBase, width: 24, height: 24, color: "#ef4444" }}><TrashIcon size={12} color="#ef4444" /></button>
        </div>
      )}
    </>
  );
}
