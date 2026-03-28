export function useHabitActions(S: any) {
  const {
    setHabitDefs, habitDefs, setHabits, setHabHist,
    newHabitInlineName, setNewHabitInlineName, activeFolderId, ROOT_MY_LIFE_ID,
    ROOT_CONTENT_FOLDER_ID, ACCENTS, settings, icons, setIcons,
    editingHabitId, setEditingHabitId, editingHabitName, setEditingHabitName,
    habitEditorId, setHabitEditorId, habitEditorDraft, setHabitEditorDraft,
    habHist, TODAY, toDateKey,
  } = S;

  const streakFn = (hid: string) => {
    let streak = 0;
    let d = new Date(`${TODAY}T00:00:00`);
    while (true) {
      const k = toDateKey(d);
      if ((habHist[k] || {})[hid]) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  // Get week progress for a habit
  const getHabitWeekDone = (hid: string) => {
    const base = new Date(`${TODAY}T00:00:00`);
    const day = base.getDay();
    const diffToMonday = (day + 6) % 7;
    const weekStart = new Date(base);
    weekStart.setDate(base.getDate() - diffToMonday);
    let done = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const k = toDateKey(d);
      if ((habHist[k] || {})[hid]) done += 1;
    }
    return done;
  };

  const addHabit = (name: string, folderId = ROOT_CONTENT_FOLDER_ID) => {
    const id = `habit_${Date.now()}`;
    const habit = {
      id,
      nameEn: name,
      nameAr: name,
      iconKey: id,
      color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
      targetDays: 7,
      folderId,
    };
    setHabitDefs((p: any[]) => [...p, habit]);
  };

  const addInlineHabit = () => {
    const v = (newHabitInlineName || "").trim();
    if (!v) return;
    addHabit(v, activeFolderId || ROOT_MY_LIFE_ID);
    setNewHabitInlineName("");
  };

  const renameHabit = (hid: string, name: string) => setHabitDefs((p: any[]) => p.map((h: any) => h.id === hid ? { ...h, nameEn: name, nameAr: name } : h));

  const startHabitRename = (hid: string, currentName: string) => {
    setEditingHabitId(hid);
    setEditingHabitName(currentName || "");
  };

  const commitHabitRename = () => {
    const v = (editingHabitName || "").trim();
    if (!editingHabitId || !v) return;
    renameHabit(editingHabitId, v);
    setEditingHabitId(null);
    setEditingHabitName("");
  };

  const cancelHabitRename = () => {
    setEditingHabitId(null);
    setEditingHabitName("");
  };

  const openHabitEditor = (habit: any) => {
    if (!habit) return;
    setHabitEditorId(habit.id);
    setHabitEditorDraft({
      name: settings.lang === "ar" ? (habit.nameAr || habit.nameEn || habit.name) : (habit.nameEn || habit.nameAr || habit.name),
      targetDays: Number(habit.targetDays) || 7,
      color: habit.color || "#10b981",
      iconKey: icons[habit.iconKey] || icons.habit_generic || "✅",
      duration: habit.duration || "forever",
      durationDays: habit.durationDays || null,
      startDate: habit.startDate || null,
      reminderEnabled: !!habit.reminderEnabled,
      reminderTime: habit.reminderTime || "08:00",
      reminderDays: habit.reminderDays || [0, 1, 2, 3, 4, 5, 6],
      reminderSound: habit.reminderSound || "default",
      note: habit.note || "",
    });
  };

  const closeHabitEditor = () => {
    setHabitEditorId(null);
    setHabitEditorDraft({ name: "", targetDays: 7, color: "#10b981", iconKey: "", duration: "forever", durationDays: null, startDate: null, reminderEnabled: false, reminderTime: "08:00", reminderDays: [0, 1, 2, 3, 4, 5, 6], reminderSound: "default", note: "" });
  };

  const saveHabitEditor = () => {
    if (!habitEditorId) return;
    const name = (habitEditorDraft.name || "").trim();
    if (!name) return;
    setHabitDefs((prev: any[]) => (prev || []).map((h: any) => h.id === habitEditorId ? {
      ...h,
      nameEn: name,
      nameAr: name,
      targetDays: Math.max(1, Math.min(7, Number(habitEditorDraft.targetDays) || 7)),
      color: habitEditorDraft.color || h.color,
      duration: habitEditorDraft.duration,
      durationDays: habitEditorDraft.durationDays,
      startDate: habitEditorDraft.startDate,
      reminderEnabled: habitEditorDraft.reminderEnabled,
      reminderTime: habitEditorDraft.reminderTime,
      reminderDays: habitEditorDraft.reminderDays,
      reminderSound: habitEditorDraft.reminderSound,
      note: habitEditorDraft.note,
    } : h));
    const baseHabit = (habitDefs || []).find((h: any) => h.id === habitEditorId);
    if (baseHabit?.iconKey) {
      setIcons((prev: any) => ({ ...prev, [baseHabit.iconKey]: habitEditorDraft.iconKey || prev[baseHabit.iconKey] }));
    }
    closeHabitEditor();
  };

  const deleteHabit = (hid: string) => {
    setHabitDefs((p: any[]) => p.filter((h: any) => h.id !== hid));
    setHabits((p: any) => {
      const next: any = {};
      Object.entries(p || {}).forEach(([day, obj]: [string, any]) => { const n = { ...(obj || {}) }; delete n[hid]; next[day] = n; });
      return next;
    });
    setHabHist((p: any) => {
      const next: any = {};
      Object.entries(p || {}).forEach(([day, obj]: [string, any]) => { const n = { ...(obj || {}) }; delete n[hid]; next[day] = n; });
      return next;
    });
  };

  // NEW: Toggle habit for today
  const toggleHab = (hid: string, dateKey: string = TODAY) => {
    setHabits((prev: any) => {
      const dayObj = prev[dateKey] || {};
      const isDone = !!dayObj[hid];
      const nextDayObj = { ...dayObj, [hid]: !isDone };
      return { ...prev, [dateKey]: nextDayObj };
    });
    setHabHist((prev: any) => {
      const dayObj = prev[dateKey] || {};
      const isDone = !!dayObj[hid];
      const nextDayObj = { ...dayObj, [hid]: !isDone };
      return { ...prev, [dateKey]: nextDayObj };
    });
  };

  // NEW: Toggle habit for a specific date
  const toggleHabitForDate = (hid: string, dateKey: string) => {
    setHabHist((prev: any) => {
      const dayObj = prev[dateKey] || {};
      const isDone = !!dayObj[hid];
      const nextDayObj = { ...dayObj, [hid]: !isDone };
      return { ...prev, [dateKey]: nextDayObj };
    });
  };

  // NEW: Get habit stats
  const getHabitStats = (hid: string) => {
    const totalDays = Object.keys(habHist).length;
    let completedDays = 0;
    Object.values(habHist).forEach((day: any) => {
      if (day[hid]) completedDays++;
    });
    const streak = streakFn(hid);
    const weekDone = getHabitWeekDone(hid);
    return { totalDays, completedDays, streak, weekDone };
  };

  return {
    addHabit, addInlineHabit, renameHabit,
    startHabitRename, commitHabitRename, cancelHabitRename,
    openHabitEditor, closeHabitEditor, saveHabitEditor,
    deleteHabit, streakFn, getHabitWeekDone,
    toggleHab, toggleHabitForDate, getHabitStats,
  };
}
