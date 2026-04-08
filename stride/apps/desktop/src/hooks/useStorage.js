import { useState, useEffect, useCallback } from "react";

const STORAGE_SYNC_EVENT = "mlpv4-storage-sync";

function useStorage(key, init) {
  const [val, setValState] = useState(init);
  const [loaded, setLoaded] = useState(false);
  useEffect(()=>{
    (async()=>{
      try {
        const artifactStore = typeof window !== "undefined" && window.storage && typeof window.storage.get === "function" ? window.storage : null;
        if (artifactStore) {
          const r = await artifactStore.get(key);
          setValState(r ? JSON.parse(r.value) : init);
        } else {
          const raw = typeof window !== "undefined" ? window.localStorage.getItem(key) : null;
          setValState(raw ? JSON.parse(raw) : init);
        }
      } catch {
        setValState(init);
      }
      setLoaded(true);
    })();
  },[]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const onCustomSync = (event) => {
      const detail = event?.detail || {};
      if (detail.key !== key) return;
      setValState(detail.value);
    };

    const onStorage = (event) => {
      if (event.key !== key) return;
      try {
        const next = event.newValue == null ? init : JSON.parse(event.newValue);
        setValState(next);
      } catch {
        setValState(init);
      }
    };

    window.addEventListener(STORAGE_SYNC_EVENT, onCustomSync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(STORAGE_SYNC_EVENT, onCustomSync);
      window.removeEventListener("storage", onStorage);
    };
  }, [key, init]);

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
          window.dispatchEvent(new CustomEvent(STORAGE_SYNC_EVENT, { detail: { key, value: next } }));
        }
      } catch {}
      return next;
    });
  },[key]);
  return[val,setVal,loaded];
}

export { useStorage };
