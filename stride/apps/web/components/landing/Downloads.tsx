"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { STRIDE_DEVELOPER } from "@stride/shared/constants/developer";
import { Button } from "@/components/ui/button";

const RELEASES_URL = `${STRIDE_DEVELOPER.githubRepo}/releases`;

const ITEMS = [
  {
    title: "Stride for Windows",
    sub: "Windows desktop app · installer via GitHub Releases",
    href: RELEASES_URL,
    label: "Get the installer →",
    soon: "First release in preparation",
    available: false,
    internal: false,
  },
  {
    title: "Stride for Linux",
    sub: "Ubuntu / Debian · Snap and APT via GitHub Releases",
    href: RELEASES_URL,
    label: "Get the package →",
    soon: "First release in preparation",
    available: false,
    internal: false,
  },
  {
    title: "Stride for Android",
    sub: "Planned · desktop and web come first",
    href: "",
    label: "Not available yet",
    soon: "",
    available: false,
    internal: false,
  },
  {
    title: "Stride for Web",
    sub: "Runs in the browser · no install needed",
    href: "/app",
    label: "Open Web App →",
    soon: "",
    available: true,
    internal: true,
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
              {x.available && x.internal ? (
                <Link href={x.href} className="mt-4 inline-block">
                  <Button variant="outline" className="w-full sm:w-auto">
                    {x.label}
                  </Button>
                </Link>
              ) : x.available && x.href ? (
                <a href={x.href} target="_blank" rel="noreferrer" className="mt-4 inline-block">
                  <Button variant="outline" className="w-full sm:w-auto">
                    {x.label}
                  </Button>
                </a>
              ) : (
                <div className="mt-4">
                  <Button variant="outline" className="w-full sm:w-auto" disabled aria-disabled="true">
                    {x.label}
                  </Button>
                  {x.soon ? <p className="mt-2 text-xs text-slate-500">{x.soon}</p> : null}
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
