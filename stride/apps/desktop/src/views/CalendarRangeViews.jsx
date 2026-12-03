import React from "react";
import { LucideIcon } from "../components/common/LucideIcon";
import { buildAgenda, agendaRange, edgeColor } from "@stride/shared";

// Text colors that stay readable on light themes: move the color toward the theme text color until it reaches 4.5:1 on the card tint.
const toRgb = (h) => { const m = /^#([0-9a-f]{6})/i.exec(String(h || "")); return m ? [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) : null; };
const toHex = (c) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const lumOf = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratioOf = (a, b) => { const [x, y] = [lumOf(a), lumOf(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const mixRgb = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
export function readableText(fg, cs) {
  const f = toRgb(fg), bg = toRgb(cs.bg), t = toRgb(cs.text);
  if (!f || !bg || !t) return fg;
  const on = mixRgb(bg, t, 0.14);
  let c = f; for (let i = 0; i < 40 && ratioOf(c, on) < 4.5; i++) c = mixRgb(c, t, 0.05);
  return toHex(c);
}

const KIND_LABEL = {
  task: ["Task", "مهمة"], completed: ["Done", "مكتملة"], course: ["Course", "كورس"], session: ["Session", "سكشن"],
  subtask: ["Subtask", "مهمة فرعية"], habit: ["Habit", "عادة"], gcal: ["Google", "جوجل"],
};
const dayLabel = (key, isAr, opts) => {
  try { return new Date(key + "T00:00:00").toLocaleDateString(isAr ? "ar-u-nu-latn" : "en", opts); } catch { return key; }
};

function ItemRow({ item, cs, isAr, onOpen, compact }) {
  const mu = readableText(cs.muted, cs);
  const openable = item.kind === "task" || item.kind === "completed" || item.kind === "course";
  return (
    <div
      data-testid="range-item"
      onClick={() => { if (openable) onOpen(item); }}
      style={{ display: "flex", alignItems: "center", gap: 8, background: cs.surface, border: `1px solid ${cs.border}33`, borderRadius: 10, padding: compact ? "6px 8px" : "9px 12px", cursor: openable ? "pointer" : "default" }}
    >
      <div style={{ width: 4, alignSelf: "stretch", borderRadius: 4, background: item.color || cs.muted, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: compact ? 11 : 13, fontWeight: 600, color: item.done ? mu : cs.text, textDecoration: item.done ? "line-through" : "none", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.title}</div>
        <div style={{ fontSize: 9, color: mu, fontWeight: 600 }}>{(KIND_LABEL[item.kind] || ["", ""])[isAr ? 1 : 0]}</div>
      </div>
      {item.done && <LucideIcon name="check" size={13} color="#10b981" />}
    </div>
  );
}

/** Day, 3-day, week and agenda views. Read only: clicking an item opens it in the side panel, nothing is edited. */
export function RangeView({ view, anchor, days, itemsFor, todayKey, selectedDate, onSelect, onOpen, holidayFor, cs, accent, isAr, isMobile }) {
  const mu = readableText(cs.muted, cs), ac = readableText(accent, cs);
  const cardEdge = edgeColor(edgeColor(cs.border, cs.text, cs.bg), cs.text, cs.card);
  if (view === "agenda") {
    const keys = agendaRange(anchor);
    const all = keys.flatMap((k) => itemsFor(k));
    const groups = buildAgenda(all, anchor);
    return (
      <div data-testid="agenda-view" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        {groups.length === 0 && (
          <div style={{ textAlign: "center", padding: "40px 10px", color: mu, fontSize: 13, background: cs.card, border: `1px solid ${cardEdge}`, borderRadius: 20 }}>
            {isAr ? "لا شيء في الأيام الـ14 القادمة" : "Nothing in the next 14 days"}
          </div>
        )}
        {groups.map((g) => (
          <div key={g.date} style={{ display: "flex", gap: 14, alignItems: "flex-start", flexDirection: isMobile ? "column" : "row" }}>
            <div onClick={() => onSelect(g.date)} style={{ width: isMobile ? "auto" : 120, flexShrink: 0, cursor: "pointer" }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: g.date === todayKey ? ac : cs.text }}>{dayLabel(g.date, isAr, { weekday: "long" })}</div>
              <div style={{ fontSize: 11, color: mu, fontWeight: 600 }}>{dayLabel(g.date, isAr, { day: "numeric", month: "short" })}{g.date === todayKey ? (isAr ? " · اليوم" : " · Today") : ""}</div>
              {holidayFor(g.date) ? <div style={{ fontSize: 10, color: "#e8a33d", fontWeight: 700 }}>{holidayFor(g.date)}</div> : null}
            </div>
            <div style={{ flex: 1, width: "100%", display: "flex", flexDirection: "column", gap: 6 }}>
              {g.items.map((it, i) => <ItemRow key={it.id + "_" + i} item={it} cs={cs} isAr={isAr} onOpen={onOpen} />)}
            </div>
          </div>
        ))}
      </div>
    );
  }
  const cols = isMobile ? 1 : days.length;
  return (
    <div data-testid={"range-view-" + view} style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gap: 10 }}>
      {days.map((k) => {
        const items = itemsFor(k);
        const isToday = k === todayKey, isSel = k === selectedDate;
        return (
          <div key={k} style={{ background: isSel ? accent + "10" : cs.card, border: `1px solid ${isSel ? accent : cardEdge}`, borderRadius: 16, padding: 10, display: "flex", flexDirection: "column", gap: 6, minHeight: view === "day" ? 240 : 320 }}>
            <div onClick={() => onSelect(k)} style={{ cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
              <div>
                <div style={{ fontSize: 10, fontWeight: 800, color: mu, letterSpacing: 0.5 }}>{dayLabel(k, isAr, { weekday: view === "week" ? "short" : "long" })}</div>
                <div style={{ fontSize: 16, fontWeight: 800, color: isToday ? ac : cs.text }}>{dayLabel(k, isAr, { day: "numeric", month: view === "week" ? undefined : "short" })}</div>
              </div>
              {items.length > 0 && <span style={{ fontSize: 9, fontWeight: 700, color: ac, background: accent + "15", padding: "2px 6px", borderRadius: 6 }}>{items.length}</span>}
            </div>
            {holidayFor(k) ? <div style={{ fontSize: 9, color: "#e8a33d", fontWeight: 700 }}>{holidayFor(k)}</div> : null}
            {items.length === 0 && <div style={{ fontSize: 11, color: mu, textAlign: "center", padding: "16px 0" }}>{isAr ? "لا عناصر" : "No items"}</div>}
            {items.map((it, i) => <ItemRow key={it.id + "_" + i} item={it} cs={cs} isAr={isAr} onOpen={onOpen} compact={view === "week"} />)}
          </div>
        );
      })}
    </div>
  );
}
