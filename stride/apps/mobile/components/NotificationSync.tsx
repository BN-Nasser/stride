import { useEffect, useRef } from "react";
import { AppState } from "react-native";
import { useStrideStore, type NotificationSettings } from "@stride/shared";
import { useLang } from "@/lib/prefs";
import { useMobileSettings } from "@/lib/useMobileSettings";
import { useSyncUi } from "@/lib/sync-ui";
import { reconcileNotifications, requestNotificationPermission } from "@/lib/notificationScheduler";

const KINDS = ["taskReminders", "dueToday", "overdue", "habits", "courses", "dailyDigest"] as const;
const turnedOn = (a: NotificationSettings | null, b: NotificationSettings) =>
  !!a && b.enabled && (!a.enabled || KINDS.some((k) => !a[k] && b[k]));

/**
 * Renders nothing. Keeps the OS local notifications in step with tasks, habits, courses and the mobile settings:
 * after any of them changes (debounced), when the app returns to the foreground, and when the app language changes.
 * The OS permission prompt is shown only when the user switches a notification on, never at launch.
 * It never reconciles on an unloaded store: StrideProvider fills the store in an effect after the first render and exposes no loaded flag,
 * so nothing runs until tasks, habits or courses have been seen non-empty in this session (an empty unloaded store would cancel everything),
 * and nothing runs while the local copy is flagged unreadable or unsaved (sync-ui localSaveError).
 */
export function NotificationSync() {
  const [settings] = useMobileSettings();
  const tasks = useStrideStore((s) => s.tasks);
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const habits = useStrideStore((s) => s.habits);
  const courseDefs = useStrideStore((s) => s.courseDefs);
  const lang = useLang();
  const latest = useRef({ tasks, habitDefs, habits, courseDefs, settings, lang });
  latest.current = { tasks, habitDefs, habits, courseDefs, settings, lang };
  const prevN = useRef<NotificationSettings | null>(null);
  const seenData = useRef(false);
  if (tasks.length > 0 || habitDefs.length > 0 || courseDefs.length > 0) seenData.current = true;
  const saveError = useSyncUi((s) => s.localSaveError);
  const blocked = useRef(false);
  blocked.current = !!saveError;
  const run = (askPermission: boolean) => {
    if (!seenData.current || blocked.current) return Promise.resolve();
    const cur = latest.current;
    return (async () => {
      if (askPermission && turnedOn(prevN.current, cur.settings.notifications)) await requestNotificationPermission();
      prevN.current = cur.settings.notifications;
      await reconcileNotifications({ ...cur, tasks: cur.tasks as any[], habitDefs: cur.habitDefs as any[], courseDefs: cur.courseDefs as any[], nowMs: Date.now() });
    })();
  };

  useEffect(() => {
    const h = setTimeout(() => { void run(true); }, 1500);
    return () => clearTimeout(h);
  }, [tasks, habitDefs, habits, courseDefs, settings, lang, saveError]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") void run(false);
    });
    return () => sub.remove();
  }, []);

  return null;
}
