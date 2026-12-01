// P02: sticky-note window content. One BrowserWindow per note (electron/stickyWindows.cjs),
// opened at #/sticky/<id> (same entry pattern as #/capture). Content and color edits go
// through window.strideSticky to the main process, which persists them device-local
// (userData/sticky-notes.json) — never in synced storage or backups.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { STICKY_COLORS } from "@stride/shared";

const INK = "#1F2937"; // dark text on pastel note colors, both themes
const stickyIdFromHash = () => {
  const m = /^#\/sticky\/([^/?#]+)/.exec((typeof location !== "undefined" && location.hash) || "");
  return m ? decodeURIComponent(m[1]) : null;
};

// Inline SVG chrome icons (no emoji glyphs: they depend on an installed emoji font and can render blank). Stroke follows currentColor (INK).
const Svg = ({ children, fill = "none" }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" style={{ display: "block" }}>{children}</svg>
);
const PinIcon = ({ filled }) => (
  <Svg fill={filled ? "currentColor" : "none"}>
    <path d="M12 17v5" />
    <path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z" />
  </Svg>
);
const CloseIcon = () => (<Svg><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Svg>);

export default function StickyWindow() {
  const bridge = typeof window !== "undefined" ? window.strideSticky : null;
  const id = useMemo(stickyIdFromHash, []);
  const [note, setNote] = useState(null);
  const [content, setContent] = useState("");
  const [missing, setMissing] = useState(false);
  const saveTimer = useRef(null);

  useEffect(() => {
    let off = () => {};
    let dead = false;
    const load = async () => {
      if (!bridge || !id) { setMissing(true); return; }
      try {
        const self = await (bridge.getSelf ? bridge.getSelf(id) : null);
        if (dead) return;
        if (self) { setNote(self); setContent(self.content || ""); }
        else setMissing(true);
      } catch { if (!dead) setMissing(true); }
    };
    load();
    if (bridge?.onChanged) off = bridge.onChanged((list) => {
      const self = (list || []).find((s) => s.id === id);
      if (self) setNote((prev) => {
        // do not clobber an in-flight edit; content flows one way (this window -> main)
        if (prev && self.updatedAt <= prev.updatedAt) return prev;
        return self;
      });
    });
    return () => { dead = true; off(); };
  }, [bridge, id]);

  const save = (patch) => {
    if (!bridge || !id) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { bridge.update(id, patch).catch?.(() => {}); }, 250);
  };

  const onEdit = (v) => { setContent(v); save({ content: v }); };
  const pickColor = (color) => { setNote((n) => (n ? { ...n, color } : n)); save({ color }); };
  const togglePin = () => {
    const next = !(note?.alwaysOnTop);
    setNote((n) => (n ? { ...n, alwaysOnTop: next } : n));
    if (bridge && id) bridge.update(id, { alwaysOnTop: next }).catch?.(() => {});
  };
  const close = () => { if (bridge && id) bridge.close(id).catch?.(() => {}); };

  const color = note?.color || STICKY_COLORS[0];
  const chromeBtn = { background: "rgba(0,0,0,0.08)", border: "none", borderRadius: 6, color: INK, cursor: "pointer", fontSize: 12, padding: 0, width: 26, height: 24, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700, WebkitAppRegion: "no-drag" };

  if (missing) {
    return (
      <div style={{ height: "100vh", boxSizing: "border-box", background: color, color: INK, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, padding: 16, textAlign: "center" }}>
        This sticky note no longer exists. You can close this window.
      </div>
    );
  }
  return (
    <div style={{ height: "100vh", boxSizing: "border-box", background: color, color: INK, display: "flex", flexDirection: "column" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 8px", WebkitAppRegion: "drag", userSelect: "none" }}>
        {STICKY_COLORS.map((c) => (
          <button key={c} aria-label={`color ${c}`} onClick={() => pickColor(c)} style={{ ...chromeBtn, width: 14, height: 14, padding: 0, borderRadius: "50%", background: c, outline: c === color ? "2px solid rgba(0,0,0,0.55)" : "1px solid rgba(0,0,0,0.2)" }} />
        ))}
        <div style={{ flex: 1 }} />
        <button aria-label="always on top" aria-pressed={!!note?.alwaysOnTop} title="Always on top" onClick={togglePin} style={{ ...chromeBtn, opacity: note?.alwaysOnTop ? 1 : 0.75 }}><PinIcon filled={!!note?.alwaysOnTop} /></button>
        <button aria-label="close sticky" title="Close" onClick={close} style={chromeBtn}><CloseIcon /></button>
      </div>
      <textarea
        value={content}
        onChange={(e) => onEdit(e.target.value)}
        placeholder="Write a note…"
        style={{ flex: 1, resize: "none", border: "none", outline: "none", background: "transparent", color: INK, fontSize: 14, lineHeight: 1.5, padding: "4px 12px 12px", boxSizing: "border-box", fontFamily: "inherit" }}
      />
    </div>
  );
}
