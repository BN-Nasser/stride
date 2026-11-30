import { useEffect, useRef } from "react";
import { planSave, recordApplied, INBOX_FOLDER_ID } from "@stride/shared";
import { drainPendingWrites } from "./useStorage";
import { applyNoteOps, applyCourseOps, opsTouchNotes, opsTouchCourses } from "../components/capture/captureApply";

const LEDGER_KEY = "stride_capture_applied_v1";
const readLedger = () => { try { const v = JSON.parse(localStorage.getItem(LEDGER_KEY) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
const writeLedger = (ids) => { try { localStorage.setItem(LEDGER_KEY, JSON.stringify(ids.slice(-200))); } catch { /* ignore */ } };

/** Main window only: publishes the picker context, applies queued captures with the normal stores, then acks. Replay safe. */
export function useCaptureBridge({ loaded, notes, setNotes, courseDefs, setCourseDefs }) {
  const bridge = typeof window !== "undefined" ? window.strideCapture : null;
  const live = useRef({}); live.current = { notes, courseDefs };
  const busy = useRef(Promise.resolve());

  // publish context (read-only snapshot) whenever the data changes
  useEffect(() => {
    if (!bridge?.setContext || !loaded) return;
    const raw = notes; const list = Array.isArray(raw) ? raw : (raw && Array.isArray(raw.notes) ? raw.notes : []);
    const folders = raw && !Array.isArray(raw) && Array.isArray(raw.folders) ? raw.folders.map((f) => ({ id: f.id, name: f.name, parentId: f.parentId || null })) : [];
    const courses = (Array.isArray(courseDefs) ? courseDefs : []).map((c) => ({ id: c.id, name: c.name || c.id, sessions: (c.sessions || []).map((s, i) => ({ name: s.name || `Section ${i + 1}` })) }));
    const slim = list.slice(0, 500).map((n) => ({ id: n.id, title: n.title || "", folderId: n.folderId || INBOX_FOLDER_ID, updatedAt: n.updatedAt || 0 }));
    const h = setTimeout(() => { bridge.setContext({ folders, courses, notes: slim }).catch(() => {}); }, 300);
    return () => clearTimeout(h);
  }, [bridge, loaded, notes, courseDefs]);

  useEffect(() => {
    if (!bridge?.onApply || !loaded) return;
    const process = async (entries) => {
      for (const e of entries || []) {
        try {
          if (!e || typeof e.id !== "string") continue;
          const ledger = readLedger();
          if (!ledger.includes(e.id)) {
            const { notes: n, courseDefs: c } = live.current;
            const list = Array.isArray(n) ? n : (n && Array.isArray(n.notes) ? n.notes : []);
            const folders = n && !Array.isArray(n) && Array.isArray(n.folders) ? n.folders : [];
            const courses = (c || []).map((x) => ({ id: x.id, name: x.name || x.id, sessions: (x.sessions || []).map((s) => ({ name: s.name || "" })) }));
            const plan = planSave({ id: e.id, html: e.html, target: e.target, createdAt: e.createdAt, updatedAt: e.createdAt }, { folders, courses, notes: list, now: e.createdAt || Date.now(), applied: ledger });
            if (plan.ok && plan.ops.length) {
              const ops = plan.ops;
              if (opsTouchNotes(ops)) setNotes((prev) => applyNoteOps(prev, ops));
              if (opsTouchCourses(ops)) setCourseDefs((prev) => applyCourseOps(prev, ops));
              await new Promise((r) => setTimeout(r, 200));
              if (!(await drainPendingWrites())) continue; // not durable: leave it queued, it replays on the next ready/reload
            }
            writeLedger(recordApplied(ledger, e.id));
          }
          await bridge.ack(e.id);
        } catch { /* leave queued */ }
      }
    };
    const off = bridge.onApply((entries) => { busy.current = busy.current.then(() => process(entries)); });
    bridge.rendererReady().catch(() => {});
    return off;
  }, [bridge, loaded, setNotes, setCourseDefs]);
}
