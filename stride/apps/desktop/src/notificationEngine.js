const LAST_SENT_KEY = "mlpv4_notification_last_sent_v1";
const MAX_NOTIFICATION_STORE = 50;

export const NOTIFICATION_TYPE_META = {
  overdue: { icon: "alert-circle", color: "#f97316", label: "Overdue" },
  reminder: { icon: "bell", color: "#38bdf8", label: "Reminder" },
  habit: { icon: "flame", color: "#22c55e", label: "Habit" },
  sync: { icon: "refresh-cw", color: "#a855f7", label: "Sync" },
  summary: { icon: "bar-chart-3", color: "#f59e0b", label: "Summary" },
};

const TYPE_ORDER = ["overdue", "reminder", "habit", "sync", "summary"];

function safeJsonParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function safeJsonStringify(value, fallback = "{}") {
  try {
    return JSON.stringify(value ?? null);
  } catch {
    return fallback;
  }
}

export function getTodayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseTimeString(timeValue, fallback = "09:00") {
  const source = String(timeValue || fallback);
  const [hoursValue, minutesValue] = source.split(":").map(Number);
  const hours = Number.isFinite(hoursValue) ? Math.max(0, Math.min(23, hoursValue)) : 9;
  const minutes = Number.isFinite(minutesValue) ? Math.max(0, Math.min(59, minutesValue)) : 0;
  return { hours, minutes };
}

function hasReachedTime(timeValue, now = new Date()) {
  const { hours, minutes } = parseTimeString(timeValue);
  const scheduled = new Date(now);
  scheduled.setHours(hours, minutes, 0, 0);
  return now.getTime() >= scheduled.getTime();
}

export function getNextOccurrenceDelay(timeValue, now = new Date()) {
  const { hours, minutes } = parseTimeString(timeValue);
  const nextRun = new Date(now);
  nextRun.setHours(hours, minutes, 0, 0);
  if (nextRun.getTime() <= now.getTime()) {
    nextRun.setDate(nextRun.getDate() + 1);
  }
  return Math.max(0, nextRun.getTime() - now.getTime());
}

export function getNextRecurringDelay(minutes, now = new Date()) {
  return Math.max(1_000, Number(minutes || 0) * 60_000);
}

