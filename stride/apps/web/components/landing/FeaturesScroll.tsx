"use client";

import { motion } from "framer-motion";

const FEATURES = [
  {
    title: "Task Management",
    body: "Multi-level subtasks, priority, due dates, auto-advance when children complete, filters, drag-to-reorder, and bulk actions.",
  },
  {
    title: "Habit Tracking",
    body: "Streaks, emoji icons, daily check-in, and a GitHub-style heatmap for consistency.",
  },
  {
    title: "Notes & Folders",
    body: "Rich text, nested folders, instant search, pin to top, and debounced auto-save.",
  },
  {
    title: "Statistics",
    body: "Productivity score, line and bar charts, priority distribution, and range toggles.",
  },
  {
    title: "Graph View",
    body: "Force-directed map linking tasks, habits, and courses with draggable nodes.",
  },
  {
    title: "Cross-Device Sync",
    body: "Optional Firestore sync when you sign in, with offline persistence in the browser.",
  },
  {
    title: "Google Sign-In",
    body: "Sign in with a Google account to sync. Support varies by platform.",
  },
];

export function FeaturesScroll() {
  return (
    <section id="features" className="relative">
      <div className="pointer-events-none fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-2 md:flex">
        {FEATURES.map((_, i) => (
          <span key={i} className="h-2 w-2 rounded-full bg-indigo-500/60" />
        ))}
      </div>
      {FEATURES.map((f) => (
        <div
          key={f.title}
          className="sticky top-0 flex min-h-screen items-center border-t border-white/5 bg-[#08080f]/80 px-4 py-20 backdrop-blur-md md:px-6"
        >
          <div className="mx-auto grid max-w-6xl flex-1 gap-10 md:grid-cols-2 md:gap-16">
            <motion.div
              initial={{ opacity: 0, x: -40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-20%" }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl font-bold text-white md:text-4xl">{f.title}</h2>
              <p className="mt-4 text-slate-400">{f.body}</p>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-20%" }}
              className="relative flex min-h-[220px] items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/10 to-violet-600/10 p-8"
            >
              <div className="absolute inset-0 rounded-2xl bg-[radial-gradient(circle_at_30%_20%,rgba(99,102,241,0.25),transparent_50%)]" />
              <span className="relative text-center text-sm text-slate-300">Stride UI preview · {f.title}</span>
            </motion.div>
          </div>
        </div>
      ))}
    </section>
  );
}

