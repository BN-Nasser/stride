// Run: node --experimental-strip-types notesPartCleanup.test.mjs   (node 22+, no dependencies)
import assert from "node:assert/strict";
import {
  parsePartIndex, metaStampFromDoc, metaMatches, isCancelled, planRoutineCleanup, evaluateRoutineCleanupTx,
  snapshotOrphanDocs, listingMatchesSnapshot, planReplaceCleanup, summarizeRoutineCleanup, summarizeReplaceCleanup,
} from "./notesPartCleanup.ts";

// ---- tiny in-memory "Firestore" with optimistic transactions (SDK-like: callback re-runs on contention) ----
class Store {
  constructor() { this.docs = new Map(); this.ver = 0; }
  set(id, data) { this.ver += 1; this.docs.set(id, { data, v: this.ver }); }
  del(id) { this.docs.delete(id); }
  token(id) { const d = this.docs.get(id); return d ? JSON.stringify(d.data) + "#" + d.v : null; }
  ids() { return [...this.docs.keys()].sort(); }
  listing() { return this.ids().map((id) => ({ id, token: this.token(id) })); }
  meta() { const d = this.docs.get("notes_meta"); return d ? metaStampFromDoc(d.data, this.token("notes_meta")) : null; }
}
const partId = (i) => "notes_part_" + String(i).padStart(4, "0");
function seed(parts, metaParts) {
  const s = new Store();
  for (const id of ["core", "tasks", "activities"]) s.set(id, { x: 1 });
  s.set("notes_meta", { format: "json-string-v1", parts: metaParts });
  for (let i = 0; i < parts; i += 1) s.set(partId(i), { index: i, data: "chunk" + i });
  return s;
}
// reader rule from sync.ts readChunkedNotesFromShards: only ids below meta.parts are read, a missing one gives null
function readable(s) {
  const m = s.meta(); if (!m) return false;
  for (let i = 0; i < m.parts; i += 1) if (!s.docs.has(partId(i))) return false;
  return true;
}
function runTx(store, cb, { beforeCommit } = {}) {
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const reads = new Map(); const dels = [];
    const tx = { get: (id) => { reads.set(id, store.docs.has(id) ? store.docs.get(id).v : 0); return { exists: store.docs.has(id), token: store.token(id), data: store.docs.get(id)?.data }; }, delete: (id) => dels.push(id) };
    const r = cb(tx, attempt);
    if (beforeCommit) beforeCommit(attempt);
    let clean = true;
    for (const [id, v] of reads) if ((store.docs.has(id) ? store.docs.get(id).v : 0) !== v) clean = false;
    if (!clean) continue; // contention: SDK re-runs the callback
    dels.forEach((id) => store.del(id));
    return { attempts: attempt, result: r };
  }
  throw new Error("tx failed after retries");
}
// Reference caller for the routine path (what sync.ts should do after its post-push fetchRemote)
function runRoutineCleanup(store, plan, env, hooks = {}) {
  if (plan.kind !== "cleanup") return [];
  const outcomes = [];
  for (const batch of plan.batches) {
    try {
      const { result } = runTx(store, (tx) => {
        const m = tx.get("notes_meta");
        const mm = m.exists ? metaStampFromDoc(m.data, m.token) : null;
        const tokens = {}; for (const d of batch) tokens[d.id] = tx.get(d.id).token;
        const dec = evaluateRoutineCleanupTx(plan, batch, { meta: mm, surplusTokens: tokens, cycleEpoch: env.cycleEpoch, currentEpoch: env.epoch() });
        if (dec.action === "delete") dec.ids.forEach((id) => tx.delete(id));
        return dec;
      }, hooks);
      outcomes.push(result.action === "delete" ? { kind: "committed", ids: batch.map((b) => b.id) } : { kind: "skipped", reason: result.reason });
    } catch (e) { outcomes.push({ kind: "failed", message: String(e.message || e) }); }
  }
  return outcomes;
}
// Reference caller for the replace path: reads tokens of every captured doc, then writes new docs and deletes surplus
function runReplace(store, captured, _writes, deleteIds, env, hooks = {}) {
  return runTx(store, (tx) => {
    if (isCancelled(env.cycleEpoch, env.epoch())) throw new Error("stride-reset-abort");
    for (const d of captured) { if (!d.id.startsWith("data/")) continue; const t = tx.get(d.id.slice(5)); if ((t.exists ? t.token : "") !== d.token) throw new Error("stride-cloud-moved"); }
    if (isCancelled(env.cycleEpoch, env.epoch())) throw new Error("stride-reset-abort");
    deleteIds.forEach((id) => tx.delete(id));
  }, hooks);
}
function applyWrites(store, writes) { writes.forEach((w) => store.set(w.id, w.content)); }
const env = (epochRef = { n: 0 }) => ({ cycleEpoch: epochRef.n, epoch: () => epochRef.n, ref: epochRef });

