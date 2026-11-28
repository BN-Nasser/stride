import { initializeApp, type FirebaseApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  connectAuthEmulator,
  type Auth,
} from "firebase/auth";
import { getFirestore, initializeFirestore, connectFirestoreEmulator, type Firestore } from "firebase/firestore";

export interface StrideFirebaseEnv {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  appId?: string;
  /** Test builds only: route Auth and Firestore to local emulators. Never set in production builds. */
  /** Opt in to long-polling transport (web builds that hit stuck WebChannel write streams). */
  forceLongPolling?: boolean;
  emulator?: { authUrl: string; firestoreHost: string; firestorePort: number };
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let provider: GoogleAuthProvider | null = null;

export function readFirebaseEnvFromProcess(): StrideFirebaseEnv {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const g = typeof globalThis !== "undefined" ? (globalThis as any) : {};
  const proc = g.process;
  const env = proc?.env ?? {};
  return {
    apiKey: env.VITE_FIREBASE_API_KEY ?? env.NEXT_PUBLIC_FIREBASE_API_KEY ?? env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain:
      env.VITE_FIREBASE_AUTH_DOMAIN ?? env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId:
      env.VITE_FIREBASE_PROJECT_ID ?? env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID ?? env.NEXT_PUBLIC_FIREBASE_APP_ID ?? env.EXPO_PUBLIC_FIREBASE_APP_ID,
  };
}

export function isFirebaseConfigured(env: StrideFirebaseEnv): boolean {
  return Boolean(env.apiKey && env.authDomain && env.projectId && env.appId);
}

/** Optional flags for platform-specific Auth behavior. */
export interface InitFirebaseOptions {
  /** Use IndexedDB persistence + initializeAuth — helps Google sign-in in Electron after redirect. */
  electronRenderer?: boolean;
}

export function initFirebase(
  env: StrideFirebaseEnv,
  options?: InitFirebaseOptions
): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  provider: GoogleAuthProvider;
} | null {
  if (!isFirebaseConfigured(env)) return null;
  if (app && auth && db && provider) {
    return { app, auth, db, provider };
  }

  app = initializeApp({
    apiKey: env.apiKey,
    authDomain: env.authDomain,
    projectId: env.projectId,
    appId: env.appId,
  });
  try {
    if (
      options?.electronRenderer &&
      typeof globalThis !== "undefined" &&
      typeof (globalThis as unknown as { window?: unknown }).window !== "undefined"
    ) {
      auth = initializeAuth(app, {
        persistence: [indexedDBLocalPersistence, browserLocalPersistence],
        popupRedirectResolver: browserPopupRedirectResolver,
      });
    } else {
      auth = getAuth(app);
    }
  } catch {
    auth = getAuth(app);
  }
  // WebChannel write streams can hang permanently after page unload in some browser/emulator
  // combinations (observed on RN-web export against the Firestore emulator). Long polling avoids
  // the stuck stream. Applied only where the caller opts in (mobile web export); desktop unchanged.
  db = env.forceLongPolling && typeof window !== "undefined" ? initializeFirestore(app, { experimentalForceLongPolling: true }) : getFirestore(app);
  provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  if (env.emulator) {
    // Fail closed: once the emulator is requested, both clients are pointed at it.
    // If the emulator is down, requests fail locally and nothing reaches production.
    connectAuthEmulator(auth, env.emulator.authUrl, { disableWarnings: true });
    connectFirestoreEmulator(db, env.emulator.firestoreHost, env.emulator.firestorePort);
  }
  return { app, auth, db, provider };
}

export function getFirebaseClients(): { auth: Auth | null; db: Firestore | null; provider: GoogleAuthProvider | null } {
  return { auth, db, provider };
}

