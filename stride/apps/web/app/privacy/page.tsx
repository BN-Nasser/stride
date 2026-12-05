import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy · Stride",
  description: "How Stride handles your data: local first, sync only when you sign in.",
};

export default function PrivacyPage() {
  return (
    <main className="stride-landing min-h-screen bg-[#08080f] px-4 py-28 text-slate-100 md:px-6">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="text-sm text-indigo-300 hover:underline">
          ← Back to home
        </Link>
        <h1 className="mt-6 text-3xl font-black text-white md:text-4xl">Privacy Policy</h1>
        <p className="mt-2 text-sm text-slate-500">Last updated: December 2026</p>

        <div className="mt-8 space-y-6 text-slate-300 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-white">
          <section>
            <h2>Local first</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Stride stores your tasks, habits, notes and settings on your own device first. If you
              never sign in, your data never leaves your device.
            </p>
          </section>
          <section>
            <h2>Demo mode</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              The web demo runs entirely in your browser with sample data. Nothing you do in the
              demo is uploaded anywhere, and no account is created.
            </p>
          </section>
          <section>
            <h2>Signing in with Google</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              If you sign in with Google, Stride syncs your data to your own Firebase/Firestore
              account so it can appear on your other devices. Only you can read it. Signing in is
              optional — the app works without it.
            </p>
          </section>
          <section>
            <h2>What we do not do</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              No advertising, no analytics trackers, no selling or sharing of your data with third
              parties. The contact form on this site opens your own email app — messages go directly
              to the developer, not through a tracking service.
            </p>
          </section>
          <section>
            <h2>Your data, your control</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              You can export all your data as JSON from Settings, and delete all local data from
              the same place. Deleting your synced data removes it from your account.
            </p>
          </section>
          <section>
            <h2>Contact</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Questions about privacy? Email mohamed@users.noreply.github.com.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
