"use client";

import { motion, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";

function Counter({ end, label }: { end: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!visible) return;
    const dur = 1200;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      setN(Math.floor(end * p));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [visible, end]);
  return (
    <div ref={ref} className="text-center">
      <div className="text-3xl font-black text-indigo-300 md:text-4xl">{n.toLocaleString()}+</div>
      <div className="mt-1 text-xs text-slate-500 md:text-sm">{label}</div>
    </div>
  );
}

export function StatsBar() {
  return (
    <section className="border-y border-white/10 bg-[#0f0f1a]/90 px-4 py-16 md:px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="mx-auto grid max-w-6xl gap-8 md:grid-cols-4"
      >
        <Counter end={10000} label="Tasks Completed" />
        <Counter end={500} label="Active Users" />
        <div className="text-center">
          <div className="text-3xl font-black text-sky-300 md:text-4xl">99.9%</div>
          <div className="mt-1 text-xs text-slate-500 md:text-sm">Uptime</div>
        </div>
        <div className="text-center">
          <div className="text-3xl font-black text-emerald-400 md:text-4xl">4.9★</div>
          <div className="mt-1 text-xs text-slate-500 md:text-sm">Rating</div>
        </div>
      </motion.div>
    </section>
  );
}
