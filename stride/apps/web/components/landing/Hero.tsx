"use client";

import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { ChevronDown, Flame, Sparkles } from "lucide-react";

// Entrance: opacity + rise only. No blur-in — the title used to arrive blurry for seconds.
const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};
const rise = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 90, damping: 18 } },
};

export function Hero() {
  const words = ["Your Life.", "Organized.", "Elevated."];
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const contentY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : 120]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, reduce ? 1 : 0]);
  const bgY = useTransform(scrollYProgress, [0, 1], [0, reduce ? 0 : -80]);

  return (
    <section ref={ref} className="relative flex min-h-screen flex-col justify-center overflow-hidden px-4 pb-24 pt-28 md:px-6">
      <motion.div style={{ y: bgY }} className="pointer-events-none absolute inset-0 -z-10">
        <div className="aurora absolute -top-1/3 left-1/2 h-[80vmax] w-[80vmax] -translate-x-1/2 rounded-full opacity-30" />
        <div className="mesh-blob absolute -left-20 top-20 h-72 w-72 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="mesh-blob absolute right-0 top-40 h-80 w-80 rounded-full bg-violet-600/35 blur-3xl [animation-delay:-2s]" />
        <div className="mesh-blob absolute bottom-20 left-1/3 h-64 w-64 rounded-full bg-emerald-500/25 blur-3xl [animation-delay:-4s]" />
      </motion.div>
      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        style={{ y: contentY, opacity: contentOpacity }}
        className="mx-auto grid w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16"
      >
        <div>
          <motion.div variants={rise} className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-indigo-200 backdrop-blur-xl">
            <Sparkles className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" /> Web preview is live · Desktop coming soon
          </motion.div>
          <h1 className="max-w-4xl font-display text-5xl font-black leading-tight tracking-tight text-white md:text-7xl">
            {words.map((w, i) => (
              <motion.span key={w} variants={rise} className="block">
                {i === words.length - 1 ? (
                  <span className="bg-gradient-to-r from-indigo-300 via-violet-300 to-emerald-300 bg-clip-text text-transparent">{w}</span>
                ) : (
                  w
                )}
              </motion.span>
            ))}
          </h1>
          <motion.p variants={rise} className="mt-6 max-w-2xl text-lg text-slate-400 md:text-xl">
            Stride brings together tasks, habits, notes and insights into one system. Try the web
            preview in your browser — no download, no account. Windows and Linux installers are in
            preparation; Android comes later.
          </motion.p>
          <motion.div variants={rise} className="mt-10 flex flex-wrap gap-4">
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} transition={{ type: "spring", stiffness: 400, damping: 17 }}>
              <Link href="/demo">
                <Button size="lg" className="px-8 shadow-lg shadow-indigo-600/30">
                  Try the demo →
                </Button>
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} transition={{ type: "spring", stiffness: 400, damping: 17 }}>
              <a href="#downloads">
                <Button size="lg" variant="outline">
                  Downloads
                </Button>
              </a>
            </motion.div>
          </motion.div>
          <motion.div variants={rise} className="mt-10 flex flex-wrap gap-6 text-xs text-slate-500">
            {[
              ["bg-emerald-500", "Web preview · live now"],
              ["bg-indigo-500", "Windows · in preparation"],
              ["bg-violet-500", "Linux · in preparation"],
              ["bg-sky-500", "Android · planned"],
            ].map(([dot, label]) => (
              <span key={label} className="flex items-center gap-2">
                <span className={`h-2 w-2 rounded-full ${dot}`} /> {label}
              </span>
            ))}
          </motion.div>
        </div>

        {/* Real product preview: the actual tasks screen, in a browser frame. */}
        <motion.div
          variants={rise}
          className="relative mx-auto w-full max-w-xl lg:max-w-none"
        >
          <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0f0f1a] shadow-2xl shadow-indigo-950/60">
            <div className="flex items-center gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-3">
              <span className="h-3 w-3 rounded-full bg-red-400/80" />
              <span className="h-3 w-3 rounded-full bg-amber-400/80" />
              <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
              <span className="ml-3 truncate text-xs text-slate-500">Stride — Tasks</span>
            </div>
            <img
              src="/screens/feat-tasks.png"
              alt="Stride tasks screen — subtasks, priorities and due dates"
              className="block w-full"
              width={1920}
              height={1350}
            />
          </div>
          <motion.div
            animate={reduce ? {} : { y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 5 }}
            className="absolute -left-3 top-10 flex items-center gap-2 rounded-xl border border-white/10 bg-[#0f0f1a]/95 px-3 py-2 shadow-xl shadow-indigo-950/50 backdrop-blur-xl sm:-left-6"
          >
            <Flame className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            <span className="text-xs text-slate-200">
              <span className="font-bold text-white">6-day</span> habit streak
            </span>
          </motion.div>
          <motion.div
            animate={reduce ? {} : { y: [0, 6, 0] }}
            transition={{ repeat: Infinity, duration: 5, delay: 0.6 }}
            className="absolute -bottom-4 right-4 flex items-center gap-2 rounded-xl border border-white/10 bg-[#0f0f1a]/95 px-3 py-2 shadow-xl shadow-indigo-950/50 backdrop-blur-xl"
          >
            <span className="h-2 w-2 rounded-full bg-indigo-400" />
            <span className="text-xs text-slate-200">
              <span className="font-bold text-white">2 done</span> today
            </span>
          </motion.div>
        </motion.div>
      </motion.div>
      <motion.div
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 md:block"
        animate={reduce ? {} : { y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
      >
        <ChevronDown className="h-8 w-8 text-slate-500" />
      </motion.div>
    </section>
  );
}
