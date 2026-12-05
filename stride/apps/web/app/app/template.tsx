"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Re-mounts on every navigation inside /app, giving each page a soft enter transition. */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring" as const, stiffness: 120, damping: 20 }}
      className="min-h-full"
    >
      {children}
    </motion.div>
  );
}
