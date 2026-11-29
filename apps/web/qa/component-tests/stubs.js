// Minimal stand-ins for @stride/shared, @/lib/sync-ui, @/lib/i18n and lucide-react. They mimic only the surface the tested components use.
// They are NOT the real zustand stores, provider or Firebase writer, so persistence and the real provider transition are untested here.
const React = require("react");

// ---- notes + settings store (stand-in for @stride/shared) ----
const state = { notes: [], settings: { lang: "en" }, failUpdates: false, updates: [] };
const listeners = new Set();
let snap = null;
const snapshot = () => (snap = snap || { notes: state.notes, settings: state.settings });
const emit = () => { snap = null; listeners.forEach((l) => l()); };
function useStrideStore(sel) {
  const get = () => sel(snapshot());
  return React.useSyncExternalStore((cb) => { listeners.add(cb); return () => listeners.delete(cb); }, get, get);
}
useStrideStore.getState = () => snapshot();
function useNotesStore() {
  const notes = useStrideStore((s) => s.notes);
  return {
    notes,
    updateNote: (id, patch) => {
      if (state.failUpdates) throw new Error("fail");
      state.updates.push([id, patch.html]);
      state.notes = state.notes.map((n) => (n.id === id ? { ...n, ...patch } : n));
      emit();
    },
  };
}
function resetShared() {
  state.notes = [{ id: "a", html: "<p>A0</p>" }, { id: "b", html: "<p>B0</p>" }];
  state.settings = { lang: "en" }; state.failUpdates = false; state.updates = []; emit();
}
function remoteUpdate(id, html) { state.notes = state.notes.map((n) => (n.id === id ? { ...n, html } : n)); emit(); }
function setLang(lang) { state.settings = { ...state.settings, lang }; emit(); }

// ---- sync UI store (stand-in for @/lib/sync-ui) ----
let sync = { signedIn: false, uid: null, status: "idle", pending: false, dirty: false, error: null, conflict: null, requestSync: () => { sync.syncCalls = (sync.syncCalls || 0) + 1; }, syncCalls: 0 };
const syncListeners = new Set();
function useSyncUi(sel) {
  const get = () => (sel ? sel(sync) : sync);
  return React.useSyncExternalStore((cb) => { syncListeners.add(cb); return () => syncListeners.delete(cb); }, get, get);
}
useSyncUi.getState = () => sync;
function setSync(patch) { sync = { ...sync, ...patch }; syncListeners.forEach((l) => l()); }
function setUid(uid) { setSync({ signedIn: uid !== null, uid }); }
function resetSync() { sync = { ...sync, signedIn: false, uid: null, status: "idle", pending: false, dirty: false, error: null, conflict: null, syncCalls: 0 }; syncListeners.forEach((l) => l()); }

module.exports = {
  useStrideStore, useNotesStore, useSyncUi,
  useT: () => (k) => k,
  Check: () => React.createElement("i"),
  __state: state, __resetShared: resetShared, __remoteUpdate: remoteUpdate, __setLang: setLang,
  __setSync: setSync, __setUid: setUid, __resetSync: resetSync, __getSync: () => sync,
};
