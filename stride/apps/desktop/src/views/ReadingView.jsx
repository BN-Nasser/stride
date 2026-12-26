import React from "react";
import { useStorage } from "../hooks/useStorage";
import { ResizeHandle } from "../components/common/ResizeHandle";
import { panelWidth } from "../utils/panelWidths";
import { TabIcon, TrashIcon, EditIcon } from "../components/icons/Icons";
import {
  READING_DEFAULT, normalizeReading, normalizeUrl, fallbackPreview,
  parseOpenGraph, parseOembed, sectionCounts, visibleLinks, nextSectionColor,
} from "../utils/reading";

const uid = (p) => `${p}_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;

async function fetchPreviewFor(url) {
  try {
    const bridge = typeof window !== "undefined" ? window.strideDesktop : null;
    if (bridge && typeof bridge.fetchLinkPreview === "function") {
      const r = await bridge.fetchLinkPreview(url);
      if (r && r.ok) {
        const p = r.kind === "oembed" ? parseOembed(r.text, url) : parseOpenGraph(r.text, r.finalUrl || url);
        if (p) return p;
      }
      return fallbackPreview(url);
    }
    const res = await fetch(url, { redirect: "follow" });
    if (res.ok) {
      const p = parseOpenGraph(await res.text(), res.url || url);
      if (p) return p;
    }
  } catch { /* offline or blocked: clean fallback below */ }
  return fallbackPreview(url);
}

export function ReadingView({ cs, accent, settings, setSettings, icons }) {
  const ar = settings?.lang === "ar";
  const [raw, setRaw] = useStorage("mlpv4_reading", READING_DEFAULT,
    (v) => !!v && typeof v === "object" && Array.isArray(v.sections) && Array.isArray(v.links));
  const data = React.useMemo(() => normalizeReading(raw), [raw]);
  const [sectionId, setSectionId] = React.useState("");
  const [view, setView] = React.useState("toread"); // toread | done | trash, always inside the selected section
  const [query, setQuery] = React.useState("");
  const [paste, setPaste] = React.useState("");
  const [newSection, setNewSection] = React.useState("");
  const [editingSection, setEditingSection] = React.useState(null);
  const [notice, setNotice] = React.useState("");
  const [showNewSection, setShowNewSection] = React.useState(false);
  const [showSearch, setShowSearch] = React.useState(false);

  const section = data.sections.find((s) => s.id === sectionId) || data.sections[0];
  const counts = section ? sectionCounts(data, section.id) : { toread: 0, done: 0, trash: 0 };
  const rows = section ? visibleLinks(data, section.id, view, query) : [];
  const width = panelWidth(settings, "readingSections");
  const setWidth = (next) => setSettings((prev) => ({
    ...prev, panelWidths: { ...(prev?.panelWidths || {}), readingSections: typeof next === "function" ? next(width) : next },
  }));

  const update = (fn) => setRaw((prev) => fn(normalizeReading(prev)));

  const addLink = async () => {
    const url = normalizeUrl(paste);
    if (!url || !section) { setNotice(ar ? "الصق رابط صحيح الأول" : "Paste a valid link first"); return; }
    setPaste(""); setNotice("");
    const id = uid("link");
    const fb = fallbackPreview(url);
    update((d) => ({ ...d, links: [{ id, url, sectionId: section.id, ...fb, preview: "pending", status: "toread", trashedAt: null, savedAt: Date.now(), doneAt: null }, ...d.links] }));
    setView("toread");
    const preview = await fetchPreviewFor(url);
    update((d) => ({ ...d, links: d.links.map((l) => (l.id === id ? { ...l, ...preview } : l)) }));
  };

  const addSection = () => {
    const name = newSection.trim();
    if (!name) return;
    const id = uid("section");
    update((d) => ({ ...d, sections: [...d.sections, { id, name, color: nextSectionColor(d.sections.length), createdAt: Date.now() }] }));
    setNewSection(""); setSectionId(id); setView("toread");
  };

  const renameSection = (id, name) => {
    if (!name.trim()) return;
    update((d) => ({ ...d, sections: d.sections.map((s) => (s.id === id ? { ...s, name: name.trim() } : s)) }));
    setEditingSection(null);
  };

  const deleteSection = (id) => {
    if (data.sections.length <= 1) return;
    const target = data.sections.find((s) => s.id !== id);
    const msg = ar ? "حذف القسم؟ روابطه هتتنقل لقسم تاني ومش هتضيع." : "Delete this section? Its links move to another section, nothing is lost.";
    if (!window.confirm(msg)) return;
    update((d) => ({
      sections: d.sections.filter((s) => s.id !== id),
      links: d.links.map((l) => (l.sectionId === id ? { ...l, sectionId: target.id } : l)),
    }));
    if (section?.id === id) setSectionId(target.id);
  };

  const patchLink = (id, patch) => update((d) => ({ ...d, links: d.links.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  const dropLink = (id) => {
    if (!window.confirm(ar ? "حذف نهائي؟ مش هيترجع." : "Delete forever? This cannot be undone.")) return;
    update((d) => ({ ...d, links: d.links.filter((l) => l.id !== id) }));
  };

  const L = ar
    ? { title: "القراءة", paste: "الصق رابط بوست أو مقال واحفظه هنا…", save: "حفظ", search: "ابحث في القسم ده", toread: "لسه", done: "تم", trash: "سلة المهملات", addSection: "قسم جديد", open: "فتح", undo: "رجوع", restore: "استعادة", empty: "لا روابط هنا بعد", saved: "اتحفظ", move: "نقل لقسم" }
    : { title: "Reading", paste: "Paste a post or article link to save it here…", save: "Save", search: "Search this section", toread: "To read", done: "Done", trash: "Trash", addSection: "New section", open: "Open", undo: "Undo", restore: "Restore", empty: "No links here yet", saved: "Saved", move: "Move to section" };

  const btn = (primary) => ({
    padding: "7px 12px", borderRadius: 8, cursor: "pointer", fontSize: 12.5, fontWeight: 700, fontFamily: "inherit",
    border: primary ? "none" : `1px solid ${cs.border}`,
    background: primary ? accent : "transparent", color: primary ? "#fff" : cs.text,
  });
  const input = {
    flex: 1, minWidth: 0, padding: "8px 11px", borderRadius: 8, fontSize: 13, fontFamily: "inherit",
    border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, outline: "none",
  };

  return (
    <div data-testid="reading-view" style={{ display: "flex", flexDirection: "row", flex: 1, minHeight: 0, width: "100%", margin: 0, padding: 0, paddingBottom: 76, boxSizing: "border-box" }}>
      {/* Sections: primary, flush with the window edge, resizable */}
      <div className="reading-sections" style={{ position: "relative", width, flexShrink: 0, display: "flex", flexDirection: "column", minHeight: 0, borderInlineEnd: `1px solid ${cs.border}`, background: cs.surface }}>
        <div className="reading-title" style={{ padding: "12px 12px 8px", fontSize: 15, fontWeight: 800, color: cs.text, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: accent, display: "flex" }}><TabIcon id="reading" size={18} icons={icons} /></span>{L.title}
        </div>
        <div className="reading-section-list" style={{ flex: 1, overflowY: "auto", padding: "0 6px" }}>
          {data.sections.map((s) => {
            const c = sectionCounts(data, s.id);
            const active = section?.id === s.id;
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 4, borderRadius: 8, background: active ? accent + "1c" : "transparent" }}>
                {editingSection === s.id ? (
                  <input autoFocus defaultValue={s.name} aria-label={L.addSection}
                    onBlur={(e) => renameSection(s.id, e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") renameSection(s.id, e.target.value); if (e.key === "Escape") setEditingSection(null); }}
                    style={{ ...input, margin: 4 }} />
                ) : (
                  <button type="button" title={s.name} aria-current={active ? "page" : undefined}
                    onClick={() => { setSectionId(s.id); setView("toread"); }}
                    style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 8, padding: "8px 8px", background: "none", border: "none", cursor: "pointer", color: active ? accent : cs.text, fontSize: 13.5, fontWeight: active ? 700 : 500, fontFamily: "inherit", textAlign: "start" }}>
                    <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: 3, background: s.color, flexShrink: 0 }} />
                    <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.name}</span>
                    <span style={{ color: cs.muted, fontSize: 11.5, fontVariantNumeric: "tabular-nums", flexShrink: 0 }}>{c.toread} · {c.done}✓</span>
                  </button>
                )}
                {active && editingSection !== s.id && (
                  <>
                    <button type="button" aria-label={ar ? "تعديل القسم" : "Edit section"} onClick={() => setEditingSection(s.id)}
                      style={{ background: "none", border: "none", cursor: "pointer", color: cs.muted, display: "flex", padding: 4 }}><EditIcon size={14} /></button>
                    {data.sections.length > 1 && (
                      <button type="button" aria-label={ar ? "حذف القسم" : "Delete section"} onClick={() => deleteSection(s.id)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: cs.muted, display: "flex", padding: 4 }}><TrashIcon size={14} /></button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
        <button type="button" className="reading-add-section-chip" aria-label={L.addSection} aria-expanded={showNewSection}
          onClick={() => setShowNewSection((v) => !v)} style={{ display: "none" }}>+</button>
        <div className={`reading-new-section${showNewSection ? " is-open" : ""}`} style={{ display: "flex", gap: 6, padding: 10, borderTop: `1px solid ${cs.border}` }}>
          <input value={newSection} onChange={(e) => setNewSection(e.target.value)} placeholder={L.addSection} aria-label={L.addSection}
            onKeyDown={(e) => { if (e.key === "Enter") { addSection(); setShowNewSection(false); } }} style={input} />
          <button type="button" onClick={() => { addSection(); setShowNewSection(false); }} style={btn(true)}>+</button>
        </div>
        <ResizeHandle name="readingSections" width={width} onWidthChange={setWidth} isAr={ar} accent={accent} testId="resize-reading-sections" />
      </div>

      {/* Links of the selected section only */}
      <div className="reading-links" style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", minHeight: 0 }}>
        <div className="reading-add" style={{ display: "flex", gap: 8, padding: "12px 14px 8px", flexWrap: "wrap" }}>
          <input className="reading-paste" value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={L.paste} aria-label={L.paste}
            onKeyDown={(e) => { if (e.key === "Enter") addLink(); }}
            onPaste={(e) => { const text = e.clipboardData?.getData("text"); if (text) { e.preventDefault(); setPaste(text); } }}
            style={{ ...input, flex: "2 1 280px" }} />
          <button type="button" className="reading-save" onClick={addLink} style={btn(true)}>{L.save}</button>
          <button type="button" className="reading-search-toggle" aria-label={L.search} aria-expanded={showSearch}
            onClick={() => setShowSearch((v) => !v)} style={{ display: "none" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>
          </button>
          <input className={`reading-search${showSearch ? " is-open" : ""}`} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={L.search} aria-label={L.search}
            style={{ ...input, flex: "1 1 160px" }} />
        </div>
        {notice && <div style={{ padding: "0 14px 6px", fontSize: 12.5, color: "#f97316" }}>{notice}</div>}
        <div className="reading-tabs" role="tablist" aria-label={section?.name} style={{ display: "flex", gap: 6, padding: "2px 14px 10px" }}>
          {[["toread", L.toread, counts.toread], ["done", L.done, counts.done], ["trash", L.trash, counts.trash]].map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => setView(id)}
              style={{ ...btn(view === id), display: "flex", gap: 6, alignItems: "center" }}>
              {label}<span style={{ fontVariantNumeric: "tabular-nums", opacity: 0.85 }}>{n}</span>
            </button>
          ))}
          <span style={{ flex: 1 }} />
          <span className="reading-progress" style={{ fontSize: 12, color: cs.muted, alignSelf: "center", fontVariantNumeric: "tabular-nums" }}>
            {section?.name}: {counts.done}/{counts.toread + counts.done}
          </span>
        </div>
        <div className="reading-list" style={{ flex: 1, overflowY: "auto", padding: "0 14px 14px" }}>
          {rows.length === 0 && (
            <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 56, padding: "10px 12px", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, color: cs.muted, fontSize: 13 }}>
              {L.empty} — {section?.name}
            </div>
          )}
          <div className="reading-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 10 }}>
            {rows.map((l) => (
              <article className="reading-card" key={l.id} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                {l.image && (
                  <img className="reading-thumb" src={l.image} alt="" loading="eager" referrerPolicy="no-referrer"
                    style={{ width: "100%", height: l.preview === "fallback" ? 54 : 140, objectFit: l.preview === "fallback" ? "contain" : "cover", background: cs.surface, padding: l.preview === "fallback" ? 10 : 0, boxSizing: "border-box" }}
                    onError={(e) => { e.currentTarget.style.display = "none"; }} />
                )}
                <div className="reading-card-body" style={{ padding: "10px 12px", display: "flex", flexDirection: "column", gap: 5, flex: 1 }}>
                  <div className="reading-card-meta" style={{ fontSize: 11, color: cs.muted, display: "flex", gap: 6 }}>
                    <span>{l.siteName || l.host}</span><span aria-hidden="true">·</span>
                    <span>{l.savedAt ? new Date(l.savedAt).toLocaleDateString(ar ? "ar-EG" : "en-GB") : ""}</span>
                    {l.preview === "pending" && <span>…</span>}
                  </div>
                  <div className="reading-card-title" title={l.title} style={{ fontSize: 14, fontWeight: 700, color: cs.text, lineHeight: 1.35, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{l.title || l.url}</div>
                  {l.description && (
                    <div className="reading-card-desc" style={{ fontSize: 12.5, color: cs.muted, lineHeight: 1.45, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{l.description}</div>
                  )}
                  <div className="reading-card-actions" style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: "auto", paddingTop: 6 }}>
                    <button type="button" onClick={() => window.open(l.url, "_blank", "noopener")} style={btn(false)}>{L.open}</button>
                    {view === "toread" && <button type="button" onClick={() => patchLink(l.id, { status: "done", doneAt: Date.now() })} style={btn(true)}>✓ {L.done}</button>}
                    {view === "done" && <button type="button" onClick={() => patchLink(l.id, { status: "toread", doneAt: null })} style={btn(false)}>{L.undo}</button>}
                    {view === "trash" && <button type="button" onClick={() => patchLink(l.id, { trashedAt: null })} style={btn(true)}>{L.restore}</button>}
                    {view !== "trash" && (
                      <select aria-label={L.move} value={l.sectionId} onChange={(e) => patchLink(l.id, { sectionId: e.target.value })}
                        style={{ ...input, flex: "0 1 auto", padding: "6px 8px", fontSize: 12 }}>
                        {data.sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    )}
                    <span style={{ flex: 1 }} />
                    {view === "trash"
                      ? <button type="button" aria-label={ar ? "حذف نهائي" : "Delete forever"} onClick={() => dropLink(l.id)} style={{ ...btn(false), color: "#ef4444" }}><TrashIcon size={14} /></button>
                      : <button type="button" aria-label={L.trash} onClick={() => patchLink(l.id, { trashedAt: Date.now() })} style={{ ...btn(false), display: "flex" }}><TrashIcon size={14} /></button>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
