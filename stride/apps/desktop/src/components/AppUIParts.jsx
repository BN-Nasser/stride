import React, { useState, useCallback } from "react";
import { FolderTree } from "./FolderTree";
import { TaskContextMenu } from "./TaskContextMenu";
import { CourseContextMenu } from "./CourseContextMenu";
import { SessionContextMenu } from "./SessionContextMenu";
import { SubtaskContextMenu } from "./SubtaskContextMenu";
import { SelectionPanel } from "./SelectionPanel";
import { CourseCard } from "./CourseCard";
import { MovePickerModal } from "./MovePickerModal";

export const AppFolderTree = ({ ctx, parentId = null, depth = 0 }) => {
  return (
    <FolderTree
      parentId={parentId} depth={depth} folderChildren={ctx.folderChildren} folderCollapsed={ctx.folderCollapsed}
      setFolderCollapsed={ctx.setFolderCollapsed} editingFolderId={ctx.editingFolderId} editingFolderName={ctx.editingFolderName}
      setEditingFolderName={ctx.setEditingFolderName} commitFolderRename={ctx.commitFolderRename}
      cancelFolderRename={ctx.cancelFolderRename} cs={ctx.cs} accent={ctx.accent} isMobile={ctx.isMobile}
      setActiveFolderId={ctx.setActiveFolderId} setTab={ctx.setTab} setFolderSidebarOpen={ctx.setFolderSidebarOpen}
      activeFolderId={ctx.activeFolderId} startAddChildFolder={ctx.startAddChildFolder}
      beginFolderRename={ctx.beginFolderRename} ROOT_MY_LIFE_ID={ctx.ROOT_MY_LIFE_ID} deleteFolder={ctx.deleteFolder}
      addingChildForId={ctx.addingChildForId} newChildFolderName={ctx.newChildFolderName}
      setNewChildFolderName={ctx.setNewChildFolderName} commitAddChildFolder={ctx.commitAddChildFolder}
      cancelAddChildFolder={ctx.cancelAddChildFolder} settings={ctx.settings}
      ACCENTS={ctx.ACCENTS} setIconTarget={ctx.setIconTarget} editingFolderColor={ctx.editingFolderColor}
      setEditingFolderColor={ctx.setEditingFolderColor} editingFolderIcon={ctx.editingFolderIcon}
      setEditingFolderIcon={ctx.setEditingFolderIcon}
      listPrefs={ctx.listPrefs} toggleListPin={ctx.toggleListPin} moveListOrder={ctx.moveListOrder}
      folders={ctx.folders} setFolders={ctx.setFolders}
      renderFolderTree={(p, d) => <AppFolderTree ctx={ctx} parentId={p} depth={d} />}
    />
  );
};

export const AppTaskCtxMenu = ({ ctx }) => {
  return (
    <TaskContextMenu
      taskCtxMenu={ctx.taskCtxMenu} setTaskCtxMenu={ctx.setTaskCtxMenu} tasks={ctx.tasks} setTasks={ctx.setTasks}
      cs={ctx.cs} accent={ctx.accent} isMobile={ctx.isMobile} lang={ctx.settings.lang}
      taskCtxCal={ctx.taskCtxCal} setTaskCtxCal={ctx.setTaskCtxCal} taskCtxCalMonth={ctx.taskCtxCalMonth}
      setTaskCtxCalMonth={ctx.setTaskCtxCalMonth} taskCtxCalMode={ctx.taskCtxCalMode} setTaskCtxCalMode={ctx.setTaskCtxCalMode}
      taskCtxConfirm={ctx.taskCtxConfirm} setTaskCtxConfirm={ctx.setTaskCtxConfirm} taskCtxSubMenu={ctx.taskCtxSubMenu}
      setTaskCtxSubMenu={ctx.setTaskCtxSubMenu} folders={ctx.folders} allTagEntries={ctx.allTagEntries}
      setSidebarSelection={ctx.setSidebarSelection} setTab={ctx.setTab} setNotes={ctx.setNotes}
      setOpenSubtaskId={ctx.setOpenSubtaskId} setPomodoroActive={ctx.setPomodoroActive}
      setPomodoroEnd={ctx.setPomodoroEnd} setPomodoroSec={ctx.setPomodoroSec} setPomodoroTaskId={ctx.setPomodoroTaskId}
      pomodoroCore={{ setViewMode: ctx.setViewMode, setSelectedItem: ctx.setSelectedItem }}
    />
  );
};

