import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactQuill from "react-quill-new";
import {
  CAPTURE_DRAFT_KEY, CAPTURE_PREFS_KEY, DEFAULT_CAPTURE_PREFS, buildPicker, newDraft, parseDraft, serializeDraft, parsePrefs, serializePrefs,
  rememberTarget, setDraftHtml, setDraftTarget, isDraftEmpty, toolbarRows, formatFor, isToolActive, listToggleValue, nextIndent, parseSyncRules, SYNC_RULES_KEY,
} from "@stride/shared";
import { setupQuill } from "../notes/quillSetup";

setupQuill();
const LABEL = { undo: "Undo", redo: "Redo", bold: "B", italic: "I", underline: "U", strike: "S", heading: "H", bullet: "• List", ordered: "1. List", todo: "☐ To-do", indent: "→", outdent: "←", align: "Align", rtl: "RTL", clean: "Clear" };
const SIMPLE = ["undo", "redo", "bold", "italic", "underline", "strike", "heading", "bullet", "ordered", "todo", "indent", "outdent", "align", "rtl", "clean"]; // font/size/color/link/image stay in the full editor
const readLS = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const writeLS = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* keep in memory */ } };
const newCaptureId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export default function CaptureWindow() {
  const bridge = window.strideCapture;
  const quill = useRef(null);
  const [ctx, setCtx] = useState({ folders: [], courses: [], notes: [] });
  const [draft, setDraft] = useState(() => parseDraft(readLS(CAPTURE_DRAFT_KEY), Date.now()) || newDraft(Date.now(), parsePrefs(readLS(CAPTURE_PREFS_KEY)).lastTarget));
  const [prefs, setPrefs] = useState(() => parsePrefs(readLS(CAPTURE_PREFS_KEY)));
  const [query, setQuery] = useState(""); const [pickerOpen, setPickerOpen] = useState(false);
  const [fmt, setFmt] = useState({}); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const draftRef = useRef(draft); draftRef.current = draft;

  useEffect(() => {
    let off = () => {};
    bridge?.getContext?.().then((c) => { if (c) setCtx(c); }).catch(() => {});
    if (bridge?.onContext) off = bridge.onContext((c) => c && setCtx(c));
    return off;
  }, [bridge]);
  const focusEditor = useCallback(() => { try { quill.current?.getEditor?.().focus(); } catch { /* not ready */ } }, []);
  useEffect(() => { focusEditor(); return bridge?.onShown?.(focusEditor); }, [bridge, focusEditor]);
  useEffect(() => { const h = setTimeout(() => writeLS(CAPTURE_DRAFT_KEY, isDraftEmpty(draft) ? null : serializeDraft(draft)), 300); return () => clearTimeout(h); }, [draft]);

  const rules = useMemo(() => parseSyncRules(readLS(SYNC_RULES_KEY)), [pickerOpen]);
  const options = useMemo(() => buildPicker({ ...ctx, prefs, rules }, query), [ctx, prefs, rules, query]);
  const current = useMemo(() => buildPicker({ ...ctx, prefs: { ...DEFAULT_CAPTURE_PREFS, lastTarget: draft.target } }, "")[0], [ctx, draft.target]);

  const submit = useCallback(async () => {
    const d = draftRef.current; if (isDraftEmpty(d) || busy) return;
    setBusy(true); setErr("");
    try {
      const r = await bridge.submit({ id: newCaptureId(), html: d.html, target: d.target, createdAt: Date.now() });
      if (!r?.ok) { setErr("Could not queue this capture. Your text is kept."); return; }
      const p = rememberTarget(prefs, d.target); setPrefs(p); writeLS(CAPTURE_PREFS_KEY, serializePrefs(p));
      const fresh = newDraft(Date.now(), d.target); setDraft(fresh); writeLS(CAPTURE_DRAFT_KEY, null);
      try { quill.current?.getEditor?.().setContents([]); } catch { /* ignore */ }
    } catch { setErr("Could not queue this capture. Your text is kept."); } finally { setBusy(false); }
  }, [bridge, busy, prefs]);

  const apply = (tool, value) => {
    const q = quill.current?.getEditor?.(); if (!q) return;
    q.focus();
    if (tool === "undo") return q.history.undo(); if (tool === "redo") return q.history.redo();
    if (tool === "clean") { const r = q.getSelection(); if (r) q.removeFormat(r.index, r.length || 1); return; }
    if (tool === "indent" || tool === "outdent") return q.format("indent", nextIndent(q.getFormat().indent, tool === "indent" ? 1 : -1) || false);
    if (tool === "bullet" || tool === "ordered" || tool === "todo") { const v = listToggleValue(tool, q.getFormat()); return q.format("list", v); }
    if (tool === "heading") return q.format("header", Number(q.getFormat().header) >= 1 ? false : 2);
    if (tool === "align") { const order = [false, "center", "right", "justify"]; const cur = q.getFormat().align || false; return q.format("align", order[(order.indexOf(cur) + 1) % order.length]); }
    if (tool === "rtl") return q.format("direction", q.getFormat().direction === "rtl" ? false : "rtl");
    const f = formatFor(tool, value); if (f) q.format(f.format, q.getFormat()[f.format] && f.value === true ? false : f.value);
  };
  const rows = toolbarRows(false).flat().filter((t) => SIMPLE.includes(t));
  const modules = useMemo(() => ({ toolbar: false, history: { delay: 600, maxStack: 100, userOnly: true } }), []);

  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column", background: "#0f172a", color: "#e5e7eb", fontFamily: "system-ui, sans-serif", fontSize: 13 }}
      onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === "Enter") { e.preventDefault(); submit(); } else if (e.key === "Escape") { e.preventDefault(); if (pickerOpen) setPickerOpen(false); else bridge?.hide?.(); } }}>
      <div style={{ padding: "8px 10px", display: "flex", gap: 8, alignItems: "center", borderBottom: "1px solid #1e293b", WebkitAppRegion: "drag" }}>
        <button style={{ WebkitAppRegion: "no-drag", background: "#1e293b", color: "inherit", border: "1px solid #334155", borderRadius: 6, padding: "4px 8px", cursor: "pointer", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
          onClick={() => { setPickerOpen((v) => !v); setQuery(""); }} aria-expanded={pickerOpen}>
          {current ? current.label : "New note"}{current?.stays_local ? " (local only)" : ""} ▾
        </button>
        <span style={{ flex: 1 }} />
        <button style={{ WebkitAppRegion: "no-drag", background: "transparent", color: "#94a3b8", border: 0, cursor: "pointer" }} onClick={() => bridge?.hide?.()} aria-label="Close">✕</button>
      </div>
      {pickerOpen ? (
        <div style={{ flex: 1, overflow: "auto", padding: 8 }}>
          <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search folders, courses, notes" style={{ width: "100%", boxSizing: "border-box", padding: 6, marginBottom: 6, background: "#1e293b", color: "inherit", border: "1px solid #334155", borderRadius: 6 }} />
          {options.map((o, i) => (
            <div key={`${o.group}:${o.key}:${i}`} role="option" tabIndex={0} style={{ padding: "6px 8px", borderRadius: 6, cursor: "pointer" }}
              onClick={() => { setDraft((d) => setDraftTarget(d, o.target, Date.now())); setPickerOpen(false); setTimeout(focusEditor, 0); }}
              onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setDraft((d) => setDraftTarget(d, o.target, Date.now())); setPickerOpen(false); setTimeout(focusEditor, 0); } }}>
              <span style={{ color: "#64748b", fontSize: 11, marginRight: 6 }}>{o.group}</span>{o.label}{o.sub ? <span style={{ color: "#94a3b8" }}> · {o.sub}</span> : null}{o.stays_local ? <span style={{ color: "#f59e0b" }}> · local only</span> : null}
            </div>
          ))}
          {!options.length ? <div style={{ color: "#94a3b8", padding: 8 }}>No matches</div> : null}
        </div>
      ) : (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, padding: "6px 8px", borderBottom: "1px solid #1e293b" }}>
            {rows.map((t) => (
              <button key={t} onMouseDown={(e) => e.preventDefault()} onClick={() => apply(t)} title={t}
                style={{ background: isToolActive(t, fmt) ? "#334155" : "#1e293b", color: "inherit", border: "1px solid #334155", borderRadius: 5, padding: "2px 7px", cursor: "pointer", fontWeight: t === "bold" ? 700 : 400, fontStyle: t === "italic" ? "italic" : "normal", textDecoration: t === "underline" ? "underline" : t === "strike" ? "line-through" : "none" }}>
                {LABEL[t] || t}
              </button>
            ))}
          </div>
          <div className="capture-editor" style={{ flex: 1, minHeight: 0, overflow: "auto", background: "#fff", color: "#111827" }}>
            <ReactQuill ref={quill} theme="snow" modules={modules} value={draft.html} placeholder="Capture a thought…"
              onChange={(html) => setDraft((d) => (d.html === html ? d : setDraftHtml(d, html, Date.now())))}
              onChangeSelection={() => { try { setFmt(quill.current.getEditor().getFormat()); } catch { /* ignore */ } }} />
          </div>
          <div style={{ padding: "6px 10px", display: "flex", gap: 8, alignItems: "center", borderTop: "1px solid #1e293b" }}>
            <span style={{ color: err ? "#fca5a5" : "#64748b", flex: 1 }}>{err || "Ctrl+Enter to save · Esc to hide"}</span>
            <button disabled={busy || isDraftEmpty(draft)} onClick={submit} style={{ background: "#2563eb", color: "#fff", border: 0, borderRadius: 6, padding: "5px 14px", cursor: "pointer", opacity: busy || isDraftEmpty(draft) ? 0.5 : 1 }}>Save</button>
          </div>
        </>
      )}
      <style>{`.capture-editor .ql-toolbar{display:none}.capture-editor .ql-container{border:0;font-size:14px;height:100%}.capture-editor .ql-editor{min-height:120px}`}</style>
    </div>
  );
}
