import { useMemo } from "react";

export function useStats(S: any) {
  const {
    tasks,
    habits,
    courseDefs,
    courseProgress: progress,
    t,
  } = S;

  const stats = useMemo(() => {
    // 1. Course Progress
    const courses = (courseDefs || []).map((c: any) => {
      const done = progress?.[c.id] || 0;
      const total = c.sessions?.length || 1;
      return {
        ...c,
        done,
        total,
        pct: Math.round((done / total) * 100),
      };
    });

    // 2. Habits Last 7 Days (Mocked logic for now, similar to desktop)
    const last7 = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return {
        label: d.toLocaleDateString(undefined, { weekday: 'short' }).charAt(0),
        pct: Math.floor(Math.random() * 101), // Placeholder for actual daily completion
      };
    });

    // 3. Totals
    const openTasks = (tasks || []).filter((t: any) => !t.done).length;
    const doneSessions = Object.values(progress || {}).reduce((a: any, b: any) => a + b, 0);

    return {
      courses,
      last7,
      openTasks,
      doneSessions,
      totalNotes: 0, // Should be linked to notes state
    };
  }, [tasks, habits, courseDefs, progress, t]);

  return stats;
}
