import type { StrideTask, HabitDayMap, HabitDefinition } from "../types";
import { calculateProductivityScore } from "../utils/productivity";
import { habitDoneAt } from "./habits";
import { toDateKey } from "../utils/dates";

export interface StatsSummary {
  productivityScore: number;
  tasksTotal: number;
  tasksDoneToday: number;
  habitsCompletedToday: number;
  notesCount: number;
}

export function getStats(input: {
  tasks: StrideTask[];
  habitHistory: HabitDayMap;
  habitDefs: HabitDefinition[];
  notesLen: number;
}): StatsSummary {
  const today = toDateKey();
  const tasksDoneToday = input.tasks.filter((t) => t.done && t.completedOn === today).length;
  // Measured habits count only at/above their daily target; partial amounts are not done.
  const habitTargets: Record<string, number | undefined> = {};
  for (const h of input.habitDefs) habitTargets[h.id] = h.target;
  let habitsCompletedToday = 0;
  for (const h of input.habitDefs) {
    if (habitDoneAt(input.habitHistory, h.id, today, h.target)) habitsCompletedToday += 1;
  }
  const productivityScore = calculateProductivityScore({
    tasks: input.tasks,
    habitHistory: input.habitHistory,
    habitIds: input.habitDefs.map((h) => h.id),
    habitTargets,
  });
  return {
    productivityScore,
    tasksTotal: input.tasks.length,
    tasksDoneToday,
    habitsCompletedToday,
    notesCount: input.notesLen,
  };
}
