import { useState, useEffect, useCallback, useRef } from "react";
import * as SecureStore from 'expo-secure-store';
import { doc, onSnapshot, setDoc, serverTimestamp } from "firebase/firestore";
import { db, auth } from "../auth/firebase";

// Mapping local storage keys to Firestore document fields
const KEY_MAP = {
  "mlpv4_settings": "settings",
  "mlpv4_icons": "icons",
  "mlpv4_tasks": "tasks",
  "mlpv5_course_defs": "courseDefs",
  "mlpv5_habit_defs": "habitDefs",
  "mlpv4_folders": "folders",
  "mlpv4_notes": "notes",
  "mlpv4_prog": "progress",
  "mlpv4_sub": "subProg",
  "mlpv4_hab": "habits",
  "mlpv4_hist": "habHist",
  "mlpv4_rec": "recStart",
};

function useStorage(key, init) {
  const [val, setValState] = useState(init);
  const [loaded, setLoaded] = useState(false);
  const [user, setUser] = useState(auth.currentUser);
  const isHydrated = useRef(false);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => setUser(u));
    return unsub;
  }, []);

  // 1. Initial Load from Local Storage
  useEffect(() => {
    (async () => {
      try {
        const raw = await SecureStore.getItemAsync(key);
        if (raw) {
          setValState(JSON.parse(raw));
        }
      } catch (e) {
        console.warn("Local storage load failed", e);
      }
      setLoaded(true);
    })();
  }, [key]);

  // 2. Firestore Sync (Listen for changes)
  useEffect(() => {
    if (!user || !db || !loaded) return;

    const firestoreField = KEY_MAP[key];
    if (!firestoreField) return;

    const docRef = doc(db, "users", user.uid, "apps", "my-life-pro");
    const unsub = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const remoteVal = data[firestoreField];
        if (remoteVal !== undefined) {
          setValState(remoteVal);
          // Update local cache
          SecureStore.setItemAsync(key, JSON.stringify(remoteVal)).catch(() => {});
        }
      }
      isHydrated.current = true;
    });

    return unsub;
  }, [user, key, loaded]);

  // 3. Save Function
  const setVal = useCallback((up) => {
    setValState((prev) => {
      const next = typeof up === "function" ? up(prev) : up;
      const json = JSON.stringify(next);

      // Save Local
      SecureStore.setItemAsync(key, json).catch(() => {});

      // Save Cloud
      const firestoreField = KEY_MAP[key];
      if (user && db && firestoreField) {
        const docRef = doc(db, "users", user.uid, "apps", "my-life-pro");
        setDoc(docRef, {
          [firestoreField]: next,
          updatedAt: serverTimestamp(),
        }, { merge: true }).catch((e) => console.error("Cloud save failed", e));
      }

      return next;
    });
  }, [key, user]);

  return [val, setVal, loaded];
}

export { useStorage };
