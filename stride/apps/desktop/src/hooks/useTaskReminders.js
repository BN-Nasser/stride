import { useEffect, useRef } from "react";
import {
  DEFAULT_REMINDER_QUIET_HOURS,
  reminderCodesForTask,
  dueReminderCodesNow,
  reminderAlertKey,
  constantNagBucketNow,
  reminderSnoozeActive,
  normalizeReminderQuietHours,
  subtaskReminderStates,
} from "@stride/shared";

// Item 1 (T10/T11/Y12): reminder engine. Fires per-code alerts inside their
// window (incl. "at_end" after the due moment), a 10-minute constant nag while
// the task is open (quiet hours skip it), persisted snooze via the device-local
// prefs map, and an optional onReminderAction callback for the actionable popup.
//
// The decision logic is the pure exported taskReminderTick (node-testable: no
// clock, no window, no React): given the inputs it returns the alerts to emit
// and mutates the passed-in `reminded` Set exactly like the old inline loop.
// The hook below only owns the timer and the OS-facing side effects (notify,
// tone, voice, silent title, notification event, popup action callback).
export function taskReminderTick({ tasks, now, snoozeMap, quietHours, reminded, defaultNotifySound }) {
  const alerts = [];
  const snoozes = snoozeMap || {};
  const quiet = normalizeReminderQuietHours(quietHours || DEFAULT_REMINDER_QUIET_HOURS);
  const seen = reminded || new Set();
  // Reminder per subtask: extra states (id "taskId:subId", title "Task > subtask") go through the same loop, keys and snooze map.
  [...(tasks || []), ...subtaskReminderStates(tasks)].forEach(task => {
    const hasAnyReminder = reminderCodesForTask(task).length > 0 || task.constantReminder;
    if (!task.dueDate || !hasAnyReminder) return;
    const channel = task.reminderChannel || "notification";
    const sound = task.reminderSound || defaultNotifySound || "tick";
    dueReminderCodesNow(task, now).forEach(code => {
      const key = reminderAlertKey(task, code);
      if (seen.has(key)) return;
      if (reminderSnoozeActive(snoozes, key, now)) return;
      seen.add(key);
      const body = [task.dueDate, task.dueTime || "", task.location || ""].filter(Boolean).join(" • ");
      const subIds = task.subtaskId ? { parentTaskId: task.parentTaskId, subtaskId: task.subtaskId } : null;
      alerts.push({ key, code, taskId: task.id, ...subIds, title: task.title, body, channel, sound, action: { key, code, taskId: task.id, ...subIds, title: task.title, body } });
    });
    const bucket = constantNagBucketNow(task, now, quiet);
    if (bucket !== null) {
      const cKey = reminderAlertKey(task, `const_${bucket}`);
      if (!seen.has(cKey)) {
        seen.add(cKey);
        const body = ["Constant reminder", task.dueDate, task.dueTime || ""].filter(Boolean).join(" • ");
        alerts.push({ key: cKey, code: `const_${bucket}`, taskId: task.id, title: task.title, body, channel, sound, action: null });
      }
    }
  });
  return alerts;
}

export function useTaskReminders({
  tasks, defaultNotifySound, remindedRef, playReminderTone, onNotificationEvent,
  snoozeMap, quietHours, onReminderAction
}) {
  const tasksRef = useRef(tasks);
  const soundRef = useRef(defaultNotifySound);
  const reminderToneRef = useRef(playReminderTone);
  const notificationEventRef = useRef(onNotificationEvent);
  const snoozeRef = useRef(snoozeMap);
  const quietRef = useRef(quietHours);
  const actionRef = useRef(onReminderAction);

  useEffect(() => {
    tasksRef.current = tasks;
    soundRef.current = defaultNotifySound;
    reminderToneRef.current = playReminderTone;
    notificationEventRef.current = onNotificationEvent;
    snoozeRef.current = snoozeMap;
    quietRef.current = quietHours;
    actionRef.current = onReminderAction;
  }, [tasks, defaultNotifySound, playReminderTone, onNotificationEvent, snoozeMap, quietHours, onReminderAction]);

  useEffect(() => {
    const emitAlert = ({ title, body, channel, sound, taskId, action }) => {
      if (channel === "notification") {
        if (typeof window !== "undefined" && window.strideDesktop?.notify) {
          window.strideDesktop.notify({ title, body, silent: true });
        } else if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
          const notif = new Notification(title, { body, icon: "/icon.svg", silent: true });
          notif.onclick = () => window.focus();
        }
        reminderToneRef.current?.(sound);
      }
      if (channel === "voice" && typeof window !== "undefined" && "speechSynthesis" in window) {
        const utter = new SpeechSynthesisUtterance(`${title}. ${body}`);
        utter.rate = sound === "urgent" ? 1.1 : 0.95;
        utter.pitch = sound === "soft" ? 0.9 : 1;
        utter.volume = sound === "silent" ? 0 : 1;
        window.speechSynthesis.speak(utter);
      }
      if (channel === "silent" && typeof document !== "undefined") document.title = `(${title}) Stride`;
      notificationEventRef.current?.({
        id: `notice_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title,
        body,
        channel,
        taskId,
        createdAt: Date.now(),
      });
      if (action) actionRef.current?.(action);
    };
    const timer = setInterval(() => {
      const alerts = taskReminderTick({
        tasks: tasksRef.current,
        now: Date.now(),
        snoozeMap: snoozeRef.current,
        quietHours: quietRef.current,
        reminded: remindedRef.current,
        defaultNotifySound: soundRef.current,
      });
      alerts.forEach(emitAlert);
    }, 30000);
    return () => clearInterval(timer);
  }, []);
}
