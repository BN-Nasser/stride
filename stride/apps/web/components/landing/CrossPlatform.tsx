"use client";

import { motion } from "framer-motion";

export function CrossPlatform() {
  return (
    <section className="relative overflow-hidden px-4 py-24 md:px-6">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(99,102,241,0.15),transparent_60%)]" />
      <div className="relative mx-auto max-w-5xl text-center">
        <h2 className="text-3xl font-bold text-white md:text-4xl">One account where sync is supported.</h2>
        <p className="mt-3 text-slate-400">Sign in to sync your data between the apps that support it. Platform support is still being completed.</p>
        <div className="relative mx-auto mt-16 flex h-64 items-center justify-center gap-4 md:gap-12">
          <motion.div
            className="h-28 w-40 rounded-xl border border-white/10 bg-white/5 p-3 shadow-lg shadow-indigo-500/20 backdrop-blur-xl md:h-36 md:w-52"
            animate={{ y: [0, -6, 0] }}
            transition={{ repeat: Infinity, duration: 5 }}
          >
            <div className="text-left text-xs text-slate-400">Desktop</div>
          </motion.div>
          <svg className="absolute inset-0 m-auto h-32 w-full opacity-60" viewBox="0 0 400 120">
            <defs>
              <linearGradient id="g" x1="0" x2="1">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#10b981" />
              </linearGradient>
            </defs>
            <path
              d="M40 60 Q200 20 360 60"
              stroke="url(#g)"
              strokeWidth="3"
              fill="none"
              strokeLinecap="round"
              className="animate-pulse"
            />
          </svg>
          <motion.div
            className="h-24 w-36 rounded-xl border border-white/10 bg-white/5 p-3 shadow-lg shadow-emerald-500/20 backdrop-blur-xl md:h-32 md:w-44"
            animate={{ y: [0, 8, 0] }}
            transition={{ repeat: Infinity, duration: 5, delay: 0.5 }}
          >
            <div className="text-left text-xs text-slate-400">Mobile</div>
          </motion.div>
          <motion.div
            className="absolute bottom-0 h-20 w-48 rounded-xl border border-white/10 bg-white/5 p-3 shadow-lg shadow-violet-500/20 backdrop-blur-xl md:h-24 md:w-64"
            animate={{ y: [0, -4, 0] }}
            transition={{ repeat: Infinity, duration: 5, delay: 1 }}
          >
            <div className="text-left text-xs text-slate-400">Browser</div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

