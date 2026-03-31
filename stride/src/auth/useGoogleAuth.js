import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, provider, isFirebaseConfigured } from "./firebase";

function useGoogleAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      console.log("APP_IS_HANGING Auth skip:", { isFirebaseConfigured, auth: !!auth });
      setLoading(false);
      return undefined;
    }

    console.log("APP_IS_HANGING Calling onAuthStateChanged...");
    const timeout = setTimeout(() => {
      console.error("APP_IS_HANGING onAuthStateChanged timed out!");
      setLoading(false);
    }, 2000);

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      console.log("APP_IS_HANGING auth resolved:", nextUser?.uid);
      clearTimeout(timeout);
      setUser(nextUser || null);
      setLoading(false);
    }, (error) => {
      console.error("APP_IS_HANGING auth error:", error);
      clearTimeout(timeout);
      setError(error.message);
      setLoading(false);
    });

    return () => { clearTimeout(timeout); unsubscribe(); };
  }, []);

  const signIn = async () => {
    if (!isFirebaseConfigured || !auth || !provider) {
      setError("Firebase config is missing.");
      return;
    }
    setError("");
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      setError(err?.message || "Sign-in failed");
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
