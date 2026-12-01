// Provider-level smoke test for the web synced-lists bridge: payload overlay rules, setter writes,
// fail-closed behavior, and account-switch isolation (no leak of another uid's envelopes into a new
// account; foreign-owner envelopes refused; sign-out applies nothing).
// Runs with: npx tsx --test apps/web/lib/syncedListsSync.test.ts
import test from "node:test";
import assert from "node:assert/strict";
import {
  SYNCED_KINDS,
  emptyEnvelope,
  upsertSyncedEntry,
  collectSyncedLocals,
  decideSyncedExtra,
  validateCaps,
  type Envelope,
  type SyncedKind,
} from "@stride/shared";
import { readList, writeList, WEB_LIST_KEYS, type StorageLike } from "./syncedListsWeb";
import { SYNCED_LIST_SETTERS, onSyncedListsChanged, syncedEnvelopesForPayload, syncedListSetters } from "./syncedListsSync";

type MemStorage = StorageLike & { _map: Map<string, string> };

function memStorage(init: Record<string, string> = {}): MemStorage {
  const map = new Map<string, string>(Object.entries(init));
  return {
    getItem: (k: string) => (map.has(k) ? (map.get(k) as string) : null),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    _map: map,
  };
}

// Payloads that survive normalization on readback, one per kind.
function validPayload(kind: SyncedKind, label: string): unknown {
  if (kind === "savedFilters") return { name: label, group: { combinator: "and", rules: [] }, createdAt: 1 };
  if (kind === "tagDefs") return { name: label.toLowerCase().replace(/[^a-z0-9]/g, "") || "tagx" };
  if (kind === "taskDefaults") return { date: "none", listId: null, priority: "none", reminderMinutes: null };
  return { kind: "tag", key: label, color: "#ff0000", pos: 0 };
}

function envWith(kind: SyncedKind, uid: string, ids: string[], now = 1000): Envelope<unknown> {
  let env: Envelope<unknown> = emptyEnvelope(kind, uid);
  for (const id of ids) env = upsertSyncedEntry(kind, env, id, validPayload(kind, id), now);
  return env;
}

// Minimal window stub so notifySyncedListsChanged / onSyncedListsChanged work under node.
type WinListener = (ev: { type: string }) => void;
function withWindow(fn: () => void): void {
  const listeners = new Map<string, WinListener[]>();
  const g = globalThis as { window?: unknown };
  g.window = {
    addEventListener: (t: string, h: WinListener) => listeners.set(t, [...(listeners.get(t) || []), h]),
    removeEventListener: (t: string, h: WinListener) => listeners.set(t, (listeners.get(t) || []).filter((x) => x !== h)),
    dispatchEvent: (ev: { type: string }) => ((listeners.get(ev.type) || []).forEach((h) => h(ev)), true),
  };
  try {
    fn();
  } finally {
    delete g.window;
  }
}

test("payload overlay: stored envelopes appear, empty and unreadable kinds are omitted", () => {
  const st = memStorage();
  const env = envWith("savedFilters", "uid-a", ["f1"]);
  writeList(st, "savedFilters", env);
  st.setItem(WEB_LIST_KEYS.tagDefs, "{not json"); // unreadable
  const envs = syncedEnvelopesForPayload(st, 5000);
  assert.deepEqual(Object.keys(envs).sort(), ["savedFilters"]);
  assert.equal(envs.savedFilters?.owner, "uid-a");
  assert.ok(Object.keys(envs.savedFilters?.entries ?? {}).includes("f1"));
});

test("setter writes the envelope to storage and notifies", () => {
  const st = memStorage();
  let notified = 0;
  withWindow(() => {
    const off = onSyncedListsChanged(() => notified++);
    const setters = syncedListSetters(st, () => 2000);
    assert.equal(typeof setters[SYNCED_LIST_SETTERS.savedFilters], "function");
    const env = envWith("savedFilters", "uid-b", ["f9"], 1500);
    setters[SYNCED_LIST_SETTERS.savedFilters](env);
    off();
  });
  assert.equal(notified, 1);
  const back = readList(st, "savedFilters", 3000);
  assert.equal(back.status, "ok");
  assert.equal(back.env.owner, "uid-b");
  assert.ok(Object.keys(back.env.entries).includes("f9"));
});

