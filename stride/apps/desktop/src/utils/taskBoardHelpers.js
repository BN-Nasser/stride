import { toDateKey } from "./helpers";
import { nextOccurrence, isRepeating } from "@stride/shared";

export const getTaskStatus = (task) => task?.status || (task?.done ? "done" : "open");
export const isTaskDone = (task) => getTaskStatus(task) === "done";
export const isTaskOpen = (task) => getTaskStatus(task) === "open";
export const isToday = (d) => d === toDateKey();
export const isUpcoming = (d) => d > toDateKey();
export const isOverdue = (d) => (d || "") < toDateKey();

export const nextDateFromRepeat = (dateStr, repeatRule) => {
  if (!dateStr || repeatRule === "none") return dateStr;
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  if (repeatRule === "daily") d.setDate(d.getDate() + 1);
  if (repeatRule === "weekdays") {
    d.setDate(d.getDate() + 1);
    while (d.getDay() === 5) d.setDate(d.getDate() + 1); // weekend is Friday only; work week Sat-Thu
  }
  if (repeatRule === "weekly") d.setDate(d.getDate() + 7);
  if (repeatRule === "monthly") d.setMonth(d.getMonth() + 1);
  return toDateKey(d);
};

// Stage 7b Batch 2 (T08/T09): next occurrence for a repeating task. Tasks
// with a rich `repeatRule` go through the shared occurrence engine
// (yearly, completion-based, every-N, weekday sets, end by date/count);
// legacy string repeats keep the existing nextDateFromRepeat behavior.
// Returns the follow-up task object, or null when the repeat has ended.
export const nextRepeatingTask = (task, completedOn, newId, now = Date.now()) => {
  if (!task || !isRepeating(task)) return null;
  if (task.repeatRule) return nextOccurrence(task, completedOn, newId, now) || null;
  const nd = nextDateFromRepeat(task.dueDate, task.repeat);
  if (!nd || nd === task.dueDate) return null;
  return { ...task, id: newId, dueDate: nd, status: "open", done: false, createdAt: now };
};

export const isWithinNext7 = (d) => Boolean(d) && d >= toDateKey() && d <= toDateKey(new Date(Date.now() + 7 * 86400000));

export const isDueSoon = (task) => {
  if (!task?.dueDate || !isTaskOpen(task)) return false;
  const dueAt = new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`).getTime();
  const now = Date.now();
  return dueAt >= now && dueAt - now <= 24 * 60 * 60 * 1000;
};

export const parseTimeToMinutes = (timeStr) => {
  if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) return null;
  const [h, m] = timeStr.split(":").map(x => Number(x));
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return Math.max(0, Math.min(23, h)) * 60 + Math.max(0, Math.min(59, m));
};

export const minutesToTime = (mins) => {
  const safe = Math.max(0, Math.min((24 * 60) - 1, Math.round(mins || 0)));
  const h = String(Math.floor(safe / 60)).padStart(2, "0");
  const m = String(safe % 60).padStart(2, "0");
  return `${h}:${m}`;
};