export const AppCourseCtxMenu = ({ ctx, onMoveCourse, onExportCourseAsTasks }) => {
  return (
    <CourseContextMenu
      courseCtxMenu={ctx.courseCtxMenu} setCourseCtxMenu={ctx.setCourseCtxMenu} courseDefs={ctx.courseDefs}
      setCourseDefs={ctx.setCourseDefs} progress={ctx.progress} setProgress={ctx.setProgress}
      setSubProg={ctx.setSubProg} cs={ctx.cs} accent={ctx.accent} isMobile={ctx.isMobile} lang={ctx.settings.lang}
      courseCtxMode={ctx.courseCtxMode} setCourseCtxMode={ctx.setCourseCtxMode} courseCtxInput={ctx.courseCtxInput}
      setCourseCtxInput={ctx.setCourseCtxInput} courseCtxCal={ctx.courseCtxCal} setCourseCtxCal={ctx.setCourseCtxCal}
      courseCtxCalMode={ctx.courseCtxCalMode} setCourseCtxCalMode={ctx.setCourseCtxCalMode}
      courseCtxCalMonth={ctx.courseCtxCalMonth} setCourseCtxCalMonth={ctx.setCourseCtxCalMonth}
      setSidebarSelection={ctx.setSidebarSelection} setSidebarCourseExpSession={ctx.setSidebarCourseExpSession}
      startCourseRename={ctx.startCourseRename} deleteCourse={ctx.deleteCourse}
      onMoveCourse={onMoveCourse} onExportCourseAsTasks={onExportCourseAsTasks}
      pomodoroCore={{ setViewMode: ctx.setViewMode, setSelectedItem: ctx.setSelectedItem }} setTab={ctx.setTab}
    />
  );
};

export const AppSessionCtxMenu = ({ ctx, onMoveSession }) => {
  return (
    <SessionContextMenu
      sessionCtxMenu={ctx.sessionCtxMenu} setSessionCtxMenu={ctx.setSessionCtxMenu} courseDefs={ctx.courseDefs}
      setCourseDefs={ctx.setCourseDefs} progress={ctx.progress} subProg={ctx.subProg} cs={ctx.cs}
      accent={ctx.accent} isMobile={ctx.isMobile} lang={ctx.settings.lang} sessionCtxMode={ctx.sessionCtxMode}
      setSessionCtxMode={ctx.setSessionCtxMode} startSessionRename={ctx.startSessionRename}
      removeSessionFromCourse={ctx.removeSessionFromCourse} doSess={ctx.doSess} addSubtaskToSession={ctx.addSubtaskToSession}
      markSessionDone={ctx.markSessionDone} onMoveSession={onMoveSession} 
      pomodoroCore={{ setViewMode: ctx.setViewMode, setSelectedItem: ctx.setSelectedItem }} setTab={ctx.setTab}
    />
  );
};

export const AppSubtaskCtxMenu = ({ ctx, onMoveTask, onConvertToStandalone }) => {
  return (
    <SubtaskContextMenu
      subtaskCtxMenu={ctx.subtaskCtxMenu} setSubtaskCtxMenu={ctx.setSubtaskCtxMenu} 
      subtaskCtxCal={ctx.subtaskCtxCal} setSubtaskCtxCal={ctx.setSubtaskCtxCal}
      subtaskCtxCalMonth={ctx.subtaskCtxCalMonth} setSubtaskCtxCalMonth={ctx.setSubtaskCtxCalMonth}
      subtaskCtxConfirm={ctx.subtaskCtxConfirm} setTaskCtxConfirm={ctx.setSubtaskCtxConfirm}
      courseDefs={ctx.courseDefs} setCourseDefs={ctx.setCourseDefs} cs={ctx.cs} accent={ctx.accent} isMobile={ctx.isMobile}
      lang={ctx.settings.lang} addSubtaskToSession={ctx.addSubtaskToSession}
      removeSubtaskFromSession={ctx.removeSubtaskFromSession} patchSubtaskInSession={ctx.patchSubtaskInSession}
      onMoveTask={onMoveTask} onConvertToStandalone={onConvertToStandalone}
    />
  );
};

