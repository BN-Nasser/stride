"use client";

import { motion } from "framer-motion";

// Capability facts only. No usage numbers, uptime or ratings: none are measured.
const FACTS = [
  { title: "Tasks, notes, habits, courses", body: "One app for the whole day" },
  { title: "English and Arabic", body: "Right-to-left support in the desktop app" },
  { title: "Windows and Linux desktop app", body: "Downloads not published yet" },
  { title: "Local storage first", body: "Your data lives on your device" },
];

export function StatsBar() {
  return (
    <section className="border-y border-white/10 bg-[#0f0f1a]/90 px-4 py-16 md:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mx-auto grid max-w-6xl gap-8 md:grid-cols-4"
      >
        {FACTS.map((f) => (
          <div key={f.title} className="text-center">
            <div className="text-lg font-bold text-indigo-300 md:text-xl">{f.title}</div>
            <div className="mt-1 text-xs text-slate-500 md:text-sm">{f.body}</div>
          </div>
        ))}
      </motion.div>
    </section>
  );
}
