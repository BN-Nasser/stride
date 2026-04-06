/**
 * Packaged desktop apps do not read `.env` — Vite bakes env at build time.
 * Users can paste Firebase web config here; it is stored in localStorage and read on startup.
 */
export const STRIDE_FIREBASE_LOCAL_KEY = "stride_firebase_local";

export function readLocalFirebaseEnv() {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(STRIDE_FIREBASE_LOCAL_KEY);
    if (!raw) return {};
    const o = JSON.parse(raw);
    return {
      apiKey: String(o.apiKey || o.VITE_FIREBASE_API_KEY || "").trim(),
      authDomain: String(o.authDomain || o.VITE_FIREBASE_AUTH_DOMAIN || "").trim(),
      projectId: String(o.projectId || o.VITE_FIREBASE_PROJECT_ID || "").trim(),
      appId: String(o.appId || o.VITE_FIREBASE_APP_ID || "").trim(),
    };
  } catch {
    return {};
  }
}

export function saveLocalFirebaseEnv(payload) {
  localStorage.setItem(STRIDE_FIREBASE_LOCAL_KEY, JSON.stringify(payload));
}
