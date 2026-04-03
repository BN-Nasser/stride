import React from "react";
import { FolderTree } from "./FolderTree";
import { TaskContextMenu } from "./TaskContextMenu";
import { CourseContextMenu } from "./CourseContextMenu";
import { SessionContextMenu } from "./SessionContextMenu";
import { SubtaskContextMenu } from "./SubtaskContextMenu";
import { SelectionPanel } from "./SelectionPanel";
import { CourseCard } from "./CourseCard";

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
    />
  );
};

export const AppCourseCtxMenu = ({ ctx }) => {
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
    />
  );
};

export const AppSessionCtxMenu = ({ ctx }) => {
  return (
    <SessionContextMenu
      sessionCtxMenu={ctx.sessionCtxMenu} setSessionCtxMenu={ctx.setSessionCtxMenu} courseDefs={ctx.courseDefs}
      setCourseDefs={ctx.setCourseDefs} progress={ctx.progress} subProg={ctx.subProg} cs={ctx.cs}
      accent={ctx.accent} isMobile={ctx.isMobile} lang={ctx.settings.lang} sessionCtxMode={ctx.sessionCtxMode}
      setSessionCtxMode={ctx.setSessionCtxMode} startSessionRename={ctx.startSessionRename}
      removeSessionFromCourse={ctx.removeSessionFromCourse} doSess={ctx.doSess} addSubtaskToSession={ctx.addSubtaskToSession}
      markSessionDone={ctx.markSessionDone}
    />
  );
};

export const AppSubtaskCtxMenu = ({ ctx }) => {
  return (
    <SubtaskContextMenu
      subtaskCtxMenu={ctx.subtaskCtxMenu} setSubtaskCtxMenu={ctx.setSubtaskCtxMenu} 
      subtaskCtxCal={ctx.subtaskCtxCal} setSubtaskCtxCal={ctx.setSubtaskCtxCal}
      subtaskCtxCalMonth={ctx.subtaskCtxCalMonth} setSubtaskCtxCalMonth={ctx.setSubtaskCtxCalMonth}
      subtaskCtxConfirm={ctx.subtaskCtxConfirm} setTaskCtxConfirm={ctx.setSubtaskCtxConfirm}
      courseDefs={ctx.courseDefs} setCourseDefs={ctx.setCourseDefs} cs={ctx.cs} accent={ctx.accent} isMobile={ctx.isMobile}
      lang={ctx.settings.lang} addSubtaskToSession={ctx.addSubtaskToSession}
      removeSubtaskFromSession={ctx.removeSubtaskFromSession} patchSubtaskInSession={ctx.patchSubtaskInSession}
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
      addSubtaskToSession={ctx.addSubtaskToSession} removeSubtaskFromSession={ctx.removeSubtaskFromSession}
      patchSubtaskInSession={ctx.patchSubtaskInSession}
      markSessionDone={ctx.markSessionDone}
      toggleSubCollapse={ctx.toggleSubCollapse} toggleSessionCollapse={ctx.toggleSessionCollapse}
    />
  );
};
