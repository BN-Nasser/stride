// Quick Capture queue (main process). Pure Node: only fs/path, so it is unit-testable without Electron.
// A capture is written here BEFORE it is acknowledged to the capture window, then handed to the main window, which applies it through the normal
// note/course operations and acks. Delivery is at-least-once, so the applier must be idempotent by capture id. Never silently loses an entry:
// writes are tmp + fsync + rename, an unreadable file is moved aside (not overwritten) and the .bak copy is tried first.
const MAX_ENTRIES = 200;
const MAX_ENTRY_BYTES = 8 * 1024 * 1024;

function createCaptureQueue({ file, fs, now = Date.now, maxEntries = MAX_ENTRIES, maxEntryBytes = MAX_ENTRY_BYTES }) {
  const bak = file + ".bak";
  const tmp = file + ".tmp";
  let cache = null;

  function parse(path) {
    const parsed = JSON.parse(fs.readFileSync(path, "utf8"));
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.entries)) throw new Error("bad shape");
    return parsed.entries.filter((e) => e && typeof e.id === "string" && typeof e.html === "string");
  }
  function load() {
    if (cache) return cache;
    for (const p of [file, bak]) {
      try { if (fs.existsSync(p)) { cache = parse(p); return cache; } } catch { /* try the next copy */ }
    }
    try { if (fs.existsSync(file)) fs.renameSync(file, file + ".corrupt-" + now()); } catch { /* keep going with an empty queue */ }
    cache = [];
    return cache;
  }
  function write(list) {
    const data = JSON.stringify({ v: 1, entries: list });
    const fd = fs.openSync(tmp, "w");
    try { fs.writeSync(fd, data); try { fs.fsyncSync(fd); } catch { /* best effort */ } } finally { fs.closeSync(fd); }
    try { if (fs.existsSync(file)) fs.copyFileSync(file, bak); } catch { /* backup is best effort */ }
    fs.renameSync(tmp, file);
    cache = list;
  }

  return {
    pending() { return load().slice(); },
    /** @returns {{ok:boolean, duplicate?:boolean, reason?:string}} */
    enqueue(entry) {
      try {
        if (!entry || typeof entry.id !== "string" || !entry.id || entry.id.length > 120) return { ok: false, reason: "bad-id" };
        if (typeof entry.html !== "string") return { ok: false, reason: "bad-html" };
        if (Buffer.byteLength(entry.html, "utf8") > maxEntryBytes) return { ok: false, reason: "too-large" };
        const list = load();
        if (list.some((e) => e.id === entry.id)) return { ok: true, duplicate: true };
        if (list.length >= maxEntries) return { ok: false, reason: "full" };
        const clean = { id: entry.id, html: entry.html, target: entry.target === undefined ? null : entry.target, createdAt: Number.isFinite(entry.createdAt) ? entry.createdAt : now(), queuedAt: now() };
        write([...list, clean]);
        return { ok: true };
      } catch { return { ok: false, reason: "write" }; }
    },
    /** Remove an applied entry. Unknown id is a no-op that still reports ok (replay safe). */
    ack(id) {
      try {
        const list = load();
        if (!list.some((e) => e.id === id)) return true;
        write(list.filter((e) => e.id !== id));
        return true;
      } catch { return false; }
    },
  };
}

module.exports = { createCaptureQueue, MAX_ENTRIES, MAX_ENTRY_BYTES };
