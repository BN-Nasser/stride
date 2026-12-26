import React from "react";
import { useStorage } from "../hooks/useStorage";
import {
  READING_DEFAULT, normalizeReading, extractSharedUrl, fallbackPreview,
  parseOpenGraph, nextSectionColor,
} from "../utils/reading";
import { getPendingShare, clearPendingShare, onShareReceived } from "../mobile/shareTarget";

const uid = (p) => `${p}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;

// A link shared to Stride from another app lands here: one small sheet,
// pick a Reading folder (section) or make a new one, tap Save. The link
// is saved immediately with a clean fallback, then its real preview
// (title/description/image) fills in when the fetch returns.
export function ShareToReading({ cs, accent, settings, setTab }) {
  const ar = settings?.lang === "ar";
  const enabled = settings?.shareToReadingEnabled !== false;
  const [raw, setRaw] = useStorage("mlpv4_reading", READING_DEFAULT,
    (v) => !!v && typeof v === "object" && Array.isArray(v.sections) && Array.isArray(v.links));
  const data = React.useMemo(() => normalizeReading(raw), [raw]);
  const [url, setUrl] = React.useState("");
  const [folderId, setFolderId] = React.useState("");
  const [newFolder, setNewFolder] = React.useState("");
  const [saved, setSaved] = React.useState(false);

  React.useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    const take = (text) => {
      const found = extractSharedUrl(text);
      if (found && alive) { setUrl(found); setSaved(false); setNewFolder(""); }
    };
    getPendingShare().then(take);
    const off = onShareReceived(take);
    return () => { alive = false; off(); };
  }, [enabled]);

  if (!enabled || !url) return null;
  const folder = data.sections.find((s) => s.id === folderId) || data.sections[0];
  const close = () => { setUrl(""); clearPendingShare(); };

  const save = async () => {
    const name = newFolder.trim();
    const id = uid("link");
    const fb = fallbackPreview(url);
    let targetId = folder?.id;
    setRaw((prev) => {
      const d = normalizeReading(prev);
      let sections = d.sections;
      if (name) {
        targetId = uid("section");
        sections = [...sections, { id: targetId, name, color: nextSectionColor(sections.length), createdAt: Date.now() }];
      }
      return { sections, links: [{ id, url, sectionId: targetId, ...fb, preview: "pending", status: "toread", trashedAt: null, savedAt: Date.now(), doneAt: null }, ...d.links] };
    });
    setSaved(true);
    clearPendingShare();
    try {
      const bridge = typeof window !== "undefined" ? window.strideDesktop : null;
      let preview = null;
      if (bridge?.fetchLinkPreview) {
        const r = await bridge.fetchLinkPreview(url);
        if (r?.ok) preview = parseOpenGraph(r.text, r.finalUrl || url);
      } else {
        const res = await fetch(url, { redirect: "follow" });
        if (res.ok) preview = parseOpenGraph(await res.text(), res.url || url);
      }
      const finalPreview = preview || fb;
      setRaw((prev) => {
        const d = normalizeReading(prev);
        return { ...d, links: d.links.map((l) => (l.id === id ? { ...l, ...finalPreview } : l)) };
      });
    } catch { /* fallback already saved */ }
  };

  const L = ar
    ? { title: "حفظ في القراءة", pick: "اختار folder", fresh: "أو folder جديد", ph: "اسم الـfolder الجديد", save: "حفظ اللينك", cancel: "إلغاء", done: "اتحفظ في القراءة ✓", open: "افتح القراءة", close: "تمام" }
    : { title: "Save to Reading", pick: "Choose a folder", fresh: "Or a new folder", ph: "New folder name", save: "Save link", cancel: "Cancel", done: "Saved to Reading ✓", open: "Open Reading", close: "Done" };

  return (
    <div data-testid="share-to-reading" role="dialog" aria-label={L.title}
      style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
      onClick={close}>
      <div onClick={(e) => e.stopPropagation()}
        style={{ width: "min(480px,100%)", background: cs.card, color: cs.text, borderRadius: "18px 18px 0 0", padding: "16px 16px 22px", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ fontSize: 16, fontWeight: 800 }}>{saved ? L.done : L.title}</div>
        <div title={url} style={{ fontSize: 12.5, color: cs.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", direction: "ltr", textAlign: ar ? "right" : "left" }}>{url}</div>
        {!saved && (
          <>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: cs.muted }}>{L.pick}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {data.sections.map((s) => {
                const active = !newFolder.trim() && folder?.id === s.id;
                return (
                  <button key={s.id} type="button" aria-pressed={active}
                    onClick={() => { setFolderId(s.id); setNewFolder(""); }}
                    style={{ display: "flex", alignItems: "center", gap: 7, padding: "9px 13px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit", fontSize: 13.5, fontWeight: 700, border: `1px solid ${active ? accent : cs.border}`, background: active ? accent + "22" : "transparent", color: active ? accent : cs.text }}>
                    <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 3, background: s.color }} />{s.name}
                  </button>
                );
              })}
            </div>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: cs.muted }}>{L.fresh}</div>
            <input value={newFolder} onChange={(e) => setNewFolder(e.target.value)} placeholder={L.ph} aria-label={L.ph}
              style={{ padding: "11px 12px", borderRadius: 10, fontSize: 14, fontFamily: "inherit", border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, outline: "none" }} />
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={save}
                style={{ flex: 1, padding: "12px", borderRadius: 10, border: "none", background: accent, color: "#fff", fontSize: 14.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L.save}</button>
              <button type="button" onClick={close}
                style={{ padding: "12px 16px", borderRadius: 10, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{L.cancel}</button>
            </div>
          </>
        )}
        {saved && (
          <div style={{ display: "flex", gap: 8 }}>
            <button type="button" onClick={() => { close(); setTab?.("reading"); }}
              style={{ flex: 1, padding: "12px", borderRadius: 10, border: "none", background: accent, color: "#fff", fontSize: 14.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>{L.open}</button>
            <button type="button" onClick={close}
              style={{ padding: "12px 16px", borderRadius: 10, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>{L.close}</button>
          </div>
        )}
      </div>
    </div>
  );
}
