import Link from "next/link";
import { Button } from "@/components/ui/button";

const ITEMS = [
  {
    title: "Stride for Windows",
    sub: "Windows 10 / 11 · 64-bit",
    href: "https://github.com/MO-NASSER9/stride/releases/latest/download/STRIDE-Setup.exe",
    label: "Download .exe",
  },
  {
    title: "Stride for Linux",
    sub: "Ubuntu 20.04+ · Debian package",
    href: "https://github.com/MO-NASSER9/stride/releases/latest/download/STRIDE-Ubuntu.deb",
    label: "Download .deb",
  },
  {
    title: "Stride for Android",
    sub: "Android 8.0+ · Direct APK",
    href: "https://github.com/MO-NASSER9/stride/releases/latest/download/STRIDE-Android.apk",
    label: "Download .apk",
  },
  {
    title: "Stride for Web",
    sub: "Any browser · Zero install",
    href: "/app",
    label: "Open Web App →",
    internal: true,
  },
];

export function Downloads() {
  return (
    <section id="downloads" className="scroll-mt-24 px-4 py-24 md:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-white md:text-4xl">Get Stride. Free. Always.</h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2">
          {ITEMS.map((x) => (
            <div
              key={x.title}
              className="group rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-xl transition hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-[0_0_40px_rgba(99,102,241,0.2)]"
            >
              <h3 className="text-lg font-semibold text-white">{x.title}</h3>
              <p className="mt-1 text-sm text-slate-500">{x.sub}</p>
              {x.internal ? (
                <Link href={x.href} className="mt-4 inline-block">
                  <Button variant="outline" className="w-full sm:w-auto">
                    {x.label}
                  </Button>
                </Link>
              ) : (
                <a href={x.href} target="_blank" rel="noreferrer" className="mt-4 inline-block">
                  <Button variant="outline" className="w-full sm:w-auto">
                    {x.label}
                  </Button>
                </a>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
