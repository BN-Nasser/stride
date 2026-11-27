import Link from "next/link";
import { Button } from "@/components/ui/button";

const ITEMS = [
  {
    title: "Stride for Windows",
    sub: "Windows desktop app · installer not published yet",
    href: "",
    label: "Not available yet",
  },
  {
    title: "Stride for Linux",
    sub: "Ubuntu / Debian desktop app · package not published yet",
    href: "",
    label: "Not available yet",
  },
  {
    title: "Stride for Android",
    sub: "Android app in development · no build published",
    href: "",
    label: "Not available yet",
  },
  {
    title: "Stride for Web",
    sub: "Runs in the browser · preview",
    href: "/app",
    label: "Open Web App →",
    internal: true,
  },
];

export function Downloads() {
  return (
    <section id="downloads" className="scroll-mt-24 px-4 py-24 md:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-white md:text-4xl">Get Stride</h2>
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
              ) : x.href ? (
                <a href={x.href} target="_blank" rel="noreferrer" className="mt-4 inline-block">
                  <Button variant="outline" className="w-full sm:w-auto">
                    {x.label}
                  </Button>
                </a>
              ) : (
                <Button variant="outline" className="mt-4 w-full sm:w-auto" disabled aria-disabled="true">
                  {x.label}
                </Button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

