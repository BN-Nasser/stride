import { collection, doc, getDoc, getDocs, setDoc, addDoc, serverTimestamp } from "firebase/firestore";
import { aggregateOwnerStats, auditEntry, isOwnerClaim, sanitizeAdminConfig } from "@stride/shared";

/** Owner role comes from the server custom claim, never from an email in the UI. */
export async function readOwnerClaim(user) {
  if (!user || typeof user.getIdTokenResult !== "function") return false;
  const result = await user.getIdTokenResult();
  return isOwnerClaim(result?.claims);
}

/** Each user publishes only aggregate presence (day + sync mode), no private content. */
export async function publishPresence(db, user, syncMode) {
  if (!db || !user?.uid) return;
  const day = new Date().toISOString().slice(0, 10);
  await setDoc(doc(db, "adminPresence", user.uid), { uid: user.uid, day, syncMode, updatedAt: serverTimestamp() }, { merge: true });
}

export async function loadOwnerStats(db) {
  const snap = await getDocs(collection(db, "adminPresence"));
  const presence = [];
  snap.forEach((d) => presence.push(d.data()));
  return aggregateOwnerStats(presence, new Date().toISOString().slice(0, 10));
}

export async function loadAdminConfig(db) {
  const snap = await getDoc(doc(db, "adminConfig", "main"));
  return sanitizeAdminConfig(snap.exists() ? snap.data() : {});
}

async function audit(db, user, action, targetUid, detail) {
  await addDoc(collection(db, "adminAudit"), auditEntry(action, user.uid, targetUid, detail));
}

export async function saveAnnouncement(db, user, announcement) {
  const current = await loadAdminConfig(db);
  await setDoc(doc(db, "adminConfig", "main"), { ...current, announcement: String(announcement || "").slice(0, 500) });
  await audit(db, user, "announcement", "", String(announcement || "").slice(0, 120));
}

export async function setFeatureFlag(db, user, flag, enabled) {
  const current = await loadAdminConfig(db);
  const next = sanitizeAdminConfig({ ...current, featureFlags: { ...current.featureFlags, [flag]: enabled === true } });
  await setDoc(doc(db, "adminConfig", "main"), next);
  await audit(db, user, "feature-flag", "", `${flag}=${enabled === true}`);
  return next;
}

export async function setUserBlocked(db, user, targetUid, blocked) {
  await setDoc(doc(db, "adminBlocked", targetUid), { blocked: blocked === true, updatedAt: serverTimestamp() });
  await audit(db, user, blocked ? "block-user" : "unblock-user", targetUid, "");
}

export async function loadAuditLog(db) {
  const snap = await getDocs(collection(db, "adminAudit"));
  const rows = [];
  snap.forEach((d) => rows.push(d.data()));
  return rows.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 50);
}
