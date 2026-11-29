import { useState, useEffect, useCallback, useRef } from "react";

const STORAGE_SYNC_EVENT = "mlpv4-storage-sync";


// Copy unreadable raw text aside in the SAME store it came from. Returns true only when a copy equal to rawText is
// confirmed to exist. A different earlier copy is never overwritten (later distinct corruption gets its own slot).
async function preserveRaw(key, rawText, usingArtifact) {
  try {
    for (let n = 1; n <= 9; n++) {
      const copyKey = key + (n === 1 ? "__corrupt" : "__corrupt" + n);
      if (usingArtifact) {
        const ex = await window.storage.get(copyKey).catch(() => null);
        if (ex && ex.value === rawText) return true;
        if (!ex) { await window.storage.set(copyKey, rawText); const chk = await window.storage.get(copyKey).catch(() => null); return !!chk && chk.value === rawText; }
      } else {
        const ex = window.localStorage.getItem(copyKey);
        if (ex === rawText) return true;
        if (ex == null) { window.localStorage.setItem(copyKey, rawText); return window.localStorage.getItem(copyKey) === rawText; }
      }
    }
  } catch {}
  return false;
}

function notifyWriteFailed(key) {
  lastWriteFailureAt = Date.now();
  try { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("mlpv4-storage-write-failed", { detail: { key } })); } catch {}
}

