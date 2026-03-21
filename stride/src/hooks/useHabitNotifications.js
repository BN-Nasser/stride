import { useEffect } from 'react';

export function useHabitNotifications(habitDefs) {
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }, []);

  useEffect(() => {
    if (!habitDefs?.length) return;
    if (typeof Notification === 'undefined') return;

    const schedule = async () => {
      if (Notification.permission === 'default') {
        await Notification.requestPermission();
      }
      if (Notification.permission !== 'granted') return;

      await navigator.serviceWorker.ready;
      const sw = navigator.serviceWorker.controller;
      if (!sw) return;

      const now = new Date();
      const todayDay = now.getDay();

      habitDefs.forEach(habit => {
        if (!habit.reminderEnabled) return;
        const days = habit.reminderDays || [0,1,2,3,4,5,6];
        if (!days.includes(todayDay)) return;

        const [hh, mm] = (habit.reminderTime || "08:00")
          .split(":").map(Number);
        const reminderTime = new Date(now);
        reminderTime.setHours(hh, mm, 0, 0);

        const delay = reminderTime.getTime() - now.getTime();
        if (delay < 0) return;

        const sound = habit.reminderSound || "default";
        sw.postMessage({
          type: 'SCHEDULE_NOTIFICATION',
          title: `🔔 ${habit.nameEn || habit.name || ""}`,
          body: sound === "silent"
            ? "Time for your habit"
            : `⏰ Don't forget: ${habit.nameEn || habit.name || ""}`,
          delay,
          tag: `habit-${habit.id}`
        });
      });
    };

    schedule();
    const interval = setInterval(schedule, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [habitDefs]);
}
