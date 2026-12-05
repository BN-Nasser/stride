"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { STRIDE_DEVELOPER } from "@stride/shared/constants/developer";
import { Button } from "@/components/ui/button";

const RELEASES_URL = `${STRIDE_DEVELOPER.githubRepo}/releases`;

// Honest availability. No disabled buttons: a card either links somewhere real or states
// plainly that nothing is published yet. The releases repo has no releases at the time of
// writing, so the Windows/Linux cards link to the releases page with that stated upfront.
const ITEMS = [
  {
    title: "Stride for Windows",
    sub: "Windows desktop app · installer via GitHub Releases",
    href: RELEASES_URL,
    label: "Check GitHub Releases →",
    note: "First release in preparation — no installer published yet",
    kind: "link" as const,
  },
  {
    title: "Stride for Linux",
    sub: "Ubuntu / Debian · Snap and APT via GitHub Releases",
    href: RELEASES_URL,
    label: "Check GitHub Releases →",
    note: "First release in preparation — no package published yet",
    kind: "link" as const,
  },
  {
    title: "Stride for Android",
    sub: "Planned · desktop and web come first",
    href: "",
    label: "Not available yet",
    note: "",
    kind: "status" as const,
  },
  {
    title: "Stride for Web",
    sub: "Runs in the browser · no install, no account needed",
    href: "/demo",
    label: "Try the demo →",
    note: "Sample data, stored in this browser only",
    kind: "demo" as const,
  },
];

export function Downloads() {
  return (
    <section id="downloads" className="scroll-mt-24 px-4 py-24 md:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-white md:text-4xl">Get Stride</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-slate-400">
          Desktop packages ship through GitHub Releases. The web app runs anywhere, no install needed.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {ITEMS.map((x, i) => (
            <motion.div
              key={x.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ delay: i * 0.07, type: "spring" as const, stiffness: 80, damping: 16 }}
              className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl transition hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-[0_0_40px_rgba(99,102,241,0.2)]"
            >
              <h3 className="text-lg font-semibold text-white">{x.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{x.sub}</p>
              {x.kind === "demo" ? (
                <div className="mt-4">
                  <Link href={x.href} className="inline-block">
                    <Button variant="outline" className="w-full sm:w-auto">
                      {x.label}
                    </Button>
                  </Link>
                  {x.note ? <p className="mt-2 text-xs text-slate-500">{x.note}</p> : null}
                </div>
              ) : x.kind === "link" ? (
                <div className="mt-4">
                  <a href={x.href} target="_blank" rel="noreferrer" className="inline-block">
                    <Button variant="outline" className="w-full sm:w-auto">
                      {x.label}
                    </Button>
                  </a>
                  {x.note ? <p className="mt-2 text-xs text-slate-500">{x.note}</p> : null}
                </div>
              ) : (
                <p className="mt-4 text-sm font-medium text-slate-400">{x.label}</p>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