let passed = 0;
const t = (name, fn) => { try { fn(); passed += 1; console.log("PASS " + name); } catch (e) { console.log("FAIL " + name + "\n  " + (e && e.stack || e)); process.exitCode = 1; } };

t("parsePartIndex is strict", () => {
  assert.equal(parsePartIndex("notes_part_0000"), 0);
  assert.equal(parsePartIndex("notes_part_0012"), 12);
  assert.equal(parsePartIndex("notes_part_12345"), 12345);
  for (const bad of ["notes_part_", "notes_part_1a", "xnotes_part_1", "notes_part_-1", "notes_part_1.5", "notes_meta", "core", "data/notes_part_0001"]) assert.equal(parsePartIndex(bad), null, bad);
});

t("a) routine shrink 3 parts -> 1: surplus deleted after meta lowered, reader stays valid, result done", () => {
  const s = seed(3, 1); // the push already wrote meta.parts=1 and part_0000; parts 1,2 are surplus
  const plan = planRoutineCleanup(s.listing(), s.meta());
  assert.equal(plan.kind, "cleanup");
  assert.deepEqual(plan.surplus.map((x) => x.id), [partId(1), partId(2)]);
  const e = env();
  const out = runRoutineCleanup(s, plan, e);
  assert.deepEqual(out, [{ kind: "committed", ids: [partId(1), partId(2)] }]);
  assert.deepEqual(s.ids(), ["activities", "core", "notes_meta", partId(0), "tasks"].sort());
  assert.ok(readable(s));
  const r = summarizeRoutineCleanup(plan, out);
  assert.equal(r.status, "done"); assert.equal(r.retentionOpen, false); assert.equal(r.remaining, 0);
  assert.equal(planRoutineCleanup(s.listing(), s.meta()).kind, "none"); // idempotent
});

t("a2) no surplus -> none; no notes parts at all -> none", () => {
  const s = seed(2, 2); assert.equal(planRoutineCleanup(s.listing(), s.meta()).kind, "none");
  const s2 = new Store(); s2.set("core", {}); assert.equal(planRoutineCleanup(s2.listing(), null).kind, "none");
});

t("a3) multi-batch: second batch failing leaves retention open with exact remaining", () => {
  const s = seed(6, 1); // surplus 1..5
  const plan = planRoutineCleanup(s.listing(), s.meta(), { maxDeletesPerTx: 2 });
  assert.equal(plan.batches.length, 3);
  const out = runRoutineCleanup(s, plan, env());
  out[2] = { kind: "failed", message: "network" }; // pretend the last batch failed
  const r = summarizeRoutineCleanup(plan, out);
  assert.equal(r.status, "open"); assert.equal(r.retentionOpen, true); assert.equal(r.remaining, 1);
  assert.ok(r.reasons[0].startsWith("failed:"));
});

t("b) explicit replace: surplus deleted atomically with the new meta, reader valid, tokens validated", () => {
  const s = seed(3, 3);
  const captured = [
    { id: "", exists: true, token: "root" },
    ...["core", "tasks", "activities", "notes_meta", partId(0), partId(1), partId(2)].map((id) => ({ id: "data/" + id, exists: true, token: s.token(id) })),
  ];
  assert.equal(listingMatchesSnapshot(s.listing().map((d) => d.id), captured).moved, false);
  const plan = planReplaceCleanup(captured, 1, 6);
  assert.equal(plan.kind, "ok"); assert.deepEqual(plan.deleteIds, [partId(1), partId(2)]);
  runReplace(s, captured.filter((d) => d.id !== ""), [], plan.deleteIds, env());
  applyWrites(s, [{ id: "notes_meta", content: { format: "json-string-v1", parts: 1 } }, { id: partId(0), content: { index: 0, data: "[]" } }]);
  assert.ok(readable(s)); assert.deepEqual(s.ids().filter((i) => i.startsWith("notes_part_")), [partId(0)]);
  assert.equal(summarizeReplaceCleanup(plan, { kind: "committed", ids: [] }).status, "done");
  assert.equal(summarizeReplaceCleanup(plan, { kind: "failed", message: "x" }).retentionOpen, true);
});

