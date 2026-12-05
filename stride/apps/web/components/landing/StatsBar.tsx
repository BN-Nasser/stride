"use client";

import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

// Capability facts only. No usage numbers, uptime or ratings: none are measured.
const FACTS = [
  { title: "Tasks, notes, habits, courses", body: "One app for the whole day" },
  { title: "English and Arabic", body: "Right-to-left support in the desktop app" },
  { title: "Windows and Linux desktop app", body: "Downloads not published yet" },
  { title: "Local storage first", body: "Your data lives on your device" },
];

// Numbers that are true about the product. "Free" is text, not a counter — a counter
// counting up to 0 reads like a bug.
const NUMBERS: { display: string; count: number | null; suffix: string; label: string }[] = [
  { display: "7+", count: 7, suffix: "+", label: "Views in one app" },
  { display: "2", count: 2, suffix: "", label: "Languages" },
  { display: "5", count: 5, suffix: "", label: "Tools in one place" },
  { display: "Free", count: null, suffix: "", label: "Cost. Free to use" },
];

function Counter({ value, suffix, display }: { value: number | null; suffix: string; display: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10%" });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);

  useEffect(() => {
    if (value === null || !inView) return;
    if (reduce) {
      setN(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 1.4,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setN(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value, reduce]);

  return (
    <span ref={ref} className="bg-gradient-to-r from-indigo-300 to-violet-300 bg-clip-text text-4xl font-black text-transparent md:text-5xl">
      {value === null ? display : `${n}${suffix}`}
    </span>
  );
}

export function StatsBar() {
  return (
    <section className="border-y border-white/10 bg-[#0f0f1a]/90 px-4 py-16 md:px-6">
      <div className="mx-auto max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="grid grid-cols-2 gap-8 md:grid-cols-4"
        >
          {NUMBERS.map((x) => (
            <div key={x.label} className="text-center">
              <Counter value={x.count} suffix={x.suffix} display={x.display} />
              <div className="mt-2 text-xs text-slate-500 md:text-sm">{x.label}</div>
            </div>
          ))}
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ staggerChildren: 0.08 }}
          className="mx-auto mt-14 grid max-w-6xl gap-8 border-t border-white/5 pt-14 md:grid-cols-4"
        >
          {FACTS.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08, type: "spring" as const, stiffness: 80, damping: 16 }}
              className="text-center"
            >
              <div className="text-lg font-bold text-indigo-300 md:text-xl">{f.title}</div>
              <div className="mt-1 text-xs text-slate-500 md:text-sm">{f.body}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