test("setter is fail closed: oversized envelope refused, storage untouched, onError called", () => {
  const st = memStorage();
  const before = envWith("savedFilters", "uid-a", ["keep"]);
  writeList(st, "savedFilters", before);
  const errors: string[] = [];
  const setters = syncedListSetters(st, () => 2000, (m) => errors.push(m));
  // normalizePayload would drop an oversized entry on upsert, so build the oversized envelope directly.
  const huge = envWith("savedFilters", "uid-b", [], 2000);
  (huge.entries as Record<string, unknown>).h = { name: "x".repeat(900 * 1024), updatedAt: 2000 };
  assert.equal(validateCaps("savedFilters", huge).ok, false); // guard: the fixture really is oversized
  setters[SYNCED_LIST_SETTERS.savedFilters](huge);
  assert.equal(errors.length, 1);
  // 900KB bypass refused: the stored bytes are exactly what was there before the setter ran.
  assert.equal(st._map.get(WEB_LIST_KEYS.savedFilters), JSON.stringify(before));
});

test("unreadable kind gets no setter and no payload envelope, so it never participates", () => {
  const st = memStorage();
  st.setItem(WEB_LIST_KEYS.tagDefs, "� broken");
  const setters = syncedListSetters(st, () => 2000, () => {});
  assert.equal(setters[SYNCED_LIST_SETTERS.tagDefs], undefined);
  assert.equal(syncedEnvelopesForPayload(st, 2000).tagDefs, undefined);
  assert.equal(readList(st, "tagDefs", 2000).status, "unreadable"); // never overwritten
});

test("account-switch isolation: account B never receives account A's envelopes; foreign local refused", () => {
  const st = memStorage();
  // Account A's device state.
  for (const kind of SYNCED_KINDS) writeList(st, kind, envWith(kind, "uid-a", [`${kind}-a`]));

  // B logs in on the same device: local collection for B drops every A-owned envelope.
  const payloadEnvs = syncedEnvelopesForPayload(st, 5000);
  for (const kind of SYNCED_KINDS) assert.equal(payloadEnvs[kind]?.owner, "uid-a"); // still A's bytes on disk
  const settersB = syncedListSetters(st, () => 5000, () => {});
  const localsB = collectSyncedLocals(settersB, payloadEnvs, undefined, "uid-b");
  assert.deepEqual(localsB, {}); // nothing of A's is offered to B's cloud

  // The merge decision refuses to apply A-owned envelopes as B's sync data (foreign-owner gate).
  for (const kind of SYNCED_KINDS) {
    const d = decideSyncedExtra(kind, payloadEnvs[kind], undefined, "uid-b", 5000);
    assert.equal(d.action, "owner-mismatch", kind);
  }

  // B's own cloud state arrives and applies through the setters: B's entries land with none of A's ids.
  const errors: string[] = [];
  const applyB = syncedListSetters(st, () => 6000, (m) => errors.push(m));
  let notifyCount = 0;
  withWindow(() => {
    const off = onSyncedListsChanged(() => notifyCount++);
    for (const kind of SYNCED_KINDS) {
      applyB[SYNCED_LIST_SETTERS[kind]](envWith(kind, "uid-b", [`${kind}-b`], 6000));
    }
    off();
  });
  assert.equal(notifyCount, SYNCED_KINDS.length);
  assert.deepEqual(errors, []);
  for (const kind of SYNCED_KINDS) {
    const back = readList(st, kind, 7000);
    assert.equal(back.status, "ok", kind);
    assert.equal(back.env.owner, "uid-b", kind);
    assert.ok(Object.keys(back.env.entries).includes(`${kind}-b`), kind);
    assert.ok(!Object.keys(back.env.entries).includes(`${kind}-a`), kind); // no leak of A's entries
  }
});

test("sign-out (uid null): foreign local envelopes are never applied or pushed, storage untouched", () => {
  const st = memStorage();
  writeList(st, "savedFilters", envWith("savedFilters", "uid-a", ["f1"]));
  const beforeText = st._map.get(WEB_LIST_KEYS.savedFilters);
  const d = decideSyncedExtra("savedFilters", readList(st, "savedFilters", 5000).env, undefined, null, 5000);
  assert.equal(d.action, "none"); // signed-out: never applied, never pushed
  assert.equal(st._map.get(WEB_LIST_KEYS.savedFilters), beforeText); // storage untouched
});
