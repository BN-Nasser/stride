"use client";

import { initFirebase } from "@stride/shared";
import { enableIndexedDbPersistence } from "firebase/firestore";

const env = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseClients = initFirebase(env);
export const auth = firebaseClients?.auth ?? null;
export const db = firebaseClients?.db ?? null;
export const provider = firebaseClients?.provider ?? null;
export const isFirebaseConfigured = Boolean(firebaseClients);

let persistenceReady = false;
export async function ensureFirestorePersistence(): Promise<void> {
  if (persistenceReady || !db || typeof window === "undefined") return;
  try {
    await enableIndexedDbPersistence(db);
    persistenceReady = true;
  } catch {
    /* multi-tab or unsupported */
  }
}
