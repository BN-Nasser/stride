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
import { IconPicker } from "./components/IconPicker";
import { useAppContext } from "./hooks/useAppContext";
import { useHabitNotifications } from "./hooks/useHabitNotifications";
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
    APP_ORDERED_BOTTOM, bottomNavVisible, ACCENTS, setIconTarget, editingFolderColor, setEditingFolderColor, editingFolderIcon, setEditingFolderIcon,
    iconTarget, iconLibrary, setIcons, updateTask, setSettings, toggleBottomNavItem, moveBottomNavItem, habitDefs
  } = ctx;

  useHabitNotifications(habitDefs);

  // Ctrl+Z Undo Listener
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        ctx.undo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ctx.undo]);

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
        ACCENTS={ACCENTS} setIconTarget={setIconTarget} editingFolderColor={editingFolderColor}
        setEditingFolderColor={setEditingFolderColor} editingFolderIcon={editingFolderIcon}
        setEditingFolderIcon={setEditingFolderIcon}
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
        isNavEditMode={isNavEditMode} setIsNavEditMode={setIsNavEditMode} settings={settings} setSettings={setSettings} cs={cs} accent={accent}
        APP_ORDERED_BOTTOM={ctx.APP_ORDERED_BOTTOM} bottomNavVisible={bottomNavVisible} icons={icons}
        toggleBottomNavItem={toggleBottomNavItem} moveBottomNavItem={moveBottomNavItem}
      />



      {ctx.gentleTaskNotice && (
        <div style={{
          position: "fixed", bottom: isMobile ? 90 : 40, left: "50%", transform: "translateX(-50%)",
          background: cs.card, border: `1px solid ${accent}66`, borderRadius: 999, padding: "12px 16px 12px 24px",
          display: "flex", alignItems: "center", gap: 16, boxShadow: `0 10px 30px ${accent}22`, zIndex: 99999,
          animation: "scaleIn 0.2s cubic-bezier(0.17, 0.89, 0.32, 1.28)"
        }}>
          <div style={{ color: cs.text, fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 18, color: "#10b981" }}>✅</span>
            {ctx.gentleTaskNotice.text || ctx.gentleTaskNotice}
          </div>
          {ctx.undoStack.length > 0 && (
            <button 
              onClick={() => { ctx.undo(); }}
              style={{ background: accent, color: "#fff", border: "none", borderRadius: 999, padding: "8px 16px", fontSize: 13, fontWeight: 800, cursor: "pointer", transition: "all 0.2s", boxShadow: `0 2px 8px ${accent}66` }}
            >
              {isRTL ? "تراجع" : "Undo"}
            </button>
          )}
        </div>
      )}

      {iconTarget && (
        <IconPicker
          current={iconTarget.type === "task" ? (tasks.find(t => t.id === iconTarget.id)?.iconKey || "📋") : (iconTarget.type === "folder_editing" ? editingFolderIcon : "")}
          onSelect={(ic) => {
            if (iconTarget.type === "task") updateTask(iconTarget.id, { iconKey: ic });
            else if (iconTarget.type === "folder_editing") setEditingFolderIcon(ic);
            else if (iconTarget.type === "global") setIcons(p => ({ ...p, [iconTarget.id]: ic }));
            setIconTarget(null);
          }}
          onClose={() => setIconTarget(null)}
          t={t}
          iconLibrary={iconLibrary}
        />
      )}
    </div>
  );
}
