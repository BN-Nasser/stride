"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { enterDemo } from "@/lib/demo";

/** /demo — enters local-only demo mode (no account, no backend) and opens the app. */
export default function DemoPage() {
  const router = useRouter();

  useEffect(() => {
    enterDemo();
    router.replace("/app");
  }, [router]);

  return (
    <div className="stride-auth flex min-h-screen items-center justify-center bg-[#08080f] px-4 text-slate-400">
      Loading the demo…
    </div>
  );
}
