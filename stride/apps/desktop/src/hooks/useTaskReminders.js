import { useEffect, useRef } from "react";
import {
  DEFAULT_REMINDER_QUIET_HOURS,
  reminderCodesForTask,
  dueReminderCodesNow,
  reminderAlertKey,
  constantNagBucketNow,
  reminderSnoozeActive,
  normalizeReminderQuietHours,
} from "@stride/shared";

// Item 1 (T10/T11/Y12): reminder engine. Fires per-code alerts inside their
// window (incl. "at_end" after the due moment), a 10-minute constant nag while
// the task is open (quiet hours skip it), persisted snooze via the device-local
// prefs map, and an optional onReminderAction callback for the actionable popup.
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
    const timer = setInterval(() => {
      const now = Date.now();
      const snoozes = snoozeRef.current || {};
      const quiet = normalizeReminderQuietHours(quietRef.current || DEFAULT_REMINDER_QUIET_HOURS);
      (tasksRef.current || []).forEach(task => {
        const hasAnyReminder = reminderCodesForTask(task).length > 0 || task.constantReminder;
        if (!task.dueDate || !hasAnyReminder) return;
        const emitAlert = (title, body, action) => {
          const channel = task.reminderChannel || "notification";
          const sound = task.reminderSound || soundRef.current || "tick";
          if (channel === "notification") {
            if (window?.strideDesktop?.notify) {
              window.strideDesktop.notify({ title, body, silent: true });
            } else if ("Notification" in window && Notification.permission === "granted") {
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
          if (channel === "silent") document.title = `(${title}) Stride`;
          notificationEventRef.current?.({
            id: `notice_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            title,
            body,
            channel,
            taskId: task.id,
            createdAt: Date.now(),
          });
          if (action) actionRef.current?.(action);
        };
        dueReminderCodesNow(task, now).forEach(code => {
          const key = reminderAlertKey(task, code);
          if (remindedRef.current.has(key)) return;
          if (reminderSnoozeActive(snoozes, key, now)) return;
          remindedRef.current.add(key);
          const body = [task.dueDate, task.dueTime || "", task.location || ""].filter(Boolean).join(" • ");
          emitAlert(task.title, body, { key, code, taskId: task.id, title: task.title, body });
        });
        const bucket = constantNagBucketNow(task, now, quiet);
        if (bucket !== null) {
          const cKey = reminderAlertKey(task, `const_${bucket}`);
          if (!remindedRef.current.has(cKey)) {
            remindedRef.current.add(cKey);
            const body = ["Constant reminder", task.dueDate, task.dueTime || ""].filter(Boolean).join(" • ");
            emitAlert(task.title, body, null);
          }
        }
      });
    }, 30000);
    return () => clearInterval(timer);
  }, []);
}