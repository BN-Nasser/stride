"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AppAreaError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center justify-center gap-5 px-4 py-16 text-center">
      <h1 className="text-xl font-semibold text-white">App area error</h1>
      <p className="text-sm text-slate-400">
        This section hit an unexpected error. Your data in the browser is unchanged unless you chose to clear it.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={() => reset()}>
          Retry
        </Button>
        <Button type="button" variant="outline" asChild>
          <Link href="/app">Dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
