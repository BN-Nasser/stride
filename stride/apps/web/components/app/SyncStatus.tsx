"use client";

import { useEffect, useState } from "react";
import { useSyncUi } from "@/lib/sync-ui";
import { useSyncStatusText } from "./syncStatusText";

export function SyncStatus() {
  const { signedIn, status, pending, dirty, error, conflict, requestSync } = useSyncUi();
  const st = useSyncStatusText();
  const [online, setOnline] = useState(true);
  const [showDetail, setShowDetail] = useState(false);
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

  if (!signedIn) return <span className="text-xs text-slate-500">{st("localPreview")}</span>;

  let label = st("synced");
  // The full error text, when there is one. It is shown shortened on small screens but stays in the title and for screen readers.
  let fullError = "";
  let dot = "bg-emerald-400";
  // Manual sync stays available in a clean, idle session: cycles otherwise run only at page load or
  // when local edits are pushed, so a clean session can be behind other devices until it asks.
  let showButton = true;
  if (conflict) {
    label = st("paused");
    dot = "bg-amber-400";
    showButton = false;
  } else if (status === "error") {
    label = st("failed");
    fullError = error ? `${st("failed")}: ${error}` : "";
    dot = "bg-red-500";
    showButton = true;
  } else if (!online) {
    label = dirty ? st("offlineDirty") : st("offline");
    dot = "bg-orange-400";
  } else if (pending || status === "pulling" || status === "saving") {
    label = st("syncing");
    dot = "bg-sky-400";
    showButton = false;
  } else if (dirty) {
    label = st("unsaved");
    dot = "bg-amber-400";
    showButton = true;
  }

  return (
    <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 text-xs text-slate-500" data-testid="sync-status" role="status" aria-live="polite">
      <span className={`h-2 w-2 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      {fullError ? (
        <>
          <span className="sr-only" data-testid="sync-status-label">{fullError}</span>
          <span aria-hidden="true" title={fullError} className="min-w-0 max-w-[16rem] truncate">{label}{": "}{error}</span>
          <button
            type="button"
            aria-expanded={showDetail}
            onClick={() => setShowDetail((v) => !v)}
            className="rounded border border-slate-600 px-2 py-1 text-slate-200 hover:bg-slate-800"
          >
            {showDetail ? st("hideDetails") : st("showDetails")}
          </button>
          {showDetail && (
            <p aria-hidden="true" className="w-full whitespace-pre-wrap break-words text-slate-400" data-testid="sync-error-detail">{fullError}</p>
          )}
        </>
      ) : (
        <span data-testid="sync-status-label" className="min-w-0 break-words">{label}</span>
      )}
      {showButton && online && (
        <button type="button" data-testid="sync-now" onClick={() => requestSync()} className="rounded border border-slate-600 px-2 py-1 text-slate-200 hover:bg-slate-800">
          {st("syncNow")}
        </button>
      )}
    </div>
  );
}
