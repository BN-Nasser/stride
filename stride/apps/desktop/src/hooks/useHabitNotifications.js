import { useEffect } from 'react';

export function useHabitNotifications(habitDefs) {
  useEffect(() => {
    if (!habitDefs?.length) return;

    const timeouts = [];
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

      const title = `🔔 ${habit.nameEn || habit.name || ""}`;
      const body = `⏰ Don't forget: ${habit.nameEn || habit.name || ""}`;

      const tid = setTimeout(() => {
        if (window?.strideDesktop?.notify) {
          window.strideDesktop.notify({ title, body, silent: false });
        }
      }, delay);
      timeouts.push(tid);
    });

    return () => {
      timeouts.forEach(clearTimeout);
    };
  }, [habitDefs]);
}
