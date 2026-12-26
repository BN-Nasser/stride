"use client";

import { motion } from "framer-motion";
import { Globe, Monitor, Smartphone } from "lucide-react";

/**
 * Sync, stated plainly. The old version floated three overlapping grey boxes with thin
 * labels and a decorative curve — it read as an unfinished sketch. These are real cards
 * with icons, a one-line explanation each, and an honest status.
 */
const PLATFORMS = [
  {
    icon: Monitor,
    title: "Desktop",
    body: "Windows and Linux. Sign in with Google and your data syncs; offline works without it.",
    status: "Sync supported",
    available: true,
  },
  {
    icon: Globe,
    title: "Browser",
    body: "The web app runs anywhere, no install needed. Sign in to sync; otherwise your data stays on this device.",
    status: "Sync supported",
    available: true,
  },
  {
    icon: Smartphone,
    title: "Mobile",
    body: "The full Stride app on your phone — same tasks, habits, notes and sync, with a layout made for your thumb.",
    status: "APK available",
    available: true,
  },
];

export function CrossPlatform() {
  return (
    <section className="relative overflow-hidden px-4 py-24 md:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.15),transparent_60%)]" />
      <div className="relative mx-auto max-w-5xl text-center">
        <h2 className="text-3xl font-bold text-white md:text-4xl">One account where sync is supported.</h2>
        <p className="mx-auto mt-3 max-w-xl text-slate-400">
          Sign in to sync your data between desktop, web and Android. Everything works offline first.
        </p>
        <div className="mt-12 grid gap-4 text-start md:grid-cols-3">
          {PLATFORMS.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ delay: i * 0.08, type: "spring" as const, stiffness: 80, damping: 16 }}
              className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10">
                  <p.icon className="h-6 w-6 text-indigo-300" aria-hidden="true" />
                </div>
                <span
                  className={
                    p.available
                      ? "rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300"
                      : "rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-400"
                  }
                >
                  {p.status}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{p.body}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
