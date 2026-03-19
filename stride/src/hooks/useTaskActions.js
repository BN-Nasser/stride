export function useTaskActions(S) {
  const {
    setTasks, TODAY, findNextUndoneDeep, completeSubDeep, countSubDeep,
    settings, setGentleTaskNotice, todayDateKey, todayFocusDate,
    longPressTimerRef, setDragTodayTaskId, selectedTaskForSidebar,
    setSidebarSelection, makeSubId, toggleSubDeep, removeSubDeep, addSubDeep,
    toggleCollapseDeep, patchSubDeep, setTaskCtxMenu, setTaskCtxSubMenu,
    setTaskCtxCal, setTaskCtxConfirm, setTaskCtxCalMode, setTaskCtxCalMonth,
  } = S;

  const deleteTask = (id) => setTasks(p => (p || []).filter(x => x.id !== id));

  const toggleTaskDone = (id) => {
    setTasks((prev) => (prev || []).map((task) => {
      if (task.id !== id) return task;
      const nextDone = !task.done;
      return {
        ...task,
        done: nextDone,
        completedOn: nextDone ? TODAY : null,
        completedAt: nextDone ? Date.now() : null,
      };
    }));
  };

  const completeNextSubtaskForTask = (taskId) => {
    let nextMessage = "";
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      const nextUndone = findNextUndoneDeep(task.subtasks);
      if (!nextUndone) return task;
      const newSubs = completeSubDeep(task.subtasks, nextUndone.id);
      const remaining = countSubDeep(newSubs);

      if (remaining.total - remaining.done === 0) {
        nextMessage = settings.lang === "ar" ? `رائع! أنهيت ${task.title}` : `Great job! You finished ${task.title}`;
        return { ...task, subtasks: newSubs, done: true, completedOn: TODAY, completedAt: Date.now() };
      }

      const base = new Date(`${task.dueDate || todayDateKey}T00:00:00`);
      base.setDate(base.getDate() + 1);
      const nextDue = S.toDateKey(base);
      nextMessage = settings.lang === "ar" ? `تقدم ممتاز. تم تأجيل "${task.title}" إلى ${nextDue}` : `Nice progress. "${task.title}" moved to ${nextDue}`;
      return { ...task, subtasks: newSubs, dueDate: nextDue };
    }));
    if (nextMessage) setGentleTaskNotice(nextMessage);
  };

  const reorderTodayTasks = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    setTasks(prev => {
      const src = [...(prev || [])];
      const day = src.filter(t => t.dueDate === todayFocusDate).sort((a, b) => (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0));
      const fromIdx = day.findIndex(t => t.id === fromId);
      const toIdx = day.findIndex(t => t.id === toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [m] = day.splice(fromIdx, 1);
      day.splice(toIdx, 0, m);
      const orderMap = new Map(day.map((t, i) => [t.id, i + 1]));
      return src.map(t => orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id) } : t);
    });
  };

  const startTodayTaskPress = (taskId) => {
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => setDragTodayTaskId(taskId), 280);
  };

  const endTodayTaskPress = () => {
    clearTimeout(longPressTimerRef.current);
  };

  const patchSidebarTask = (patch) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => task.id === selectedTaskForSidebar.id ? { ...task, ...patch } : task));
  };

  const toggleSidebarTaskDone = () => {
    if (!selectedTaskForSidebar) return;
    const nextDone = !selectedTaskForSidebar.done;
    patchSidebarTask({
      done: nextDone,
      completedOn: nextDone ? TODAY : null,
      completedAt: nextDone ? Date.now() : null,
    });
  };

  const pinSidebarTask = () => {
    if (!selectedTaskForSidebar) return;
    patchSidebarTask({ pinned: !selectedTaskForSidebar.pinned });
  };

  const duplicateSidebarTask = () => {
    if (!selectedTaskForSidebar) return;
    const copy = { ...selectedTaskForSidebar, id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, done: false, completedOn: null, completedAt: null, createdAt: Date.now() };
    setTasks(prev => [copy, ...(prev || [])]);
    setSidebarSelection({ type: "task", id: copy.id });
  };

  const deleteSidebarTask = () => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).filter(task => task.id !== selectedTaskForSidebar.id));
    setSidebarSelection({ type: null, id: null });
  };

  const toggleSidebarSubtask = (subId) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: toggleSubDeep(task.subtasks, subId) };
    }));
  };

  const removeSidebarSubtask = (subId) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: removeSubDeep(task.subtasks, subId) };
    }));
  };

  const addSidebarSubtask = (parentSubId) => {
    const clean = (S.sidebarTaskSubInput || "").trim();
    if (!clean || !selectedTaskForSidebar) return;
    const newSub = { id: makeSubId(), title: clean, done: false, subtasks: [], note: "", dueDate: "", priority: "none" };
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: addSubDeep(task.subtasks, parentSubId || null, newSub) };
    }));
    S.setSidebarTaskSubInput("");
  };

  const toggleSidebarSubCollapse = (subId) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: toggleCollapseDeep(task.subtasks, subId) };
    }));
  };

  const patchSidebarSubtask = (subId, patch) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: patchSubDeep(task.subtasks, subId, patch) };
    }));
  };

  const openTaskCtxMenu = (e, taskId) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setTaskCtxMenu({ id: taskId, x: rect.left, y: rect.bottom + 4 });
    setTaskCtxSubMenu(null);
    setTaskCtxCal(false);
    setTaskCtxConfirm(null);
    setTaskCtxCalMode(null);
    setTaskCtxCalMonth(new Date());
  };

  return {
    deleteTask, toggleTaskDone, completeNextSubtaskForTask, reorderTodayTasks,
    startTodayTaskPress, endTodayTaskPress, patchSidebarTask, toggleSidebarTaskDone,
    pinSidebarTask, duplicateSidebarTask, deleteSidebarTask, toggleSidebarSubtask,
    removeSidebarSubtask, addSidebarSubtask, toggleSidebarSubCollapse,
    patchSidebarSubtask, openTaskCtxMenu
  };
}
