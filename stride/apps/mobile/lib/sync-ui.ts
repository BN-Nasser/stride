import { create } from "zustand";

export type SyncUiState = {
  signedIn: boolean;
  status: string;
  pending: boolean;
  dirty: boolean;
  error: string;
  conflict: boolean;
  /** Non-empty when this device could not read or save its local copy. */
  localSaveError: string;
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
  localSaveError: "",
  requestSync: () => {},
  set: (p) => set(p),
}));
