"use client";

import { useStrideStore, type StrideSyncPayload } from "@stride/shared";

/**
 * Demo mode: try the web app with no account and no backend. The flag lives in this
 * browser only (localStorage), sync stays off (there is no signed-in user), and every
 * change is saved to this browser's local copy — exactly like the app's "local storage
 * first" behaviour. Signing in later still goes through the normal account flow.
 */
export const DEMO_FLAG = "stride-demo";
export const DEMO_SEEDED_FLAG = "stride-demo-seeded";

export function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(DEMO_FLAG) === "1";
  } catch {
    return false;
  }
}

/** Local day key YYYY-MM-DD — the same shape the app uses for due dates and habit days. */
function dayKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(d: Date, n: number): Date {
  const t = new Date(d);
  t.setDate(t.getDate() + n);
  return t;
}

/**
 * Sample content so the demo opens on a lived-in app, not an empty one. Seeds ONLY when
 * this browser has no tasks, habits or notes yet — it never overwrites existing local data.
 */
export function seedDemoDataIfEmpty(): boolean {
  if (typeof window === "undefined") return false;
  const st = useStrideStore.getState();
  const notesLen = Array.isArray(st.notes) ? st.notes.length : (st.notes?.notes?.length ?? 0);
  if (st.tasks.length || st.habitDefs.length || notesLen) return false;

  const now = new Date();
  const today = dayKey(now);
  const tomorrow = dayKey(addDays(now, 1));
  const ts = now.getTime();
  const habitRun = "demo-habit-run";
  const habitRead = "demo-habit-read";

  // Habit history uses the canonical date-first map: { "YYYY-MM-DD": { habitId: true } }.
  // Run: 5 of the last 6 days. Read: 4 of the last 6 days. Today is done for both.
  const hist: Record<string, Record<string, boolean>> = {};
  for (let i = 6; i >= 0; i--) {
    const k = dayKey(addDays(now, -i));
    hist[k] = {
      ...(i === 3 ? {} : { [habitRun]: true }),
      ...(i === 2 || i === 5 ? {} : { [habitRead]: true }),
    };
  }

  const payload: Partial<StrideSyncPayload> = {
    folders: [
      { id: "my_life", name: "My Life", color: "#3b82f6", parentId: null },
      { id: "demo-work", name: "Work", color: "#8b5cf6", parentId: null },
    ],
    tasks: [
      {
        id: "demo-task-1",
        title: "Prepare slides for Monday's review",
        folderId: "demo-work",
        priority: "high",
        dueDate: tomorrow,
        tags: ["work"],
        subtasks: [
          { id: "demo-sub-1", title: "Draft the outline", done: true, subtasks: [] },
          { id: "demo-sub-2", title: "Add the charts", done: false, subtasks: [] },
        ],
        done: false,
        createdAt: ts - 86400000,
        order: 1,
      },
      {
        id: "demo-task-2",
        title: "Buy groceries for the week",
        folderId: "my_life",
        priority: "medium",
        dueDate: today,
        tags: [],
        subtasks: [
          { id: "demo-sub-3", title: "Milk", done: true, subtasks: [] },
          { id: "demo-sub-4", title: "Bread", done: false, subtasks: [] },
          { id: "demo-sub-5", title: "Eggs", done: false, subtasks: [] },
        ],
        done: false,
        createdAt: ts - 80000000,
        order: 2,
      },
      {
        id: "demo-task-3",
        title: "Read 20 pages of Atomic Habits",
        folderId: "my_life",
        priority: "low",
        dueDate: today,
        tags: ["reading"],
        subtasks: [],
        done: false,
        createdAt: ts - 70000000,
        order: 3,
      },
      {
        id: "demo-task-4",
        title: "Call the bank about the card",
        folderId: "my_life",
        priority: "medium",
        dueDate: today,
        tags: [],
        subtasks: [],
        done: false,
        createdAt: ts - 60000000,
        order: 4,
      },
      {
        id: "demo-task-5",
        title: "Plan next week's workouts",
        folderId: "my_life",
        priority: "low",
        tags: [],
        subtasks: [],
        done: false,
        createdAt: ts - 50000000,
        order: 5,
      },
      {
        id: "demo-task-6",
        title: "Submit the expense report",
        folderId: "demo-work",
        priority: "urgent",
        dueDate: today,
        tags: ["work"],
        subtasks: [],
        done: true,
        completedOn: today,
        completedAt: ts - 3600000,
        createdAt: ts - 90000000,
        order: 6,
      },
    ],
    habitDefs: [
      { id: habitRun, nameEn: "Morning run", name: "Morning run", color: "#10b981", frequency: "daily" },
      { id: habitRead, nameEn: "Read 20 pages", name: "Read 20 pages", color: "#6366f1", frequency: "daily" },
    ],
    habits: hist,
    habHist: hist,
    notes: [
      {
        id: "demo-note-1",
        title: "Welcome to the Stride demo",
        body: "This is a demo with sample data. Everything you change here stays in this browser only — nothing is uploaded. Sign in with Google to sync your own data across devices.",
        html: "<p>This is a demo with sample data. Everything you change here stays in this browser only — nothing is uploaded. Sign in with Google to sync your own data across devices.</p>",
        pinned: true,
        createdAt: ts - 86400000,
        updatedAt: ts - 86400000,
      },
      {
        id: "demo-note-2",
        title: "Weekly review",
        body: "What went well this week?\n- Finished the quarterly report draft\n- Ran 5 mornings in a row\n\nNext week: start the new course module.",
        html: "<p><strong>What went well this week?</strong></p><ul><li>Finished the quarterly report draft</li><li>Ran 5 mornings in a row</li></ul><p>Next week: start the new course module.</p>",
        createdAt: ts - 172800000,
        updatedAt: ts - 172800000,
      },
    ],
    courseDefs: [
      {
        id: "demo-course-1",
        name: "Spanish — Beginner",
        sessions: [{ name: "Greetings" }, { name: "Numbers 1–20" }, { name: "Present tense" }],
      },
    ],
  };
  useStrideStore.getState().hydrate(payload);
  try {
    window.localStorage.setItem(DEMO_SEEDED_FLAG, "1");
  } catch {
    /* best effort */
  }
  return true;
}

export function enterDemo(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(DEMO_FLAG, "1");
  } catch {
    /* best effort */
  }
  seedDemoDataIfEmpty();
}

export function exitDemo(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DEMO_FLAG);
  } catch {
    /* best effort */
  }
}
