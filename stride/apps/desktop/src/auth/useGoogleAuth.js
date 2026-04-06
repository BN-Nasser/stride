import { useEffect, useState } from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from "firebase/auth";
import { auth, provider, isFirebaseConfigured } from "./firebase";

function isStrideElectronApp() {
  if (typeof window === "undefined") return false;
  if (window.strideDesktop?.isDesktopApp) return true;
  return typeof navigator !== "undefined" && /\belectron\b/i.test(navigator.userAgent);
}

function useGoogleAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) setLoading(false);
    }, 8000);

    getRedirectResult(auth)
      .then((result) => {
        if (result?.user && !cancelled) setError("");
      })
      .catch((err) => {
        if (!cancelled && err?.code && err.code !== "auth/no-auth-event") {
          setError(err?.message || "Sign-in redirect failed");
        }
      });

    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        clearTimeout(timeout);
        if (!cancelled) {
          setUser(nextUser || null);
          setLoading(false);
        }
      },
      (authErr) => {
        clearTimeout(timeout);
        if (!cancelled) {
          setError(authErr.message);
          setLoading(false);
        }
      }
    );

    return () => {
      cancelled = true;
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  const signIn = async () => {
    if (!isFirebaseConfigured || !auth || !provider) {
      setError("Firebase config is missing.");
      return;
    }
    setError("");
    try {
      if (isStrideElectronApp()) {
        try {
          await signInWithPopup(auth, provider);
        } catch (popupErr) {
          try {
            await signInWithRedirect(auth, provider);
          } catch (redirErr) {
            const a = popupErr?.message || String(popupErr);
            const b = redirErr?.message || String(redirErr);
            setError(b && b !== a ? `${b} (${a})` : b || a || "Sign-in failed");
          }
        }
        return;
      }
      await signInWithPopup(auth, provider);
    } catch (err) {
      setError(err?.message || err?.code || "Sign-in failed");
    }
  };

  const logout = async () => {
    if (!auth) return;
    await signOut(auth);
  };

  return {
    user,
    loading,
    error,
    configured: isFirebaseConfigured,
    signIn,
    logout,
  };
}

export { useGoogleAuth };
