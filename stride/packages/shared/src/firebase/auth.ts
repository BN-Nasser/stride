import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import type { Auth } from "firebase/auth";

export function onAuthChange(auth: Auth, cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInWithGoogle(auth: Auth, provider: import("firebase/auth").AuthProvider): Promise<void> {
  await signInWithPopup(auth, provider);
}

export async function signOutUser(auth: Auth): Promise<void> {
  await signOut(auth);
}
