"use client";

import { motion, useReducedMotion } from "framer-motion";
import { LogIn, RefreshCw, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Compact feature grid (bento). The old version pinned each of the 7 features to a full
 * screen of mostly empty black space; this one shows them all at a glance with large,
 * readable screenshots. Screenshots are real app screens; the two features with no
 * dedicated screen (sync, sign-in) use an icon tile instead of a misleading duplicate.
 */
type Feature = {
  title: string;
  body: string;
  shot?: string;
  icon?: LucideIcon;
  span: string;
};

const FEATURES: Feature[] = [
  {
    title: "Today",
    body: "Your whole day on one screen: open tasks, today's plan, Daily Focus and Daily Habits rings — numbers that always match the rows behind them.",
    shot: "/screens/today.png",
    span: "lg:col-span-3",
  },
  {
    title: "Task Management",
    body: "Inbox, Next Stride, This Week, Waiting, Someday, Done and a real Trash with restore. Multi-level subtasks, priorities, due dates and bulk actions.",
    shot: "/screens/tasks.png",
    span: "lg:col-span-3",
  },
  {
    title: "Habit Tracking",
    body: "Streaks, emoji icons, daily check-in, and a heatmap for consistency.",
    shot: "/screens/habits.png",
    span: "lg:col-span-2",
  },
  {
    title: "Notes & Folders",
    body: "Rich text, nested folders, instant search, pin to top, and debounced auto-save.",
    shot: "/screens/notes.png",
    span: "lg:col-span-2",
  },
  {
    title: "Statistics",
    body: "Productivity score, charts, priority distribution, achievements and range toggles.",
    shot: "/screens/stats.png",
    span: "lg:col-span-2",
  },
  {
    title: "Tracks",
    body: "Branching lists for every project: a track can hold sub-tracks, and sub-tracks can branch again — always visible, with progress on every branch.",
    shot: "/screens/tracks.png",
    span: "lg:col-span-2",
  },
  {
    title: "Reading",
    body: "Save links from anywhere with real previews. Every section has its own To read, Done and Trash.",
    shot: "/screens/reading.png",
    span: "lg:col-span-2",
  },
  {
    title: "Focus",
    body: "A calm timer with your last 7 days from real records — no invented numbers.",
    shot: "/screens/focus.png",
    span: "lg:col-span-2",
  },
  {
    title: "Graph View",
    body: "Force-directed map linking tasks, habits, and courses with draggable nodes.",
    shot: "/screens/feat-graph.png",
    span: "lg:col-span-3",
  },
  {
    title: "Cross-Device Sync",
    body: "Local-first and fully offline. Light data syncs through Firebase; attachments go only to your own Google Drive folder, never to Firebase.",
    icon: RefreshCw,
    span: "lg:col-span-3",
  },
  {
    title: "Google Sign-In",
    body: "Sign in with a Google account to sync across desktop, web and Android. English by default, Arabic RTL.",
    icon: LogIn,
    span: "md:col-span-2 lg:col-span-6",
  },
];

export function FeaturesScroll() {
  const reduce = useReducedMotion();

  return (
    <section id="features" className="scroll-mt-24 px-4 py-24 md:px-6">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center"
        >
          <div className="text-xs font-semibold uppercase tracking-widest text-indigo-400">Features</div>
          <h2 className="mt-2 text-3xl font-bold text-white md:text-4xl">Everything in one place</h2>
          <p className="mx-auto mt-3 max-w-xl text-slate-400">
            Today, tasks, habits, tracks, reading, notes, focus and stats — one system on Windows, Linux, Android and the web.
          </p>
        </motion.div>

        <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-6">
          {FEATURES.map((f, i) => (
            <motion.article
              key={f.title}
              initial={{ opacity: 0, y: reduce ? 0 : 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ delay: (i % 3) * 0.07, type: "spring" as const, stiffness: 80, damping: 16 }}
              className={cn(
                "group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl transition hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-[0_0_40px_rgba(99,102,241,0.2)]",
                f.span
              )}
            >
              {f.shot ? (
                <>
                  <div className="overflow-hidden border-b border-white/10">
                    <img
                      src={f.shot}
                      alt={`Stride UI preview · ${f.title}`}
                      loading="lazy"
                      width={1920}
                      height={1350}
                      className="block w-full transition duration-500 group-hover:scale-[1.02]"
                    />
                  </div>
                  <div className="p-6">
                    <div className="text-xs font-semibold tracking-widest text-indigo-400">
                      {String(i + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}
                    </div>
                    <h3 className="mt-2 text-lg font-semibold text-white">{f.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.body}</p>
                  </div>
                </>
              ) : (
                <div className="flex h-full flex-col justify-center gap-4 p-6 sm:flex-row sm:items-center">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10">
                    {f.icon && <f.icon className="h-6 w-6 text-indigo-300" aria-hidden="true" />}
                  </div>
                  <div>
                    <div className="text-xs font-semibold tracking-widest text-indigo-400">
                      {String(i + 1).padStart(2, "0")} / {String(FEATURES.length).padStart(2, "0")}
                    </div>
                    <h3 className="mt-1 text-lg font-semibold text-white">{f.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-400">{f.body}</p>
                  </div>
                </div>
              )}
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