t("b2) replace budget: too many deletes is reported, never half-done", () => {
  const captured = [];
  for (let i = 0; i < 30; i += 1) captured.push({ id: "data/" + partId(i), exists: true, token: "t" });
  const plan = planReplaceCleanup(captured, 1, 430, 450);
  assert.equal(plan.kind, "too-large"); assert.equal(plan.needed, 459);
  const r = summarizeReplaceCleanup(plan, { kind: "committed", ids: [] });
  assert.equal(r.status, "open"); assert.equal(r.retentionOpen, true);
});

t("c) legacy orphans: old snapshot makes the listing guard fail forever, orphan capture fixes it, second replace cleans", () => {
  const s = seed(4, 1); // meta says 1, parts 1..3 are orphans left by an earlier replace or shrink
  const base = ["core", "tasks", "activities", "notes_meta", partId(0)].map((id) => ({ id: "data/" + id, exists: true, token: s.token(id) }));
  const old = listingMatchesSnapshot(s.listing().map((d) => d.id), base);
  assert.equal(old.moved, true); assert.deepEqual(old.extra, ["data/" + partId(1), "data/" + partId(2), "data/" + partId(3)]);
  const orphans = snapshotOrphanDocs(s.listing(), s.meta(), base.map((d) => d.id));
  assert.deepEqual(orphans.map((o) => o.id), ["data/" + partId(1), "data/" + partId(2), "data/" + partId(3)]);
  const captured = [...base, ...orphans];
  assert.equal(listingMatchesSnapshot(s.listing().map((d) => d.id), captured).moved, false);
  const plan = planReplaceCleanup(captured, 1, 6);
  assert.deepEqual(plan.deleteIds, [partId(1), partId(2), partId(3)]);
  runReplace(s, captured, [], plan.deleteIds, env());
  assert.deepEqual(s.ids().filter((i) => i.startsWith("notes_part_")), [partId(0)]);
  // already-captured part below meta.parts is not duplicated
  assert.equal(snapshotOrphanDocs(s.listing(), s.meta(), base.map((d) => d.id)).length, 0);
});

t("c2) legacy orphans are also cleaned by the routine path", () => {
  const s = seed(4, 1);
  const plan = planRoutineCleanup(s.listing(), s.meta());
  assert.equal(summarizeRoutineCleanup(plan, runRoutineCleanup(s, plan, env())).status, "done");
  assert.deepEqual(s.ids().filter((i) => i.startsWith("notes_part_")), [partId(0)]);
});

t("d) concurrent grow between plan and commit: cleanup skipped, nothing deleted, retention open", () => {
  const s = seed(3, 1);
  const plan = planRoutineCleanup(s.listing(), s.meta());
  const hooks = { beforeCommit: (attempt) => { if (attempt === 1) { s.set("notes_meta", { format: "json-string-v1", parts: 3 }); s.set(partId(1), { index: 1, data: "new1" }); s.set(partId(2), { index: 2, data: "new2" }); } } };
  const out = runRoutineCleanup(s, plan, env(), hooks);
  assert.deepEqual(out, [{ kind: "skipped", reason: "meta-changed" }]);
  assert.ok(readable(s)); assert.equal(s.docs.get(partId(2)).data.data, "new2");
  const r = summarizeRoutineCleanup(plan, out);
  assert.equal(r.status, "open"); assert.equal(r.retentionOpen, true); assert.equal(r.remaining, 2);
});

t("d2) a grower that rewrites a surplus part BEFORE bumping meta (torn writer) is caught by the part token", () => {
  const s = seed(3, 1);
  const plan = planRoutineCleanup(s.listing(), s.meta());
  const hooks = { beforeCommit: (a) => { if (a === 1) s.set(partId(1), { index: 1, data: "torn" }); } };
  const out = runRoutineCleanup(s, plan, env(), hooks);
  assert.deepEqual(out, [{ kind: "skipped", reason: "surplus-changed" }]);
  assert.equal(s.docs.get(partId(1)).data.data, "torn");
});

t("e) same-count meta change: parts equal but token differs -> skipped (count equality alone would pass)", () => {
  const s = seed(3, 1);
  const plan = planRoutineCleanup(s.listing(), s.meta());
  const before = s.meta();
  s.set("notes_meta", { format: "json-string-v1", parts: 1 }); // rewrite by another device, same count
  const after = s.meta();
  assert.equal(before.parts, after.parts); assert.equal(metaMatches(before, after), false);
  const out = runRoutineCleanup(s, plan, env());
  assert.deepEqual(out, [{ kind: "skipped", reason: "meta-changed" }]);
  assert.equal(s.ids().filter((i) => i.startsWith("notes_part_")).length, 3);
  assert.equal(summarizeRoutineCleanup(plan, out).retentionOpen, true);
});