function useStorage(key, init, validate) {
  const [val, setValState] = useState(init);
  const [loaded, setLoaded] = useState(false);
  // true when the stored value existed but could not be read, parsed or (when a validator is given) was not the
  // expected shape: the state then holds init, which must never be synced to the cloud as if it were the user's real
  // (empty) data.
  const [readFailed, setReadFailed] = useState(false);
  // While true, setVal updates memory only. Set when the unreadable original has not been safely copied aside
  // (or could not be read at all), so a later write cannot destroy the only copy.
  const [writesPaused, setWritesPaused] = useState(false);
  // Starts paused: nothing may be persisted before the stored value has been read, or an early default write could
  // overwrite data that has not been read yet.
  const writesPausedRef = useRef(true);
  const selfDispatchRef = useRef(false);
  // Latest value, updated synchronously, so setVal can persist at call time (and be acknowledged) instead of inside a lazy updater.
  const valRef = useRef(init);
  // Stable reference for init to avoid effect re-runs when init is an object/array literal
  const initRef = useRef(init);
  const validateRef = useRef(validate);

  useEffect(()=>{
    (async()=>{
      let rawText = null;
      let usingArtifact = false;
      let failed = false;
      try {
        const artifactStore = typeof window !== "undefined" && window.storage && typeof window.storage.get === "function" ? window.storage : null;
        usingArtifact = !!artifactStore;
        let parsed;
        if (artifactStore) {
          const r = await artifactStore.get(key);
          rawText = r ? r.value : null;
          parsed = r ? JSON.parse(r.value) : initRef.current;
        } else {
          const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
          rawText = raw;
          parsed = raw ? JSON.parse(raw) : initRef.current;
        }
        if (rawText && typeof validateRef.current === "function" && !validateRef.current(parsed)) throw new Error("unexpected shape");
        valRef.current = parsed;
        setValState(parsed);
        writesPausedRef.current = false;
      } catch {
        failed = true;
      }
      if (failed) {
        setReadFailed(true);
        // Keep the unreadable text in the same store it came from, and only let writes resume once that copy is
        // confirmed. A read that threw gave no text to keep, so writes stay paused for this key.
        const saved = typeof rawText === "string" ? await preserveRaw(key, rawText, usingArtifact) : false;
        // Writes stay paused for this key even when the copy is confirmed: replacing the unreadable value with defaults
        // would make the next start look healthy (valid but empty) and let sync push it over the cloud. The original
        // stays in place, so the failure repeats until the data is repaired or restored.
        void saved;
        writesPausedRef.current = true;
        setWritesPaused(true);
        valRef.current = initRef.current;
        setValState(initRef.current);
      }
      setLoaded(true);
    })();
  },[key]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const onCustomSync = (event) => {
      const detail = event?.detail || {};
      if (detail.key !== key) return;
      // Skip if this is our own dispatch to avoid double state updates
      if (selfDispatchRef.current) return;
      if (typeof validateRef.current === "function" && !validateRef.current(detail.value)) return;
      valRef.current = detail.value;
      setValState(detail.value);
    };

    const onStorage = (event) => {
      if (event.key !== key) return;
      // Once a key is unresolved it stays unresolved for this session: a later valid value from another window does
      // not lift it (the next start re-reads the disk and decides).
      if (writesPausedRef.current) return;
      let next;
      let bad = false;
      if (event.newValue == null) {
        // Removed elsewhere. Do not swap in defaults (they could be pushed over cloud data): keep memory, stop writing.
        bad = true;
      } else {
        try {
          next = JSON.parse(event.newValue);
          if (typeof validateRef.current === "function" && !validateRef.current(next)) bad = true;
        } catch { bad = true; }
      }
      if (bad) {
        setReadFailed(true);
        writesPausedRef.current = true;
        setWritesPaused(true);
        if (typeof event.newValue === "string") preserveRaw(key, event.newValue, false);
        return;
      }
      valRef.current = next;
      setValState(next);
    };

    window.addEventListener(STORAGE_SYNC_EVENT, onCustomSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(STORAGE_SYNC_EVENT, onCustomSync);
      window.removeEventListener("storage", onStorage);
    };
  }, [key]);

  // Persists a value and resolves true only when the store acknowledges it. Failure, refusal (paused key, Reset running) and
  // a missing store all leave a per-key obligation whose retry re-persists the latest memory value.
  const persist=useCallback((next)=>{
    markUser(key);
    const gen = nextGen(key);
    if (writesPausedRef.current || resetFrozen) { registerObligation(key, () => (writesPausedRef.current || resetFrozen) ? Promise.resolve(false) : persist(valRef.current)); return Promise.resolve(false); }
    let str;
    try { str = JSON.stringify(next); } catch { notifyWriteFailed(key); registerObligation(key, () => persist(valRef.current)); return Promise.resolve(false); }
    latestDirect.set(key, str);
    const finish = (ok) => {
      // Only the NEWEST write of this key (hook or direct, one counter per key) may clear or set its obligation.
      if (isNewest(key, gen)) { if (ok) clearObligation(key); else { notifyWriteFailed(key); registerObligation(key, () => persist(valRef.current)); } }
      else if (!ok) registerObligation(key, () => persist(valRef.current));
      return ok;
    };
    let ack;
    try {
      ack = withTimeout(serialWrite(key, str));
      if (typeof window !== "undefined") {
        selfDispatchRef.current = true;
        window.dispatchEvent(new CustomEvent(STORAGE_SYNC_EVENT, { detail: { key, value: next } }));
        selfDispatchRef.current = false;
      }
    } catch { return Promise.resolve(finish(false)); }
    return ack.then(finish);
  },[key]);
  // Returns the durable-ack promise (true only on a positive store ack). Memory always updates.
  const setVal=useCallback((up)=>{
    const prev=valRef.current;
    const next=typeof up==="function"?up(prev):up;
    valRef.current=next;
    setValState(next);
    return persist(next);
  },[key,persist]);
  return[val,setVal,loaded,readFailed,writesPaused];
}

