"use client";

import { create } from "zustand";

export type SyncUiState = {
  signedIn: boolean;
  /** Firebase uid of the signed-in account, or null when signed out. Published in the same update as signedIn, so the two never disagree. */
  uid: string | null;
  status: string;
  pending: boolean;
  dirty: boolean;
  error: string;
  conflict: boolean;
  /** Non-empty when this browser could not save (or could not read) its local copy. Local data is then NOT durable. */
  localSaveError: string;
  requestSync: () => void;
  set: (p: Partial<Omit<SyncUiState, "set">>) => void;
};

export const useSyncUi = create<SyncUiState>((set) => ({
  signedIn: false,
  uid: null,
  status: "idle",
  pending: false,
  dirty: false,
  error: "",
  conflict: false,
  localSaveError: "",
  requestSync: () => {},
  set: (p) => set(p),
}));
