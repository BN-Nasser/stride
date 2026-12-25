// Stage 7 Batch A (T03): task defaults card (app-wide + per-list overrides).
// Device-local via taskDefaultsStore; resolveTaskDefaults shows the effective
// defaults for the picked list. Stored on this device only.
import React, { useState } from "react";
import { resolveTaskDefaults } from "@stride/shared";
import { useTaskDefaultsStore, setAppDefaults, setListDefaults, clearListDefaults } from "../../utils/stores/taskDefaultsStore";

const DATE_OPTS = ["none", "today", "tomorrow"];
const PRIORITY_OPTS = ["none", "low", "medium", "high"];
const REMINDER_OPTS = [null, 0, 5, 15, 30, 60];

export default function TaskDefaultsCard({ lang, bg, accent, isMobile, folders }) {
  const [store, setStore] = useTaskDefaultsStore();
  const [pickList, setPickList] = useState("");
  const ar = lang === "ar";

  const card = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 12 };
  const select = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 10px", color: bg.text, fontSize: 13, outline: "none" };
  const row = { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" };
  const label = { fontSize: 12, color: bg.muted, fontWeight: 700, minWidth: 90 };

  const dateLabel = (v) => ar ? { none: "بدون", today: "اليوم", tomorrow: "غدًا" }[v] : v[0].toUpperCase() + v.slice(1);
  const prioLabel = (v) => ar ? { none: "بدون", low: "منخفضة", medium: "متوسطة", high: "عالية" }[v] : v[0].toUpperCase() + v.slice(1);
  const remLabel = (v) => v === null ? (ar ? "بدون" : "None") : v === 0 ? (ar ? "في الموعد" : "At time") : ar ? `قبل ${v} د` : `${v} min before`;
  const listName = (id) => (folders || []).find((f) => f.id === id)?.name || id;

  const app = store.app;
  const setApp = (patch) => setStore((p) => setAppDefaults(p, { ...p.app, ...patch }));
  const effective = pickList ? resolveTaskDefaults(store.app, store.perList, pickList) : null;
  const overriddenTracks = Object.keys(store.perList || {});

  return (
    <div style={card} dir={ar ? "rtl" : "ltr"} data-testid="task-defaults-card">
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "افتراضيات المهام" : "Task defaults"}</div>
        <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{ar ? "تُطبق على المهام الجديدة؛ القيمة الصريحة تكسب دائمًا. تُحفظ على هذا الجهاز فقط." : "Applied to new tasks; explicit values always win. Stored on this device only."}</div>
      </div>

      <div style={{ fontSize: 12, fontWeight: 800, color: accent }}>{ar ? "على مستوى التطبيق" : "App-wide"}</div>
      <div style={row}><span style={label}>{ar ? "التاريخ" : "Date"}</span>
        <select value={app.date} onChange={(e) => setApp({ date: e.target.value })} style={select}>{DATE_OPTS.map((v) => <option key={v} value={v}>{dateLabel(v)}</option>)}</select></div>
      <div style={row}><span style={label}>{ar ? "الأولوية" : "Priority"}</span>
        <select value={app.priority} onChange={(e) => setApp({ priority: e.target.value })} style={select}>{PRIORITY_OPTS.map((v) => <option key={v} value={v}>{prioLabel(v)}</option>)}</select></div>
      <div style={row}><span style={label}>{ar ? "التذكير" : "Reminder"}</span>
        <select value={app.reminderMinutes === null ? "null" : String(app.reminderMinutes)} onChange={(e) => setApp({ reminderMinutes: e.target.value === "null" ? null : Number(e.target.value) })} style={select}>
          {REMINDER_OPTS.map((v) => <option key={String(v)} value={v === null ? "null" : String(v)}>{remLabel(v)}</option>)}</select></div>
      <div style={row}><span style={label}>{ar ? "القائمة" : "List"}</span>
        <select value={app.listId || ""} onChange={(e) => setApp({ listId: e.target.value || null })} style={select}>
          <option value="">{ar ? "بدون" : "None"}</option>
          {(folders || []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select></div>

      <div style={{ fontSize: 12, fontWeight: 800, color: accent }}>{ar ? "لكل مسار" : "Per-track"}</div>
      <div style={row}>
        <select value={pickList} onChange={(e) => setPickList(e.target.value)} style={{ ...select, flex: 1, minWidth: 140 }}>
          <option value="">{ar ? "اختر مسارًا…" : "Pick a track…"}</option>
          {(folders || []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
        {pickList && !(store.perList || {})[pickList] && (
          <button style={{ border: "none", background: accent, color: "#fff", borderRadius: 8, padding: "7px 12px", fontSize: 12, cursor: "pointer", fontWeight: 700 }}
            onClick={() => setStore((p) => setListDefaults(p, pickList, p.app))}>
            {ar ? "تخصيص هذا المسار" : "Override for this track"}</button>
        )}
      </div>
      {pickList && effective && (
        <div style={{ fontSize: 11, color: bg.muted }}>
          {ar ? "الساري لهذا المسار: " : "Effective for this track: "}
          {dateLabel(effective.date)} · {prioLabel(effective.priority)} · {remLabel(effective.reminderMinutes)}{effective.listId ? ` · ${listName(effective.listId)}` : ""}
        </div>
      )}
      {overriddenTracks.map((id) => (
        <div key={id} style={{ ...row, justifyContent: "space-between", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "7px 10px" }}>
          <span style={{ fontSize: 12, color: bg.text, fontWeight: 600 }}>{listName(id)}</span>
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 11, color: bg.muted }}>{prioLabel(store.perList[id].priority)} · {dateLabel(store.perList[id].date)}</span>
            <button style={{ border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 11, fontWeight: 700, padding: 2 }}
              onClick={() => setStore((p) => clearListDefaults(p, id))}>{ar ? "إزالة" : "Clear"}</button>
          </span>
        </div>
      ))}
    </div>
  );
}
