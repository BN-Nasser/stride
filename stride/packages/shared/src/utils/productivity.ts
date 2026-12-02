import type { StrideTask, HabitDayMap } from "../types";
import { habitDoneAt, habitDoneDays } from "../firebase/habits";
import { toDateKey } from "./dates";
import { longestStreakFromDates } from "./streaks";

export interface ProductivityInput {
  tasks: StrideTask[];
  habitHistory: HabitDayMap;
  habitIds: string[];
  /** Optional measured-habit targets by habit id (H05). Absent = plain done/not-done. */
  habitTargets?: Record<string, number | undefined>;
}

/** Returns 0–100 score from task completion rate, habit consistency, and streaks */
export function calculateProductivityScore(input: ProductivityInput): number {
  const { tasks, habitHistory, habitIds, habitTargets } = input;
  const today = toDateKey();

  const totalTasks = tasks.filter((t) => !t.done).length + tasks.filter((t) => t.done).length;
  const doneTasks = tasks.filter((t) => t.done).length;
  const taskRatio = totalTasks === 0 ? 0.5 : doneTasks / totalTasks;

  let habitPoints = 0;
  let habitMax = 0;
  for (const hid of habitIds) {
    habitMax += 1;
    if (habitDoneAt(habitHistory, hid, today, habitTargets?.[hid])) habitPoints += 1;
  }
  const habitRatio = habitMax === 0 ? 0.5 : habitPoints / habitMax;

  const allDates: string[] = [];
  for (const hid of habitIds) {
    allDates.push(...habitDoneDays(habitHistory, hid, habitTargets?.[hid]));
  }
  const streak = longestStreakFromDates(allDates);
  const streakScore = Math.min(1, streak / 30);

  const raw = taskRatio * 0.45 + habitRatio * 0.35 + streakScore * 0.2;
  return Math.round(Math.min(100, Math.max(0, raw * 100)));
}
