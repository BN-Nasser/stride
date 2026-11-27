import Link from "next/link";
import { Button } from "@/components/ui/button";

export function FinalCTA() {
  return (
    <section className="px-4 py-24 md:px-6">
      <div className="mx-auto max-w-5xl rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-500 p-[1px] [animation:gradientShift_6s_ease_infinite]">
        <style>{`
          @keyframes gradientShift {
            0%, 100% { filter: hue-rotate(0deg); }
            50% { filter: hue-rotate(25deg); }
          }
        `}</style>
        <div className="rounded-[22px] bg-[#08080f]/95 px-8 py-16 text-center backdrop-blur-xl">
          <h2 className="text-3xl font-bold text-white md:text-4xl">Start building better habits today.</h2>
          <p className="mt-3 text-slate-300">Try the web app in your browser, no download needed.</p>
          <Link href="/app" className="mt-8 inline-block">
            <Button size="lg" className="px-10">
              Open the web app →
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}

