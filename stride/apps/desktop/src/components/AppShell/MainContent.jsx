import React from "react";
import { ResizableRightSidebar } from "./ResizableRightSidebar";
import { Sidebar } from "../../layout/Sidebar/Sidebar";
import { CoursesView } from "../../views/CoursesView";
import { HabitsView } from "../../views/HabitsView";
import { FolderView } from "../../views/FolderView";
import { GraphView } from "../GraphView";
import { buildGraphNodes } from "../../utils/graphNodes";
import ProfessionalNotes from "../ProfessionalNotes";
import { Pomodoro } from "../../features/pomodoro";
import { StatsView } from "../../views/StatsView";
import { ReadingView } from "../../views/ReadingView";
import { SettingsPanel } from "../../views/SettingsView/SettingsPanel";
import { TaskBoard } from "../TaskBoard";
import { FloatingActionButton } from "../FloatingActionButton";
import { HabitEditorModal } from "../HabitEditorModal";
import { IconPicker } from "../IconPicker";
import { MobileDetailsOverlay } from "./MobileDetailsOverlay";
import { TabIcon, EditIcon, TrashIcon, LucideIcon } from "../icons/Icons";
import { CalendarView } from "../../views/CalendarView";
import { MatrixView } from "../../views/MatrixView";
import { panelWidth, PANEL_WIDTHS } from "../../utils/panelWidths";
import { ResizeHandle } from "../common/ResizeHandle";

const LazyTodayView = React.lazy(() =>
  import("../../views/TodayView").then((module) => ({ default: module.TodayView }))
);

