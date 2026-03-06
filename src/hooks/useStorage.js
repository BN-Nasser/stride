import { useState, useEffect, useCallback } from "react";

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
      } catch {}
      return next;
    });
  },[key]);
  return[val,setVal,loaded];
}

export { useStorage };
