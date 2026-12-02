import React, { useMemo } from "react";
import { reorderByIds } from "../utils/helpers";
import { toggleHabitInMap, markHabitAmount } from "@stride/shared";

export function useAppActions(S) {
  const {
    sideNavPosition, leftSidebarW, rightSidebarW, setLeftSidebarW, setRightSidebarW, setIsResizing,
    navLongPressTimerRef, setIsNavEditMode, setSettings, bottomNavOrder, bottomNavVisible,
    setHabits, setHabHist, habitDefs, TODAY, suppressRailClickRef, railOrder, setRailGhostPos,
    railPressTimerRef, setRailDragId, collectFolderScopeIds, allOpenTasks, ROOT_MY_LIFE_ID,
    setTaskBoardPreset, setSidebarSelection, setTab, setTodayFocusDate, todayDateKey,
    setActiveFolderId, dayStripRef, dayDragRef, suppressDayClickRef
  } = S;

  const onResizeLeftStart = (e) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startW = leftSidebarW;
    const onMove = (ev) => { const dx = ev.clientX - startX; setLeftSidebarW(Math.max(160, Math.min(1200, startW + (sideNavPosition === "right" ? -dx : dx)))); }; const onUp = () => { setIsResizing(false); document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
    document.addEventListener("mousemove", onMove); document.addEventListener("mouseup", onUp);
  };
  const onResizeRightStart = (e) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startW = rightSidebarW;
    const onMove = (ev) => { const dx = ev.clientX - startX; setRightSidebarW(Math.max(260, Math.min(600, startW + (sideNavPosition === "right" ? dx : -dx)))); }; const onUp = () => { setIsResizing(false); document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
    document.addEventListener("mousemove", onMove); document.addEventListener("mouseup", onUp);
  };
  const handleStartNavPress = () => {
    clearTimeout(navLongPressTimerRef.current);
    navLongPressTimerRef.current = setTimeout(() => setIsNavEditMode(true), 600);
  };
  const handleEndNavPress = () => {
    clearTimeout(navLongPressTimerRef.current);
  };
  const moveBottomNavItem = (id, dir) => {
    setSettings(p => {
      const list = p.bottomNavOrder || bottomNavOrder;
      const idx = list.indexOf(id);
      if (idx < 0) return p;
      const nextIdx = dir === "up" ? Math.max(0, idx - 1) : Math.min(list.length - 1, idx + 1);
      if (nextIdx === idx) return p;
      const next = [...list];
      [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
      return { ...p, bottomNavOrder: next };
    });
  };
  const toggleBottomNavItem = (id) => {
    setSettings(p => {
      const ids = p.bottomNavVisible || bottomNavVisible;
      const exists = ids.includes(id);
      if (exists && ids.length <= 1) return p;
      const next = exists ? ids.filter(x => x !== id) : [...ids, id];
      return { ...p, bottomNavVisible: next };
    });
  };

  // H05: toggleHab(id, day) flips exactly like before for boolean/legacy values; a stored amount goes to the
  // habit target, or clears to 0 when it already meets it. toggleHab(id, day, amount) logs a measured amount.
  // Both maps (habits and habHist) always get the same write.
  const toggleHab = (id, dateKey = TODAY, amount) => {
    const target = (habitDefs || []).find(h => h.id === id)?.target;
    const apply = typeof amount === "number"
      ? (prev) => markHabitAmount(prev, id, dateKey, amount)
      : (prev) => toggleHabitInMap(prev, id, dateKey, target);
    setHabits(apply);
    setHabHist(apply);
  };

  const reorderRailIcons = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    suppressRailClickRef.current = true;
    setSettings(prev => ({ ...prev, railOrder: reorderByIds(prev.railOrder || railOrder, fromId, toId) }));
  };

  const beginRailHold = (id, e) => {
    if (e?.clientX != null && e?.clientY != null) setRailGhostPos({ x: e.clientX, y: e.clientY });
    clearTimeout(railPressTimerRef.current);
    railPressTimerRef.current = setTimeout(() => setRailDragId(id), 280);
  };

  const endRailHold = () => {
    clearTimeout(railPressTimerRef.current);
    railPressTimerRef.current = null;
    setRailDragId(null);
  };
  const openByFolder = (folderId) => {
    const scope = collectFolderScopeIds(folderId);
    return allOpenTasks.filter(task => scope.has(task.folderId || ROOT_MY_LIFE_ID)).length;
  };
  const applyTaskPreset = (key, value = "") => {
    setTaskBoardPreset({ key, value, ts: Date.now() });
    setSidebarSelection({ type: null, id: null });
    if (key === "today") {
      setTab("today");
      setTodayFocusDate(todayDateKey);
      return;
    }
    if (key === "summary") {
      setTab("stats");
      return;
    }
    if (key === "calendar") {
      setTab("calendar");
      return;
    }
    setTab("tasks");
    if (key === "folder") setActiveFolderId(value || ROOT_MY_LIFE_ID);
    else if (key === "all" || key === "next7" || key === "tag" || key === "completed" || key === "daily_focus" || key === "high_priority" || key === "no_date") setActiveFolderId("all");
  };

  const onDayStripMouseDown = (e) => {
    if (!dayStripRef.current) return;
    dayDragRef.current = { active: true, startX: e.clientX, scrollLeft: dayStripRef.current.scrollLeft, moved: false };
  };
  const onDayStripMouseMove = (e) => {
    const st = dayDragRef.current;
    if (!st.active || !dayStripRef.current) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 4) st.moved = true;
    dayStripRef.current.scrollLeft = st.scrollLeft - dx;
  };
  const onDayStripMouseUp = () => {
    if (dayDragRef.current.moved) {
      suppressDayClickRef.current = true;
      setTimeout(() => { suppressDayClickRef.current = false; }, 0);
    }
    dayDragRef.current.active = false;
  };
  const onDayStripTouchStart = (e) => {
    if (!dayStripRef.current || !e.touches?.length) return;
    const x = e.touches[0].clientX;
    dayDragRef.current = { active: true, startX: x, scrollLeft: dayStripRef.current.scrollLeft, moved: false };
  };
  const onDayStripTouchMove = (e) => {
    const st = dayDragRef.current;
    if (!st.active || !dayStripRef.current || !e.touches?.length) return;
    const dx = e.touches[0].clientX - st.startX;
    if (Math.abs(dx) > 4) st.moved = true;
    dayStripRef.current.scrollLeft = st.scrollLeft - dx;
  };
  const onDayStripTouchEnd = () => onDayStripMouseUp();

  const { allTagEntries, topTaskTags } = useMemo(() => {
    const safeOpenTasks = allOpenTasks || [];
    const safeCourses = S.courseDefs || [];
    const entries = [
      ...safeOpenTasks.flatMap(task => (task.tags || []).map(tag => String(tag || "").trim()).filter(Boolean)),
      ...safeCourses.flatMap(course => (course.tags || []).map(tag => String(tag || "").trim()).filter(Boolean))
    ];
    const tagCountMap = entries.reduce((acc, tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
      return acc;
    }, {});
    const tickTagColors = ["#8b5cf6", "#94a3b8", "#ec4899", "#fca5a5", "#22c55e", "#3b82f6", "#f59e0b"];
    const tags = Object.entries(tagCountMap)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 8)
      .map(([name, count], idx) => ({ name, count, color: tickTagColors[idx % tickTagColors.length] }));
    return { allTagEntries: entries, topTaskTags: tags };
  }, [allOpenTasks, S.courseDefs]);

  return {
    onResizeLeftStart, onResizeRightStart, handleStartNavPress, handleEndNavPress,
    moveBottomNavItem, toggleBottomNavItem, toggleHab, reorderRailIcons,
    beginRailHold, endRailHold, openByFolder, applyTaskPreset,
    onDayStripMouseDown, onDayStripMouseMove, onDayStripMouseUp,
    onDayStripTouchStart, onDayStripTouchMove, onDayStripTouchEnd,
    topTaskTags, allTagEntries
  };
}