// Reset latch: once a Reset starts, no useStorage write reaches disk until the window is reloaded. A failed or partial Reset
// therefore cannot be undone by mounted effects re-persisting defaults or in-memory state over keys that were just deleted.
let resetFrozen = false;
// ---- per-key write ownership --------------------------------------------------------------------------------------------
// One generation counter per key (shared by the hook and direct writers) decides which write may clear or set that key's
// obligation. Writes to a key are serialized: a new write starts only after the previous one actually settled, so a late
// completion of an old (even timed-out) write can never land after, and overwrite, a newer one. A write that never settles
// leaves the key blocked and unresolved, which is the safe outcome. A timeout only stops the caller from waiting.
const WRITE_TIMEOUT_MS = 8000;
const keyChains = new Map();
const keyGens = new Map();
const latestDirect = new Map();
// Provenance: which writes came from the user/app (hook writes and direct non-apply writers) versus the sync apply path. A per-key
// sequence that the apply path never bumps, so "did a non-apply writer touch this key since X" is answerable.
const userSeqs = new Map(); let userSeqCtr = 0;
function markUser(k) { userSeqs.set(k, ++userSeqCtr); }
function userSeqOf(k) { return userSeqs.get(k) || 0; }
function nextGen(k) { const g = (keyGens.get(k) || 0) + 1; keyGens.set(k, g); return g; }
function isNewest(k, g) { return keyGens.get(k) === g; }
function serialWrite(key, str) {
  const prev = keyChains.get(key) || Promise.resolve();
  const p = prev.then(() => {
    if (resetFrozen) return false; // a write queued behind an older one is dropped once Reset has started
    try {
      if (typeof window !== "undefined" && window.storage && typeof window.storage.set === "function") return Promise.resolve(window.storage.set(key, str)).then((ok) => ok !== false).catch(() => false);
      window.localStorage.setItem(key, str); return true;
    } catch { return false; }
  });
  keyChains.set(key, p);
  trackPending(p);
  return p;
}
function withTimeout(p) { return Promise.race([p, new Promise((r) => setTimeout(() => r(false), WRITE_TIMEOUT_MS))]); }
// Direct writers (extras apply, import): same ownership, serialization and timeout as the hook.
async function persistKey(key, str, opts) {
  if (!(opts && opts.apply)) markUser(key);
  const gen = nextGen(key);
  latestDirect.set(key, str);
  if (resetFrozen) { registerObligation(key, () => Promise.resolve(false)); return false; }
  const ok = await withTimeout(serialWrite(key, str));
  if (isNewest(key, gen)) { if (ok) clearObligation(key); else registerObligation(key, () => persistKey(key, latestDirect.get(key))); }
  return ok;
}
// Per-key persistence obligations. A key enters when a write for it fails, is refused or is skipped; it leaves only when a
// later write of that key is positively acknowledged. Each entry holds a retry that re-persists the latest in-memory value,
// so a failed key cannot look recovered just because time passed or memory already holds the adopted value.
const obligations = new Map();
function registerObligation(key, retry) { obligations.set(key, retry); lastWriteFailureAt = Date.now(); }
function clearObligation(key) { obligations.delete(key); }
let lastWriteFailureAt = 0;
// True when no store write failed (or was refused) after sinceMs and every dispatched write has settled. Sync awaits this
// before advancing any baseline for data it just applied locally.
async function writesDurableSince() {
  if (!(await drainPendingWrites())) return false;
  let ok = true;
  for (const [key, retry] of [...obligations]) {
    let r = false;
    try { r = await retry(); } catch { r = false; }
    // persist() clears the obligation itself, and only for the newest write of that key; never clear here.
    if (r !== true) ok = false;
  }
  return ok && obligations.size === 0;
}
// Artifact-store writes already dispatched are tracked so Reset can wait for them before deleting (the latch cannot stop them).
const pendingWrites = new Set();
function trackPending(pr) { pendingWrites.add(pr); pr.finally(() => pendingWrites.delete(pr)); return pr; }
// Resolves true when every dispatched write settled, false when some did not settle in time (Reset must then refuse to continue).
async function drainPendingWrites(timeoutMs = 10000) {
  const until = Date.now() + timeoutMs;
  while (pendingWrites.size) {
    const left = until - Date.now();
    if (left <= 0) return false;
    const done = await Promise.race([Promise.allSettled([...pendingWrites]).then(() => true), new Promise((r) => setTimeout(() => r(false), left))]);
    if (!done) return false;
  }
  return true;
}
const RESET_FROZEN_EVENT = "mlpv4-reset-frozen";
function freezeStorageForReset() {
  resetFrozen = true;
  try { window.dispatchEvent(new CustomEvent(RESET_FROZEN_EVENT)); } catch {}
}
function isStorageFrozenForReset() { return resetFrozen; }
export { useStorage, persistKey, userSeqOf, trackPending, registerObligation, clearObligation, writesDurableSince, drainPendingWrites, freezeStorageForReset, isStorageFrozenForReset, RESET_FROZEN_EVENT };
