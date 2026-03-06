import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { auth, provider, isFirebaseConfigured } from "./firebase";

function useGoogleAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser || null);
      setLoading(false);
    });

    return unsubscribe;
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
