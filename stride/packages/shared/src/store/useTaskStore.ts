import { useStrideStore } from "./useStrideStore";
import type { StrideTask } from "../types";
import * as taskOps from "../firebase/tasks";

export function useTaskStore() {
  const tasks = useStrideStore((s) => s.tasks);
  return {
    tasks,
    setTasks: (up: StrideTask[] | ((prev: StrideTask[]) => StrideTask[])) =>
      useStrideStore.setState((st) => ({
        tasks: typeof up === "function" ? (up as (p: StrideTask[]) => StrideTask[])(st.tasks) : up,
      })),
    createTask: (t: Parameters<typeof taskOps.createTask>[0]) =>
      useStrideStore.setState((st) => ({ tasks: [...st.tasks, taskOps.createTask(t)] })),
    updateTask: (id: string, patch: Partial<StrideTask>) =>
      useStrideStore.setState((st) => ({ tasks: taskOps.updateTask(st.tasks, id, patch) })),
    deleteTask: (id: string) =>
      useStrideStore.setState((st) => ({ tasks: taskOps.deleteTask(st.tasks, id) })),
    addSubtask: (taskId: string, title: string, parentSubId: string | null) =>
      useStrideStore.setState((st) => ({
        tasks: taskOps.addSubtaskToTaskTree(st.tasks, taskId, title, parentSubId),
      })),
    toggleSubtask: (taskId: string, subId: string) =>
      useStrideStore.setState((st) => ({
        tasks: taskOps.toggleSubtaskOnTaskWithSync(st.tasks, taskId, subId),
      })),
    removeSubtask: (taskId: string, subId: string) =>
      useStrideStore.setState((st) => ({
        tasks: taskOps.removeSubtaskFromTask(st.tasks, taskId, subId),
      })),
  };
}
