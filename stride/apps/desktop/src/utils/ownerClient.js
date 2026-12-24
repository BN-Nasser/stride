import { collection, doc, getDoc, getDocs, setDoc, addDoc } from "firebase/firestore";
import {
  aggregateOwnerStats,
  auditEntry,
  isBlocked,
  isOwnerClaim,
  sanitizeAdminConfig,
  sanitizePresence,
  FEATURE_FLAG_NAME,
} from "@stride/shared";

/** Owner role comes from the server custom claim, never from an email in the UI. */
export async function readOwnerClaim(user) {
  if (!user || typeof user.getIdTokenResult !== "function") return false;
  try {
    const result = await user.getIdTokenResult();
    return isOwnerClaim(result?.claims);
  } catch {
    return false;
  }
}

/**
 * The only collections owner code may touch. Private user data lives under
 * `users/`, which is deliberately absent: any attempt to reach it from here
 * throws before a request is made. Aggregate-only is enforced in code, not
 * just promised in the UI, and Firestore rules enforce it again server-side.
 */
export const OWNER_COLLECTIONS = ["adminPresence", "adminConfig", "adminBlocked", "adminAudit"];

function assertOwnerCollection(name) {
  if (!OWNER_COLLECTIONS.includes(name)) {
    throw new Error(`Owner code may not access "${name}"`);
  }
}

/** Real Firestore store. Tests inject an in-memory store with the same shape. */
export function firestoreOwnerStore(db) {
  return {
    async list(name) {
      const snap = await getDocs(collection(db, name));
      const rows = [];
      snap.forEach((d) => rows.push({ id: d.id, ...d.data() }));
      return rows;
    },
    async get(name, id) {
      const snap = await getDoc(doc(db, name, id));
      return snap.exists() ? { id: snap.id, ...snap.data() } : null;
    },
    async set(name, id, data) {
      await setDoc(doc(db, name, id), data, { merge: true });
    },
    async add(name, data) {
      await addDoc(collection(db, name), data);
    },
  };
}

const todayKey = () => new Date().toISOString().slice(0, 10);

export function createOwnerClient(store) {
  const list = async (name) => { assertOwnerCollection(name); return store.list(name); };
  const get = async (name, id) => { assertOwnerCollection(name); return store.get(name, id); };
  const set = async (name, id, data) => { assertOwnerCollection(name); return store.set(name, id, data); };
  const add = async (name, data) => { assertOwnerCollection(name); return store.add(name, data); };

  async function audit(user, action, targetUid, detail) {
    await add("adminAudit", auditEntry(action, user.uid, targetUid, detail));
  }

  async function loadAdminConfig() {
    const row = await get("adminConfig", "main");
    return sanitizeAdminConfig(row || {});
  }

  return {
    /** Each user publishes only aggregate presence (day + sync mode), no private content. */
    async publishPresence(user, syncMode, counts = {}) {
      if (!user?.uid) return null;
      const clean = sanitizePresence({ uid: user.uid, day: todayKey(), syncMode, reads: counts.reads, writes: counts.writes });
      if (!clean) return null;
      await set("adminPresence", user.uid, { ...clean, updatedAt: new Date().toISOString() });
      return clean;
    },

    async loadOwnerStats(today = todayKey()) {
      const presence = await list("adminPresence");
      return aggregateOwnerStats(presence, today);
    },

    loadAdminConfig,

    async saveAnnouncement(user, announcement) {
      const current = await loadAdminConfig();
      const text = String(announcement || "").slice(0, 500);
      const next = sanitizeAdminConfig({ ...current, announcement: text });
      await set("adminConfig", "main", next);
      await audit(user, "announcement", "", text.slice(0, 120));
      return next;
    },

    async setFeatureFlag(user, flag, enabled) {
      const name = String(flag || "").trim();
      if (!FEATURE_FLAG_NAME.test(name)) throw new Error("Invalid feature flag name");
      const current = await loadAdminConfig();
      const next = sanitizeAdminConfig({
        ...current,
        featureFlags: { ...current.featureFlags, [name]: enabled === true },
      });
      await set("adminConfig", "main", next);
      await audit(user, "feature-flag", "", `${name}=${enabled === true}`);
      return next;
    },

    async setUserBlocked(user, targetUid, blocked) {
      const target = String(targetUid || "").trim();
      if (!target) throw new Error("Missing user id");
      if (target === user?.uid) throw new Error("The owner cannot block their own account");
      await set("adminBlocked", target, { blocked: blocked === true, updatedAt: new Date().toISOString() });
      await audit(user, blocked ? "block-user" : "unblock-user", target, "");
      return { uid: target, blocked: blocked === true };
    },

    async loadBlockedUsers() {
      const rows = await list("adminBlocked");
      return rows
        .filter((row) => isBlocked(row))
        .map((row) => ({ uid: String(row.id || row.uid || ""), blocked: true }))
        .filter((row) => row.uid)
        .sort((a, b) => a.uid.localeCompare(b.uid));
    },

    /** A signed-in user reads only their own block state. */
    async checkBlocked(uid) {
      if (!uid) return false;
      return isBlocked(await get("adminBlocked", uid));
    },

    async loadAuditLog() {
      const rows = await list("adminAudit");
      return rows
        .map((row) => ({
          action: String(row.action || ""),
          actorUid: String(row.actorUid || ""),
          targetUid: String(row.targetUid || ""),
          detail: String(row.detail || ""),
          at: String(row.at || ""),
        }))
        .sort((a, b) => b.at.localeCompare(a.at))
        .slice(0, 50);
    },
  };
}

const clientFor = (db) => createOwnerClient(firestoreOwnerStore(db));

export async function publishPresence(db, user, syncMode, counts) {
  if (!db || !user?.uid) return null;
  return clientFor(db).publishPresence(user, syncMode, counts);
}

export async function loadOwnerStats(db, today) {
  return clientFor(db).loadOwnerStats(today);
}

export async function loadAdminConfig(db) {
  return clientFor(db).loadAdminConfig();
}

export async function saveAnnouncement(db, user, announcement) {
  return clientFor(db).saveAnnouncement(user, announcement);
}

export async function setFeatureFlag(db, user, flag, enabled) {
  return clientFor(db).setFeatureFlag(user, flag, enabled);
}

export async function setUserBlocked(db, user, targetUid, blocked) {
  return clientFor(db).setUserBlocked(user, targetUid, blocked);
}

export async function loadBlockedUsers(db) {
  return clientFor(db).loadBlockedUsers();
}

export async function checkBlocked(db, uid) {
  if (!db || !uid) return false;
  return clientFor(db).checkBlocked(uid);
}

export async function loadAuditLog(db) {
  return clientFor(db).loadAuditLog();
}
