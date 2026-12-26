"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { Check, Copy, Globe, Monitor, Smartphone, Terminal } from "lucide-react";
import { STRIDE_DEVELOPER } from "@stride/shared/constants/developer";
import { Button } from "@/components/ui/button";

// Real download routes, stated plainly:
// - Windows: installer on the public releases repo.
// - Linux: Snap (stride-app) and the Ubuntu PPA — both live.
// - Android: APK attached to the Stride repo's GitHub Release by the
//   stride-android-apk workflow (artifact on manual runs, release asset on tags).
// - Web: runs in the browser, no install.
const WINDOWS_URL = `${STRIDE_DEVELOPER.githubRepo}/releases/latest`;
const APK_URL =
  "https://github.com/BN-Nasser/stride/releases/latest/download/stride-android.apk";
const APK_RELEASES_URL = "https://github.com/BN-Nasser/stride/releases";

const SNAP_CMD = "sudo snap install stride-app";
const PPA_CMD =
  "sudo add-apt-repository ppa:bn-nasser/apps && sudo apt update && sudo apt install stride";

function CommandRow({ label, command }: { label: string; command: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };
  return (
    <div className="mt-3">
      <div className="text-xs font-semibold uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-1.5 flex items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5">
        <Terminal className="h-4 w-4 shrink-0 text-indigo-300" aria-hidden="true" />
        <code className="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-[13px] leading-relaxed text-slate-100">
          {command}
        </code>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy: ${command}`}
          className="shrink-0 rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:border-indigo-400/50 hover:text-white"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

const cardClass =
  "group rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl transition hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-[0_0_40px_rgba(99,102,241,0.2)]";

function Card({
  index,
  icon: Icon,
  title,
  sub,
  children,
}: {
  index: number;
  icon: typeof Monitor;
  title: string;
  sub: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10%" }}
      transition={{ delay: index * 0.07, type: "spring" as const, stiffness: 80, damping: 16 }}
      className={cardClass}
    >
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10">
          <Icon className="h-5 w-5 text-indigo-300" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-white">{title}</h3>
          <p className="text-sm text-slate-500">{sub}</p>
        </div>
      </div>
      {children}
    </motion.div>
  );
}

export function Downloads() {
  return (
    <section id="downloads" className="scroll-mt-24 px-4 py-24 md:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-white md:text-4xl">Get Stride</h2>
        <p className="mx-auto mt-3 max-w-xl text-center text-sm text-slate-400">
          Free forever, on every screen you own. Windows, Linux, Android — or straight in your
          browser, no install and no account needed.
        </p>
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          <Card index={0} icon={Monitor} title="Stride for Windows" sub="Windows desktop app · installer">
            <div className="mt-5">
              <a href={WINDOWS_URL} target="_blank" rel="noreferrer" className="inline-block">
                <Button className="w-full shadow-lg shadow-indigo-600/30 sm:w-auto">
                  Download for Windows →
                </Button>
              </a>
              <p className="mt-2 text-xs text-slate-500">
                Latest installer from GitHub Releases (stride-releases).
              </p>
            </div>
          </Card>

          <Card index={1} icon={Terminal} title="Stride for Linux" sub="Ubuntu / Debian · Snap or APT">
            <CommandRow label="Snap" command={SNAP_CMD} />
            <CommandRow label="APT / PPA" command={PPA_CMD} />
          </Card>

          <Card index={2} icon={Smartphone} title="Stride for Android" sub="Android app · APK download · v1.2.2">
            <div className="mt-5">
              <a href={APK_URL} className="inline-block">
                <Button className="w-full shadow-lg shadow-indigo-600/30 sm:w-auto">
                  Download APK →
                </Button>
              </a>
              <p className="mt-2 text-xs text-slate-500">
                Direct APK from the latest GitHub Release. All releases:{" "}
                <a
                  href={APK_RELEASES_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-indigo-300 underline-offset-2 hover:underline"
                >
                  github.com/BN-Nasser/stride/releases
                </a>
              </p>
            </div>
          </Card>

          <Card index={3} icon={Globe} title="Stride for Web" sub="Runs in the browser · no install">
            <div className="mt-5">
              <Link href="/demo" className="inline-block">
                <Button variant="outline" className="w-full sm:w-auto">
                  Try the demo →
                </Button>
              </Link>
              <p className="mt-2 text-xs text-slate-500">
                Sample data, stored in this browser only.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
