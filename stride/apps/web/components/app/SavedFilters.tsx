"use client";

// Saved filters for the tasks page. Syncs across this account's devices through the shared payload (see syncedListsSync).
// "Save current" stores the all/open/done switch as a rule group. Selecting one filters the list with evaluateFilter.
import { useCallback, useEffect, useState } from "react";
import type { FilterGroup } from "@stride/shared";
import { useT } from "@/lib/i18n";
import { deleteLocal, readList, upsertLocal, viewOfList } from "@/lib/syncedListsWeb";
import { onSyncedListsChanged } from "@/lib/syncedListsSync";

type Saved = { id: string; name: string; group: FilterGroup };

const groupFor = (status: "all" | "open" | "done"): FilterGroup =>
  status === "all" ? { combinator: "and", rules: [] } : { combinator: "and", rules: [{ field: "status", op: "is", value: status }] };

export default function SavedFilters({
  status,
  activeId,
  onSelect,
}: {
  status: "all" | "open" | "done";
  activeId: string | null;
  onSelect: (id: string | null, group: FilterGroup | null) => void;
}) {
  const t = useT();
  const [items, setItems] = useState<Saved[]>([]);
  const [blocked, setBlocked] = useState(false);
  const [name, setName] = useState("");

  const reload = useCallback(() => {
    const r = readList(window.localStorage, "savedFilters", Date.now());
    setBlocked(r.status === "unreadable");
    setItems(viewOfList("savedFilters", r.env) as Saved[]);
  }, []);
  useEffect(reload, [reload]);
  // Sync-applied envelopes land in storage through the setters and fire this event; refresh without a reload.
  useEffect(() => onSyncedListsChanged(reload), [reload]);

  const save = () => {
    const n = name.trim().slice(0, 60);
    if (!n || blocked) return;
    const id = `sf_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    if (upsertLocal(window.localStorage, "savedFilters", id, { name: n, group: groupFor(status), createdAt: Date.now() }, Date.now())) {
      setName("");
      reload();
    }
  };
  const remove = (id: string) => {
    if (blocked) return;
    if (deleteLocal(window.localStorage, "savedFilters", id, Date.now())) {
      if (id === activeId) onSelect(null, null);
      reload();
    }
  };

  return (
    <div className="space-y-2" data-testid="saved-filters">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-slate-300">{t("savedFilters")}</span>
        <span className="rounded-full border border-white/15 px-2 py-0.5 text-[11px] text-slate-400" data-testid="saved-filters-device-only">
          {t("deviceOnly")}
        </span>
        {blocked && <span className="text-xs text-amber-400">{t("unreadableList")}</span>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {items.map((f) => (
          <span key={f.id} className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2 py-0.5 text-xs text-slate-200" data-testid={`saved-filter-${f.id}`}>
            <button type="button" aria-pressed={activeId === f.id} className={activeId === f.id ? "font-bold text-white" : ""} onClick={() => (activeId === f.id ? onSelect(null, null) : onSelect(f.id, f.group))}>
              {f.name}
            </button>
            <button type="button" aria-label={`${t("deleteFilter")} ${f.name}`} onClick={() => remove(f.id)} className="leading-none">
              ×
            </button>
          </span>
        ))}
        {items.length === 0 && !blocked && <span className="text-xs text-slate-500">{t("noSavedFilters")}</span>}
      </div>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) save(); }}
          placeholder={t("filterName")}
          disabled={blocked}
          className="w-48 rounded-lg border border-white/10 bg-black/30 px-3 py-1.5 text-xs text-white"
        />
        <button type="button" onClick={save} disabled={blocked || !name.trim()} className="rounded-lg border border-white/15 px-3 py-1.5 text-xs text-slate-200 disabled:opacity-40">
          {t("saveCurrentFilter")}
        </button>
      </div>
    </div>
  );
}
