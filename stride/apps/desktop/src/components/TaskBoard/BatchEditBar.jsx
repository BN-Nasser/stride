// Stage 7 Batch B (T18): batch edit over the currently FILTERED task set.
// One apply = one undo entry (the parent pushes a snapshot before mutating).
import React, { useState } from "react";
import { applyBatchEdit, normalizeTagName } from "@stride/shared";
import { toDateKey, isDarkHex } from "../../utils/helpers";

export default function BatchEditBar({ bg, accent, lang, folders, filtered, tasks, setTasks, onApply, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  const [moveTo, setMoveTo] = useState("");
  const [priority, setPriority] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [addTag, setAddTag] = useState("");
  const [removeTag, setRemoveTag] = useState("");
  const [markDone, setMarkDone] = useState(false);
  const ar = lang === "ar";
  const n = (filtered || []).length;

  const select = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", color: bg.text, fontSize: 12, outline: "none" };
  const input = { ...select, width: 120, colorScheme: isDarkHex(bg.bg) ? "dark" : "light" };
  const row = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };

  const apply = () => {
    const ids = (filtered || []).map((t) => t.id);
    if (!ids.length) return;
    const edit = {};
    if (moveTo) edit.listId = moveTo;
    if (priority) edit.priority = priority;
    if (dueDate) edit.dueDate = dueDate;
    const at = normalizeTagName(addTag); if (at) edit.addTags = [at];
    const rt = normalizeTagName(removeTag); if (rt) edit.removeTags = [rt];
    if (markDone) edit.markDone = true;
    if (!Object.keys(edit).length) return;
    // App tasks use folderId; the shared op uses listId. Map in and back out.
    const now = Date.now();
    const today = toDateKey();
    const batch = (tasks || []).map((t) => ({ ...t, listId: t.folderId ?? null }));
    const { tasks: next } = applyBatchEdit(batch, ids, edit, now);
    const touched = new Set(ids);
    setTasks(next.map((t) => {
      const { listId, ...rest } = t;
      const out = { ...rest, folderId: listId };
      if (edit.markDone && touched.has(out.id)) { out.done = true; out.completedOn = today; out.completedAt = now; }
      return out;
    }));
    if (typeof onApply === "function") onApply(ids.length);
    setOpen(false); setMoveTo(""); setPriority(""); setDueDate(""); setAddTag(""); setRemoveTag(""); setMarkDone(false);
  };

  if (!n) return null;
  return (
    <div dir={ar ? "rtl" : "ltr"} style={{ margin: "0 0 10px" }}>
      {!open ? (
        <button onClick={() => setOpen(true)} style={{ display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 999, padding: "6px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", border: `1px dashed ${bg.border}`, background: "transparent", color: bg.muted }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
          {ar ? `تعديل دفعة (${n})` : `Batch edit (${n})`}
        </button>
      ) : (
        <div style={{ ...row, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: "10px 12px" }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: bg.text }}>{ar ? `تعديل ${n} مهمة:` : `Edit ${n} task(s):`}</span>
          <select value={moveTo} onChange={(e) => setMoveTo(e.target.value)} style={select}>
            <option value="">{ar ? "نقل إلى…" : "Move to…"}</option>
            {(folders || []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} style={select}>
            <option value="">{ar ? "الأولوية…" : "Priority…"}</option>
            {["none", "low", "medium", "high"].map((p) => <option key={p} value={p}>{ar ? { none: "بدون", low: "منخفضة", medium: "متوسطة", high: "عالية" }[p] : p}</option>)}
          </select>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} style={input} />
          <input value={addTag} onChange={(e) => setAddTag(e.target.value)} placeholder={ar ? "+وسم" : "+tag"} style={{ ...input, width: 70 }} />
          <input value={removeTag} onChange={(e) => setRemoveTag(e.target.value)} placeholder={ar ? "-وسم" : "-tag"} style={{ ...input, width: 70 }} />
          <label style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, color: bg.text, cursor: "pointer" }}>
            <input type="checkbox" checked={markDone} onChange={(e) => setMarkDone(e.target.checked)} />{ar ? "إكمال" : "Done"}
          </label>
          <button onClick={apply} style={{ border: "none", background: accent, color: "#fff", borderRadius: 8, padding: "6px 12px", fontSize: 12, cursor: "pointer", fontWeight: 700 }}>{ar ? "تطبيق" : "Apply"}</button>
          <button onClick={() => setOpen(false)} style={{ border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, borderRadius: 8, padding: "6px 10px", fontSize: 12, cursor: "pointer" }}>{ar ? "إلغاء" : "Cancel"}</button>
        </div>
      )}
    </div>
  );
}
