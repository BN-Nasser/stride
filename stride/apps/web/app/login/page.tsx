"use client";

import { signInWithPopup } from "firebase/auth";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { auth, isFirebaseConfigured, provider } from "@/lib/firebase";
import { enterDemo } from "@/lib/demo";
import { Button } from "@/components/ui/button";

export default function LoginPage() {
  const router = useRouter();
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const signIn = async () => {
    if (!auth || !provider) {
      setErr("Firebase is not configured.");
      return;
    }
    setLoading(true);
    setErr("");
    try {
      await signInWithPopup(auth, provider);
      router.replace("/app");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Sign-in failed");
    } finally {
      setLoading(false);
    }
  };

  const tryDemo = () => {
    enterDemo();
    router.replace("/app");
  };

  return (
    <div className="stride-auth flex min-h-screen flex-col items-center justify-center bg-[#08080f] px-4">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(99,102,241,0.25),transparent_55%)]" />
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-8 text-center shadow-[0_0_60px_rgba(99,102,241,0.25)] backdrop-blur-xl">
        <div className="bg-gradient-to-r from-indigo-400 to-violet-500 bg-clip-text text-3xl font-black text-transparent">STRIDE</div>
        <p className="mt-3 text-sm text-slate-400">
          {isFirebaseConfigured ? "Sign in with Google to sync your data across every device." : "Add Firebase keys to .env.local to enable sign-in."}
        </p>
        <Button className="mt-8 w-full" disabled={!isFirebaseConfigured || loading} onClick={() => void signIn()}>
          Continue with Google
        </Button>
        <div className="my-5 flex items-center gap-3 text-xs text-slate-500">
          <span className="h-px flex-1 bg-white/10" />
          or
          <span className="h-px flex-1 bg-white/10" />
        </div>
        <Button variant="outline" className="w-full" onClick={tryDemo}>
          Try the demo — no account needed
        </Button>
        <p className="mt-3 text-xs text-slate-500">Demo data with sample tasks, habits and notes. Everything stays in this browser — nothing is uploaded.</p>
        {err && <p className="mt-4 text-xs text-red-400">{err}</p>}
        <Link href="/" className="mt-8 block text-sm text-indigo-300 hover:underline">
          ← Back to home
        </Link>
      </div>
    </div>
  );
}
