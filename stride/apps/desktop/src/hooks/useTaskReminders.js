import { useEffect, useRef } from "react";
import { SOUND_ASSET_MAP } from "../config/backgrounds";
import { getTaskStatus, isTaskOpen } from "../utils/taskBoardHelpers";

export function useTaskReminders({
  tasks, defaultNotifySound, remindedRef, playReminderTone, onNotificationEvent
}) {
  const tasksRef = useRef(tasks);
  const soundRef = useRef(defaultNotifySound);
  const reminderToneRef = useRef(playReminderTone);
  const notificationEventRef = useRef(onNotificationEvent);

  useEffect(() => {
    tasksRef.current = tasks;
    soundRef.current = defaultNotifySound;
    reminderToneRef.current = playReminderTone;
    notificationEventRef.current = onNotificationEvent;
  }, [tasks, defaultNotifySound, playReminderTone, onNotificationEvent]);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = Date.now();
      (tasksRef.current || []).forEach(task => {
        const st = getTaskStatus(task);
        const hasAnyReminder = ((task.reminder && task.reminder !== "none") || ((task.reminderList || []).some(code => code && code !== "none")) || task.constantReminder);
        if (st !== "open" || !task.dueDate || !hasAnyReminder) return;
        const dueAt = new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`).getTime();
        if (Number.isNaN(dueAt)) return;
        const reminderCodes = Array.from(new Set([
          ...((task.reminderList && task.reminderList.length) ? task.reminderList : []),
          task.reminder,
        ].filter(Boolean).filter(code => code !== "none")));
        const emitAlert = (title, body) => {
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
        };
        const codeOffset = (code) => {
          if (code === "at_time") return 0;
          if (code === "15m") return 15 * 60 * 1000;
          if (code === "60m") return 60 * 60 * 1000;
          if (code === "1d") return 24 * 60 * 60 * 1000;
          return 0;
        };
        reminderCodes.forEach(code => {
          const remindAt = dueAt - codeOffset(code);
          if (now < remindAt || now > dueAt) return;
          const key = `${task.id}_${task.dueDate}_${task.dueTime || ""}_${code}`;
          if (remindedRef.current.has(key)) return;
          remindedRef.current.add(key);
          const body = [task.dueDate, task.dueTime || "", task.location || ""].filter(Boolean).join(" • ");
          emitAlert(task.title, body);
        });
        if (task.constantReminder) {
          const intervalMs = 10 * 60 * 1000;
          if (now < dueAt && now >= dueAt - (24 * 60 * 60 * 1000)) {
            const bucket = Math.floor(now / intervalMs);
            const cKey = `${task.id}_${task.dueDate}_${task.dueTime || ""}_const_${bucket}`;
            if (!remindedRef.current.has(cKey)) {
              remindedRef.current.add(cKey);
              const body = ["Constant reminder", task.dueDate, task.dueTime || ""].filter(Boolean).join(" • ");
              emitAlert(task.title, body);
            }
          }
        }
      });
    }, 30000);
    return () => clearInterval(timer);
  }, []);
}
