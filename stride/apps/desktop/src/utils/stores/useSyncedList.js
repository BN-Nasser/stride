// React binding for one synced list. External shape is unchanged for callers:
// [view, setView, loaded, readFailed, writesPaused], setView takes a value or an updater.
// Internally the list lives as an envelope under its new local key, and setView turns
// "the list the UI now shows" into per-entry upserts and tombstones (see applyView).
// The old stride_local_* key is only READ (once, to migrate) and is never written or deleted.
// Sync is NOT done here (NOT RUN until the shared hook lands).
import { useCallback, useEffect, useMemo, useRef } from "react";
import { useStorage } from "../../hooks/useStorage";
import { LIST_KINDS, isEnvelopeShape, viewOf, applyView, planMigration } from "./syncedListsLocal.js";

export function useSyncedList(kind) {
  const { key, legacyKey } = LIST_KINDS[kind];
  const [env, setEnv, envLoaded, envFailed, envPaused] = useStorage(key, null, isEnvelopeShape);
  const [legacy, , legLoaded, legFailed] = useStorage(legacyKey, null);
  const legacyRef = useRef(legacy);
  legacyRef.current = legacy;
  const migrating = useRef(false);

  const ready = envLoaded && legLoaded && !envFailed && !envPaused && !legFailed;
  useEffect(() => {
    if (!ready || env !== null || migrating.current) return;
    migrating.current = true;
    // Memory updates at once; a failed disk write leaves the key absent so the next load retries.
    Promise.resolve(setEnv(planMigration(kind, legacyRef.current))).finally(() => { migrating.current = false; });
  }, [ready, env, kind, setEnv]);

  const view = useMemo(() => {
    if (env !== null) return viewOf(kind, env);
    return viewOf(kind, planMigration(kind, legLoaded && !legFailed ? legacy : null));
  }, [env, legacy, legLoaded, legFailed, kind]);

  const blocked = env === null && legFailed;
  const setView = useCallback((up) => {
    if (blocked) return Promise.resolve(false);
    return setEnv((prev) => {
      const base = prev !== null && prev !== undefined ? prev : planMigration(kind, legacyRef.current);
      const next = typeof up === "function" ? up(viewOf(kind, base)) : up;
      return applyView(kind, base, next, Date.now());
    });
  }, [blocked, kind, setEnv]);

  return [view, setView, envLoaded && legLoaded, envFailed || blocked, envPaused || blocked];
}