export const AppSelectionPanel = ({ ctx }) => {
  return (
    <SelectionPanel
      selectedTaskForSidebar={ctx.selectedTaskForSidebar} folders={ctx.folders} cs={ctx.cs} accent={ctx.accent}
      isMobile={ctx.isMobile} settings={ctx.settings} openSubtaskId={ctx.openSubtaskId} setOpenSubtaskId={ctx.setOpenSubtaskId}
      setSidebarSelection={ctx.setSidebarSelection} patchSidebarSubtask={ctx.patchSidebarSubtask}
      toggleSidebarTaskDone={ctx.toggleSidebarTaskDone} patchSidebarTask={ctx.patchSidebarTask}
      pomodoroActive={ctx.pomodoroActive} setPomodoroActive={ctx.setPomodoroActive} pomodoroSec={ctx.pomodoroSec}
      setPomodoroSec={ctx.setPomodoroSec} pomodoroTaskId={ctx.pomodoroTaskId} setPomodoroTaskId={ctx.setPomodoroTaskId}
      setPomodoroEnd={ctx.setPomodoroEnd} t={ctx.t} selectedHabitForSidebar={ctx.selectedHabitForSidebar}
      setHabitDefs={ctx.setHabitDefs} getHabitIcon={ctx.getHabitIcon} selectedGenericItemForSidebar={ctx.selectedGenericItemForSidebar}
      icons={ctx.icons} setIconTarget={ctx.setIconTarget} getCourseIcon={ctx.getCourseIcon} undo={ctx.undo}
      startCourseRename={ctx.startCourseRename} setEditingPageId={ctx.setEditingPageId} setEditingPageName={ctx.setEditingPageName}
      deleteCourse={ctx.deleteCourse} deleteFolderPageItem={ctx.deleteFolderPageItem} editingCourseId={ctx.editingCourseId}
      editingCourseName={ctx.editingCourseName} setEditingCourseName={ctx.setEditingCourseName} commitCourseRename={ctx.commitCourseRename}
      editingPageId={ctx.editingPageId} editingPageName={ctx.editingPageName} sidebarCourseExpSession={ctx.sidebarCourseExpSession}
      setSidebarCourseExpSession={ctx.setSidebarCourseExpSession} isDoneS={ctx.isDoneS} setCourseDefs={ctx.setCourseDefs}
      setFolderPageItems={ctx.setFolderPageItems} openSessionCtxMenu={ctx.openSessionCtxMenu} editingSessionRef={ctx.editingSessionRef}
      editingSessionName={ctx.editingSessionName} setEditingSessionName={ctx.setEditingSessionName} commitSessionRename={ctx.commitSessionRename}
      cancelSessionRename={ctx.cancelSessionRename} editingSubtaskRef={ctx.editingSubtaskRef} editingSubtaskName={ctx.editingSubtaskName}
      setEditingSubtaskName={ctx.setEditingSubtaskName} commitSubtaskRename={ctx.commitSubtaskRename} cancelSubtaskRename={ctx.cancelSubtaskRename}
      startSubtaskRename={ctx.startSubtaskRename} viewingCourseSubKey={ctx.viewingCourseSubKey} setViewingCourseSubKey={ctx.setViewingCourseSubKey}
      viewingCourseSubNote={ctx.viewingCourseSubNote} setViewingCourseSubNote={ctx.setViewingCourseSubNote}
      editingPanelTitle={ctx.editingPanelTitle} setEditingPanelTitle={ctx.setEditingPanelTitle} panelTitleDraft={ctx.panelTitleDraft}
      setPanelTitleDraft={ctx.setPanelTitleDraft} patchSubtaskInSession={ctx.patchSubtaskInSession} doSub={ctx.doSub}
      addSubtaskToSession={ctx.addSubtaskToSession} toggleSubtaskInCourse={ctx.toggleSubtaskInCourse} markSessionDone={ctx.markSessionDone}
      toggleSidebarSubtask={ctx.toggleSidebarSubtask} removeSubtaskFromSession={ctx.removeSubtaskFromSession}
      tasks={ctx.tasks} quickPanelDate={ctx.quickPanelDate} quickPanelDateLabel={ctx.quickPanelDateLabel}
      quickUpcomingTasks={ctx.quickUpcomingTasks} quickRecentTasks={ctx.quickRecentTasks}
      habitDefs={ctx.habitDefs} todayH={ctx.todayH} pomodoroCore={ctx.pomodoroCore}
      visibleCoursesForFolder={ctx.visibleCoursesForFolder} progress={ctx.progress}
    />
  );
};

