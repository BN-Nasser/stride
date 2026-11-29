import { useState, useEffect, useCallback, useRef } from "react";

const STORAGE_SYNC_EVENT = "mlpv4-storage-sync";

function useStorage(key, init) {
  const [val, setValState] = useState(init);
  const [loaded, setLoaded] = useState(false);
  // true when the stored value existed but could not be read/parsed: the state then holds init, which must never be
  // synced to the cloud as if it were the user's real (empty) data.
  const [readFailed, setReadFailed] = useState(false);
  const selfDispatchRef = useRef(false);
  // Stable reference for init to avoid effect re-runs when init is an object/array literal
  const initRef = useRef(init);

  useEffect(()=>{
    (async()=>{
      let rawText = null;
      try {
        const artifactStore = typeof window !== "undefined" && window.storage && typeof window.storage.get === "function" ? window.storage : null;
        if (artifactStore) {
          const r = await artifactStore.get(key);
          rawText = r ? r.value : null;
          setValState(r ? JSON.parse(r.value) : initRef.current);
        } else {
          const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
          rawText = raw;
          setValState(raw ? JSON.parse(raw) : initRef.current);
        }
      } catch {
        setReadFailed(true);
        // Keep the unreadable text so a later write to this key cannot destroy the only copy (first copy wins).
        try {
          if (typeof rawText === "string" && typeof window !== "undefined" && window.localStorage && window.localStorage.getItem(key + "__corrupt") == null) window.localStorage.setItem(key + "__corrupt", rawText);
        } catch {}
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
      setValState(detail.value);
    };

    const onStorage = (event) => {
      if (event.key !== key) return;
      try {
        const next = event.newValue == null ? initRef.current : JSON.parse(event.newValue);
        setValState(next);
      } catch {
        setValState(initRef.current);
      }
    };

    window.addEventListener(STORAGE_SYNC_EVENT, onCustomSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(STORAGE_SYNC_EVENT, onCustomSync);
      window.removeEventListener("storage", onStorage);
    };
  }, [key]);

  const setVal=useCallback((up)=>{
    setValState(prev=>{
      const next=typeof up==="function"?up(prev):up;
      try {
        const artifactStore = typeof window !== "undefined" && window.storage && typeof window.storage.set === "function" ? window.storage : null;
        if (artifactStore) {
          artifactStore.set(key,JSON.stringify(next)).catch(()=>{});
        } else if (typeof window !== "undefined") {
          window.localStorage.setItem(key, JSON.stringify(next));
        }
        if (typeof window !== "undefined") {
          selfDispatchRef.current = true;
          window.dispatchEvent(new CustomEvent(STORAGE_SYNC_EVENT, { detail: { key, value: next } }));
          selfDispatchRef.current = false;
        }
      } catch {}
      return next;
    });
  },[key]);
  return[val,setVal,loaded,readFailed];
}

export { useStorage };
