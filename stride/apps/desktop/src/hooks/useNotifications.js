import { useEffect, useRef } from "react";
import { createNotificationEngine, getTodayKey } from "../notificationEngine";
import { habitValueDone } from "@stride/shared";

export function useNotifications({
  settings,
  tasks,
  habitDefs,
  habitCalendar,
  habHist,
  todayDateKey,
  loaded,
  cloudSync,
  pushNotificationEntry,
  notifyNative,
}) {
  const engineRef = useRef(null);
  const prevSyncStatusRef = useRef(cloudSync?.status || "idle");
  const pushNotificationRef = useRef(pushNotificationEntry);
  const notifyNativeRef = useRef(notifyNative);
  const settingsRef = useRef(settings);
  const tasksRef = useRef(tasks);
  const habitDefsRef = useRef(habitDefs);
  const habitCalendarRef = useRef(habitCalendar || habHist);
  const todayDateKeyRef = useRef(todayDateKey || getTodayKey());

  useEffect(() => {
    pushNotificationRef.current = pushNotificationEntry;
  }, [pushNotificationEntry]);

  useEffect(() => {
    notifyNativeRef.current = notifyNative;
  }, [notifyNative]);

  useEffect(() => {
    settingsRef.current = settings;
    tasksRef.current = tasks;
    habitDefsRef.current = habitDefs;
    habitCalendarRef.current = habitCalendar || habHist;
    todayDateKeyRef.current = todayDateKey || getTodayKey();
  }, [settings, tasks, habitDefs, habitCalendar, habHist, todayDateKey]);

  useEffect(() => {
    if (!loaded) return undefined;
    const engine = createNotificationEngine({
      getSettings: () => settingsRef.current,
      getTasks: () => tasksRef.current,
      getHabitDefs: () => habitDefsRef.current,
      getHabitCalendar: () => habitCalendarRef.current,
      // One done-rule for the habit reminder; partial measured amounts stay "remaining".
      isHabitDone: (habit, dayMap) => habitValueDone(dayMap?.[habit?.id], habit?.target),
      getTodayKeyFn: () => todayDateKeyRef.current,
      pushNotification: (entry) => pushNotificationRef.current?.(entry),
      notifyNative: (payload) => notifyNativeRef.current?.(payload),
    });

    engineRef.current = engine;
    engine.start();

    return () => {
      engine.stop();
      engineRef.current = null;
    };
  }, [loaded]);

  useEffect(() => {
    const prev = prevSyncStatusRef.current;
    const current = cloudSync?.status || "idle";

    if (prev === "saving" && current === "synced") {
      void engineRef.current?.notifySyncSuccess?.();
    }

    if (prev === "saving" && current === "error") {
      void engineRef.current?.notifySyncFailure?.(cloudSync?.error || "Sync failed");
    }

    prevSyncStatusRef.current = current;
  }, [cloudSync?.status, cloudSync?.error]);

  useEffect(() => {
    if (!window?.strideDesktop?.onNotificationsStop) return undefined;
    const dispose = window.strideDesktop.onNotificationsStop(() => {
      engineRef.current?.stop?.();
    });
    return () => {
      dispose?.();
    };
  }, []);
}
