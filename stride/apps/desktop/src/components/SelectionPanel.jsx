import React from "react";
import { TaskSidebar } from "./TaskSidebar";
import { HabitSidebar } from "./HabitSidebar";
import { CourseSidebar } from "./CourseSidebar";
import { QuickPanel } from "./QuickPanel";

export function SelectionPanel({
  selectedTaskForSidebar, folders, cs, accent, isMobile, settings,
  openSubtaskId, setOpenSubtaskId, setSidebarSelection, patchSidebarSubtask,
  toggleSidebarTaskDone, patchSidebarTask, pomodoroActive, setPomodoroActive,
  pomodoroSec, setPomodoroSec, pomodoroTaskId, setPomodoroTaskId,
  setPomodoroEnd, t, selectedHabitForSidebar, setHabitDefs, getHabitIcon,
  selectedGenericItemForSidebar, icons, setIconTarget, getCourseIcon, undo,
  startCourseRename, setEditingPageId, setEditingPageName, deleteCourse,
  deleteFolderPageItem, editingCourseId, editingCourseName,
  setEditingCourseName, commitCourseRename, editingPageId, editingPageName,
  sidebarCourseExpSession, setSidebarCourseExpSession, isDoneS,
  setCourseDefs, setFolderPageItems, openSessionCtxMenu, editingSessionRef,
  editingSessionName, setEditingSessionName, commitSessionRename,
  cancelSessionRename, editingSubtaskRef, editingSubtaskName,
  setEditingSubtaskName, commitSubtaskRename, cancelSubtaskRename,
  startSubtaskRename, viewingCourseSubKey, setViewingCourseSubKey,
  viewingCourseSubNote, setViewingCourseSubNote, editingPanelTitle,
  setEditingPanelTitle, panelTitleDraft, setPanelTitleDraft,
  patchSubtaskInSession, doSub, addSubtaskToSession,
  toggleSubtaskInCourse, markSessionDone, toggleSidebarSubtask, removeSubtaskFromSession, tasks, quickPanelDate,
  quickPanelDateLabel, quickUpcomingTasks, quickRecentTasks, visibleCoursesForFolder, progress,
  habitDefs, todayH, pomodoroCore
}) {
  if (selectedTaskForSidebar) {
    return (
      <TaskSidebar
        task={selectedTaskForSidebar}
        folders={folders}
        cs={cs}
        accent={accent}
        isMobile={isMobile}
        lang={settings.lang}
        openSubtaskId={openSubtaskId}
        setOpenSubtaskId={setOpenSubtaskId}
        setSidebarSelection={setSidebarSelection}
        patchSidebarSubtask={patchSidebarSubtask}
        toggleSidebarTaskDone={toggleSidebarTaskDone}
        patchSidebarTask={patchSidebarTask}
        toggleSidebarSubtask={toggleSidebarSubtask}
        pomodoroActive={pomodoroActive}
        setPomodoroActive={setPomodoroActive}
        pomodoroSec={pomodoroSec}
        setPomodoroSec={setPomodoroSec}
        pomodoroTaskId={pomodoroTaskId}
        setPomodoroTaskId={setPomodoroTaskId}
        setPomodoroEnd={setPomodoroEnd}
        t={t}
      />
    );
  }

  if (selectedHabitForSidebar) {
    return (
      <HabitSidebar
        habit={selectedHabitForSidebar}
        cs={cs}
        accent={accent}
        isMobile={isMobile}
        lang={settings.lang}
        setSidebarSelection={setSidebarSelection}
        setHabitDefs={setHabitDefs}
        getHabitIcon={getHabitIcon}
      />
    );
  }

  if (selectedGenericItemForSidebar) {
    return (
      <CourseSidebar
        itemCtx={selectedGenericItemForSidebar}
        cs={cs}
        accent={accent}
        isMobile={isMobile}
        lang={settings.lang}
        icons={icons}
        setSidebarSelection={setSidebarSelection}
        setIconTarget={setIconTarget}
        getCourseIcon={getCourseIcon}
        undo={undo}
        startCourseRename={startCourseRename}
        setEditingPageId={setEditingPageId}
        setEditingPageName={setEditingPageName}
        deleteCourse={deleteCourse}
        deleteFolderPageItem={deleteFolderPageItem}
        editingCourseId={editingCourseId}
        editingCourseName={editingCourseName}
        setEditingCourseName={setEditingCourseName}
        commitCourseRename={commitCourseRename}
        editingPageId={editingPageId}
        editingPageName={editingPageName}
        sidebarCourseExpSession={sidebarCourseExpSession}
        setSidebarCourseExpSession={setSidebarCourseExpSession}
        isDoneS={isDoneS}
        setCourseDefs={setCourseDefs}
        setFolderPageItems={setFolderPageItems}
        openSessionCtxMenu={openSessionCtxMenu}
        editingSessionRef={editingSessionRef}
        editingSessionName={editingSessionName}
        setEditingSessionName={setEditingSessionName}
        commitSessionRename={commitSessionRename}
        cancelSessionRename={cancelSessionRename}
        editingSubtaskRef={editingSubtaskRef}
        editingSubtaskName={editingSubtaskName}
        setEditingSubtaskName={setEditingSubtaskName}
        commitSubtaskRename={commitSubtaskRename}
        cancelSubtaskRename={cancelSubtaskRename}
        startSubtaskRename={startSubtaskRename}
        viewingCourseSubKey={viewingCourseSubKey}
        setViewingCourseSubKey={setViewingCourseSubKey}
        viewingCourseSubNote={viewingCourseSubNote}
        setViewingCourseSubNote={setViewingCourseSubNote}
        editingPanelTitle={editingPanelTitle}
        setEditingPanelTitle={setEditingPanelTitle}
        panelTitleDraft={panelTitleDraft}
        setPanelTitleDraft={setPanelTitleDraft}
        patchSubtaskInSession={patchSubtaskInSession}
        doSub={doSub}
        addSubtaskToSession={addSubtaskToSession}
        toggleSubtaskInCourse={toggleSubtaskInCourse}
        markSessionDone={markSessionDone}
      />
    );
  }

  return (
    <QuickPanel
      cs={cs}
      accent={accent}
      isMobile={isMobile}
      lang={settings.lang}
      tasks={tasks}
      quickPanelDate={quickPanelDate}
      quickPanelDateLabel={quickPanelDateLabel}
      quickUpcomingTasks={quickUpcomingTasks}
      quickRecentTasks={quickRecentTasks}
      setSidebarSelection={setSidebarSelection}
      visibleCoursesForFolder={visibleCoursesForFolder}
      progress={progress}
      habitDefs={habitDefs}
      todayH={todayH}
      pomodoroCore={pomodoroCore}
      t={t}
    />
  );
}
