import { useEffect, useState } from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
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

function friendlyAuthError(err) {
  const code = err?.code || "";
  if (code === "auth/invalid-email") return "That email address is not valid.";
  if (code === "auth/missing-password" || code === "auth/weak-password") return "Use a password of at least 6 characters.";
  if (code === "auth/email-already-in-use") return "An account with this email already exists. Sign in instead.";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") return "Email or password is incorrect.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes and try again.";
  if (code === "auth/network-request-failed") return "No network connection. Your data stays saved on this device.";
  if (code === "auth/operation-not-allowed") return "Email sign-in is not enabled for this project.";
  return err?.message || code || "Sign-in failed";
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

  // Email/password: runs only when the user submits the form. Returns { ok, message }.
  const emailAuth = async (mode, email, password) => {
    if (!isFirebaseConfigured || !auth) return { ok: false, message: "Firebase config is missing." };
    setError("");
    try {
      if (mode === "signup") await createUserWithEmailAndPassword(auth, email.trim(), password);
      else await signInWithEmailAndPassword(auth, email.trim(), password);
      return { ok: true, message: "" };
    } catch (err) {
      return { ok: false, message: friendlyAuthError(err) };
    }
  };

  const resetPassword = async (email) => {
    if (!isFirebaseConfigured || !auth) return { ok: false, message: "Firebase config is missing." };
    if (!email || !email.trim()) return { ok: false, message: "Enter your email first." };
    try {
      await sendPasswordResetEmail(auth, email.trim());
      return { ok: true, message: "If an account exists for this email, a reset link was sent." };
    } catch (err) {
      return { ok: false, message: friendlyAuthError(err) };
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
    emailAuth,
    resetPassword,
    logout,
  };
}

export { useGoogleAuth };

