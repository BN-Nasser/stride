import React, { useState } from "react";
import { normalizeEmoji, listMoveTargets, listMoveApply } from "@stride/shared";

const TXT = {
  en: { emoji: "Emoji", move: "Move to...", root: "Top level", bad: "Emoji only" },
  ar: { emoji: "إيموجي", move: "نقل إلى...", root: "المستوى الأعلى", bad: "إيموجي فقط" },
};

/** Edit-mode extras for a list: an emoji field and a "Move to..." picker that never offers the list itself or its descendants. */
export function FolderEditExtras({ folder, folders, setFolders, rootId, cs, accent, lang }) {
  const t = TXT[lang === "ar" ? "ar" : "en"];
  const [draft, setDraft] = useState(folder.emoji || "");
  const [bad, setBad] = useState(false);
  if (typeof setFolders !== "function") return null;
  const targets = listMoveTargets(folders || [], folder.id, rootId, true);
  const depthOf = (id) => { let d = 0, cur = (folders || []).find((x) => x.id === id); while (cur && cur.parentId && d < 20) { d += 1; cur = (folders || []).find((x) => x.id === cur.parentId); } return d; };
  const commitEmoji = () => {
    const v = draft.trim();
    const next = v ? normalizeEmoji(v) : "";
    if (v && !next) { setBad(true); return; }
    setBad(false);
    if ((next || "") === (folder.emoji || "")) return;
    setFolders((p) => (p || []).map((f) => {
      if (f.id !== folder.id) return f;
      if (next) return { ...f, emoji: next };
      const { emoji, ...rest } = f;
      return rest;
    }));
  };
  const field = { background: cs.card, border: `1px solid ${bad ? "#ef4444" : cs.border}`, borderRadius: 6, color: cs.text, fontSize: 12, height: 26, boxSizing: "border-box", outline: "none" };
  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} style={{ display: "flex", alignItems: "center", gap: 6 }} onClick={(e) => e.stopPropagation()}>
      <input aria-label={t.emoji} title={bad ? t.bad : t.emoji} placeholder={"\u{1F642}"} dir="ltr" value={draft} maxLength={8}
        onChange={(e) => { setDraft(e.target.value); setBad(false); }} onBlur={commitEmoji}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commitEmoji(); e.currentTarget.blur(); } }}
        style={{ ...field, width: 68, direction: "ltr", unicodeBidi: "isolate", textAlign: "center", padding: "0 6px", paddingInlineEnd: 12 }} />
      <select aria-label={t.move} value="" onChange={(e) => { const to = e.target.value; if (to) setFolders((p) => listMoveApply(p || [], folder.id, to, rootId)); }}
        style={{ ...field, flex: 1, minWidth: 0, padding: "0 6px", cursor: "pointer" }}>
        <option value="">{t.move}</option>
        {targets.map((f) => (
          <option key={f.id} value={f.id}>{"\u00A0\u00A0".repeat(depthOf(f.id))}{f.emoji ? "\u2066" + f.emoji + "\u2069 " : ""}{f.name || t.root}</option>
        ))}
      </select>
    </div>
  );
}
