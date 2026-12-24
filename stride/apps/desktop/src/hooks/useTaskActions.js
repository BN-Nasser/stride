import { toggleSubDeep, removeSubDeep, addSubDeep, toggleCollapseDeep, patchSubDeep, findNextUndoneDeep, completeSubDeep, countSubDeep, flatSubsDeep } from "../utils/subtasks";
import { makeSubId, toDateKey } from "../utils/helpers";
import { trashTask } from "../utils/premiumTabs";

export function useTaskActions(S) {
  const {
    tasks, setTasks, TODAY,
    settings, setGentleTaskNotice, todayDateKey, todayFocusDate,
    longPressTimerRef, setDragTodayTaskId, selectedTaskForSidebar,
    setSidebarSelection, setTaskCtxMenu, setTaskCtxSubMenu,
    setTaskCtxCal, setTaskCtxConfirm, setTaskCtxCalMode, setTaskCtxCalMonth,
  } = S;

  const checkSubtasksCompletion = (task, newSubtasks) => {
    const allSubs = flatSubsDeep(newSubtasks);
    const allDone = allSubs.length > 0 && allSubs.every(s => s.done);
    if (allDone && !task.done) {
      setGentleTaskNotice(settings.lang === "ar" ? `أتممت "${task.title}" بالكامل!` : `"${task.title}" completed!`);
      return { ...task, subtasks: newSubtasks, done: true, completedOn: TODAY, completedAt: Date.now() };
    }
    return { ...task, subtasks: newSubtasks };
  };

  const deleteTask = (id) => {
    S.pushUndo && S.pushUndo({ tasks: [...tasks] });
    setTasks(p => (p || []).map(x => x.id === id ? trashTask(x) : x));
  };

  const toggleTaskDone = (id) => {
    S.pushUndo && S.pushUndo({ tasks: [...tasks] });
    let tTitle = "";
    let isNowDone = false;
    
    setTasks((prev) => {
      const list = prev || [];
      const task = list.find(x => x.id === id);
      if (!task) {
        console.warn(`DEBUG: Task ${id} not found for toggle.`);
        return list;
      }
      isNowDone = !task.done;
      tTitle = task.title;
      
      return list.map((t) => {
        if (t.id !== id) return t;
        return {
          ...t,
          done: isNowDone,
          completedOn: isNowDone ? TODAY : null,
          completedAt: isNowDone ? Date.now() : null,
        };
      });
    });

    if (isNowDone) {
      setGentleTaskNotice(settings.lang === "ar" ? `مهمة مكتملة: ${tTitle}` : `Task done: ${tTitle}`);
    } else {
      setGentleTaskNotice(null);
    }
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
      const nextDue = toDateKey(base);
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
    setTasks(prev => (prev || []).map(task => task.id === selectedTaskForSidebar.id ? trashTask(task) : task));
    setSidebarSelection({ type: null, id: null });
  };

  const toggleSidebarSubtask = (subId) => {
    if (!selectedTaskForSidebar) return;
    S.pushUndo && S.pushUndo({ tasks: [...tasks] });
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return checkSubtasksCompletion(task, toggleSubDeep(task.subtasks, subId));
    }));
  };

  const removeSubtaskFromTask = (taskId, subId) => {
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      return { ...task, subtasks: removeSubDeep(task.subtasks, subId) };
    }));
  };

  const removeSidebarSubtask = (subId) => {
    if (!selectedTaskForSidebar) return;
    removeSubtaskFromTask(selectedTaskForSidebar.id, subId);
  };

  const addSubtaskToTask = (taskId, title, parentSubId = null) => {
    const clean = (title || "").trim();
    if (!clean) return;
    const newSub = { id: makeSubId(), title: clean, done: false, subtasks: [], note: "", dueDate: "", priority: "none" };
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      return { ...task, subtasks: addSubDeep(task.subtasks, parentSubId, newSub) };
    }));
  };

  const toggleSubtask = (taskId, subId) => {
    S.pushUndo && S.pushUndo({ tasks: [...tasks] });
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      return checkSubtasksCompletion(task, toggleSubDeep(task.subtasks, subId));
    }));
  };

  const addSidebarSubtask = (parentSubId) => {
    const clean = (S.sidebarTaskSubInput || "").trim();
    if (!clean || !selectedTaskForSidebar) return;
    addSubtaskToTask(selectedTaskForSidebar.id, clean, parentSubId);
    S.setSidebarTaskSubInput("");
  };

  const toggleSidebarSubCollapse = (subId) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: toggleCollapseDeep(task.subtasks, subId) };
    }));
  };

  const patchSubtaskInTask = (taskId, subId, patch) => {
    S.pushUndo && S.pushUndo({ tasks: [...tasks] });
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      return checkSubtasksCompletion(task, patchSubDeep(task.subtasks, subId, patch));
    }));
  };

  const patchSidebarSubtask = (subId, patch) => {
    if (!selectedTaskForSidebar) return;
    patchSubtaskInTask(selectedTaskForSidebar.id, subId, patch);
  };

  const updateTask = (taskId, patch) => {
    setTasks(prev => (prev || []).map(task => (task.id === taskId ? { ...task, ...patch } : task)));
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

  const reorderSubtasksInTask = (taskId, fromId, toId) => {
    if (fromId === toId) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      const reorderInList = (list) => {
        const arr = [...(list || [])];
        const fi = arr.findIndex(x => x.id === fromId);
        const ti = arr.findIndex(x => x.id === toId);
        if (fi >= 0 && ti >= 0) {
          const [m] = arr.splice(fi, 1);
          arr.splice(ti, 0, m);
          return arr;
        }
        return arr.map(item => ({
          ...item,
          subtasks: item.subtasks?.length ? reorderInList(item.subtasks) : item.subtasks
        }));
      };
      return { ...task, subtasks: reorderInList(task.subtasks) };
    }));
  };

  return {
    deleteTask, toggleTaskDone, completeNextSubtaskForTask, reorderTodayTasks,
    startTodayTaskPress, endTodayTaskPress, patchSidebarTask, toggleSidebarTaskDone,
    pinSidebarTask, duplicateSidebarTask, deleteSidebarTask, toggleSidebarSubtask,
    removeSidebarSubtask, addSidebarSubtask, toggleSidebarSubCollapse,
    patchSidebarSubtask, openTaskCtxMenu, toggleSubtask, addSubtaskToTask,
    removeSubtaskFromTask, patchSubtaskInTask, updateTask, reorderSubtasksInTask
  };
}
