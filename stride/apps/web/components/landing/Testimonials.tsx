"use client";

import { motion } from "framer-motion";
import { CalendarCheck, NotebookPen, Flame } from "lucide-react";

// Product capability highlights. This file replaced a set of unsourced testimonials.
const ROW = [
  {
    icon: CalendarCheck,
    title: "Plan your day",
    body: "Today and Next 7 Days views, a calendar, a board, folders, tags and subtasks keep every task in reach.",
  },
  {
    icon: NotebookPen,
    title: "Write rich notes",
    body: "A rich text editor with tables, lists and folders for notes that sit next to your tasks.",
  },
  {
    icon: Flame,
    title: "Build habits and track courses",
    body: "Daily habit streaks and course tracking live in the same place as your tasks.",
  },
];

export function Highlights() {
  return (
    <section className="px-4 py-24 md:px-6">
      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
        {ROW.map((t, i) => (
          <motion.div
            key={t.title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/5 to-violet-600/5 p-6"
          >
            <t.icon className="mb-3 h-6 w-6 text-indigo-300" aria-hidden="true" />
            <h3 className="text-lg font-semibold text-white">{t.title}</h3>
            <p className="mt-2 text-slate-300">{t.body}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
