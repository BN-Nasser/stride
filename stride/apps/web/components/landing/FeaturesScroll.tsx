"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

const FEATURES = [
  {
    title: "Task Management",
    body: "Multi-level subtasks, priority, due dates, auto-advance when children complete, filters, drag-to-reorder, and bulk actions.",
    shot: "/screens/feat-tasks.png",
  },
  {
    title: "Habit Tracking",
    body: "Streaks, emoji icons, daily check-in, and a GitHub-style heatmap for consistency.",
    shot: "/screens/feat-habits.png",
  },
  {
    title: "Notes & Folders",
    body: "Rich text, nested folders, instant search, pin to top, and debounced auto-save.",
    shot: "/screens/feat-notes.png",
  },
  {
    title: "Statistics",
    body: "Productivity score, line and bar charts, priority distribution, and range toggles.",
    shot: "/screens/feat-stats.png",
  },
  {
    title: "Graph View",
    body: "Force-directed map linking tasks, habits, and courses with draggable nodes.",
    shot: "/screens/feat-graph.png",
  },
  {
    title: "Cross-Device Sync",
    body: "Optional Firestore sync when you sign in, with offline persistence in the browser.",
    shot: "/screens/feat-tasks.png",
  },
  {
    title: "Google Sign-In",
    body: "Sign in with a Google account to sync. Support varies by platform.",
    shot: "/screens/feat-stats.png",
  },
];

function FeatureCard({ f, index, total }: { f: (typeof FEATURES)[number]; index: number; total: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // Depth: as the next card slides over this one, this card eases back.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 0.92]);
  const opacity = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 0.35]);
  const shotY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -28]);

  return (
    <div ref={ref} className="sticky top-0 flex min-h-screen items-center border-t border-white/5 bg-[#08080f]/80 px-4 py-20 backdrop-blur-md md:px-6">
      <motion.div style={{ scale, opacity }} className="mx-auto grid max-w-6xl flex-1 gap-10 md:grid-cols-2 md:gap-16">
        <motion.div
          initial={{ opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-20%" }}
          transition={{ type: "spring" as const, stiffness: 70, damping: 18 }}
        >
          <div className="mb-3 text-xs font-semibold tracking-widest text-indigo-400">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </div>
          <h2 className="text-3xl font-bold text-white md:text-4xl">{f.title}</h2>
          <p className="mt-4 text-slate-400">{f.body}</p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-20%" }}
          transition={{ type: "spring" as const, stiffness: 70, damping: 18 }}
          className="relative flex min-h-[220px] items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/10 to-violet-600/10 p-8"
        >
          <div className="absolute inset-0 rounded-2xl bg-[radial-gradient(circle_at_30%_20%,rgba(99,102,241,0.25),transparent_50%)]" />
          {"shot" in f && f.shot ? (
            <motion.img
              style={{ y: shotY }}
              src={f.shot}
              alt={`Stride UI preview · ${f.title}`}
              className="relative w-full rounded-xl border border-white/10 shadow-2xl shadow-indigo-950/50"
            />
          ) : (
            <span className="relative text-center text-sm text-slate-300">Stride UI preview · {f.title}</span>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}

export function FeaturesScroll() {
  return (
    <section id="features" className="relative">
      <div className="pointer-events-none fixed right-4 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-2 md:flex">
        {FEATURES.map((_, i) => (
          <span key={i} className="h-2 w-2 rounded-full bg-indigo-500/60" />
        ))}
      </div>
      {FEATURES.map((f, i) => (
        <FeatureCard key={f.title} f={f} index={i} total={FEATURES.length} />
      ))}
    </section>
  );
}
