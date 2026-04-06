"use client";

import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { auth } from "@/lib/firebase";

export function SyncStatus() {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, setUser);
  }, []);
  const online = typeof navigator !== "undefined" && navigator.onLine;

  if (!user) return <span className="text-xs text-slate-500">Local preview</span>;
  return (
    <div className="flex items-center gap-2 text-xs text-slate-500">
      <span className={`h-2 w-2 rounded-full ${online ? "bg-emerald-400" : "bg-orange-400"}`} />
      {online ? "Synced ✓" : "Offline ●"}
    </div>
  );
}
