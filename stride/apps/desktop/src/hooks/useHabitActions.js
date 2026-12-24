import { habitValueDone } from "@stride/shared";

export function useHabitActions(S) {
  const {
    setHabitDefs, habitDefs, setHabits, setHabHist,
    newHabitInlineName, setNewHabitInlineName, activeFolderId, ROOT_MY_LIFE_ID,
    ROOT_CONTENT_FOLDER_ID, ACCENTS, settings, icons, setIcons,
    editingHabitId, setEditingHabitId, editingHabitName, setEditingHabitName,
    habitEditorId, setHabitEditorId, habitEditorDraft, setHabitEditorDraft,
    habHist, TODAY, toDateKey,
  } = S;
  // Done-ness of a stored day value goes through the shared rule (amount >= target, legacy truthiness otherwise).
  const targetOf = (hid) => (habitDefs || []).find(h => h.id === hid)?.target;

  const streakFn = (hid) => {
    let streak = 0;
    let d = new Date(`${TODAY}T00:00:00`);
    while (true) {
      const k = toDateKey(d);
      if (habitValueDone((habHist[k] || {})[hid], targetOf(hid))) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  };

  const addHabit = (name, folderId = ROOT_CONTENT_FOLDER_ID) => {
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
    setHabitDefs(p => [...p, habit]);
  };

  const addInlineHabit = () => {
    const v = (newHabitInlineName || "").trim();
    if (!v) return;
    addHabit(v, activeFolderId || ROOT_MY_LIFE_ID);
    setNewHabitInlineName("");
  };

  const renameHabit = (hid, name) => setHabitDefs(p => p.map(h => h.id === hid ? { ...h, nameEn: name, nameAr: name } : h));

  const startHabitRename = (hid, currentName) => {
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

  const openHabitEditor = (habit) => {
    if (!habit) return;
    setHabitEditorId(habit.id);
    setHabitEditorDraft({
      name: settings.lang === "ar" ? (habit.nameAr || habit.nameEn || habit.name) : (habit.nameEn || habit.nameAr || habit.name),
      targetDays: Number(habit.targetDays) || 7,
      amountTarget: Number(habit.target) > 0 ? String(habit.target) : "",
      amountUnit: habit.unit || "",
      color: habit.color || "#10b981",
      iconKey: icons[habit.iconKey] || icons.habit_generic || "check-circle",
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
    setHabitEditorDraft({ name: "", targetDays: 7, amountTarget: "", amountUnit: "", color: "#10b981", iconKey: "", duration: "forever", durationDays: null, startDate: null, reminderEnabled: false, reminderTime: "08:00", reminderDays: [0, 1, 2, 3, 4, 5, 6], reminderSound: "default", note: "" });
  };

  const saveHabitEditor = () => {
    if (!habitEditorId) return;
    const name = (habitEditorDraft.name || "").trim();
    if (!name) return;
    // Optional measured target + unit live in the same habitDefs entry; an empty/invalid target removes both keys.
    const amountTarget = Number(habitEditorDraft.amountTarget);
    const measured = Number.isFinite(amountTarget) && amountTarget > 0 ? Math.min(amountTarget, 1000000) : 0;
    const amountUnit = String(habitEditorDraft.amountUnit || "").trim().slice(0, 16);
    setHabitDefs(prev => (prev || []).map(h => h.id === habitEditorId ? (({ target: _t, unit: _u, ...rest }) => ({
      ...rest,
      ...(measured ? { target: measured, ...(amountUnit ? { unit: amountUnit } : {}) } : {}),
    }))({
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
    }) : h));
    const baseHabit = (habitDefs || []).find(h => h.id === habitEditorId);
    if (baseHabit?.iconKey) {
      setIcons(prev => ({ ...prev, [baseHabit.iconKey]: habitEditorDraft.iconKey || prev[baseHabit.iconKey] }));
    }
    closeHabitEditor();
  };

  const deleteHabit = (hid) => {
    setHabitDefs(p => p.map(h => h.id === hid ? { ...h, trashedAt: Date.now() } : h));
    return; // history stays so Restore brings the habit back whole
    setHabitDefs(p => p.filter(h => h.id !== hid));
    setHabits(p => {
      const next = {};
      Object.entries(p || {}).forEach(([day, obj]) => { const n = { ...(obj || {}) }; delete n[hid]; next[day] = n; });
      return next;
    });
    setHabHist(p => {
      const next = {};
      Object.entries(p || {}).forEach(([day, obj]) => { const n = { ...(obj || {}) }; delete n[hid]; next[day] = n; });
      return next;
    });
  };

  return {
    addHabit, addInlineHabit, renameHabit,
    startHabitRename, commitHabitRename, cancelHabitRename,
    openHabitEditor, closeHabitEditor, saveHabitEditor,
    deleteHabit, streakFn,
  };
}
