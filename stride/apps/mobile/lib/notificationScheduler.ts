import { Platform } from "react-native";
import {
  buildPlan, diffPlans, localize, habitDoneAt, calculateProgressDeep, MAX_SCHEDULED,
  type MobileSettings, type PlannedNotification, type PlanTask, type PlanHabit, type PlanCourse,
} from "@stride/shared";

/**
 * Local notifications for tasks, habits, courses and the daily digest. Pure planning lives in @stride/shared (buildPlan, diffPlans).
 * This file is the native glue: it reads what is ACTUALLY pending in the OS, diffs it against the new plan, cancels and schedules the difference.
 * No push server, no accounts, nothing leaves the device. expo-notifications is loaded lazily so a build without the native module cannot crash.
 * Our requests use the identifier prefix below; any other pending request (the focus timer end) is never touched, and is counted so the 64-request cap holds.
 */
const PREFIX = "stride-plan:";
const CHANNEL = "stride-reminders";

function loadNotifications(): any | null {
  if (Platform.OS === "web") return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-notifications");
  } catch {
    return null;
  }
}

export async function notificationPermissionGranted(): Promise<boolean> {
  const N = loadNotifications();
  if (!N) return false;
  try { return !!(await N.getPermissionsAsync()).granted; } catch { return false; }
}

/** Ask the OS for permission. Called when the user switches a notification on, never at launch. Returns whether it is granted. */
export async function requestNotificationPermission(): Promise<boolean> {
  const N = loadNotifications();
  if (!N) return false;
  try {
    let perm = await N.getPermissionsAsync();
    if (!perm.granted && perm.canAskAgain !== false) perm = await N.requestPermissionsAsync();
    return !!perm.granted;
  } catch { return false; }
}

export interface ReconcileInput {
  tasks: any[]; habitDefs: any[]; habits: unknown; courseDefs: any[];
  settings: MobileSettings; lang: "en" | "ar"; nowMs: number;
}

function courseRemaining(c: any): number {
  if (c?.done) return 0;
  const tree: any[] = [];
  for (const s of c?.sessions || []) if (Array.isArray(s.subtasks) && s.subtasks.length) tree.push(...s.subtasks);
  const p = calculateProgressDeep(tree as any);
  return Math.max(0, (p.total || 0) - (p.done || 0));
}

export function planFor(inp: ReconcileInput, maxItems: number = MAX_SCHEDULED): PlannedNotification[] {
  const tasks: PlanTask[] = (inp.tasks || []).map((t: any) => ({ id: String(t.id), title: String(t.title || ""), dueDate: t.dueDate || null, dueTime: t.dueTime || null, done: !!t.done, status: t.status, reminder: t.reminder, reminderList: t.reminderList, location: t.location }));
  const habits: PlanHabit[] = (inp.habitDefs || []).map((h: any) => ({ id: String(h.id), name: h.name, nameEn: h.nameEn, nameAr: h.nameAr, archived: !!h.archived }));
  const courses: PlanCourse[] = (inp.courseDefs || []).map((c: any) => ({ id: String(c.id), name: String(c.name || c.title || ""), remaining: courseRemaining(c) }));
  const plan = buildPlan({ tasks, settings: inp.settings, nowMs: inp.nowMs, habits, courses, habitDone: (id, day) => habitDoneAt(inp.habits, id, day) }, { maxItems });
  // The text language is part of the signature, so switching the app language re-schedules with the new text.
  return plan.map((n) => ({ ...n, sig: `${n.sig}|${inp.lang}` }));
}

// Serialized: two quick changes can never interleave cancel and schedule calls.
let chain: Promise<void> = Promise.resolve();
export function reconcileNotifications(inp: ReconcileInput): Promise<void> {
  const N = loadNotifications();
  if (!N) return Promise.resolve();
  chain = chain.then(async () => {
    try {
      const pending: any[] = (await N.getAllScheduledNotificationsAsync()) || [];
      const ours = pending.filter((p) => String(p.identifier || "").startsWith(PREFIX));
      const others = pending.length - ours.length; // e.g. the focus-timer end
      // Reserve room for the focus-timer end even when it is not pending right now.
      const room = Math.max(0, MAX_SCHEDULED - Math.max(others, 1));
      const plan = planFor(inp, room);
      const prev = ours.map((p) => ({ id: String(p.identifier).slice(PREFIX.length), sig: String(p.content?.data?.sig ?? "") }));
      const diff = diffPlans(prev, plan);
      for (const id of diff.cancel) await N.cancelScheduledNotificationAsync(PREFIX + id).catch(() => {});
      if (!diff.schedule.length) return;
      if (!(await notificationPermissionGranted())) return; // not granted: nothing is scheduled, so nothing is marked applied
      if (Platform.OS === "android") {
        await N.setNotificationChannelAsync(CHANNEL, { name: "Reminders", importance: N.AndroidImportance?.DEFAULT ?? 3 }).catch(() => {});
      }
      for (const n of diff.schedule) {
        if (n.fireAt <= inp.nowMs + 1000) continue;
        const t = localize(n, inp.lang);
        try {
          await N.scheduleNotificationAsync({
            identifier: PREFIX + n.id,
            content: { title: t.title, body: t.body, data: { ...n.data, sig: n.sig }, sound: inp.settings.notifications.sound },
            trigger: Platform.OS === "android" ? { date: new Date(n.fireAt), channelId: CHANNEL } : { date: new Date(n.fireAt) },
          });
        } catch {
          // A failed request is simply absent from the OS list, so the next reconcile tries it again.
        }
      }
    } catch {}
  });
  return chain;
}
