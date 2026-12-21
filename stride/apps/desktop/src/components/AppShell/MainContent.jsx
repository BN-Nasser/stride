import React from "react";
import { ResizableRightSidebar } from "./ResizableRightSidebar";
import { Sidebar } from "../../layout/Sidebar/Sidebar";
import { CoursesView } from "../../views/CoursesView";
import { HabitsView } from "../../views/HabitsView";
import { FolderView } from "../../views/FolderView";
import { GraphView } from "../GraphView";
import ProfessionalNotes from "../ProfessionalNotes";
import { Pomodoro } from "../../features/pomodoro";
import { StatsView } from "../../views/StatsView";
import { SettingsPanel } from "../../views/SettingsView/SettingsPanel";
import { TaskBoard } from "../TaskBoard";
import { FloatingActionButton } from "../FloatingActionButton";
import { HabitEditorModal } from "../HabitEditorModal";
import { IconPicker } from "../IconPicker";
import { MobileDetailsOverlay } from "./MobileDetailsOverlay";
import { TabIcon, EditIcon, TrashIcon } from "../icons/Icons";
import { CalendarView } from "../../views/CalendarView";
import { MatrixView } from "../../views/MatrixView";

const LazyTodayView = React.lazy(() =>
  import("../../views/TodayView").then((module) => ({ default: module.TodayView }))
);

