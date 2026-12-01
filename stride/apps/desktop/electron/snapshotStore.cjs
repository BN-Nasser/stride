"use strict";
// Multi-snapshot local backup store (main process only). Device-local: <root>/<ownerId>/<snapshotId>.json plus a per-owner index.json.
// Never synced, never part of extras/selective sync/backup files. Pure Node (fs injected) so it runs under plain Node tests.
// SINGLE WRITER: only this module writes snapshot bytes and the index. Order on write: verified bytes first, then the index, then prune.
// The payload is the same account-free "stride-backup" document deviceBackup.cjs builds (allowlisted keys only: no sessionKeys, tokens,
// uid or email). A payload that contains an account marker handed in by the caller is refused before anything is written.
const nodeFs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { verifyBackupText } = require("./deviceBackup.cjs");

const OWNER_RE = /^[A-Za-z0-9_-]{1,128}$/;
const SNAP_RE = /^snap-\d{13}-[a-f0-9]{8}$/;
const KINDS = new Set(["scheduled", "manual", "safety"]);
const MAX_BYTES = 64 * 1024 * 1024;
const sha256 = (t) => crypto.createHash("sha256").update(t, "utf8").digest("hex");

function createSnapshotStore({ rootDir, fs = nodeFs, now = Date.now, rand = () => crypto.randomBytes(4).toString("hex"), maxBytes = MAX_BYTES }) {
  const root = path.resolve(rootDir);
  const inside = (p) => { const r = path.resolve(p); return r === root || r.startsWith(root + path.sep); };
  function ownerDir(ownerId) {
    if (typeof ownerId !== "string" || !OWNER_RE.test(ownerId)) return null;
    const d = path.join(root, ownerId);
    return inside(d) ? d : null;
  }
  function snapFile(dir, id) {
    if (typeof id !== "string" || !SNAP_RE.test(id)) return null;
    const f = path.join(dir, id + ".json");
    return inside(f) ? f : null;
  }
  function writeAtomic(file, text) {
    const tmp = file + ".stride-tmp";
    let fd;
    try {
      fd = fs.openSync(tmp, "w"); fs.writeSync(fd, text, 0, "utf8");
      try { fs.fsyncSync(fd); } catch { /* best effort */ }
      fs.closeSync(fd); fd = undefined;
      const back = fs.readFileSync(tmp, "utf8");
      if (back !== text) throw new Error("verify:mismatch");
      fs.renameSync(tmp, file);
    } catch (e) {
      try { if (fd !== undefined) fs.closeSync(fd); } catch { /* ignore */ }
      try { fs.unlinkSync(tmp); } catch { /* ignore */ }
      throw e;
    }
  }
  const cleanMeta = (m, ownerId) => m && typeof m === "object" && typeof m.id === "string" && SNAP_RE.test(m.id) && m.ownerId === ownerId
    && Number.isFinite(m.createdAt) && Number.isFinite(m.bytes)
    ? { id: m.id, createdAt: m.createdAt, ownerId, bytes: m.bytes, format: "json", kind: KINDS.has(m.kind) ? m.kind : "manual", sha256: typeof m.sha256 === "string" ? m.sha256 : "" } : null;

  // Rebuild the list from the snapshot files themselves (used when the index is missing or unreadable). Only verified files count.
  function rebuild(ownerId, dir) {
    const out = [];
    let names = [];
    try { names = fs.readdirSync(dir); } catch { return out; }
    for (const n of names) {
      const m = /^(snap-\d{13}-[a-f0-9]{8})\.json$/.exec(n); if (!m) continue;
      try {
        const text = fs.readFileSync(path.join(dir, n), "utf8");
        if (!verifyBackupText(text).ok) continue;
        out.push({ id: m[1], createdAt: Number(m[1].slice(5, 18)), ownerId, bytes: Buffer.byteLength(text, "utf8"), format: "json", kind: "manual", sha256: sha256(text) });
      } catch { /* skip unreadable */ }
    }
    return out;
  }
  function loadIndex(ownerId, dir) {
    for (const f of [path.join(dir, "index.json"), path.join(dir, "index.json.bak")]) {
      try {
        const j = JSON.parse(fs.readFileSync(f, "utf8"));
        if (j && Array.isArray(j.snapshots)) return j.snapshots.map((m) => cleanMeta(m, ownerId)).filter(Boolean).filter((m) => fs.existsSync(snapFile(dir, m.id)));
      } catch { /* try next */ }
    }
    return rebuild(ownerId, dir);
  }
  function saveIndex(dir, list) {
    const idx = path.join(dir, "index.json");
    try { if (fs.existsSync(idx)) fs.copyFileSync(idx, idx + ".bak"); } catch { /* backup best effort */ }
    writeAtomic(idx, JSON.stringify({ v: 1, snapshots: list }));
  }
  const newest = (list) => list.slice().sort((a, b) => b.createdAt - a.createdAt);

  return {
    listSnapshots(ownerId) {
      const dir = ownerDir(ownerId); if (!dir) return { ok: false, reason: "bad-owner" };
      if (!fs.existsSync(dir)) return { ok: true, snapshots: [] };
      return { ok: true, snapshots: newest(loadIndex(ownerId, dir)) };
    },
    readSnapshot(ownerId, id) {
      const dir = ownerDir(ownerId); if (!dir) return { ok: false, reason: "bad-owner" };
      const f = snapFile(dir, id); if (!f) return { ok: false, reason: "bad-id" };
      const meta = loadIndex(ownerId, dir).find((m) => m.id === id);
      if (!meta) return { ok: false, reason: "not-found" };
      try {
        const text = fs.readFileSync(f, "utf8");
        const v = verifyBackupText(text); if (!v.ok) return { ok: false, reason: "corrupt" };
        return { ok: true, text, meta };
      } catch { return { ok: false, reason: "read" }; }
    },
    /** text: the full account-free backup document. markers: account strings (uid, email) that must NOT appear in it. keepLast: retention for this owner. */
    writeSnapshot(ownerId, { text, kind = "manual", keepLast = 2, markers = [] } = {}) {
      const dir = ownerDir(ownerId); if (!dir) return { ok: false, reason: "bad-owner" };
      if (typeof text !== "string" || !text) return { ok: false, reason: "bad-payload" };
      if (Buffer.byteLength(text, "utf8") > maxBytes) return { ok: false, reason: "too-large" };
      if (!KINDS.has(kind)) return { ok: false, reason: "bad-kind" };
      if (!verifyBackupText(text).ok) return { ok: false, reason: "bad-payload" };
      if (Array.isArray(markers) && markers.some((m) => typeof m === "string" && m && text.includes(m))) return { ok: false, reason: "account-marker-in-payload" };
      const keep = Math.min(30, Math.max(1, Math.round(Number(keepLast) || 2)));
      try {
        fs.mkdirSync(dir, { recursive: true });
        const list = loadIndex(ownerId, dir);
        const t = now();
        const id = `snap-${String(t).padStart(13, "0")}-${rand()}`;
        const file = snapFile(dir, id); if (!file) return { ok: false, reason: "bad-id" };
        writeAtomic(file, text);
        const meta = { id, createdAt: t, ownerId, bytes: Buffer.byteLength(text, "utf8"), format: "json", kind, sha256: sha256(text) };
        const all = [...list, meta];
        saveIndex(dir, all);
        // prune: newest keepLast stay; the only remaining copy is never removed. Safety copies are never pruned by a later write's retention.
        const sorted = newest(all);
        const drop = sorted.filter((m, i) => i >= keep && m.kind !== "safety");
        const removed = [];
        if (drop.length) {
          const kept = all.filter((m) => !drop.includes(m));
          saveIndex(dir, kept);
          for (const m of drop) { try { fs.unlinkSync(snapFile(dir, m.id)); removed.push(m.id); } catch { /* leave orphan, rebuilt/ignored later */ } }
        }
        return { ok: true, meta, removed };
      } catch (e) {
        return { ok: false, reason: String(e && e.message || e).startsWith("verify:") ? "verify-failed" : "write" };
      }
    },
    /** Never deletes the account's last remaining copy: the newest of the requested set is kept when it would empty the list. */
    deleteSnapshots(ownerId, ids) {
      const dir = ownerDir(ownerId); if (!dir) return { ok: false, reason: "bad-owner" };
      if (!Array.isArray(ids) || ids.length > 200 || ids.some((i) => typeof i !== "string" || !SNAP_RE.test(i))) return { ok: false, reason: "bad-id" };
      try {
        const list = loadIndex(ownerId, dir);
        let want = list.filter((m) => ids.includes(m.id));
        let blockedLast = false;
        if (want.length && want.length === list.length) { const keepOne = newest(want)[0]; want = want.filter((m) => m !== keepOne); blockedLast = true; }
        if (!want.length) return { ok: true, removed: [], keptLast: blockedLast };
        saveIndex(dir, list.filter((m) => !want.includes(m)));
        const removed = [];
        for (const m of want) { try { fs.unlinkSync(snapFile(dir, m.id)); removed.push(m.id); } catch { /* orphan */ } }
        return { ok: true, removed, keptLast: blockedLast };
      } catch { return { ok: false, reason: "write" }; }
    },
  };
}

module.exports = { createSnapshotStore, OWNER_RE, SNAP_RE };
