// Pure toggle rule for the per-list sync choice (same as desktop toggleExtraSet). THIS DEVICE ONLY on web for now.
import { setExtraKeyExcluded, type SyncRules } from "@stride/shared";

// Unticking turns "Sync all" off. Re-ticking while "Sync all" is on leaves it on.
export function toggleExtraSet(rules: SyncRules, name: string): SyncRules {
  const wasExcluded = rules.excludedExtraKeys.includes(name);
  const next = setExtraKeyExcluded(rules, name, !wasExcluded);
  return rules.all && wasExcluded ? { ...next, all: true } : next;
}
