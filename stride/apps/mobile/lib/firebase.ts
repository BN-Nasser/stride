import { initFirebase } from "@stride/shared";

const env = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

export const firebaseClients = initFirebase(env);
export const auth = firebaseClients?.auth ?? null;
export const db = firebaseClients?.db ?? null;
export const provider = firebaseClients?.provider ?? null;
export const isFirebaseConfigured = Boolean(firebaseClients);
