import { toggleSubDeep, removeSubDeep, addSubDeep, toggleCollapseDeep, patchSubDeep, findNextUndoneDeep, completeSubDeep, countSubDeep, flatSubsDeep } from "../utils/subtasks";
import { makeSubId, toDateKey } from "../utils/helpers";

export function useTaskActions(S: any) {
  const {
    tasks, setTasks, TODAY,
    settings, setGentleTaskNotice, todayDateKey, todayFocusDate,
    selectedTaskForSidebar,
    setSidebarSelection,
    pushUndo,
  } = S;

  const checkSubtasksCompletion = (task: any, newSubtasks: any[]) => {
    const allSubs = flatSubsDeep(newSubtasks);
    const allDone = allSubs.length > 0 && allSubs.every((s: any) => s.done);
    if (allDone && !task.done) {
      setGentleTaskNotice(settings.lang === "ar" ? `🎉 أتممت "${task.title}" بالكامل!` : `🎉 "${task.title}" completed!`);
      return { ...task, subtasks: newSubtasks, done: true, completedOn: TODAY, completedAt: Date.now() };
    }
    return { ...task, subtasks: newSubtasks };
  };

  const deleteTask = (id: string) => {
    if (pushUndo) pushUndo({ tasks: [...tasks] });
    setTasks((p: any[]) => (p || []).filter((x: any) => x.id !== id));
  };

  const toggleTaskDone = (id: string) => {
    if (pushUndo) pushUndo({ tasks: [...tasks] });
    let tTitle = "";
    let isNowDone = false;
    
    setTasks((prev: any[]) => {
      const list = prev || [];
      const task = list.find((x: any) => x.id === id);
      if (!task) return list;
      isNowDone = !task.done;
      tTitle = task.title;
      
      return list.map((t: any) => {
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

  const completeNextSubtaskForTask = (taskId: string) => {
    let nextMessage = "";
    setTasks((prev: any[]) => (prev || []).map((task: any) => {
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

  const reorderTodayTasks = (fromId: string, toId: string) => {
    if (!fromId || !toId || fromId === toId) return;
    setTasks((prev: any[]) => {
      const src = [...(prev || [])];
      const day = src.filter((t: any) => t.dueDate === todayFocusDate).sort((a: any, b: any) => (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0));
      const fromIdx = day.findIndex((t: any) => t.id === fromId);
      const toIdx = day.findIndex((t: any) => t.id === toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [m] = day.splice(fromIdx, 1);
      day.splice(toIdx, 0, m);
      const orderMap = new Map(day.map((t: any, i: number) => [t.id, i + 1]));
      return src.map((t: any) => orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id) } : t);
    });
  };

  const patchSidebarTask = (patch: any) => {
    if (!selectedTaskForSidebar) return;
    setTasks((prev: any[]) => (prev || []).map((task: any) => task.id === selectedTaskForSidebar.id ? { ...task, ...patch } : task));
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
    const copy = { 
      ...selectedTaskForSidebar, 
      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, 
      done: false, completedOn: null, completedAt: null, createdAt: Date.now() 
    };
    setTasks((prev: any[]) => [copy, ...(prev || [])]);
    setSidebarSelection({ type: "task", id: copy.id });
  };

  const deleteSidebarTask = () => {
    if (!selectedTaskForSidebar) return;
    setTasks((prev: any[]) => (prev || []).filter((task: any) => task.id !== selectedTaskForSidebar.id));
    setSidebarSelection({ type: null, id: null });
  };

  const toggleSidebarSubtask = (subId: string) => {
    if (!selectedTaskForSidebar) return;
    if (pushUndo) pushUndo({ tasks: [...tasks] });
    setTasks((prev: any[]) => (prev || []).map((task: any) => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return checkSubtasksCompletion(task, toggleSubDeep(task.subtasks, subId));
    }));
  };

  const removeSubtaskFromTask = (taskId: string, subId: string) => {
    setTasks((prev: any[]) => (prev || []).map((task: any) => {
      if (task.id !== taskId) return task;
      return { ...task, subtasks: removeSubDeep(task.subtasks, subId) };
    }));
  };

  const addSubtaskToTask = (taskId: string, title: string, parentSubId: string | null = null) => {
    const clean = (title || "").trim();
    if (!clean) return;
    const newSub = { id: makeSubId(), title: clean, done: false, subtasks: [], note: "", dueDate: "", priority: "none" };
    setTasks((prev: any[]) => (prev || []).map((task: any) => {
      if (task.id !== taskId) return task;
      return { ...task, subtasks: addSubDeep(task.subtasks, parentSubId as any, newSub) };
    }));
  };

  const toggleSubtask = (taskId: string, subId: string) => {
    if (pushUndo) pushUndo({ tasks: [...tasks] });
    setTasks((prev: any[]) => (prev || []).map((task: any) => {
      if (task.id !== taskId) return task;
      return checkSubtasksCompletion(task, toggleSubDeep(task.subtasks, subId));
    }));
  };

  const toggleSidebarSubCollapse = (subId: string) => {
    if (!selectedTaskForSidebar) return;
    setTasks((prev: any[]) => (prev || []).map((task: any) => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: toggleCollapseDeep(task.subtasks, subId) };
    }));
  };

  const patchSubtaskInTask = (taskId: string, subId: string, patch: any) => {
    if (pushUndo) pushUndo({ tasks: [...tasks] });
    setTasks((prev: any[]) => (prev || []).map((task: any) => {
      if (task.id !== taskId) return task;
      return checkSubtasksCompletion(task, patchSubDeep(task.subtasks, subId, patch));
    }));
  };

  const updateTask = (taskId: string, patch: any) => {
    setTasks((prev: any[]) => (prev || []).map((task: any) => (task.id === taskId ? { ...task, ...patch } : task)));
  };

  // NEW: Task creation with all fields
  const addTask = (taskData: any) => {
    const id = `task_${Date.now()}`;
    const newTask = {
      id,
      title: taskData.title || "",
      folderId: taskData.folderId || S.ROOT_MY_LIFE_ID,
      pageId: taskData.pageId || null,
      priority: taskData.priority || "medium",
      taskType: taskData.taskType || "personal",
      startDate: taskData.startDate || TODAY,
      dueDate: taskData.dueDate || TODAY,
      dueTime: taskData.dueTime || "",
      repeat: taskData.repeat || "none",
      reminder: taskData.reminder || "none",
      estimateMin: taskData.estimateMin || 25,
      tags: taskData.tags || [],
      subtasks: taskData.subtasks || [],
      note: taskData.note || "",
      location: taskData.location || "",
      pinned: taskData.pinned || false,
      done: false,
      createdAt: Date.now(),
      iconKey: taskData.iconKey || null,
    };
    setTasks((prev: any[]) => [newTask, ...(prev || [])]);
    return id;
  };

  // NEW: Start/end press for drag
  const longPressTimerRef = { current: null as any };
  
  const startTodayTaskPress = (taskId: string, setDragTodayTaskId: (id: string | null) => void) => {
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => setDragTodayTaskId(taskId), 280);
  };

  const endTodayTaskPress = (setDragTodayTaskId: (id: string | null) => void) => {
    clearTimeout(longPressTimerRef.current);
    setTimeout(() => setDragTodayTaskId(null), 100);
  };

  return {
    deleteTask, toggleTaskDone, completeNextSubtaskForTask, reorderTodayTasks,
    patchSidebarTask, toggleSidebarTaskDone,
    pinSidebarTask, duplicateSidebarTask, deleteSidebarTask, toggleSidebarSubtask,
    toggleSidebarSubCollapse, toggleSubtask, addSubtaskToTask,
    removeSubtaskFromTask, patchSubtaskInTask, updateTask,
    addTask, startTodayTaskPress, endTodayTaskPress,
  };
}
