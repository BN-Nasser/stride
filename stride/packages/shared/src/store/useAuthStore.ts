import { create } from "zustand";
import type { User } from "firebase/auth";

interface AuthState {
  user: User | null;
  loading: boolean;
  configured: boolean;
  setUser: (u: User | null) => void;
  setLoading: (v: boolean) => void;
  setConfigured: (v: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  configured: false,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ loading }),
  setConfigured: (configured) => set({ configured }),
}));