export const MainContent = React.memo((P) => {
  const {
    sidebarIcons, isMobile, sideNavPosition, tab, leftSidebarW, rightSidebarW, isResizing, mobileDrawerOpen, setMobileDrawerOpen, sidebarSelection,
    cs, accent, settings, allOpenTasks, todayOpenCount, next7OpenCount, inboxOpenCount, summaryCount,
    activeFolderId, setActiveFolderId, taskBoardPreset, applyTaskPreset, ROOT_MY_LIFE_ID,
    sidebarAddingFolder, setSidebarAddingFolder, sidebarNewFolderName, setSidebarNewFolderName,
    addFolder, folderChildrenMap, sidebarFolderCollapsed, setSidebarFolderCollapsed,
    editingFolderId, editingFolderName, setEditingFolderName, commitFolderRename, cancelFolderRename,
    setTab, openByFolder, beginFolderRename, beginRenameFolderPage, deleteFolder, customFilters, setCustomFilters,
    addingFilter, setAddingFilter, newFilterName, setNewFilterName, newFilterPreset, setNewFilterPreset,
    editingFilterId, setEditingFilterId, editingFilterName, setEditingFilterName,
    setTaskBoardPreset, customTags, setCustomTags, addingTag, setAddingTag, newTagName, setNewTagName,
    editingTagId, setEditingTagId, editingTagName, setEditingTagName, topTaskTags, tasks, statusOf,
    pushUndo, setGentleTaskNotice,
    renderQuickOrSelectionPanel, onResizeLeftStart, gentleTaskNotice, t, isRTL,
    visibleTodayHabits, focusDayHabits, todayH, todayPendingTasks, todayCompletedTasks, setTasks,
    folders, setFolders, collectFolderScopeIds, todayOpen, setTodayOpen, selectedFolder, focusMonthLabel,
    todayFocusDate, setTodayFocusDate, todayDateKey, dayCenterTick, setDayCenterTick, dayStripRef,
    onDayStripMouseDown, onDayStripMouseMove, onDayStripMouseUp, onDayStripTouchStart, onDayStripTouchMove, onDayStripTouchEnd,
    dayDragRef, suppressDayClickRef, dayStrip, setSidebarSelection, dragTodayTaskId, setDragTodayTaskId,
    startTodayTaskPress, endTodayTaskPress, reorderTodayTasks, toggleTaskDone, expandedTodayTaskId,
    setExpandedTodayTaskId, openTaskCtxMenu, icons, habDone, toggleHab, getHabitIcon,
    todaySubtaskTasks, completeNextSubtaskForTask, visibleCoursesForFolder, renderCourseCard,
    appIconBtnBase, tasksWithSubtasks, expSubtaskTaskId, setExpSubtaskTaskId, newCourseInlineName,
    setNewCourseInlineName, addInlineCourse, pushNotificationEntry, newHabitInlineName,
    setNewHabitInlineName, addInlineHabit, streakFn, getHabitWeekDone, habHist, setHabitMenuId,
    habitMenuId, openHabitEditor, deleteHabit, onHabitsTouchStart, onHabitsTouchEnd, PAGE_TYPES,
    courseDefs, setCourseDefs, habitDefs, setHabitDefs, folderViewPages, currentFolderPage, activeFolderPageId,
    setActiveFolderPageId, editingPageId, setEditingPageId, editingPageName, setEditingPageName,
    commitRenameFolderPage, cancelRenameFolderPage, addFolderCustomPage, deleteFolderCustomPage,
    sidebarAddingPage, setSidebarAddingPage, newFolderPageName, setNewFolderPageName,
    folderPageNotebooks, setFolderPageNotebooks, folderPageItemInput, setFolderPageItemInput,
    addFolderPageItem, folderPageList, openSubtaskId, setOpenSubtaskId, deleteFolderPageItem,
    setIconTarget, sidebarTaskTitle, setSidebarTaskTitle, addSidebarTask, TODAY, progress, subProg,
    iconMode, graphSettings, setGraphSettings, GRAPH_SETTINGS_DEFAULT, graphPrefs,
    visibleHabitsForFolder, archivedHabitsForFolder, setHabitArchived, selectedFolderTasks, coreFolderPages, notes, setNotes, habits,
    COURSES, HABITS, getCourseIcon, last7, donS, totS, recDays, noteCount, cloudSync, isDemoMode,
    handleExportBackup, handleImportBackup, parseBackupFile, applyBackup, buildBackupText, setSettings, iconLibrary, setIconLibrary,
    renameFolder, user, configured, authError, signIn, signInGithub, emailAuth, resetPassword, logout, NAV_CATALOG,
    bottomNavOrder, bottomNavVisible, sideNavOrder, sideNavVisible, RAIL_CATALOG, railOrder, railVisible,
    notificationLog, setNotificationLog, markNotificationsRead, settingsPreferredTab,
    setNotificationCenterOpen, notificationCenterOpen,
    iconTarget, onResizeRightStart, desktopSideTabs, activeHabitEditor, closeHabitEditor,
    habitEditorDraft, setHabitEditorDraft, saveHabitEditor, activeHabitWeekDone,
    renderTaskCtxMenu, renderCourseCtxMenu, renderSessionCtxMenu, setIcons, setFolderPageItems, setFolderPages, ACCENTS,
    editingFolderColor, setEditingFolderColor, editingFolderIcon, setEditingFolderIcon,
    setFolderCollapsed, startAddChildFolder, addingChildForId, newChildFolderName, setNewChildFolderName,
    commitAddChildFolder, cancelAddChildFolder, toggleSubtask, addSubtaskToTask,
    removeSubtaskFromTask, patchSubtaskInTask, updateTask,
    dailyFocusCount, overdueOpenCount,
    taskCtxMenu, setTaskCtxMenu, taskCtxCal, setTaskCtxCal, taskCtxCalMonth, setTaskCtxCalMonth,
    taskCtxCalMode, setTaskCtxCalMode, taskCtxConfirm, setTaskCtxConfirm, 
    taskCtxSubMenu, setTaskCtxSubMenu, allTagEntries, pomodoroCore,
    records, todayPomo, todayFocusSecs, totalPomo, totalFocusSecs,
    subtaskCtxMenu, setSubtaskCtxMenu, subtaskCtxCal, setSubtaskCtxCal,
    subtaskCtxCalMonth, setSubtaskCtxCalMonth, subtaskCtxConfirm, setSubtaskCtxConfirm,
    dragSubTaskKey, setDragSubTaskKey, reorderSubtasksInTask
  } = P;
  
  const [statsSubTab, setStatsSubTab] = React.useState("overview");

  const showMainSidebar = tab === "today" || tab === "tasks" || tab === "folder" || tab === "stats" || tab === "habits";
  const isSettings = tab === "settings";
  const hasLeftSidebar = (!isMobile && showMainSidebar && !isSettings);
  const hasRightSidebar = (!isMobile && showMainSidebar && !isSettings && (settings.rightPanelOpen || !!sidebarSelection));
  const bottomNavReserve = isMobile
    ? "calc(78px + env(safe-area-inset-bottom, 0px))"
    : isSettings ? "0px" : "76px";
  const isTaskOrFolder = tab === "tasks" || tab === "folder";
  
  const leftCol = hasLeftSidebar ? `${leftSidebarW}px 10px ` : '';
  const rightCol = hasRightSidebar ? ` 10px ${rightSidebarW}px` : '';

  return (
    <div style={{ 
      display: "flex", flexDirection: "column", flex: 1, minHeight: 0, 
      maxWidth: (tab === "notes" || tab === "reading" || isSettings) ? "none" : "100%", 
      margin: (tab === "notes" || tab === "reading" || isSettings) ? 0 : "0 auto", 
      padding: isMobile ? "6px" : 0, 
      position: "relative", zIndex: 1, width: "100%" 
    }} className="tc stride-main">
      <div style={{ display: isMobile ? "block" : "flex", flexDirection: "row", flex: 1, minHeight: 0, width: "100%", userSelect: isResizing ? "none" : undefined }}>
        {isMobile && mobileDrawerOpen && <div className="mobile-overlay" onClick={() => setMobileDrawerOpen(false)} />}
        {((!isMobile && sideNavPosition === "left" && showMainSidebar) || (isMobile && mobileDrawerOpen)) && (
          <Sidebar
            isMobile={isMobile}
            mobileDrawerOpen={mobileDrawerOpen}
            setMobileDrawerOpen={setMobileDrawerOpen}
            cs={cs}
            accent={accent}
            settings={settings}
            allOpenTasks={allOpenTasks}
            todayOpenCount={todayOpenCount}
            next7OpenCount={next7OpenCount}
            inboxOpenCount={inboxOpenCount}
            summaryCount={summaryCount}
            tab={tab}
            setTab={setTab}
            statsSubTab={statsSubTab}
            setStatsSubTab={setStatsSubTab}
            activeFolderId={activeFolderId}
            setActiveFolderId={setActiveFolderId}
            taskBoardPreset={taskBoardPreset}
            applyTaskPreset={applyTaskPreset}
            ROOT_MY_LIFE_ID={ROOT_MY_LIFE_ID}
            sidebarAddingFolder={sidebarAddingFolder}
            setSidebarAddingFolder={setSidebarAddingFolder}
            sidebarNewFolderName={sidebarNewFolderName}
            setSidebarNewFolderName={setSidebarNewFolderName}
            addFolder={addFolder}
            folderChildrenMap={folderChildrenMap}
            sidebarFolderCollapsed={sidebarFolderCollapsed}
            setSidebarFolderCollapsed={setSidebarFolderCollapsed}
            editingFolderId={editingFolderId}
            editingFolderName={editingFolderName}
            setEditingFolderName={setEditingFolderName}
            commitFolderRename={commitFolderRename}
            cancelFolderRename={cancelFolderRename}
            openByFolder={openByFolder}
            tasks={tasks}
            collectFolderScopeIds={collectFolderScopeIds}
            beginFolderRename={beginFolderRename}
            deleteFolder={deleteFolder}
            appIconBtnBase={appIconBtnBase}
            leftSidebarW={leftSidebarW}
            sidebarIcons={sidebarIcons}
            tickTagColors={['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b']}
            t={t}
            folders={folders}
            statusOf={statusOf}
            folderSidebarOpen={false}
            setFolderSidebarOpen={() => {}}
            newRootFolderName={""}
            setNewRootFolderName={() => {}}
            selectedFolder={null}
            selectedFolderChildren={[]}
            renderFolderTree={() => null}
            editingFolderColor={editingFolderColor}
            setEditingFolderColor={setEditingFolderColor}
            ACCENTS={ACCENTS}
            customFilters={customFilters}
            setCustomFilters={setCustomFilters}
            addingFilter={addingFilter}
            setAddingFilter={setAddingFilter}
            newFilterName={newFilterName}
            setNewFilterName={setNewFilterName}
            newFilterPreset={newFilterPreset}
            setNewFilterPreset={setNewFilterPreset}
            editingFilterId={editingFilterId}
            setEditingFilterId={setEditingFilterId}
            editingFilterName={editingFilterName}
            setEditingFilterName={setEditingFilterName}
            customTags={customTags}
            setCustomTags={setCustomTags}
            addingTag={addingTag}
            setAddingTag={setAddingTag}
            newTagName={newTagName}
            setNewTagName={setNewTagName}
            editingTagId={editingTagId}
            setEditingTagId={setEditingTagId}
            editingTagName={editingTagName}
            setEditingTagName={setEditingTagName}
            topTaskTags={topTaskTags}
          />
        )}

        {!isMobile && sideNavPosition === "right" && showMainSidebar && (
          <ResizableRightSidebar width={rightSidebarW} onWidthChange={P.setRightSidebarW} defaultWidth={PANEL_WIDTHS.quick.default} minWidth={PANEL_WIDTHS.quick.min} maxWidth={PANEL_WIDTHS.quick.max} isMobile={isMobile} sideNavPosition={sideNavPosition} isRTL={isRTL} cs={cs} accent={accent}>
            <aside id="right-panel-root" style={{ background: "var(--bg-secondary)", borderInlineEnd: `1px solid ${cs.border}`, borderRadius: 0, padding: "8px", height: "100%", overflowY: "hidden", paddingTop: 8 }}>
              {renderQuickOrSelectionPanel()}
            </aside>
          </ResizableRightSidebar>
        )}

        {hasLeftSidebar && (
          <div style={{ width: 0, flexShrink: 0, position: "relative", height: "100%", zIndex: 5 }}>
            <ResizeHandle name="folders" width={leftSidebarW} onWidthChange={P.setLeftSidebarW} edge={sideNavPosition === "right" ? "inline-start" : "inline-end"} isAr={settings?.lang === "ar"} color={cs.border} accent={accent} inset={-6} />
          </div>
        )}

        <div className="stride-main-scroll" style={{ padding: (hasLeftSidebar || isSettings) ? 0 : "0 4px", marginTop: 0, flex: "1 1 0%", height: "100%", overflowY: "visible", overflowX: "hidden", minWidth: 0, paddingBottom: bottomNavReserve, display: "flex", flexDirection: "column" }}>
          {tab === "today" && (
            <React.Suspense
              fallback={
                <div style={{ padding: isMobile ? "14px 10px" : "16px 14px", color: cs.muted, fontSize: 13 }}>
                  {settings?.lang === "ar" ? "جار تحميل اليوم..." : "Loading today..."}
                </div>
              }
            >
              <LazyTodayView
                gentleTaskNotice={gentleTaskNotice}
                setGentleTaskNotice={setGentleTaskNotice}
                cs={cs}
                accent={accent}
                isMobile={isMobile}
                settings={settings}
                t={t}
                isRTL={isRTL}
                visibleTodayHabits={visibleTodayHabits}
                focusDayHabits={focusDayHabits}
                todayH={todayH}
                todayPendingTasks={todayPendingTasks}
                todayCompletedTasks={todayCompletedTasks}
                tasks={tasks}
                setTasks={setTasks}
                folders={folders}
                collectFolderScopeIds={collectFolderScopeIds}
                todayOpen={todayOpen}
                setTodayOpen={setTodayOpen}
                selectedFolder={selectedFolder}
                openSubtaskId={openSubtaskId}
                setOpenSubtaskId={setOpenSubtaskId}
                focusMonthLabel={focusMonthLabel}
                todayFocusDate={todayFocusDate}
                setTodayFocusDate={setTodayFocusDate}
                todayDateKey={todayDateKey}
                dayCenterTick={dayCenterTick}
                setDayCenterTick={setDayCenterTick}
                dayStripRef={dayStripRef}
                onDayStripMouseDown={onDayStripMouseDown}
                onDayStripMouseMove={onDayStripMouseMove}
                onDayStripMouseUp={onDayStripMouseUp}
                onDayStripTouchStart={onDayStripTouchStart}
                onDayStripTouchMove={onDayStripTouchMove}
                onDayStripTouchEnd={onDayStripTouchEnd}
                dayDragRef={dayDragRef}
                suppressDayClickRef={suppressDayClickRef}
                dayStrip={dayStrip}
                setSidebarSelection={setSidebarSelection}
                dragTodayTaskId={dragTodayTaskId}
                setDragTodayTaskId={setDragTodayTaskId}
                startTodayTaskPress={startTodayTaskPress}
                endTodayTaskPress={endTodayTaskPress}
                reorderTodayTasks={reorderTodayTasks}
                toggleTaskDone={toggleTaskDone}
                expandedTodayTaskId={expandedTodayTaskId}
                setExpandedTodayTaskId={setExpandedTodayTaskId}
                openTaskCtxMenu={openTaskCtxMenu}
                icons={icons}
                habDone={habDone}
                toggleHab={toggleHab}
                getHabitIcon={getHabitIcon}
                todaySubtaskTasks={todaySubtaskTasks}
                completeNextSubtaskForTask={completeNextSubtaskForTask}
                visibleCoursesForFolder={visibleCoursesForFolder}
                allCourses={COURSES}
                renderCourseCard={renderCourseCard}
                appIconBtnBase={appIconBtnBase}
                toggleSubtask={toggleSubtask}
                addSubtaskToTask={addSubtaskToTask}
                activeFolderId={activeFolderId}
                progress={progress}
                subProg={subProg}
                subtaskCtxMenu={subtaskCtxMenu}
                setSubtaskCtxMenu={setSubtaskCtxMenu}
                subtaskCtxCal={subtaskCtxCal}
                setSubtaskCtxCal={setSubtaskCtxCal}
                subtaskCtxCalMonth={subtaskCtxCalMonth}
                setSubtaskCtxCalMonth={setSubtaskCtxCalMonth}
                subtaskCtxConfirm={subtaskCtxConfirm}
                setSubtaskCtxConfirm={setSubtaskCtxConfirm}
                dragSubTaskKey={dragSubTaskKey}
                setDragSubTaskKey={setDragSubTaskKey}
                reorderSubtasksInTask={reorderSubtasksInTask}
              />
            </React.Suspense>
          )}

          {tab === "courses" && (
            <CoursesView
              cs={cs}
              accent={accent}
              isMobile={isMobile}
              settings={settings}
              tasksWithSubtasks={tasksWithSubtasks}
              expSubtaskTaskId={expSubtaskTaskId}
              setExpSubtaskTaskId={setExpSubtaskTaskId}
              newCourseInlineName={newCourseInlineName}
              setNewCourseInlineName={setNewCourseInlineName}
              addInlineCourse={addInlineCourse}
              visibleCoursesForFolder={visibleCoursesForFolder}
              renderCourseCard={renderCourseCard}
              openSubtaskId={openSubtaskId}
              setOpenSubtaskId={setOpenSubtaskId}
              setSidebarSelection={setSidebarSelection}
              toggleSubtask={toggleSubtask}
              toggleTaskDone={toggleTaskDone}
            />
          )}

          {tab === "tasks" && (
            <TaskBoard 
              tasks={tasks} setTasks={setTasks} folders={folders} setFolders={setFolders} t={t} bg={cs} accent={accent} isRTL={isRTL} 
              activeFolderId={activeFolderId} onActiveFolderChange={setActiveFolderId} 
              onSelectTask={(id, subId) => { setSidebarSelection({ type: "task", id }); setOpenSubtaskId(subId || null); }} 
              externalPreset={taskBoardPreset} onNotificationEvent={pushNotificationEntry} 
              defaultNotifyChannel={settings.notifyChannel || "notification"} defaultNotifySound={settings.notifySound || "tick"} 
              courses={courseDefs || []} renderCourseCard={renderCourseCard} settings={settings}
              taskCtxMenu={taskCtxMenu} setTaskCtxMenu={setTaskCtxMenu} taskCtxCal={taskCtxCal} setTaskCtxCal={setTaskCtxCal}
              taskCtxCalMonth={taskCtxCalMonth} setTaskCtxCalMonth={setTaskCtxCalMonth}
              taskCtxCalMode={taskCtxCalMode} setTaskCtxCalMode={setTaskCtxCalMode}
              taskCtxConfirm={taskCtxConfirm} setTaskCtxConfirm={setTaskCtxConfirm}
              taskCtxSubMenu={taskCtxSubMenu} setTaskCtxSubMenu={setTaskCtxSubMenu}
              pushUndo={pushUndo} setGentleTaskNotice={setGentleTaskNotice}
              trashItems={[
                ...((notes?.notes || (Array.isArray(notes) ? notes : [])).filter(n => n.trashedAt).map(n => ({ kind: "note", id: n.id, label: n.title || "Untitled", kindLabel: settings.lang === "ar" ? "ملاحظة" : "Note" }))),
                ...((notes?.folders || []).filter(f => f.trashedAt).map(f => ({ kind: "noteFolder", id: f.id, label: f.name, kindLabel: settings.lang === "ar" ? "فولدر ملاحظات" : "Notes folder" }))),
                ...((habitDefs || []).filter(h => h.trashedAt).map(h => ({ kind: "habit", id: h.id, label: h.nameEn || h.nameAr || h.name, kindLabel: settings.lang === "ar" ? "عادة" : "Habit" }))),
                ...((courseDefs || []).filter(c => c.trashedAt).map(c => ({ kind: "course", id: c.id, label: c.nameEn || c.nameAr || c.name, kindLabel: settings.lang === "ar" ? "كورس" : "Course" }))),
                ...((folders || []).filter(f => f.trashedAt).map(f => ({ kind: "folder", id: f.id, label: f.name, kindLabel: settings.lang === "ar" ? "مسار" : "Track" }))),
              ]}
              onRestoreTrashItem={(item) => {
                const untrash = (arr) => (arr || []).map(x => x.id === item.id ? { ...x, trashedAt: null } : x);
                if (item.kind === "note" || item.kind === "noteFolder") setNotes(p => ({ ...p, notes: item.kind === "note" ? untrash(p.notes) : p.notes, folders: item.kind === "noteFolder" ? untrash(p.folders) : p.folders }));
                else if (item.kind === "habit") setHabitDefs(untrash);
                else if (item.kind === "course") setCourseDefs(untrash);
                else if (item.kind === "folder") setFolders(untrash);
              }}
              onDeleteTrashItem={(item) => {
                const drop = (arr) => (arr || []).filter(x => x.id !== item.id);
                if (item.kind === "note" || item.kind === "noteFolder") setNotes(p => ({ ...p, notes: item.kind === "note" ? drop(p.notes) : p.notes, folders: item.kind === "noteFolder" ? drop(p.folders) : p.folders }));
                else if (item.kind === "habit") setHabitDefs(drop);
                else if (item.kind === "course") setCourseDefs(drop);
                else if (item.kind === "folder") setFolders(drop);
              }}
              onEmptyAllTrash={() => {
                setNotes(p => (p && !Array.isArray(p) ? { ...p, notes: (p.notes || []).filter(n => !n.trashedAt), folders: (p.folders || []).filter(f => !f.trashedAt) } : p));
                setHabitDefs(p => (p || []).filter(h => !h.trashedAt));
                setCourseDefs(p => (p || []).filter(c => !c.trashedAt));
                setFolders(p => (p || []).filter(f => !f.trashedAt));
              }}
              allTagEntries={allTagEntries || []} pomodoroCore={pomodoroCore}
            />
          )}

          {tab === "more" && (() => {
            const ar = settings.lang === "ar";
            const noteListAll = Array.isArray(notes) ? notes : (notes?.notes || []);
            const trackList = (folders || []).filter(f => f.id !== ROOT_MY_LIFE_ID && !f.trashedAt);
            const hubItems = [
              { id: "notes", label: t.notes, count: noteListAll.filter(n => !n.trashedAt).length, run: () => setTab("notes") },
              { id: "reading", label: ar ? "القراءة" : "Reading", count: "", run: () => setTab("reading") },
              { id: "folder", label: ar ? "المسارات" : "Tracks", count: trackList.length, run: () => { setActiveFolderId(ROOT_MY_LIFE_ID); setTab("folder"); } },
              { id: "courses", label: t.courses, count: (visibleCoursesForFolder || []).length, run: () => setTab("courses") },
              { id: "calendar", label: ar ? "التقويم" : "Calendar", count: todayOpenCount, run: () => applyTaskPreset("calendar") },
              { id: "week", label: ar ? "الأسبوع ده" : "This Week", count: next7OpenCount, run: () => applyTaskPreset("week") },
              { id: "matrix", label: ar ? "مصفوفة أيزنهاور" : "Eisenhower matrix", count: (allOpenTasks || []).length, run: () => setTab("matrix") },
              { id: "stats", label: t.stats, count: summaryCount, run: () => setTab("stats") },
              { id: "graph", label: t.graph, count: buildGraphNodes({ tasks: selectedFolderTasks, courses: visibleCoursesForFolder, habits: visibleHabitsForFolder, prefs: graphSettings, progress, todayHabits: todayH }).counts.total, run: () => setTab("graph") },
              { id: "settings", label: t.settings, count: "", run: () => setTab("settings") },
            ];
            return (
              <div className="stride-more" style={{ width: "100%", padding: "4px 2px" }}>
                <div style={{ fontSize: 17, fontWeight: 800, color: cs.text, margin: "2px 2px 10px" }}>{ar ? "المزيد" : "More"}</div>
                <div className="stride-more-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10 }}>
                  {hubItems.map((item) => (
                    <button key={item.id} type="button" onClick={() => { setSidebarSelection({ type: null, id: null }); item.run(); }}
                      style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 56, padding: "10px 12px", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, cursor: "pointer", color: cs.text, fontSize: 14, fontWeight: 600, textAlign: "start", fontFamily: "inherit" }}>
                      <span style={{ color: accent, display: "flex" }}><TabIcon id={item.id} size={19} icons={icons} /></span>
                      <span style={{ flex: 1, minWidth: 0 }}>{item.label}</span>
                      <span style={{ color: cs.muted, fontSize: 12, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{item.count}</span>
                      <span aria-hidden="true" style={{ color: cs.muted }}>{ar ? "‹" : "›"}</span>
                    </button>
                  ))}
                </div>
                {trackList.length > 0 && (
                  <div className="stride-more-tracks" style={{ marginTop: 14 }}>
                    <div style={{ fontSize: 13, fontWeight: 800, color: cs.text, margin: "0 2px 8px" }}>{ar ? "المسارات" : "Tracks"}</div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                      {trackList.map(f => (
                        <button key={f.id} type="button" onClick={() => { setSidebarSelection({ type: null, id: null }); setActiveFolderId(f.id); setTab("folder"); }}
                          style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 52, padding: "10px 12px", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, cursor: "pointer", color: cs.text, fontSize: 14, fontWeight: 600, textAlign: "start", fontFamily: "inherit" }}>
                          <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: "50%", background: f.color || accent, flexShrink: 0 }} />
                          <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
                          <span style={{ color: cs.muted, fontSize: 12, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>{(tasks || []).filter(x => x.folderId === f.id && !x.done && x.status !== "done").length}</span>
                          <span aria-hidden="true" style={{ color: cs.muted }}>{ar ? "‹" : "›"}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {(() => {
                  const ar2 = ar;
                  const openToday = (allOpenTasks || []).filter(x => x.dueDate === todayDateKey);
                  const noteList = Array.isArray(notes) ? notes : (notes?.notes || []);
                  const panels = [
                    { id: "today", title: ar2 ? "مهام اليوم" : "Today's tasks", count: openToday.length, empty: ar2 ? "لا مهام اليوم" : "No tasks today", rows: openToday.slice(0, 8).map(x => ({ key: x.id, label: x.title, run: () => { setSidebarSelection({ type: "task", id: x.id }); setTab("tasks"); } })) },
                    { id: "habits", title: ar2 ? "عادات اليوم" : "Today's habits", count: (visibleHabitsForFolder || []).length, empty: ar2 ? "لا عادات بعد" : "No habits yet", rows: (visibleHabitsForFolder || []).slice(0, 8).map(h => ({ key: h.id, label: h.name, done: !!(todayH && todayH[h.id]), run: () => setTab("habits") })) },
                    { id: "courses", title: t.courses, count: (visibleCoursesForFolder || []).length, empty: ar2 ? "لا كورسات بعد" : "No courses yet", rows: (visibleCoursesForFolder || []).slice(0, 8).map(c => ({ key: c.id, label: c.name, meta: `${(c.sessions || []).length}`, run: () => setTab("courses") })) },
                    { id: "notes", title: t.notes, count: noteList.length, empty: ar2 ? "لا ملاحظات بعد" : "No notes yet", rows: noteList.slice(0, 8).map(n => ({ key: n.id, label: n.title || (ar2 ? "بدون عنوان" : "Untitled"), run: () => setTab("notes") })) },
                  ];
                  const upcoming = (allOpenTasks || []).filter(x => x.dueDate && x.dueDate > todayDateKey).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
                  const panels2 = [
                    { id: "upcoming", title: ar2 ? "القادمة" : "Upcoming", count: upcoming.length, empty: ar2 ? "لا مهام قادمة" : "No upcoming tasks", rows: upcoming.slice(0, 8).map(x => ({ key: x.id, label: x.title, meta: x.dueDate, run: () => { setSidebarSelection({ type: "task", id: x.id }); setTab("tasks"); } })) },
                    { id: "done", title: ar2 ? "أُنجزت اليوم" : "Completed today", count: (todayCompletedTasks || []).length, empty: ar2 ? "لا شيء بعد" : "Nothing yet", rows: (todayCompletedTasks || []).slice(0, 8).map(x => ({ key: x.id, label: x.title, done: true, run: () => setTab("tasks") })) },
                  ];
                  const tiles = [
                    { label: ar2 ? "مهام مفتوحة" : "Open tasks", value: (allOpenTasks || []).length },
                    { label: ar2 ? "عادات اليوم" : "Habits today", value: `${habDone} / ${(visibleTodayHabits || []).length}` },
                    { label: ar2 ? "جلسات كورسات" : "Course sessions", value: `${donS} / ${totS}` },
                    { label: ar2 ? "ملاحظات" : "Notes", value: noteCount },
                    { label: ar2 ? "كل المهام" : "All tasks", value: summaryCount },
                    { label: ar2 ? "كورسات" : "Courses", value: (visibleCoursesForFolder || []).length },
                  ];
                  const renderPanel = (panel) => (
                    <div key={panel.id} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: "10px 12px" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 800, color: cs.text }}>{panel.title}</span>
                        <span style={{ fontSize: 12, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>{panel.count}</span>
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {panel.rows.length === 0 && <div style={{ display: "flex", alignItems: "center", minHeight: 38, fontSize: 13, color: cs.muted }}>{panel.empty}</div>}
                        {panel.rows.map(row => (
                          <button key={row.key} type="button" onClick={row.run} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 38, padding: "7px 10px", background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, cursor: "pointer", color: cs.text, fontSize: 13, fontWeight: 600, textAlign: "start", fontFamily: "inherit" }}>
                            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: row.done ? "line-through" : "none" }}>{row.label}</span>
                            {row.meta && <span style={{ color: cs.muted, fontSize: 12, fontVariantNumeric: "tabular-nums" }}>{row.meta}</span>}
                            {row.done && <span style={{ color: "#16a34a", fontSize: 12, fontWeight: 800 }}>✓</span>}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                  return (
                    <>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 10, marginTop: 10, alignItems: "start" }}>
                      {panels.map(panel => (
                        <div key={panel.id} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: "10px 12px" }}>
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                            <span style={{ fontSize: 13, fontWeight: 800, color: cs.text }}>{panel.title}</span>
                            <span style={{ fontSize: 12, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>{panel.count}</span>
                          </div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            {panel.rows.length === 0 && <div style={{ display: "flex", alignItems: "center", minHeight: 38, fontSize: 13, color: cs.muted }}>{panel.empty}</div>}
                            {panel.rows.map(row => (
                              <button key={row.key} type="button" onClick={row.run} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 38, padding: "7px 10px", background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, cursor: "pointer", color: cs.text, fontSize: 13, fontWeight: 600, textAlign: "start", fontFamily: "inherit" }}>
                                <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textDecoration: row.done ? "line-through" : "none" }}>{row.label}</span>
                                {row.meta && <span style={{ color: cs.muted, fontSize: 12, fontVariantNumeric: "tabular-nums" }}>{row.meta}</span>}
                                {row.done && <span style={{ color: "#16a34a", fontSize: 12, fontWeight: 800 }}>✓</span>}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 10, marginTop: 10, alignItems: "start" }}>
                      {panels2.map(renderPanel)}
                      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: "10px 12px" }}>
                        <div style={{ fontSize: 13, fontWeight: 800, color: cs.text, marginBottom: 8 }}>{ar2 ? "ملخص" : "Summary"}</div>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>
                          {tiles.map(item => (
                            <div key={item.label} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "8px 10px" }}>
                              <div style={{ fontSize: 10, color: cs.muted, textTransform: "uppercase", letterSpacing: 0.5 }}>{item.label}</div>
                              <div style={{ fontSize: 17, fontWeight: 900, color: accent, fontVariantNumeric: "tabular-nums" }}>{item.value}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    </>
                  );
                })()}
              </div>
            );
          })()}

          {tab === "habits" && (
            <HabitsView
              cs={cs}
              accent={accent}
              isMobile={isMobile}
              settings={settings}
              t={t}
              icons={icons}
              newHabitInlineName={newHabitInlineName}
              setNewHabitInlineName={setNewHabitInlineName}
              addInlineHabit={addInlineHabit}
              visibleHabitsForFolder={visibleHabitsForFolder}
              archivedHabitsForFolder={archivedHabitsForFolder}
              setHabitArchived={setHabitArchived}
              todayH={todayH}
              getHabitIcon={getHabitIcon}
              streakFn={streakFn}
              getHabitWeekDone={getHabitWeekDone}
              habHist={habHist}
              setHabitMenuId={setHabitMenuId}
              setSidebarSelection={setSidebarSelection}
              habitMenuId={habitMenuId}
              openHabitEditor={openHabitEditor}
              deleteHabit={deleteHabit}
              toggleHab={toggleHab}
              appIconBtnBase={appIconBtnBase}
              onHabitsTouchStart={onHabitsTouchStart}
              onHabitsTouchEnd={onHabitsTouchEnd}
            />
          )}

          {tab === "folder" && (
            <FolderView
              cs={cs} accent={accent} isMobile={isMobile} settings={settings} t={t} icons={icons} PAGE_TYPES={PAGE_TYPES} activeFolderId={activeFolderId} setActiveFolderId={setActiveFolderId} ROOT_MY_LIFE_ID={ROOT_MY_LIFE_ID} selectedFolder={selectedFolder} folderChildrenMap={folderChildrenMap} courseDefs={COURSES} habitDefs={HABITS} folderViewPages={folderViewPages} currentFolderPage={currentFolderPage} activeFolderPageId={activeFolderPageId}              setActiveFolderPageId={setActiveFolderPageId}
              tasks={tasks}
              statusOf={statusOf}
              toggleTaskDone={toggleTaskDone}
              openTaskCtxMenu={openTaskCtxMenu}
              appIconBtnBase={appIconBtnBase}
              isRTL={isRTL}
              progress={progress} subProg={subProg}
              setSidebarAddingFolder={setSidebarAddingFolder} setSidebarNewFolderName={setSidebarNewFolderName} beginFolderRename={beginFolderRename} editingPageId={editingPageId} setEditingPageId={setEditingPageId} editingPageName={editingPageName} setEditingPageName={setEditingPageName} commitRenameFolderPage={commitRenameFolderPage} cancelRenameFolderPage={cancelRenameFolderPage} addFolderCustomPage={addFolderCustomPage} deleteFolderCustomPage={deleteFolderCustomPage} sidebarAddingPage={sidebarAddingPage} setSidebarAddingPage={setSidebarAddingPage} newFolderPageName={newFolderPageName} setNewFolderPageName={setNewFolderPageName} folderPageNotebooks={folderPageNotebooks} tasksWithSubtasks={tasksWithSubtasks} expSubtaskTaskId={expSubtaskTaskId} setExpSubtaskTaskId={setExpSubtaskTaskId} newCourseInlineName={newCourseInlineName} setNewCourseInlineName={setNewCourseInlineName} addInlineCourse={addInlineCourse} renderCourseCard={renderCourseCard} folderPageItemInput={folderPageItemInput} setFolderPageItemInput={setFolderPageItemInput} addFolderPageItem={addFolderPageItem} folderPageList={folderPageList} openSubtaskId={openSubtaskId} setOpenSubtaskId={setOpenSubtaskId} deleteFolderPageItem={deleteFolderPageItem} setIconTarget={setIconTarget} setSidebarSelection={setSidebarSelection} sidebarTaskTitle={sidebarTaskTitle} setSidebarTaskTitle={setSidebarTaskTitle} addSidebarTask={addSidebarTask}              newHabitInlineName={newHabitInlineName} setNewHabitInlineName={setNewHabitInlineName} addInlineHabit={addInlineHabit} todayH={todayH} getHabitIcon={getHabitIcon} toggleHab={toggleHab} TODAY={TODAY} toggleSubtask={toggleSubtask} addSubtaskToTask={addSubtaskToTask}
              removeSubtaskFromTask={removeSubtaskFromTask} patchSubtaskInTask={patchSubtaskInTask} updateTask={updateTask}
              setFolderPages={setFolderPages} setFolderPageItems={setFolderPageItems} folders={folders}
              setFolderPageNotebooks={setFolderPageNotebooks}
              editingFolderId={editingFolderId} editingFolderName={editingFolderName} setEditingFolderName={setEditingFolderName}
              commitFolderRename={commitFolderRename} cancelFolderRename={cancelFolderRename}
              editingFolderColor={editingFolderColor} setEditingFolderColor={setEditingFolderColor}
              editingFolderIcon={editingFolderIcon} setEditingFolderIcon={setEditingFolderIcon}
              ACCENTS={ACCENTS}
            />
          )}

          {tab === "graph" && (
            <>
              <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: "8px 10px", marginBottom: 8 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 6 }}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: cs.text }}>{t.graph}</div>
                  {(() => { const gc = buildGraphNodes({ tasks: selectedFolderTasks, courses: visibleCoursesForFolder, habits: visibleHabitsForFolder, prefs: graphSettings, progress, todayHabits: todayH }).counts; const ar = settings.lang === "ar"; return <div style={{ fontSize: 11, color: cs.muted, fontVariantNumeric: "tabular-nums" }}>{gc.total} {ar ? "عقدة" : "nodes"} · {gc.task} {ar ? "مهمة" : "tasks"} · {gc.course} {ar ? "كورس" : "courses"} · {gc.session} {ar ? "جلسة" : "sessions"} · {gc.habit} {ar ? "عادة" : "habits"}{gc.subtask ? ` · ${gc.subtask} ${ar ? "فرعية" : "subtasks"}` : ""}</div>; })()}
                </div>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  {[
                    { key: "showHabits", label: settings.lang === "ar" ? "عرض العادات" : "Show habits" },
                    { key: "showCourses", label: settings.lang === "ar" ? "عرض الكورسات" : "Show courses" },
                    { key: "showTaskStages", label: settings.lang === "ar" ? "مراحل المهام" : "Task stages" },
                    { key: "showCompletionPanel", label: settings.lang === "ar" ? "ملخص الإنجاز" : "Completion panel" },
                  ].map(opt => (
                    <button key={opt.key} onClick={() => setGraphSettings(p => ({ ...p, [opt.key]: !({ ...GRAPH_SETTINGS_DEFAULT, ...(p || {}) }[opt.key]) }))} style={{ padding: "5px 9px", borderRadius: 8, border: `1px solid ${graphPrefs[opt.key] ? accent : cs.border}`, background: graphPrefs[opt.key] ? accent + "22" : "transparent", color: graphPrefs[opt.key] ? accent : cs.muted, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{opt.label}</button>
                  ))}
                </div>
              </div>
              {buildGraphNodes({ tasks: selectedFolderTasks, courses: visibleCoursesForFolder, habits: visibleHabitsForFolder, prefs: graphSettings, progress, todayHabits: todayH }).counts.total === 0 ? (
                <div data-testid="graph-empty" style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 56, padding: "10px 12px", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, marginBottom: 8 }}>
                  <span style={{ color: accent, display: "flex" }}><TabIcon id="graph" size={18} icons={icons} /></span>
                  <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: cs.text }}>{settings.lang === "ar" ? "لا توجد عقد بعد" : "No nodes yet"}</span>
                  <button type="button" onClick={() => setTab("habits")} style={{ padding: "6px 10px", borderRadius: 8, border: "none", background: accent, color: "#fff", fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{settings.lang === "ar" ? "أضف عادة" : "Add habit"}</button>
                  <button type="button" onClick={() => setTab("courses")} style={{ padding: "6px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, fontWeight: 700, fontSize: 12, cursor: "pointer" }}>{settings.lang === "ar" ? "أضف كورس" : "Add course"}</button>
                </div>
              ) : (
              <GraphView
                progress={progress} icons={icons} bg={cs} accent={accent} iconMode={iconMode} courses={visibleCoursesForFolder} habits={visibleHabitsForFolder} todayHabits={todayH} tasks={selectedFolderTasks} graphSettings={graphSettings} t={t} isRTL={isRTL} coursesLabel={settings.lang === "ar" ? (coreFolderPages?.courses?.nameAr || "الكورسات") : (coreFolderPages?.courses?.nameEn || "Courses")} habitsLabel={settings.lang === "ar" ? (coreFolderPages?.habits?.nameAr || "العادات") : (coreFolderPages?.habits?.nameEn || "Habits")}
              />
              )}
              <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
                {(() => { const gc = buildGraphNodes({ tasks: selectedFolderTasks, courses: visibleCoursesForFolder, habits: visibleHabitsForFolder, prefs: graphSettings, progress, todayHabits: todayH }).counts; const ar = settings.lang === "ar"; return [{ l: `${ar ? "مهمة" : "Task"} ${gc.task}`, c: "#22c55e" }, { l: `${ar ? "كورس" : "Course"} ${gc.course}`, c: "#3b82f6" }, { l: `${ar ? "جلسة" : "Session"} ${gc.session}`, c: "#f59e0b" }, { l: `${ar ? "عادة" : "Habit"} ${gc.habit}`, c: "#a855f7" }, { l: `${ar ? "منجز" : "Done"} ${gc.done}/${gc.total}`, c: "#16a34a" }]; })().map(x => (
                  <div key={x.l} style={{ display: "flex", alignItems: "center", gap: 6, background: cs.card, borderRadius: 8, padding: "5px 9px", border: `1px solid ${cs.border}` }}>
                    <div style={{ width: 9, height: 9, borderRadius: "50%", background: x.c, flexShrink: 0, boxShadow: `0 0 4px ${x.c}` }} />
                    <span style={{ fontSize: 11, color: cs.muted }}>{x.l}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "notes" && <ProfessionalNotes notes={notes} setNotes={setNotes} t={t} bg={cs} accent={accent} settings={settings} setSettings={setSettings} tasks={tasks} />}

          {tab === "reading" && <ReadingView cs={cs} accent={accent} settings={settings} setSettings={setSettings} icons={icons} />}

          {tab === "pomodoro" && <Pomodoro ctx={pomodoroCore} t={t} accent={accent} bg={cs} soundProfile={settings.pomodoroSound || "focus"} channel={settings.notifyChannel || "notification"} isRTL={isRTL} isMobile={isMobile} tasks={tasks} habitDefs={habitDefs} habits={habits} habHist={habHist} icons={icons} settings={settings} getHabitIcon={getHabitIcon} pomodoroCore={pomodoroCore} />}

          {tab === "calendar" && (
            <CalendarView
              cs={cs} accent={accent} isMobile={isMobile} settings={settings} t={t}
              tasks={tasks} habits={habits} setTab={setTab} setSidebarSelection={setSidebarSelection} icons={icons}
              COURSES={COURSES} habitDefs={habitDefs} progress={progress} pomodoroCore={pomodoroCore}
            />
          )}

          {tab === "matrix" && <MatrixView cs={cs} accent={accent} isMobile={isMobile} settings={settings} tasks={tasks} setSidebarSelection={setSidebarSelection} />}

          {tab === "stats" && (
            <StatsView
              cs={cs} accent={accent} isMobile={isMobile} settings={settings} t={t} icons={icons} 
              COURSES={COURSES} progress={progress} getCourseIcon={getCourseIcon} 
              last7={last7} donS={donS} totS={totS} recDays={recDays} noteCount={noteCount} 
              cloudSync={cloudSync} isDemoMode={isDemoMode} handleExportBackup={handleExportBackup} handleImportBackup={handleImportBackup}
              tasks={tasks} habits={habits} records={records} todayPomo={todayPomo} todayFocusSecs={todayFocusSecs}
              totalPomo={totalPomo} totalFocusSecs={totalFocusSecs} habitDefs={habitDefs} habHist={habHist} pomodoroCore={pomodoroCore}
              tab={statsSubTab} setTab={setStatsSubTab}
            />
          )}

          {tab === "settings" && (
            <div style={{ maxWidth: "none", margin: 0, width: "100%", padding: 0 }}>
              <SettingsPanel notes={notes} tasks={tasks} setTasks={setTasks} onExportBackup={handleExportBackup} onParseBackup={parseBackupFile} onApplyBackup={applyBackup} onBuildBackupText={buildBackupText} isMobile={isMobile} settings={settings} setSettings={setSettings} icons={icons} setIcons={setIcons} iconLibrary={iconLibrary} setIconLibrary={setIconLibrary} courses={COURSES} habits={HABITS} folders={folders} onAddFolder={addFolder} onRenameFolder={renameFolder} onDeleteFolder={deleteFolder} graphSettings={graphSettings} setGraphSettings={setGraphSettings} GRAPH_SETTINGS_DEFAULT={GRAPH_SETTINGS_DEFAULT} t={t} bg={cs} accent={accent} user={user} configured={configured} authError={authError} onSignIn={signIn} onSignInGithub={signInGithub} onEmailAuth={emailAuth} onResetPassword={resetPassword} onLogout={logout} cloudSync={cloudSync} isDemoMode={isDemoMode} navCatalog={NAV_CATALOG} bottomNavOrder={bottomNavOrder} bottomNavVisible={bottomNavVisible} sideNavOrder={sideNavOrder} sideNavVisible={sideNavVisible} sideNavPosition={sideNavPosition} railCatalog={RAIL_CATALOG} railOrder={railOrder} railVisible={railVisible} notificationLog={notificationLog} onClearNotificationLog={() => setNotificationLog([])} onOpenNotificationCenter={() => { setNotificationCenterOpen(true); markNotificationsRead(); }} preferredTab={settingsPreferredTab} iconTarget={iconTarget} setIconTarget={setIconTarget} sideNavPosition={sideNavPosition} onExitSettings={() => { setSidebarSelection({ type: null, id: null }); setTab("today"); }} />
            </div>
          )}

          {tab === "folder" && (
            <div style={{ display: "flex", justifyContent: isMobile ? "center" : "flex-end", padding: isMobile ? "14px 0 4px" : "16px 6px 4px" }}>
              <FloatingActionButton
                cs={cs} accent={accent} isRTL={isRTL} settings={settings}
                sidebarTaskTitle={sidebarTaskTitle} setSidebarTaskTitle={setSidebarTaskTitle}
                addSidebarTask={addSidebarTask} activeFolderPageId={currentFolderPage?.id || activeFolderPageId}
                activePageType={(currentFolderPage?.pageType === "courses" || currentFolderPage?.id === "courses_v21" || currentFolderPage?.name?.toLowerCase()?.includes("course") || currentFolderPage?.name?.includes("كورس") || currentFolderPage?.name?.includes("كورسات")) ? "courses" : (currentFolderPage?.pageType || tab)}
                newCourseInlineName={newCourseInlineName} setNewCourseInlineName={setNewCourseInlineName}
                addInlineCourse={(pageId) => addInlineCourse(pageId, tab === "tasks" ? null : undefined)}
                isMobile={isMobile}
                placement="fixed"
              />
            </div>
          )}
        </div>

        {!isMobile && sideNavPosition === "left" && showMainSidebar && (
          <ResizableRightSidebar width={rightSidebarW} onWidthChange={P.setRightSidebarW} defaultWidth={PANEL_WIDTHS.quick.default} minWidth={PANEL_WIDTHS.quick.min} maxWidth={PANEL_WIDTHS.quick.max} isMobile={isMobile} sideNavPosition={sideNavPosition} isRTL={isRTL} cs={cs} accent={accent}>
            <aside id="right-panel-root" style={{ background: "var(--bg-secondary)", borderInlineStart: `1px solid ${cs.border}`, borderRadius: 0, padding: "8px", height: "100%", overflowY: "hidden", paddingTop: 8 }}>
              {renderQuickOrSelectionPanel()}
            </aside>
          </ResizableRightSidebar>
        )}

        {((!isMobile && sideNavPosition === "right" && showMainSidebar) || (isMobile && mobileDrawerOpen && sideNavPosition === "right")) && (
          <Sidebar
            isMobile={isMobile}
            mobileDrawerOpen={mobileDrawerOpen}
            setMobileDrawerOpen={setMobileDrawerOpen}
            cs={cs}
            accent={accent}
            settings={settings}
            allOpenTasks={allOpenTasks}
            todayOpenCount={todayOpenCount}
            next7OpenCount={next7OpenCount}
            inboxOpenCount={inboxOpenCount}
            summaryCount={summaryCount}
            tab={tab}
            activeFolderId={activeFolderId}
            setActiveFolderId={setActiveFolderId}
            taskBoardPreset={taskBoardPreset}
            applyTaskPreset={applyTaskPreset}
            ROOT_MY_LIFE_ID={ROOT_MY_LIFE_ID}
            sidebarAddingFolder={sidebarAddingFolder}
            setSidebarAddingFolder={setSidebarAddingFolder}
            sidebarNewFolderName={sidebarNewFolderName}
            setSidebarNewFolderName={setSidebarNewFolderName}
            addFolder={addFolder}
            folderChildrenMap={folderChildrenMap}
            sidebarFolderCollapsed={sidebarFolderCollapsed}
            setSidebarFolderCollapsed={setSidebarFolderCollapsed}
            editingFolderId={editingFolderId}
            editingFolderName={editingFolderName}
            setEditingFolderName={setEditingFolderName}
            commitFolderRename={commitFolderRename}
            cancelFolderRename={cancelFolderRename}
            setTab={setTab}
            openByFolder={openByFolder}
            tasks={tasks}
            collectFolderScopeIds={collectFolderScopeIds}
            beginFolderRename={beginFolderRename}
            deleteFolder={deleteFolder}
            appIconBtnBase={appIconBtnBase}
            leftSidebarW={leftSidebarW}
            tickTagColors={['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b']}
            t={t}
            folders={folders}
            statusOf={statusOf}
            folderSidebarOpen={false}
            setFolderSidebarOpen={() => {}}
            newRootFolderName={""}
            setNewRootFolderName={() => {}}
            selectedFolder={null}
            selectedFolderChildren={[]}
            renderFolderTree={() => null}
            editingFolderColor={editingFolderColor}
            setEditingFolderColor={setEditingFolderColor}
            ACCENTS={ACCENTS}
            customFilters={customFilters}
            setCustomFilters={setCustomFilters}
            addingFilter={addingFilter}
            setAddingFilter={setAddingFilter}
            newFilterName={newFilterName}
            setNewFilterName={setNewFilterName}
            newFilterPreset={newFilterPreset}
            setNewFilterPreset={setNewFilterPreset}
            editingFilterId={editingFilterId}
            setEditingFilterId={setEditingFilterId}
            editingFilterName={editingFilterName}
            setEditingFilterName={setEditingFilterName}
            customTags={customTags}
            setCustomTags={setCustomTags}
            addingTag={addingTag}
            setAddingTag={setAddingTag}
            newTagName={newTagName}
            setNewTagName={setNewTagName}
            editingTagId={editingTagId}
            setEditingTagId={setEditingTagId}
            editingTagName={editingTagName}
            setEditingTagName={setEditingTagName}
            topTaskTags={topTaskTags}
          />
        )}
      </div>

      {!isSettings && !isTaskOrFolder && (() => {
        const ar = settings?.lang === "ar";
        const actions = {
          today: { label: ar ? "مهمة جديدة" : "New task", run: () => setTab("tasks") },
          habits: { label: ar ? "عادة جديدة" : "New habit", run: () => { window.scrollTo({ top: 0, behavior: "smooth" }); document.querySelector('input[placeholder*="habit" i], input[placeholder*="عادة"]')?.focus(); } },
          notes: { label: ar ? "ملاحظة جديدة" : "New note", run: () => [...document.querySelectorAll("button")].find(b => /new note|ملاحظة جديدة|إضافة ملاحظة/i.test(b.innerText + " " + (b.getAttribute("aria-label") || "")))?.click() },
          reading: { label: ar ? "إضافة رابط" : "Add link", run: () => { window.scrollTo({ top: 0, behavior: "smooth" }); document.querySelector('input[placeholder*="link" i], input[placeholder*="رابط"], input[type="url"]')?.focus(); } },
          courses: { label: ar ? "كورس جديد" : "New course", run: () => document.querySelector('input[placeholder*="course" i], input[placeholder*="كورس"]')?.focus() },
        };
        const action = actions[tab];
        if (!action) return null;
        return (
          <button type="button" data-testid="view-fab" data-tab={tab} aria-label={action.label} title={action.label} onClick={action.run}
            style={{ position: "fixed", insetInlineEnd: 22, bottom: 76, zIndex: 61, width: 56, height: 56, borderRadius: "50%", border: "none", background: accent, color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 14px 34px rgba(0,0,0,0.38)" }}>
            <LucideIcon name="plus" size={26} color="#fff" />
          </button>
        );
      })()}

      <HabitEditorModal
        activeHabitEditor={activeHabitEditor} closeHabitEditor={closeHabitEditor} cs={cs} isMobile={isMobile} settings={settings} habitEditorDraft={habitEditorDraft} setHabitEditorDraft={setHabitEditorDraft} saveHabitEditor={saveHabitEditor} streakFn={streakFn} activeHabitWeekDone={activeHabitWeekDone} accent={accent} iconLibrary={iconLibrary} deleteHabit={deleteHabit}
      />

      {iconTarget && (
        <IconPicker
          current={typeof iconTarget === "string" ? iconTarget : ""}
          onSelect={(newIcon) => {
            if (iconTarget?.type === "course") {
              setCourseDefs(p => (p || []).map(c => c.id === iconTarget.id ? { ...c, iconKey: newIcon } : c));
            } else if (iconTarget?.type === "task") {
              setTasks(p => (p || []).map(t => t.id === iconTarget.id ? { ...t, iconKey: newIcon } : t));
            } else if (iconTarget?.type === "page_item") {
              setFolderPageItems(p => {
                const next = { ...(p || {}) };
                Object.keys(next).forEach(k => {
                  next[k] = next[k].map(it => it.id === iconTarget.id ? { ...it, iconKey: newIcon } : it);
                });
                return next;
              });
            } else if (typeof iconTarget === "string") {
              setIcons(p => ({ ...p, [iconTarget]: newIcon }));
            }
            setIconTarget(null);
          }}
          onClose={() => setIconTarget(null)} t={t} iconLibrary={iconLibrary} bg={cs}
        />
      )}
    </div>
  );
});

