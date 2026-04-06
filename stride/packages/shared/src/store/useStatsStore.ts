import { useStrideStore } from "./useStrideStore";
import { getNotes } from "../firebase/notes";
import { getStats } from "../firebase/stats";
import type { HabitDayMap } from "../types";

export function useStatsStore() {
  return useStrideStore((s) =>
    getStats({
      tasks: s.tasks,
      habitHistory: s.habHist as HabitDayMap,
      habitDefs: s.habitDefs,
      notesLen: getNotes(s.notes).length,
    })
  );
}
