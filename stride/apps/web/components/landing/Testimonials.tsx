"use client";

import { motion } from "framer-motion";

const ROW = [
  {
    q: "Stride replaced three apps for me. The habit tracker alone is worth it.",
    a: "Sarah K.",
    r: "Designer",
  },
  {
    q: "The cross-device sync is flawless. Everything is where I left it.",
    a: "Ahmed R.",
    r: "Software Engineer",
  },
  {
    q: "Finally a productivity app that doesn't get in the way. Clean, fast, beautiful.",
    a: "Maria L.",
    r: "Product Manager",
  },
];

export function Testimonials() {
  return (
    <section className="px-4 py-24 md:px-6">
      <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
        {ROW.map((t, i) => (
          <motion.div
            key={t.a}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08 }}
            className="relative rounded-2xl border border-white/10 bg-gradient-to-br from-indigo-500/5 to-violet-600/5 p-6 before:absolute before:inset-0 before:rounded-2xl before:border before:border-indigo-500/20 before:content-['']"
          >
            <div className="mb-3 text-amber-400">★★★★★</div>
            <p className="text-slate-300">&ldquo;{t.q}&rdquo;</p>
            <p className="mt-4 text-sm text-slate-500">
              — {t.a}, {t.r}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
