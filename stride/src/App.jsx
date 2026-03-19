import React from "react";
import "./App.css";
import { BgPattern } from "./components/BgPattern";
import { AppHeader } from "./components/AppHeader";
import { RailNav } from "./components/AppShell/RailNav";
import { NotificationPanel } from "./components/AppShell/NotificationPanel";
import { FolderSidebarPanel } from "./components/AppShell/FolderSidebarPanel";
import { MobileDetailsOverlay } from "./components/AppShell/MobileDetailsOverlay";
import { MainContent } from "./components/AppShell/MainContent";
import { BottomNav } from "./components/BottomNav";
import { BottomNavEditor } from "./components/BottomNavEditor";
import { LoadingScreen } from "./components/LoadingScreen";
import { useAppContext } from "./hooks/useAppContext";
import { AppFolderTree, AppTaskCtxMenu, AppCourseCtxMenu, AppSessionCtxMenu, AppSelectionPanel, AppCourseCard } from "./components/AppUIParts";

export default function App() {
  const ctx = useAppContext();
  const {
    authLoading, loaded, cs, accent, isRTL, fontStyle, settings, tab, bgParallaxOffset,
    notificationCenterOpen, setNotificationCenterOpen, overdueOpenCount, isMobile, notificationLog, setTab, setSidebarSelection,
    folderSidebarOpen, setFolderSidebarOpen, sideNavPosition, t, newRootFolderName, setNewRootFolderName, activeFolderId, ROOT_MY_LIFE_ID,
    addFolder, selectedFolder, setActiveFolderPageId, selectedFolderChildren, editingFolderId, editingFolderName, setEditingFolderName,
    commitFolderRename, cancelFolderRename, setActiveFolderId, beginFolderRename, deleteFolder, appIconBtnBase, tasksToday, ovPct, cloudSync,
    syncIcon, isDemoMode, logout, sidebarSelection, isNavEditMode, setIsNavEditMode, PRIMARY_TABS, icons, handleStartNavPress, handleEndNavPress,
    APP_ORDERED_BOTTOM, bottomNavVisible
  } = ctx;

  if (authLoading || !loaded) return <LoadingScreen bg={cs.bg} accent={accent} />;

  const mainContentProps = {
    ...ctx,
    renderCourseCard: course => <AppCourseCard ctx={ctx} course={course} />,
    renderFolderTree: (p, d) => <AppFolderTree ctx={ctx} parentId={p} depth={d} />,
    renderQuickOrSelectionPanel: () => <AppSelectionPanel ctx={ctx} />,
  };

  return (
    <div dir={isRTL ? "rtl" : "ltr"} style={{ minHeight: "100vh", background: cs.bg, color: cs.text, fontFamily: fontStyle, paddingBottom: 70, position: "relative" }}>
      <BgPattern style={settings.bgStyle || "circuit"} bg={cs} customBackgrounds={settings.customBackgrounds || []} parallaxOffset={tab === "today" ? bgParallaxOffset : 0} />

      <RailNav
        isMobile={isMobile} sideNavPosition={sideNavPosition} cs={cs} setSettingsPreferredTab={ctx.setSettingsPreferredTab}
        setTab={setTab} setSidebarSelection={setSidebarSelection} settings={settings} tab={tab}
        settingsPreferredTab={ctx.settingsPreferredTab} userPhoto={ctx.userPhoto} profileName={ctx.profileName}
        accent={accent} desktopRailTabs={ctx.desktopRailTabs} taskBoardPreset={ctx.taskBoardPreset}
        applyTaskPreset={ctx.applyTaskPreset} beginRailHold={ctx.beginRailHold} endRailHold={ctx.endRailHold}
        railDragId={ctx.railDragId} reorderRailIcons={ctx.reorderRailIcons} icons={icons}
        unreadNotices={ctx.unreadNotices} railGhostPos={ctx.railGhostPos}
      />

      <NotificationPanel
        notificationCenterOpen={notificationCenterOpen} sideNavPosition={sideNavPosition} cs={cs} settings={settings}
        setNotificationCenterOpen={setNotificationCenterOpen} overdueOpenCount={overdueOpenCount} isMobile={isMobile}
        notificationLog={notificationLog} setTab={setTab} setSidebarSelection={setSidebarSelection} accent={accent}
      />

      <FolderSidebarPanel
        folderSidebarOpen={folderSidebarOpen} setFolderSidebarOpen={setFolderSidebarOpen} isRTL={isRTL} sideNavPosition={sideNavPosition}
        cs={cs} t={t} isMobile={isMobile} newRootFolderName={newRootFolderName} setNewRootFolderName={setNewRootFolderName}
        activeFolderId={activeFolderId} ROOT_MY_LIFE_ID={ROOT_MY_LIFE_ID} addFolder={addFolder}
        renderFolderTree={(p, d) => <AppFolderTree ctx={ctx} parentId={p} depth={d} />}
        selectedFolder={selectedFolder} setTab={setTab} setActiveFolderPageId={setActiveFolderPageId}
        selectedFolderChildren={selectedFolderChildren} editingFolderId={editingFolderId} editingFolderName={editingFolderName}
        setEditingFolderName={setEditingFolderName} commitFolderRename={commitFolderRename} cancelFolderRename={cancelFolderRename}
        setActiveFolderId={setActiveFolderId} beginFolderRename={beginFolderRename} deleteFolder={deleteFolder}
        appIconBtnBase={appIconBtnBase} accent={accent}
      />

      <AppHeader
        isMobile={isMobile} sideNavPosition={sideNavPosition} cs={cs} setMobileDrawerOpen={ctx.setMobileDrawerOpen} settings={settings}
        tasksToday={tasksToday} ovPct={ovPct} t={t} cloudSync={cloudSync} syncIcon={syncIcon} isDemoMode={isDemoMode}
        logout={logout} appIconBtnBase={appIconBtnBase} accent={accent}
      />

      <MainContent {...mainContentProps} />

      <MobileDetailsOverlay
        isMobile={isMobile} sidebarSelection={sidebarSelection} setSidebarSelection={setSidebarSelection}
        cs={cs} settings={settings} renderQuickOrSelectionPanel={() => <AppSelectionPanel ctx={ctx} />}
      />

      <AppTaskCtxMenu ctx={ctx} />
      <AppCourseCtxMenu ctx={ctx} />
      <AppSessionCtxMenu ctx={ctx} />

      <BottomNav
        isMobile={isMobile} sideNavPosition={sideNavPosition} cs={cs} accent={accent} PRIMARY_TABS={PRIMARY_TABS} tab={tab}
        setTab={setTab} setSidebarSelection={setSidebarSelection} icons={icons} handleStartNavPress={handleStartNavPress} handleEndNavPress={handleEndNavPress}
      />

      <BottomNavEditor
        isNavEditMode={isNavEditMode} setIsNavEditMode={setIsNavEditMode} settings={settings} cs={cs} accent={accent}
        APP_ORDERED_BOTTOM={ctx.APP_ORDERED_BOTTOM} bottomNavVisible={bottomNavVisible}
      />
    </div>
  );
}
