"use client";

// Settings: per-list sync choice for the four synced lists, same rules key as desktop (SyncRules.excludedExtraKeys).
// THIS DEVICE ONLY: the choice is stored in this browser, and the web app does not send these lists to the account yet,
// so unticking one changes nothing about what leaves the browser today. Local copies are never deleted.
import { useEffect, useState } from "react";
import {
  EXCLUDABLE_EXTRA_KEYS,
  SYNC_RULES_KEY,
  parseSyncRules,
  serializeSyncRules,
  type SyncRules,
} from "@stride/shared";
import { useT, type Key } from "@/lib/i18n";
import { toggleExtraSet } from "@/lib/syncScopeToggle";

const LABEL: Record<string, Key> = {
  savedFilters: "listSavedFilters",
  tagDefs: "listTagDefs",
  taskDefaults: "listTaskDefaults",
  calendarColorRules: "listColorRules",
};

export default function SyncScopeToggles() {
  const t = useT();
  const [rules, setRules] = useState<SyncRules | null>(null);
  useEffect(() => {
    try { setRules(parseSyncRules(window.localStorage.getItem(SYNC_RULES_KEY))); } catch { setRules(parseSyncRules(null)); }
  }, []);
  if (!rules) return null;
  const save = (next: SyncRules) => {
    setRules(next);
    try { window.localStorage.setItem(SYNC_RULES_KEY, serializeSyncRules(next)); } catch { /* keep in memory */ }
  };
  return (
    <div className="mt-4 border-t border-white/10 pt-4" data-testid="sync-scope-toggles">
      <h3 className="text-sm font-semibold text-white">{t("syncChoose")}</h3>
      <p className="mt-1 text-xs text-slate-500">{t("syncChooseHint")}</p>
      <div className="mt-2 space-y-1">
        {EXCLUDABLE_EXTRA_KEYS.map((name) => (
          <label key={name} className="flex items-center gap-2 text-sm text-slate-300">
            <input type="checkbox" data-testid={`sync-extra-${name}`} checked={!rules.excludedExtraKeys.includes(name)} onChange={() => save(toggleExtraSet(rules, name))} />
            {t(LABEL[name] ?? "syncedLists")}
          </label>
        ))}
      </div>
    </div>
  );
}
