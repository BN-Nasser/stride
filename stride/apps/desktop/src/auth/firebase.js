import { initFirebase } from "@stride/shared";
import { readLocalFirebaseEnv } from "./firebaseKeys.js";

const local = readLocalFirebaseEnv();
const env = {
  apiKey: local.apiKey || import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: local.authDomain || import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: local.projectId || import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: local.appId || import.meta.env.VITE_FIREBASE_APP_ID,
  // Test builds only (VITE_USE_FIREBASE_EMULATOR=1). Unset in normal builds.
  emulator:
    import.meta.env.VITE_USE_FIREBASE_EMULATOR === "1"
      ? { authUrl: "http://127.0.0.1:9099", firestoreHost: "127.0.0.1", firestorePort: 8089 }
      : undefined,
};

function isElectronRenderer() {
  if (typeof window === "undefined") return false;
  if (window.strideDesktop?.isDesktopApp) return true;
  return /\belectron\b/i.test(navigator.userAgent || "");
}

const clients = initFirebase(env, { electronRenderer: isElectronRenderer() });

export const auth = clients?.auth ?? null;
export const db = clients?.db ?? null;
export const provider = clients?.provider ?? null;
export const isFirebaseConfigured = Boolean(clients);