export const AppCourseCard = ({ ctx, course }) => {
  return (
    <CourseCard
      key={course.id} course={course} progress={ctx.progress} subProg={ctx.subProg} expC={ctx.expC} setExpC={ctx.setExpC}
      expS={ctx.expS} setExpS={ctx.setExpS} cs={ctx.cs} accent={ctx.accent} isMobile={ctx.isMobile} settings={ctx.settings} t={ctx.t}
      getCourseIcon={ctx.getCourseIcon} editingCourseId={ctx.editingCourseId} editingCourseName={ctx.editingCourseName}
      setEditingCourseName={ctx.setEditingCourseName} commitCourseRename={ctx.commitCourseRename} cancelCourseRename={ctx.cancelCourseRename}
      startCourseRename={ctx.startCourseRename} deleteCourse={ctx.deleteCourse} setCourseDefs={ctx.setCourseDefs}
      isDoneS={ctx.isDoneS} isDoneSub={ctx.isDoneSub} doSub={ctx.doSub}
      editingSessionRef={ctx.editingSessionRef} editingSessionName={ctx.editingSessionName} setEditingSessionName={ctx.setEditingSessionName}
      commitSessionRename={ctx.commitSessionRename} cancelSessionRename={ctx.cancelSessionRename}
      editingSubtaskRef={ctx.editingSubtaskRef} editingSubtaskName={ctx.editingSubtaskName} setEditingSubtaskName={ctx.setEditingSubtaskName}
      commitSubtaskRename={ctx.commitSubtaskRename} cancelSubtaskRename={ctx.cancelSubtaskRename} startSubtaskRename={ctx.startSubtaskRename}
      openCourseCtxMenu={ctx.openCourseCtxMenu} openSessionCtxMenu={ctx.openSessionCtxMenu} openSubtaskCtxMenu={ctx.openSubtaskCtxMenu}
      setSidebarSelection={ctx.setSidebarSelection} setSidebarCourseExpSession={ctx.setSidebarCourseExpSession}
      dragCourseId={ctx.dragCourseId} setDragCourseId={ctx.setDragCourseId} reorderCourses={ctx.reorderCourses}
      dragSessionKey={ctx.dragSessionKey} setDragSessionKey={ctx.setDragSessionKey} reorderSessionsInCourse={ctx.reorderSessionsInCourse}
      dragSubTaskKey={ctx.dragSubTaskKey} setDragSubTaskKey={ctx.setDragSubTaskKey} reorderSubsInSession={ctx.reorderSubsInSession}
      addSubtaskToSession={ctx.addSubtaskToSession} removeSubtaskFromSession={ctx.removeSubtaskFromSession}
      patchSubtaskInSession={ctx.patchSubtaskInSession}
      markSessionDone={ctx.markSessionDone}
      toggleSubCollapse={ctx.toggleSubCollapse} toggleSessionCollapse={ctx.toggleSessionCollapse}
      setViewingCourseSubKey={ctx.setViewingCourseSubKey}
    />
  );
};

/**
 * AppMovePickerOrchestrator: manages the MovePickerModal state and delegates to the right action.
 * Place once in the top-level layout alongside context menus.
 */
