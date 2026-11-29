// Stubs for the provider-only sync regression scenarios. Nothing here talks to Firebase.
// One module stands in for every external import of both providers (web and mobile).
import { useState, useEffect } from "react";
const w = window as any;

// --- lib/firebase, firebase/auth, firebase/firestore ---
export const auth = {} as any;
export const db = {} as any;
export async function ensureFirestorePersistence() {}
export function onAuthStateChanged(_a: any, cb: any) { w.__authCb = cb; return () => {}; }
export const GoogleAuthProvider: any = () => ({});
export const browserLocalPersistence: any = () => ({});
export const getAuth: any = () => ({});
export const indexedDBLocalPersistence: any = () => ({});
export const initializeAuth: any = () => ({});
export const browserPopupRedirectResolver: any = () => ({});
export const connectAuthEmulator: any = () => ({});
export const signInWithPopup: any = () => ({});
export const signOut: any = () => ({});
export const doc = (..._a: any[]) => ({});
export const getDoc = async () => ({ exists: () => false });
export const connectFirestoreEmulator: any = () => ({});
export const getFirestore: any = () => ({});
export const initializeFirestore: any = () => ({});
export const serverTimestamp: any = () => ({});
export const setDoc: any = () => ({});
export const collection: any = () => ({});
export const getDocs: any = () => ({});
export const query: any = () => ({});
export const runTransaction: any = () => ({});
export const writeBatch: any = () => ({});

// --- mobile-only app modules ---
export const colors = { primary: "#000" } as any;
export const lazySheet = (x: any) => x;
export const useTheme = () => ({});
export const SyncConflictModal = () => null;
export const useExtras = () => ({}) as any;
export const applyCloudExtras = () => {};
export const migrateLegacyPomodoro = () => {};
export const getExtras = () => ({});
export const resetExtras = () => {};

// --- react-native: DOM stand-ins for the three components the providers render ---
import { createElement } from "react";
export const View = (p: any) => createElement("div", { "data-rn": "View" }, p.children);
export const Text = (p: any) => createElement("span", { "data-rn": "Text" }, p.children);
export const Pressable = (p: any) => createElement("button", { onClick: p.onPress }, p.children);

// --- react-native-mmkv: in-memory ---
const inst: Record<string, Map<string, string>> = (w.__mm = w.__mm || {});
export class MMKV {
  m: Map<string, string>;
  constructor(o: any) { this.m = inst[o.id] = inst[o.id] || new Map(); }
  getString(k: string) { return this.m.get(k); }
  set(k: string, v: string) { this.m.set(k, v); }
  delete(k: string) { this.m.delete(k); }
  getAllKeys() { return [...this.m.keys()]; }
}

// --- controllable stand-in for useStrideCloudSync ---
// The test drives status and syncedPayloadHash by hand. The last arguments the provider passed
// (payloadHash, setters, ...) are exposed as window.__last.
export function useStrideCloudSync(a: any) {
  const [c, setC] = useState<any>({ status: "idle", syncedPayloadHash: "", lastSync: 0 });
  w.__last = a;
  useEffect(() => { w.__setCloud = (v: any) => setC((p: any) => ({ ...p, ...v })); }, []);
  return { status: c.status, error: "", conflict: null, syncedPayloadHash: c.syncedPayloadHash, lastSync: c.lastSync, retry() {}, resolveConflict() {}, getConflictExports() { return null; } } as any;
}
