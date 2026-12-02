import { useStrideStore } from "./useStrideStore";
import type { HabitDefinition, HabitDayMap } from "../types";
import * as habitOps from "../firebase/habits";

export function useHabitStore() {
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const habits = useStrideStore((s) => s.habits);
  const habHist = useStrideStore((s) => s.habHist);
  return {
    habitDefs,
    habits,
    habHist,
    setHabitDefs: (up: HabitDefinition[] | ((p: HabitDefinition[]) => HabitDefinition[])) =>
      useStrideStore.setState((st) => ({
        habitDefs: typeof up === "function" ? (up as (p: HabitDefinition[]) => HabitDefinition[])(st.habitDefs) : up,
      })),
    setHabits: (up: Record<string, Record<string, boolean>> | ((p: typeof habits) => typeof habits)) =>
      useStrideStore.setState((st) => ({
        habits: typeof up === "function" ? (up as (p: typeof habits) => typeof habits)(st.habits) : up,
      })),
    createHabit: (h: Parameters<typeof habitOps.createHabit>[0]) =>
      useStrideStore.setState((st) => ({ habitDefs: [...st.habitDefs, habitOps.createHabit(h)] })),
    updateHabit: (id: string, patch: Partial<HabitDefinition>) =>
      useStrideStore.setState((st) => ({ habitDefs: habitOps.updateHabit(st.habitDefs, id, patch) })),
    deleteHabit: (habitId: string) =>
      useStrideStore.setState((st) => ({
        habitDefs: st.habitDefs.filter((h) => h.id !== habitId),
        habits: habitOps.deleteHabitFromMaps(st.habits, habitId),
        habHist: habitOps.deleteHabitFromMaps(st.habHist, habitId),
      })),
    // H05: check-button toggle. A boolean/legacy day behaves exactly like markHabitDone(!done); a stored amount is not erased.
    toggleHabit: (habitId: string, dayKey: string, done: boolean, target?: number) =>
      useStrideStore.setState((st) => ({
        habits: habitOps.toggleHabitDone(st.habits as HabitDayMap, habitId, dayKey, done, target),
      })),
    markHabitDone: (habitId: string, dayKey: string, done: boolean) =>
      useStrideStore.setState((st) => ({
        habits: habitOps.markHabitDone(st.habits as HabitDayMap, habitId, dayKey, done),
      })),
  };
}