export const AppMovePickerOrchestrator = ({ ctx }) => {
  const [pickerState, setPickerState] = useState(null);

  const onMoveCourse = useCallback((courseId, mode) => {
    setPickerState({ open: true, mode, targetType: "folder", sourceData: { courseId } });
  }, []);

  const onExportCourseAsTasks = useCallback((courseId) => {
    if (ctx.exportCourseAsStandaloneTasks) ctx.exportCourseAsStandaloneTasks(courseId);
  }, [ctx.exportCourseAsStandaloneTasks]);

  const onMoveSession = useCallback((courseId, sessionIndex, mode) => {
    setPickerState({ open: true, mode, targetType: "course", sourceData: { courseId, sessionIndex }, excludeCourseId: courseId });
  }, []);

  const onMoveTask = useCallback((courseCid, si, subId, mode) => {
    setPickerState({ open: true, mode, targetType: "section", sourceData: { courseCid, si, subId }, excludeSessionKey: `${courseCid}_${si}` });
  }, []);

  const onConvertToStandalone = useCallback((courseCid, si, subId) => {
    if (ctx.convertCourseTaskToStandalone) ctx.convertCourseTaskToStandalone(courseCid, si, subId);
  }, [ctx.convertCourseTaskToStandalone]);

  const handleSelect = useCallback((selection) => {
    if (!pickerState) return;
    const { mode, targetType, sourceData } = pickerState;

    if (targetType === "folder") {
      if (mode === "move") ctx.moveCourseToFolder?.(sourceData.courseId, selection.folderId, selection.pageId);
      else ctx.duplicateCourseToFolder?.(sourceData.courseId, selection.folderId, selection.pageId);
    } else if (targetType === "course") {
      if (selection.newCourseName) {
        if (mode === "move") ctx.moveSessionToNewCourse?.(sourceData.courseId, sourceData.sessionIndex, selection.folderId, selection.pageId, selection.newCourseName);
        else ctx.copySessionToNewCourse?.(sourceData.courseId, sourceData.sessionIndex, selection.folderId, selection.pageId, selection.newCourseName);
      } else {
        if (mode === "move") ctx.moveSessionToCourse?.(sourceData.courseId, sourceData.sessionIndex, selection.courseId);
        else ctx.copySessionToCourse?.(sourceData.courseId, sourceData.sessionIndex, selection.courseId);
      }
    } else if (targetType === "section") {
      if (selection.newCourseName) {
        if (mode === "move") ctx.moveTaskToNewCourse?.(sourceData.courseCid, sourceData.si, sourceData.subId, selection.folderId, selection.pageId, selection.newCourseName);
        else ctx.copyTaskToNewCourse?.(sourceData.courseCid, sourceData.si, sourceData.subId, selection.folderId, selection.pageId, selection.newCourseName);
      } else {
        if (mode === "move") ctx.moveTaskToSession?.(sourceData.courseCid, sourceData.si, sourceData.subId, selection.courseId, selection.sessionIndex, selection.newSectionName);
        else ctx.copyTaskToSession?.(sourceData.courseCid, sourceData.si, sourceData.subId, selection.courseId, selection.sessionIndex, selection.newSectionName);
      }
    }
    setPickerState(null);
  }, [pickerState, ctx]);

  const closePicker = useCallback(() => setPickerState(null), []);

  return (
    <>
      <AppCourseCtxMenu ctx={ctx} onMoveCourse={onMoveCourse} onExportCourseAsTasks={onExportCourseAsTasks} />
      <AppSessionCtxMenu ctx={ctx} onMoveSession={onMoveSession} />
      <AppSubtaskCtxMenu ctx={ctx} onMoveTask={onMoveTask} onConvertToStandalone={onConvertToStandalone} />
      <MovePickerModal
        open={!!pickerState?.open}
        onClose={closePicker}
        mode={pickerState?.mode || "move"}
        targetType={pickerState?.targetType || "section"}
        folders={ctx.folders || []}
        folderPages={ctx.folderPages || []}
        courseDefs={ctx.courseDefs || []}
        cs={ctx.cs} accent={ctx.accent} isMobile={ctx.isMobile} lang={ctx.settings?.lang}
        onSelect={handleSelect}
        excludeCourseId={pickerState?.excludeCourseId}
        excludeSessionKey={pickerState?.excludeSessionKey}
      />
    </>
  );
};
