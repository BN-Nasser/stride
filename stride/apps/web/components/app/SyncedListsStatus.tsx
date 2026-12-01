"use client";

// Settings section: how many entries each synced list holds in this browser. Read only.
// THIS DEVICE ONLY: the shared sync payload does not carry these lists yet, so nothing here is sent to the account.
import { useCallback, useEffect, useState } from "react";
import { SYNCED_KINDS, type SyncedKind } from "@stride/shared";
import { useT, type Key } from "@/lib/i18n";
import { readList } from "@/lib/syncedListsWeb";
import { onSyncedListsChanged } from "@/lib/syncedListsSync";
import SyncScopeToggles from "@/components/app/SyncScopeToggles";

const LABEL: Record<SyncedKind, Key> = {
  savedFilters: "listSavedFilters",
  tagDefs: "listTagDefs",
  taskDefaults: "listTaskDefaults",
  calendarColorRules: "listColorRules",
};

type Row = { kind: SyncedKind; count: number; unreadable: boolean };

export default function SyncedListsStatus() {
  const t = useT();
  const [rows, setRows] = useState<Row[] | null>(null);
  const reload = useCallback(() => {
    const now = Date.now();
    setRows(
      SYNCED_KINDS.map((kind) => {
        const r = readList(window.localStorage, kind, now);
        return { kind, count: Object.keys(r.env.entries).length, unreadable: r.status === "unreadable" };
      })
    );
  }, []);
  useEffect(reload, [reload]);
  // Sync-applied envelopes land in storage through the setters and fire this event; refresh without a reload.
  useEffect(() => onSyncedListsChanged(reload), [reload]);
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6" data-testid="synced-lists-status">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="font-semibold text-white">{t("syncedLists")}</h2>
        <span className="rounded-full border border-white/15 px-2 py-0.5 text-xs text-slate-400" data-testid="synced-lists-device-only">
          {t("deviceOnly")}
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-500">{t("syncedListsHint")}</p>
      <ul className="mt-3 space-y-1 text-sm text-slate-300">
        {(rows ?? []).map((r) => (
          <li key={r.kind} className="flex justify-between gap-4" data-testid={`synced-list-${r.kind}`}>
            <span>{t(LABEL[r.kind])}</span>
            <span className="text-slate-400">{r.unreadable ? t("unreadableList") : `${r.count} ${t("entriesN")}`}</span>
          </li>
        ))}
      </ul>
      <SyncScopeToggles />
    </section>
  );
}
