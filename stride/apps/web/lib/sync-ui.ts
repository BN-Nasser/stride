"use client";

import { create } from "zustand";

export type SyncUiState = {
  signedIn: boolean;
  status: string;
  pending: boolean;
  dirty: boolean;
  error: string;
  conflict: boolean;
  requestSync: () => void;
  set: (p: Partial<Omit<SyncUiState, "set">>) => void;
};

export const useSyncUi = create<SyncUiState>((set) => ({
  signedIn: false,
  status: "idle",
  pending: false,
  dirty: false,
  error: "",
  conflict: false,
  requestSync: () => {},
  set: (p) => set(p),
}));
