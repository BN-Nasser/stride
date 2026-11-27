"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ChevronDown, Sparkles } from "lucide-react";

export function Hero() {
  const words = ["Your Life.", "Organized.", "Elevated."];
  return (
    <section className="relative flex min-h-screen flex-col justify-center overflow-hidden px-4 pb-24 pt-28 md:px-6">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="mesh-blob absolute -left-20 top-20 h-72 w-72 rounded-full bg-indigo-600/40 blur-3xl" />
        <div className="mesh-blob absolute right-0 top-40 h-80 w-80 rounded-full bg-violet-600/35 blur-3xl [animation-delay:-2s]" />
        <div className="mesh-blob absolute bottom-20 left-1/3 h-64 w-64 rounded-full bg-emerald-500/25 blur-3xl [animation-delay:-4s]" />
      </div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-indigo-200 backdrop-blur-xl">
        <Sparkles className="h-3.5 w-3.5 text-indigo-300" aria-hidden="true" /> Now available on all platforms
      </motion.div>
      <h1 className="max-w-4xl font-display text-5xl font-black leading-tight tracking-tight text-white md:text-7xl">
        {words.map((w, i) => (
          <motion.span
            key={w}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 * i }}
            className="block"
          >
            {w}
          </motion.span>
        ))}
      </h1>
      <p className="mt-6 max-w-2xl text-lg text-slate-400 md:text-xl">
        Stride brings together tasks, habits, notes and insights into one system, built first for the desktop. Web and mobile versions are still being completed.
      </p>
      <div className="mt-10 flex flex-wrap gap-4">
        <Link href="/app">
          <Button size="lg" className="px-8">
            Start for Free →
          </Button>
        </Link>
        <a href="#downloads">
          <Button size="lg" variant="outline">
            Downloads
          </Button>
        </a>
      </div>
      <div className="mt-10 flex flex-wrap gap-6 text-xs text-slate-500">
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-500" /> Windows desktop
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-violet-500" /> Linux desktop
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Android (in development)
        </span>
        <span className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-sky-500" /> Web preview
        </span>
      </div>
      <motion.div
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 md:block"
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
      >
        <ChevronDown className="h-8 w-8 text-slate-500" />
      </motion.div>
    </section>
  );
}

