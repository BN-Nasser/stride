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
  let habitsCompletedToday = 0;
  for (const h of input.habitDefs) {
    if (habitDoneAt(input.habitHistory, h.id, today)) habitsCompletedToday += 1;
  }
  const productivityScore = calculateProductivityScore({
    tasks: input.tasks,
    habitHistory: input.habitHistory,
    habitIds: input.habitDefs.map((h) => h.id),
  });
  return {
    productivityScore,
    tasksTotal: input.tasks.length,
    tasksDoneToday,
    habitsCompletedToday,
    notesCount: input.notesLen,
  };
}
