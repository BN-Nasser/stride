import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms · Stride",
  description: "Terms of use for the Stride app.",
};

export default function TermsPage() {
  return (
    <main className="stride-landing min-h-screen bg-[#08080f] px-4 py-28 text-slate-100 md:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-indigo-300 hover:underline">
          ← Back to home
        </Link>
        <h1 className="mt-6 text-3xl font-black text-white md:text-4xl">Terms of Use</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-slate-300 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white">
          <section>
            <h2>Free to use</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Stride is free to use. There are no paid plans, no subscriptions and no in-app
              purchases at this time.
            </p>
          </section>
          <section>
            <h2>Your data is yours</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Everything you create in Stride belongs to you. You can export it at any time from
              Settings, and delete it from the same place.
            </p>
          </section>
          <section>
            <h2>Availability</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Stride is under active development. The web preview is live; Windows and Linux
              installers are in preparation and Android is planned. Features may change, and the
              app is provided as-is, without warranty of any kind.
            </p>
          </section>
          <section>
            <h2>Fair use</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Use Stride lawfully and do not use it to harm others, to store illegal content, or to
              abuse the sync service. Accounts that do so may lose sync access.
            </p>
          </section>
          <section>
            <h2>Changes</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              These terms may change as Stride develops. The date above shows the latest version.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