export function normalizeNotificationEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const type = TYPE_ORDER.includes(entry.type) ? entry.type : "reminder";
  const meta = NOTIFICATION_TYPE_META[type] || NOTIFICATION_TYPE_META.reminder;
  return {
    id: entry.id || `notif_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    title: String(entry.title || "Notification"),
    body: String(entry.body || ""),
    type,
    timestamp: Number(entry.timestamp || entry.createdAt || Date.now()),
    read: Boolean(entry.read),
    readAt: entry.readAt || null,
    icon: entry.icon || meta.icon,
    accentColor: entry.accentColor || meta.color,
    source: entry.source || "system",
  };
}

export function appendNotification(prev, entry) {
  const nextEntry = normalizeNotificationEntry(entry);
  if (!nextEntry) return prev || [];
  const current = Array.isArray(prev) ? prev : [];
  return [nextEntry, ...current].slice(0, MAX_NOTIFICATION_STORE);
}

function readSentMap() {
  return safeJsonParse(localStorage.getItem(LAST_SENT_KEY), {});
}

function writeSentMap(map) {
  try {
    localStorage.setItem(LAST_SENT_KEY, safeJsonStringify(map, "{}"));
  } catch {
    // Ignore storage failures.
  }
}

function shouldSend(type, signature) {
  const sentMap = readSentMap();
  const last = sentMap[type];
  if (last && last.signature === signature) return false;
  return true;
}

function recordSent(type, signature) {
  const sentMap = readSentMap();
  sentMap[type] = { signature, at: Date.now() };
  writeSentMap(sentMap);
}

function collectTaskIds(tasks, filterFn) {
  return (Array.isArray(tasks) ? tasks : [])
    .filter(filterFn)
    .map((task) => String(task.id || task.title || task.dueDate || "task"))
    .sort();
}

function computeOverdue(tasks, todayKey) {
  const overdueTasks = (Array.isArray(tasks) ? tasks : []).filter((task) => {
    if (!task || task.done) return false;
    if (!task.dueDate) return false;
    return String(task.dueDate) < String(todayKey);
  });
  return {
    count: overdueTasks.length,
    ids: overdueTasks.map((task) => String(task.id || task.title || task.dueDate || "task")).sort(),
  };
}

function computeToday(tasks, todayKey) {
  const pendingToday = (Array.isArray(tasks) ? tasks : []).filter((task) => {
    if (!task || task.done) return false;
    return String(task.dueDate || "") === String(todayKey);
  });
  return {
    count: pendingToday.length,
    ids: pendingToday.map((task) => String(task.id || task.title || task.dueDate || "task")).sort(),
  };
}

function computeHabitRemaining(habitDefs, habitCalendar, todayKey, isHabitDone) {
  const completedToday = (habitCalendar && typeof habitCalendar === "object" && habitCalendar[todayKey]) || {};
  // The caller injects the one done-rule (habitValueDone with the habit target) so a partial
  // measured amount still counts as remaining. Fallback without it is the legacy truthy read.
  const doneFn = typeof isHabitDone === "function" ? isHabitDone : (habit) => Boolean(completedToday[habit.id]);
  const remaining = (Array.isArray(habitDefs) ? habitDefs : []).filter((habit) => {
    if (!habit || habit.id === "recovery") return false;
    return !doneFn(habit, completedToday, todayKey);
  });
  return {
    count: remaining.length,
    ids: remaining.map((habit) => String(habit.id || habit.nameEn || habit.name || "habit")).sort(),
  };
}

function computeDailySummary(tasks, todayKey) {
  const todayTasks = (Array.isArray(tasks) ? tasks : []).filter((task) => String(task?.dueDate || "") === String(todayKey));
  const completed = todayTasks.filter((task) => Boolean(task.done) || String(task.completedOn || "") === String(todayKey)).length;
  return {
    total: todayTasks.length,
    completed,
    ids: todayTasks.map((task) => String(task.id || task.title || task.dueDate || "task")).sort(),
  };
}

function createNotifier({ notifyNative, settings }) {
  return async (payload) => {
    if (settings?.enableOsNotifications === false) return { ok: false, skipped: true };
    if (typeof notifyNative !== "function") return { ok: false, skipped: true };
    return notifyNative(payload);
  };
}

export function createNotificationEngine({
  getSettings,
  getTasks,
  getHabitDefs,
  getHabitCalendar,
  isHabitDone,
  getTodayKeyFn,
  pushNotification,
  notifyNative,
}) {
  const timers = new Set();
  const notify = createNotifier({ notifyNative, settings: getSettings?.() });
  let stopped = false;

  const clearTimers = () => {
    for (const timerId of timers) clearTimeout(timerId);
    timers.clear();
  };

  const stop = () => {
    stopped = true;
    clearTimers();
  };

  const schedule = (delay, fn) => {
    if (stopped) return null;
    const timerId = setTimeout(async () => {
      timers.delete(timerId);
      if (stopped) return;
      try {
        await fn();
      } finally {
        // no-op; fn is responsible for re-scheduling if needed
      }
    }, Math.max(0, delay));
    timers.add(timerId);
    return timerId;
  };

  const emit = async ({ type, title, body, os = true, silent = false, signature }) => {
    const settings = getSettings?.() || {};
    if (!signature) signature = `${type}:${title}:${body}`;
    if (!shouldSend(type, signature)) return false;
    recordSent(type, signature);
    const entry = normalizeNotificationEntry({
      type,
      title,
      body,
      timestamp: Date.now(),
      read: false,
      source: os ? "os" : "in-app",
    });
    if (pushNotification) {
      pushNotification(entry);
    }
    if (os && settings?.enableOsNotifications !== false) {
      await notify({ title, body, silent, type });
    }
    return true;
  };

  const runOverdue = async () => {
    const settings = getSettings?.() || {};
    const tasks = getTasks?.() || [];
    const todayKey = typeof getTodayKeyFn === "function" ? getTodayKeyFn() : getTodayKey();
    const { count, ids } = computeOverdue(tasks, todayKey);
    if (!count || settings?.overdueTaskAlerts === false) return;
    await emit({
      type: "overdue",
      title: `You have ${count} overdue tasks`,
      body: count === 1 ? "One task is overdue." : "These tasks need attention.",
      os: true,
      signature: `overdue:${todayKey}:${count}:${ids.join("|")}`,
    });
  };

  const runMorningReminder = async () => {
    const settings = getSettings?.() || {};
    const tasks = getTasks?.() || [];
    const todayKey = typeof getTodayKeyFn === "function" ? getTodayKeyFn() : getTodayKey();
    if (settings?.morningReminderEnabled === false) return;
    const { count, ids } = computeToday(tasks, todayKey);
    if (!count) return;
    await emit({
      type: "reminder",
      title: `You have ${count} tasks planned for today`,
      body: "Your schedule is ready for the day.",
      os: true,
      signature: `morning:${todayKey}:${count}:${ids.join("|")}`,
    });
  };

  const runHabitReminder = async () => {
    const settings = getSettings?.() || {};
    const habitDefs = getHabitDefs?.() || [];
    const habitCalendar = getHabitCalendar?.() || {};
    const todayKey = typeof getTodayKeyFn === "function" ? getTodayKeyFn() : getTodayKey();
    if (settings?.habitReminderEnabled === false) return;
    const { count, ids } = computeHabitRemaining(habitDefs, habitCalendar, todayKey, isHabitDone);
    if (!count) return;
    await emit({
      type: "habit",
      title: `${count} habits remaining today`,
      body: "Keep your streak going.",
      os: true,
      signature: `habit:${todayKey}:${count}:${ids.join("|")}`,
    });
  };

  const runDailySummary = async () => {
    const settings = getSettings?.() || {};
    const tasks = getTasks?.() || [];
    const todayKey = typeof getTodayKeyFn === "function" ? getTodayKeyFn() : getTodayKey();
    if (settings?.dailySummaryEnabled === false) return;
    const { completed, total, ids } = computeDailySummary(tasks, todayKey);
    if (!total) return;
    await emit({
      type: "summary",
      title: `Great day! You completed ${completed}/${total} tasks today`,
      body: "Daily progress snapshot is ready.",
      os: true,
      signature: `summary:${todayKey}:${completed}:${total}:${ids.join("|")}`,
    });
  };

  const scheduleRecurringOverdue = () => {
    schedule(getNextRecurringDelay(30), async () => {
      await runOverdue();
      if (!stopped) scheduleRecurringOverdue();
    });
  };

  const scheduleDaily = (timeValue, runner, signatureKey) => {
    schedule(getNextOccurrenceDelay(timeValue), async () => {
      await runner();
      if (!stopped) scheduleDaily(timeValue, runner, signatureKey);
    });
  };

  const start = () => {
    const settings = getSettings?.() || {};
    stopped = false;
    clearTimers();
    void runOverdue();
    if (hasReachedTime(settings?.morningReminderTime || "09:00")) void runMorningReminder();
    if (hasReachedTime(settings?.habitReminderTime || "20:00")) void runHabitReminder();
    if (hasReachedTime(settings?.dailySummaryTime || "22:00")) void runDailySummary();
    scheduleRecurringOverdue();
    scheduleDaily(settings?.morningReminderTime || "09:00", runMorningReminder, "morning");
    scheduleDaily(settings?.habitReminderTime || "20:00", runHabitReminder, "habit");
    scheduleDaily(settings?.dailySummaryTime || "22:00", runDailySummary, "summary");
  };

  const notifySyncSuccess = async () => {
    const settings = getSettings?.() || {};
    const todayKey = typeof getTodayKeyFn === "function" ? getTodayKeyFn() : getTodayKey();
    if (settings?.syncNotificationsEnabled === false) return;
    await emit({
      type: "sync",
      title: "Synced successfully",
      body: "Your latest changes are saved.",
      os: false,
      silent: true,
      signature: `sync-success:${todayKey}`,
    });
  };

  const notifySyncFailure = async (errorMessage = "Sync failed") => {
    const settings = getSettings?.() || {};
    const todayKey = typeof getTodayKeyFn === "function" ? getTodayKeyFn() : getTodayKey();
    if (settings?.syncNotificationsEnabled === false) return;
    await emit({
      type: "sync",
      title: "Sync failed — check your connection",
      body: String(errorMessage || "Please try again.").slice(0, 120),
      os: true,
      silent: false,
      signature: `sync-failed:${todayKey}:${String(errorMessage || "").slice(0, 60)}`,
    });
  };

  return {
    start,
    stop,
    emit,
    notifySyncSuccess,
    notifySyncFailure,
  };
}
