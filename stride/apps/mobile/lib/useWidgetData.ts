import { useEffect } from "react";
import { NativeModules } from "react-native";
import { getNotes, useStrideStore } from "@stride/shared";

type NativeCapture = { setWidgetData?: (json: string) => Promise<boolean> };

const Native = NativeModules.StrideCapture as NativeCapture | undefined;

/**
 * Keeps the home screen widget's numbers current. The widget is native RemoteViews, so it cannot read the JS store;
 * this pushes a small snapshot whenever tasks or notes change and the native side redraws every instance.
 */
export function useWidgetData() {
  const tasks = useStrideStore((s) => s.tasks);
  const notes = useStrideStore((s) => s.notes);

  useEffect(() => {
    if (!Native?.setWidgetData) return;
    try {
      const list = (tasks ?? []) as any[];
      const open = list.filter((t) => t && !t.done).length;
      const midnight = new Date();
      midnight.setHours(0, 0, 0, 0);
      const doneToday = list.filter(
        (t) => t && t.done && Number(t.completedAt ?? 0) >= midnight.getTime()
      ).length;
      let noteCount = 0;
      try {
        noteCount = (getNotes(notes as any) ?? []).length;
      } catch {
        noteCount = 0;
      }
      const payload = JSON.stringify({ openTasks: open, doneToday, notes: noteCount });
      void Native.setWidgetData(payload).catch(() => {});
    } catch {
      // a stale widget is better than a crash
    }
  }, [tasks, notes]);
}
