import { useEffect, useState } from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  GithubAuthProvider,
  GoogleAuthProvider,
  signInWithCredential,
  signOut,
} from "firebase/auth";
import { auth, provider, isFirebaseConfigured } from "./firebase";

function friendlyAuthError(err) {
  const code = err?.code || "";
  if (code === "auth/invalid-email") return "That email address is not valid.";
  if (code === "auth/missing-password" || code === "auth/weak-password") return "Use a password of at least 6 characters.";
  if (code === "auth/email-already-in-use") return "An account with this email already exists. Sign in instead.";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") return "Email or password is incorrect.";
  if (code === "auth/too-many-requests") return "Too many attempts. Wait a few minutes and try again.";
  if (code === "auth/network-request-failed") return "No network connection. Your data stays saved on this device.";
  if (code === "auth/operation-not-allowed") return "Email sign-in is not enabled for this project.";
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") return "Google sign-in was closed before it finished.";
  if (code === "auth/popup-blocked") return "The Google sign-in window was blocked. Try again.";
  if (code === "auth/unauthorized-domain") return "This app address is not authorized for Google sign-in in Firebase.";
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
      // Desktop: Firebase popup never shows the Google account chooser from
      // the app's local origin, so sign in through the system browser
      // (PKCE + select_account in the main process) and exchange the ID
      // token for a Firebase session. Web builds keep the popup.
      if (typeof window !== "undefined" && window.strideAuth?.googleSignIn) {
        const r = await window.strideAuth.googleSignIn();
        if (!r?.ok || !r.idToken) throw new Error(r?.reason === "not-configured" ? "Google sign-in is not configured in this build." : (r?.reason || "Google sign-in failed"));
        await signInWithCredential(auth, GoogleAuthProvider.credential(r.idToken));
      } else {
        await signInWithPopup(auth, provider);
      }
    } catch (err) {
      setError(friendlyAuthError(err));
    }
  };

  const signInGithub = async () => {
    if (!isFirebaseConfigured || !auth) { setError("Firebase config is missing."); return; }
    setError("");
    try { await signInWithPopup(auth, new GithubAuthProvider()); }
    catch (err) { setError(err?.code === "auth/operation-not-allowed" ? "GitHub sign-in is not enabled for this project yet." : friendlyAuthError(err)); }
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
    signInGithub,
    emailAuth,
    resetPassword,
    logout,
  };
}

export { useGoogleAuth };

