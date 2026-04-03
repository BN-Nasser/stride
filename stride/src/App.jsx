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
import { AppFolderTree, AppTaskCtxMenu, AppCourseCtxMenu, AppSessionCtxMenu, AppSubtaskCtxMenu, AppSelectionPanel, AppCourseCard } from "./components/AppUIParts";
import { FloatingActionButton } from "./components/FloatingActionButton";
import { TitleBar } from "./components/common/TitleBar";
import { LucideIcon } from "./components/icons/Icons";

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
    iconTarget, iconLibrary, setIcons, updateTask, setSettings, toggleBottomNavItem, moveBottomNavItem, habitDefs, setCourseDefs, tasks,
    sidebarTaskTitle, setSidebarTaskTitle, addSidebarTask, activeFolderPageId, currentFolderPage,
    newCourseInlineName, setNewCourseInlineName, addInlineCourse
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
  }, [ctx.undoStack.length, ctx.undo]);

  // Notice auto-hide
  React.useEffect(() => {
    if (!ctx.gentleTaskNotice) return;
    const timer = setTimeout(() => ctx.setGentleTaskNotice(""), 4000);
    return () => clearTimeout(timer);
  }, [ctx.gentleTaskNotice, ctx.setGentleTaskNotice]);

  // console.log("APP_IS_HANGING: " + JSON.stringify({ authLoading, loaded, ls: typeof window !== "undefined" ? !!window.localStorage : false }));
  if (authLoading || !loaded) return <LoadingScreen bg={cs.bg} accent={accent} />;

  const mainContentProps = {
    ...ctx,
    renderCourseCard: course => <AppCourseCard ctx={ctx} course={course} />,
    renderFolderTree: (p, d) => <AppFolderTree ctx={ctx} parentId={p} depth={d} />,
    renderQuickOrSelectionPanel: () => <AppSelectionPanel ctx={ctx} />,
  };



  return (
    <div dir={isRTL ? "rtl" : "ltr"} style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: cs.bg, color: cs.text, fontFamily: fontStyle, position: "relative", overflow: "hidden" }}>
      <TitleBar cs={cs} accent={accent} t={t} isRTL={isRTL} cloudSync={cloudSync} syncIcon={syncIcon} logout={logout} isDemoMode={isDemoMode} appIconBtnBase={appIconBtnBase} />
      
      <div style={{ flex: 1, position: "relative", overflowY: "auto", display: "flex", flexDirection: "column", paddingBottom: 70 }}>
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
      <AppSubtaskCtxMenu ctx={ctx} />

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
          position: "fixed", bottom: 80, left: "50%", transform: "translateX(-50%)",
          background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12,
          padding: "10px 16px", display: "flex", alignItems: "center", gap: 12,
          zIndex: 99999, boxShadow: "0 8px 24px #0006",
          animation: "slideUp 0.3s ease"
        }}>
          <span style={{ fontSize: 13, color: cs.text }}>
            {ctx.gentleTaskNotice.text || ctx.gentleTaskNotice}
          </span>
          {ctx.undoStack.length > 0 && (
               <button
                onClick={() => { ctx.undo(); ctx.setGentleTaskNotice(""); }}
                style={{
                  padding: "5px 12px", borderRadius: 8,
                  border: `1px solid ${accent}`,
                  background: accent + "22", color: accent,
                  cursor: "pointer", fontSize: 12,
                  fontWeight: 700, flexShrink: 0,
                  display: "flex", alignItems: "center", gap: 6
                }}
              >
                <LucideIcon name="rotate-ccw" size={12} color={accent} />
                <span>{isRTL ? "تراجع" : "Undo"}</span>
              </button>
          )}
           <button
            onClick={() => ctx.setGentleTaskNotice("")}
            style={{
              width: 24, height: 24, borderRadius: 6,
              border: `1px solid ${cs.border}`,
              background: "transparent", color: cs.muted,
              cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center"
            }}
          >
            <LucideIcon name="x" size={12} color={cs.muted} />
          </button>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { transform: translateX(-50%) translateY(20px); opacity: 0; }
          to { transform: translateX(-50%) translateY(0); opacity: 1; }
        }
      `}</style>

    {(tab === "tasks" || tab === "folder") && (() => {
        const isCoursesPage = currentFolderPage?.pageType === "courses" || currentFolderPage?.id === "courses_v21" || currentFolderPage?.name?.toLowerCase()?.includes("course") || currentFolderPage?.name?.includes("كورس") || currentFolderPage?.name?.includes("كورسات");
        const computedPageType = isCoursesPage ? "courses" : (currentFolderPage?.pageType || tab);

        return (
          <FloatingActionButton
            cs={cs} accent={accent} isRTL={isRTL} settings={settings}
            sidebarTaskTitle={sidebarTaskTitle} setSidebarTaskTitle={setSidebarTaskTitle}
            addSidebarTask={addSidebarTask} activeFolderPageId={currentFolderPage?.id || activeFolderPageId}
            activePageType={computedPageType}
            newCourseInlineName={newCourseInlineName} setNewCourseInlineName={setNewCourseInlineName}
            addInlineCourse={(pageId) => addInlineCourse(pageId, tab === "tasks" ? null : undefined)} isMobile={isMobile}
          />
        );
      })()}

      {iconTarget && (
        <IconPicker
          current={iconTarget.type === "task" ? (tasks.find(t => t.id === iconTarget.id)?.iconKey || "clipboard-list") : (iconTarget.type === "folder_editing" ? editingFolderIcon : "")}
          onSelect={(ic) => {
            if (iconTarget.type === "task") updateTask(iconTarget.id, { iconKey: ic });
            else if (iconTarget.type === "folder_editing") setEditingFolderIcon(ic);
            else if (iconTarget.type === "course") setCourseDefs(p => p.map(c => c.id === iconTarget.id ? { ...c, iconKey: ic } : c));
            else if (iconTarget.type === "global") setIcons(p => ({ ...p, [iconTarget.id]: ic }));
            setIconTarget(null);
          }}
          onClose={() => setIconTarget(null)}
          t={t}
          iconLibrary={iconLibrary}
        />
      )}
      </div>
    </div>
  );
}
