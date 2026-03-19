import { toDateKey } from "./helpers";
import { TODAY } from "../config/appData";

export const getTaskStatus = (task) => task?.status || (task?.done ? "done" : "open");
export const isTaskDone = (task) => getTaskStatus(task) === "done";
export const isTaskOpen = (task) => getTaskStatus(task) === "open";
export const isToday = (d) => d === TODAY;
export const isUpcoming = (d) => d > TODAY;
export const isOverdue = (d) => (d || "") < TODAY;

export const nextDateFromRepeat = (dateStr, repeatRule) => {
  if (!dateStr || repeatRule === "none") return dateStr;
  const d = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(d.getTime())) return dateStr;
  if (repeatRule === "daily") d.setDate(d.getDate() + 1);
  if (repeatRule === "weekdays") {
    d.setDate(d.getDate() + 1);
    while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1);
  }
  if (repeatRule === "weekly") d.setDate(d.getDate() + 7);
  if (repeatRule === "monthly") d.setMonth(d.getMonth() + 1);
  return toDateKey(d);
};

export const next7DateKey = toDateKey(new Date(Date.now() + 7 * 86400000));
export const isWithinNext7 = (d) => Boolean(d) && d >= TODAY && d <= next7DateKey;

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