export const MainContent = React.memo((P) => {
  const {
    isMobile, sideNavPosition, tab, leftSidebarW, rightSidebarW, isResizing, mobileDrawerOpen, setMobileDrawerOpen, sidebarSelection,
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
    renameFolder, user, configured, authError, signIn, emailAuth, resetPassword, logout, NAV_CATALOG,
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
    : "72px";
  const isTaskOrFolder = tab === "tasks" || tab === "folder";
  
  const leftCol = hasLeftSidebar ? `${leftSidebarW}px 10px ` : '';
  const rightCol = hasRightSidebar ? ` 10px ${rightSidebarW}px` : '';

  return (
    <div style={{ 
      display: "flex", flexDirection: "column", flex: 1, minHeight: 0, 
      maxWidth: (tab === "notes" || isSettings) ? "none" : "100%", 
      margin: (tab === "notes" || isSettings) ? 0 : "0 auto", 
      padding: isMobile ? "6px" : 0, 
      [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 62 : undefined, 
      position: "relative", zIndex: 1, width: "100%" 
    }} className="tc">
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

        {!isMobile && sideNavPosition === "right" && showMainSidebar && (
          <ResizableRightSidebar defaultWidth={320} minWidth={180} isMobile={isMobile} sideNavPosition={sideNavPosition} isRTL={isRTL} cs={cs} accent={accent}>
            <aside id="right-panel-root" style={{ background: "var(--bg-secondary)", borderInlineEnd: `1px solid ${cs.border}`, borderRadius: 0, padding: "8px", height: "100%", overflowY: "hidden", paddingTop: 8 }}>
              {renderQuickOrSelectionPanel()}
            </aside>
          </ResizableRightSidebar>
        )}

        {hasLeftSidebar && (
          <div onMouseDown={onResizeLeftStart} className="resize-handle" style={{ width: 0, flexShrink: 0, cursor: "col-resize", userSelect: "none", position: "relative", height: "100%", zIndex: 5 }}>
            <div style={{ position: "absolute", top: 0, bottom: 0, insetInlineStart: -8, width: 8, cursor: "col-resize" }} />
            <div className="resize-bar" style={{ position: "absolute", top: "50%", marginTop: -25, insetInlineStart: -1.5, width: 3, height: 50, borderRadius: 3, background: cs.border, opacity: 0.4, transition: "opacity 0.2s, width 0.2s", pointerEvents: "none" }} />
          </div>
        )}

        <div style={{ padding: hasLeftSidebar ? 0 : "0 4px", marginTop: 0, flex: "1 1 0%", height: "100%", overflowY: "visible", overflowX: "hidden", minWidth: 0, paddingBottom: bottomNavReserve, display: "flex", flexDirection: "column" }}>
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
              allTagEntries={allTagEntries || []} pomodoroCore={pomodoroCore}
            />
          )}

          {tab === "more" && (() => {
            const activeNavIds = bottomNavVisible; // Bottom bar is the global primary navigation on all platforms
            const hubItems = (NAV_CATALOG || []).filter(item => item.id !== "more" && !activeNavIds.includes(item.id));
            const getHubDesc = (id) => {
              const isAr = settings.lang === "ar";
              const map = {
                notes: isAr ? "ملاحظات وأفكار" : "Notes and ideas",
                courses: isAr ? "جلسات وخطة التعلم" : "Sessions and learning flow",
                graph: isAr ? "نظرة بصرية شاملة" : "Visual progress map",
                stats: isAr ? "تحليلات الأداء" : "Performance analytics",
                today: isAr ? "نظرة سريعة لليوم" : "Quick daily overview",
                tasks: isAr ? "إدارة المهام" : "Task management",
                habits: isAr ? "تتبع العادات" : "Habit tracking",
                settings: isAr ? "إعدادات التطبيق" : "App preferences",
              };
              return map[id] || "";
            };
            return (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
                {hubItems.map(item => (
                  <button key={item.id} onClick={() => { setTab(item.id); setSidebarSelection({ type: null, id: null }); }} style={{ textAlign: "left", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "14px 12px", cursor: "pointer", color: cs.text, display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ color: accent, display: "flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, borderRadius: 10, background: accent + "18", border: `1px solid ${accent}44` }}>
                      {(settings.iconStyle || "modern") === "modern" ? <TabIcon id={item.id} size={20} icons={icons} /> : (icons[item.ik] || "link")}
                    </div>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700 }}>{item.label}</div>
                    <div style={{ fontSize: 11, color: cs.muted }}>{getHubDesc(item.id)}</div>
                  </button>
                ))}
                {hubItems.length === 0 && (
                  <div style={{ gridColumn: "1/-1", textAlign: "center", padding: 40, color: cs.muted }}>
                    {settings.lang === "ar" ? "كل الأيقونات معروضة في الشريط الحالي" : "All items are pinned to the navigation bar"}
                  </div>
                )}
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
              <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "10px 12px", marginBottom: 10 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted }}>{settings.lang === "ar" ? "تحكم كامل في عرض الجراف" : "Professional graph controls"}</div>
                  <div style={{ fontSize: 11, color: cs.muted }}>{settings.lang === "ar" ? "بدون تداخل خطوط" : "No line overlaps"}</div>
                </div>
                <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                  {[
                    { key: "showHabits", label: settings.lang === "ar" ? "عرض العادات" : "Show habits" },
                    { key: "showCourses", label: settings.lang === "ar" ? "عرض الكورسات" : "Show courses" },
                    { key: "showTaskStages", label: settings.lang === "ar" ? "مراحل المهام" : "Task stages" },
                    { key: "showCompletionPanel", label: settings.lang === "ar" ? "ملخص الإنجاز" : "Completion panel" },
                  ].map(opt => (
                    <button key={opt.key} onClick={() => setGraphSettings(p => ({ ...p, [opt.key]: !({ ...GRAPH_SETTINGS_DEFAULT, ...(p || {}) }[opt.key]) }))} style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${graphPrefs[opt.key] ? accent : cs.border}`, background: graphPrefs[opt.key] ? accent + "22" : "transparent", color: graphPrefs[opt.key] ? accent : cs.muted, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{opt.label}</button>
                  ))}
                </div>
              </div>
              <GraphView
                progress={progress} icons={icons} bg={cs} accent={accent} iconMode={iconMode} courses={visibleCoursesForFolder} habits={visibleHabitsForFolder} todayHabits={todayH} tasks={selectedFolderTasks} graphSettings={graphSettings} t={t} isRTL={isRTL} coursesLabel={settings.lang === "ar" ? (coreFolderPages?.courses?.nameAr || "الكورسات") : (coreFolderPages?.courses?.nameEn || "Courses")} habitsLabel={settings.lang === "ar" ? (coreFolderPages?.habits?.nameAr || "العادات") : (coreFolderPages?.habits?.nameEn || "Habits")}
              />
              <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(120px,1fr))", gap: 7 }}>
                {[{ l: "Hub", c: "#fff" }, { l: "Category", c: "#8b5cf6" }, { l: "Course", c: accent }, { l: "Session", c: "#f59e0b" }, { l: "Locked", c: cs.muted }].map(x => (
                  <div key={x.l} style={{ display: "flex", alignItems: "center", gap: 7, background: cs.card, borderRadius: 9, padding: "7px 11px", border: `1px solid ${cs.border}` }}>
                    <div style={{ width: 9, height: 9, borderRadius: "50%", background: x.c, flexShrink: 0, boxShadow: `0 0 4px ${x.c}` }} />
                    <span style={{ fontSize: 11, color: cs.muted }}>{x.l}</span>
                  </div>
                ))}
              </div>
            </>
          )}

          {tab === "notes" && <ProfessionalNotes notes={notes} setNotes={setNotes} t={t} bg={cs} accent={accent} settings={settings} tasks={tasks} />}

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
            <div style={{ maxWidth: "none", margin: 0, width: "100%", padding: isMobile ? "0" : "12px 0 8px" }}>
              <SettingsPanel notes={notes} tasks={tasks} setTasks={setTasks} onExportBackup={handleExportBackup} onParseBackup={parseBackupFile} onApplyBackup={applyBackup} onBuildBackupText={buildBackupText} isMobile={isMobile} settings={settings} setSettings={setSettings} icons={icons} setIcons={setIcons} iconLibrary={iconLibrary} setIconLibrary={setIconLibrary} courses={COURSES} habits={HABITS} folders={folders} onAddFolder={addFolder} onRenameFolder={renameFolder} onDeleteFolder={deleteFolder} graphSettings={graphSettings} setGraphSettings={setGraphSettings} GRAPH_SETTINGS_DEFAULT={GRAPH_SETTINGS_DEFAULT} t={t} bg={cs} accent={accent} user={user} configured={configured} authError={authError} onSignIn={signIn} onEmailAuth={emailAuth} onResetPassword={resetPassword} onLogout={logout} cloudSync={cloudSync} isDemoMode={isDemoMode} navCatalog={NAV_CATALOG} bottomNavOrder={bottomNavOrder} bottomNavVisible={bottomNavVisible} sideNavOrder={sideNavOrder} sideNavVisible={sideNavVisible} sideNavPosition={sideNavPosition} railCatalog={RAIL_CATALOG} railOrder={railOrder} railVisible={railVisible} notificationLog={notificationLog} onClearNotificationLog={() => setNotificationLog([])} onOpenNotificationCenter={() => { setNotificationCenterOpen(true); markNotificationsRead(); }} preferredTab={settingsPreferredTab} iconTarget={iconTarget} setIconTarget={setIconTarget} />
            </div>
          )}

          {isTaskOrFolder && (
            <div style={{ display: "flex", justifyContent: isMobile ? "center" : "flex-end", padding: isMobile ? "14px 0 4px" : "16px 6px 4px" }}>
              <FloatingActionButton
                cs={cs} accent={accent} isRTL={isRTL} settings={settings}
                sidebarTaskTitle={sidebarTaskTitle} setSidebarTaskTitle={setSidebarTaskTitle}
                addSidebarTask={addSidebarTask} activeFolderPageId={currentFolderPage?.id || activeFolderPageId}
                activePageType={(currentFolderPage?.pageType === "courses" || currentFolderPage?.id === "courses_v21" || currentFolderPage?.name?.toLowerCase()?.includes("course") || currentFolderPage?.name?.includes("كورس") || currentFolderPage?.name?.includes("كورسات")) ? "courses" : (currentFolderPage?.pageType || tab)}
                newCourseInlineName={newCourseInlineName} setNewCourseInlineName={setNewCourseInlineName}
                addInlineCourse={(pageId) => addInlineCourse(pageId, tab === "tasks" ? null : undefined)}
                isMobile={isMobile}
                placement="inline"
              />
            </div>
          )}
        </div>

        {!isMobile && sideNavPosition === "left" && showMainSidebar && (
          <ResizableRightSidebar defaultWidth={320} minWidth={180} isMobile={isMobile} sideNavPosition={sideNavPosition} isRTL={isRTL} cs={cs} accent={accent}>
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

