"use client";

import { useEffect, useState } from "react";
import { useSyncUi } from "@/lib/sync-ui";

export function SyncStatus() {
  const { signedIn, status, pending, dirty, error, conflict, requestSync } = useSyncUi();
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!signedIn) return <span className="text-xs text-slate-500">Local preview</span>;

  let label = "Synced";
  let dot = "bg-emerald-400";
  // Manual sync stays available in a clean, idle session: cycles otherwise run only at page load or
  // when local edits are pushed, so a clean session can be behind other devices until it asks.
  let showButton = true;
  if (conflict) {
    label = "Sync paused: choose";
    dot = "bg-amber-400";
    showButton = false;
  } else if (status === "error") {
    label = error ? `Sync failed: ${error}` : "Sync failed";
    dot = "bg-red-500";
    showButton = true;
  } else if (!online) {
    label = dirty ? "Offline, unsaved changes" : "Offline";
    dot = "bg-orange-400";
  } else if (pending || status === "pulling" || status === "saving") {
    label = "Syncing";
    dot = "bg-sky-400";
    showButton = false;
  } else if (dirty) {
    label = "Unsaved changes";
    dot = "bg-amber-400";
    showButton = true;
  }

  return (
    <div className="flex items-center gap-2 text-xs text-slate-500" data-testid="sync-status">
      <span className={`h-2 w-2 rounded-full ${dot}`} />
      <span data-testid="sync-status-label">{label}</span>
      {showButton && online && (
        <button type="button" data-testid="sync-now" onClick={() => requestSync()} className="rounded border border-slate-600 px-2 py-0.5 text-slate-200 hover:bg-slate-800">
          Sync now
        </button>
      )}
    </div>
  );
}
