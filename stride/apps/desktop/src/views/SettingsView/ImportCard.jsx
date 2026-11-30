// Stage 7 Batch B (I02): import tasks from CSV/JSON. On-device only, no
// network: paste text or pick a local file. Preview is capped, parse errors
// are shown, and nothing is written until "Add" is clicked.
import React, { useState } from "react";
import { importCsvTasks, importJsonTasks } from "@stride/shared";
import { toDateKey } from "../../utils/helpers";

const PREVIEW_CAP = 50;
const IMPORT_CAP = 500;

export default function ImportCard({ lang, bg, accent, isMobile, folders, tasks, setTasks }) {
  const [text, setText] = useState("");
  const [parsed, setParsed] = useState(null);
  const [error, setError] = useState("");
  const [doneMsg, setDoneMsg] = useState("");
  const ar = lang === "ar";

  const card = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 12 };
  const input = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 10px", color: bg.text, fontSize: 12, outline: "none" };
  const btn = { border: "none", background: accent, color: "#fff", borderRadius: 8, padding: "7px 12px", fontSize: 12, cursor: "pointer", fontWeight: 700 };
  const ghost = { ...btn, background: bg.surface, color: bg.text, border: `1px solid ${bg.border}` };

  const parse = (raw) => {
    setError(""); setParsed(null); setDoneMsg("");
    const t = (raw || "").trim();
    if (!t) { setError(ar ? "الصق محتوى CSV أو JSON أولًا." : "Paste CSV or JSON content first."); return; }
    try {
      const rows = t.startsWith("[") || t.startsWith("{") ? importJsonTasks(t) : importCsvTasks(t);
      if (!rows.length) { setError(ar ? "لم يتم العثور على مهام قابلة للاستيراد." : "No importable tasks found."); return; }
      setParsed(rows.slice(0, IMPORT_CAP));
      if (rows.length > IMPORT_CAP) setError(ar ? `تم قصّ القائمة إلى أول ${IMPORT_CAP} مهمة.` : `Capped to the first ${IMPORT_CAP} tasks.`);
    } catch (e) {
      setError((ar ? "تعذر التحليل: " : "Parse error: ") + (e && e.message ? e.message : String(e)));
    }
  };

  const onFile = (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { setText(String(r.result || "")); };
    r.readAsText(f);
  };

  const folderByName = (name) => (folders || []).find((f) => (f.name || "").toLowerCase() === (name || "").toLowerCase());
  const myLifeId = (folders || []).find((f) => f.parentId === null)?.id || (folders || [])[0]?.id || "my_life";

  const addAll = () => {
    if (!parsed || !parsed.length || typeof setTasks !== "function") return;
    const today = toDateKey();
    const now = Date.now();
    const made = parsed.map((t, i) => ({
      id: `task_${now}_${i}`, title: t.title, note: t.note || "",
      folderId: folderByName(t.listName)?.id || myLifeId,
      priority: t.priority === "none" ? "medium" : t.priority,
      taskType: "personal", startDate: t.dueDate || today, dueDate: t.dueDate || today, dueTime: "",
      repeat: "none", reminder: "none", reminderList: [], constantReminder: false,
      reminderChannel: "notification", reminderSound: "tick", estimateMin: 25,
      tags: t.tags || [], subtasks: [], location: "", pinned: false,
      status: t.status === "done" ? "done" : "open", done: t.status === "done",
      completedOn: t.status === "done" ? today : null, completedAt: t.status === "done" ? now : null,
      createdAt: now,
    }));
    setTasks((p) => [...made, ...(p || [])]);
    setDoneMsg(ar ? `أضيفت ${made.length} مهمة.` : `Added ${made.length} task(s).`);
    setParsed(null); setText("");
  };

  return (
    <div style={card} dir={ar ? "rtl" : "ltr"} data-testid="import-card">
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "استيراد مهام" : "Import tasks"}</div>
        <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{ar ? "CSV أو JSON من تطبيقات أخرى. يعمل على الجهاز فقط، بلا شبكة." : "CSV or JSON from other apps. On-device only, no network."}</div>
      </div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder={ar ? "الصق CSV أو JSON هنا…" : "Paste CSV or JSON here…"} style={{ ...input, resize: "vertical", fontFamily: "monospace" }} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <input type="file" accept=".csv,.json,text/csv,application/json" onChange={onFile} style={{ fontSize: 11, color: bg.muted, maxWidth: 220 }} />
        <button style={ghost} onClick={() => parse(text)}>{ar ? "معاينة" : "Preview"}</button>
      </div>
      {error && <div style={{ fontSize: 12, color: "#ef4444", fontWeight: 600 }}>{error}</div>}
      {parsed && (
        <>
          <div style={{ fontSize: 12, color: bg.muted }}>{ar ? `${parsed.length} مهمة جاهزة؛ تُعرض أول ${Math.min(PREVIEW_CAP, parsed.length)}.` : `${parsed.length} task(s) ready; showing first ${Math.min(PREVIEW_CAP, parsed.length)}.`}</div>
          <div style={{ maxHeight: 220, overflow: "auto", border: `1px solid ${bg.border}`, borderRadius: 10 }}>
            {parsed.slice(0, PREVIEW_CAP).map((t, i) => (
              <div key={i} style={{ display: "flex", gap: 8, padding: "6px 10px", fontSize: 12, color: bg.text, borderBottom: `1px solid ${bg.border}22`, alignItems: "center" }}>
                <span style={{ flex: 1, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.title}</span>
                {t.dueDate && <span style={{ color: bg.muted }}>{t.dueDate}</span>}
                {t.priority && t.priority !== "none" && <span style={{ color: accent }}>{t.priority}</span>}
                {t.status === "done" && <span style={{ color: "#10b981" }}>{ar ? "مكتملة" : "done"}</span>}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={btn} onClick={addAll}>{ar ? `إضافة ${parsed.length} مهمة` : `Add ${parsed.length} task(s)`}</button>
            <button style={ghost} onClick={() => { setParsed(null); }}>{ar ? "إلغاء" : "Cancel"}</button>
          </div>
        </>
      )}
      {doneMsg && <div style={{ fontSize: 12, color: "#10b981", fontWeight: 700 }}>{doneMsg}</div>}
    </div>
  );
}