t("e2) meta deleted or invalidated before the transaction -> skipped", () => {
  const s = seed(3, 1);
  const plan = planRoutineCleanup(s.listing(), s.meta());
  s.set("notes_meta", { format: "other", parts: 1 });
  assert.deepEqual(runRoutineCleanup(s, plan, env()), [{ kind: "skipped", reason: "meta-changed" }]);
});

t("f) reset before the transaction -> skipped (epoch honored)", () => {
  const s = seed(3, 1); const plan = planRoutineCleanup(s.listing(), s.meta());
  const e = env(); e.ref.n += 1; // clearSyncBaselines landed
  const out = runRoutineCleanup(s, plan, e);
  assert.deepEqual(out, [{ kind: "skipped", reason: "reset" }]);
  assert.equal(s.ids().filter((i) => i.startsWith("notes_part_")).length, 3);
  assert.equal(summarizeRoutineCleanup(plan, out).status, "open");
});

t("f2) reset during an SDK contention retry -> the re-run callback re-checks the epoch and writes nothing", () => {
  const s = seed(3, 1); const plan = planRoutineCleanup(s.listing(), s.meta());
  const e = env();
  const hooks = { beforeCommit: (a) => { if (a === 1) { e.ref.n += 1; s.set(partId(2), { index: 2, data: "touch" }); } } }; // forces a retry
  const out = runRoutineCleanup(s, plan, e, hooks);
  assert.deepEqual(out, [{ kind: "skipped", reason: "reset" }]);
  assert.equal(s.ids().filter((i) => i.startsWith("notes_part_")).length, 3);
});

t("f3) reset during replace: the abort is thrown inside the transaction, nothing deleted", () => {
  const s = seed(3, 3);
  const captured = ["core", "tasks", "activities", "notes_meta", partId(0), partId(1), partId(2)].map((id) => ({ id: "data/" + id, exists: true, token: s.token(id) }));
  const plan = planReplaceCleanup(captured, 1, 6);
  const e = env(); e.ref.n += 1;
  assert.throws(() => runReplace(s, captured, [], plan.deleteIds, e), /stride-reset-abort/);
  assert.equal(s.ids().filter((i) => i.startsWith("notes_part_")).length, 3);
  assert.equal(summarizeReplaceCleanup(plan, { kind: "skipped", reason: "reset" }).retentionOpen, true);
});

t("g) blocked states never delete and stay open: invalid meta with parts present, torn parts below meta.parts", () => {
  const s = seed(3, 1); s.set("notes_meta", { format: "x", parts: 1 });
  const p1 = planRoutineCleanup(s.listing(), s.meta());
  assert.equal(p1.kind, "blocked"); assert.equal(p1.reason, "meta-missing-or-invalid");
  const r1 = summarizeRoutineCleanup(p1, []); assert.equal(r1.status, "open"); assert.equal(r1.retentionOpen, true);
  const s2 = seed(3, 3); s2.del(partId(1)); s2.set("notes_meta", { format: "json-string-v1", parts: 2 }); s2.set(partId(2), { index: 2, data: "z" });
  // meta says 2 but part_0001 is missing: torn
  const p2 = planRoutineCleanup(s2.listing(), s2.meta());
  assert.equal(p2.kind, "blocked"); assert.equal(p2.reason, "torn-parts");
  assert.equal(summarizeRoutineCleanup(p2, []).status, "open");
});

t("g2) failed or skipped is never reported done; done needs every batch committed", () => {
  const s = seed(3, 1); const plan = planRoutineCleanup(s.listing(), s.meta());
  assert.equal(summarizeRoutineCleanup(plan, []).status, "open");
  assert.equal(summarizeRoutineCleanup(plan, [{ kind: "failed", message: "boom" }]).status, "open");
  assert.equal(summarizeRoutineCleanup(plan, [{ kind: "skipped", reason: "reset" }]).status, "open");
  assert.equal(summarizeRoutineCleanup(plan, [{ kind: "committed", ids: [partId(1)] }]).status, "open"); // partial
  assert.equal(summarizeRoutineCleanup(plan, [{ kind: "committed", ids: [partId(1), partId(2)] }]).status, "done");
});

t("g3) a surplus doc already deleted by another cleaner is not an error", () => {
  const s = seed(3, 1); const plan = planRoutineCleanup(s.listing(), s.meta());
  s.del(partId(2));
  const out = runRoutineCleanup(s, plan, env());
  assert.equal(out[0].kind, "committed");
  assert.deepEqual(s.ids().filter((i) => i.startsWith("notes_part_")), [partId(0)]);
});

console.log("\n" + passed + " tests passed" + (process.exitCode ? ", FAILURES above" : ""));
