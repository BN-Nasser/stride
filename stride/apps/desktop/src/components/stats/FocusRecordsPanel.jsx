import React, { useState, useMemo, useRef } from "react";
import { fmtDateTime } from "../../utils/timeDisplay";
import { focusFilter, focusManualRecord, focusApplyAdd, focusApplyDelete, FOCUS_MANUAL_MAX_MIN, FOCUS_LABEL_MAX } from "../../utils/focusRecords";

/**
 * Focus records manager: add a session by hand, filter, select and delete in bulk.
 * Records live in the desktop focusRecords list. Totals (total focus time, daily log) move with every add or delete;
 * pomodoro counts and today's focus time are never changed here.
 */
const fmtDur = (sec, isAr) => {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  if (h > 0) return isAr ? `${h} س ${m} د` : `${h}h ${m}m`;
  return isAr ? `${m} د` : `${m}m`;
};
const pad = (n) => String(n).padStart(2, "0");
const todayLocal = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const lumOf = (hex) => { const h = String(hex || "#000").replace("#", ""); return h.length >= 6 ? [0, 2, 4].reduce((a, k, i) => a + parseInt(h.slice(k, k + 2), 16) * [0.299, 0.587, 0.114][i], 0) : 0; };

export function FocusRecordsPanel({ records = [], setRecords, totalFocusSecs = 0, setTotalFocusSecs, dailyFocusLog = {}, setDailyFocusLog, cs, accent, isAr, settings }) {
  const [filter, setFilter] = useState({ text: "", from: "", to: "", minMinutes: "" });
  const [selected, setSelected] = useState(() => new Set());
  const [confirming, setConfirming] = useState(false);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ label: "", date: todayLocal(), time: "09:00", minutes: "25" });
  const [error, setError] = useState("");
  const lastClicked = useRef(null);
  const lightTheme = lumOf(cs.surface || cs.bg) > 150;
  const danger = lightTheme ? "#b91c1c" : "#f87171";
  const soft = lightTheme ? "#475569" : "#93A3C4"; // secondary text that stays >= 4.5:1 on the selected row tint

  const shown = useMemo(() => focusFilter(records, { ...filter, minMinutes: Number(filter.minMinutes) || 0 }), [records, filter]);
  const shownIds = shown.map((r) => r.id);
  const selectedShown = shownIds.filter((id) => selected.has(id));
  const allShownSelected = shownIds.length > 0 && selectedShown.length === shownIds.length;
  const selectedRecs = (records || []).filter((r) => selected.has(r.id));
  const selSecs = selectedRecs.reduce((a, r) => a + Math.max(0, Math.floor(Number(r.durationSec) || 0)), 0);

  const T = isAr ? {
    title: "سجلات التركيز", add: "إضافة", search: "بحث", from: "من", to: "إلى", min: "الحد الأدنى (د)", all: "تحديد الكل",
    selected: (n) => `${n} محدد`, del: "حذف", cancel: "إلغاء", save: "حفظ", date: "التاريخ", time: "الوقت", minutes: "الدقائق", label: "الاسم",
    none: "لا توجد سجلات", def: "جلسة تركيز", addNote: "يُحتسب في إجمالي التركيز، لا في عدد البومودورو.",
    errs: { label: "الاسم طويل جدا", date: "تاريخ أو وقت غير صالح", duration: `المدة من 1 إلى ${FOCUS_MANUAL_MAX_MIN} دقيقة`, future: "لا يمكن أن تنتهي الجلسة في المستقبل", old: "السجل أقدم من آخر 200 سجل" },
    confirm: (n, x) => `حذف ${n} من سجلات التركيز؟ سينخفض إجمالي وقت التركيز والسجل اليومي بمقدار \u2067${x}\u2069. لا يتغير عدد البومودورو ولا تركيز اليوم. الإجماليات محفوظة على هذا الجهاز فقط وقد تختلف على الأجهزة الأخرى. جهاز يحمل قائمة قديمة قد يعيد السجلات المحذوفة.`,
  } : {
    title: "Focus records", add: "Add", search: "Search", from: "From", to: "To", min: "Min minutes", all: "Select all",
    selected: (n) => `${n} selected`, del: "Delete", cancel: "Cancel", save: "Save", date: "Date", time: "Time", minutes: "Minutes", label: "Label",
    none: "No records", def: "Focus session", addNote: "Counts toward total focus time, not the pomodoro count.",
    errs: { label: "Label is too long", date: "Invalid date or time", duration: `Duration must be 1 to ${FOCUS_MANUAL_MAX_MIN} minutes`, future: "A session cannot end in the future", old: "Older than the 200 newest records" },
    confirm: (n, x) => `Delete ${n} focus record${n === 1 ? "" : "s"}? Total focus time and the daily log go down by ${x}. Pomodoro counts and today's focus time are not changed. Totals are saved on this device only and may differ on other devices. A device holding an old list can bring deleted records back.`,
  };

  const state = () => ({ records, totalFocusSecs, dailyLog: dailyFocusLog });
  const commit = (s) => { setRecords(s.records); setTotalFocusSecs(s.totalFocusSecs); setDailyFocusLog(s.dailyLog); };

  const toggle = (id, e) => {
    const anchor = lastClicked.current;
    lastClicked.current = id;
    const range = !!(e && e.shiftKey && anchor && anchor !== id);
    setSelected((prev) => {
      const n = new Set(prev);
      if (range) {
        const a = shownIds.indexOf(anchor), b = shownIds.indexOf(id);
        if (a >= 0 && b >= 0) { const [lo, hi] = a < b ? [a, b] : [b, a]; shownIds.slice(lo, hi + 1).forEach((x) => n.add(x)); return n; }
      }
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };
  const selectAll = () => setSelected((prev) => { const n = new Set(prev); if (allShownSelected) shownIds.forEach((x) => n.delete(x)); else shownIds.forEach((x) => n.add(x)); return n; });
  const doDelete = () => {
    const r = focusApplyDelete(state(), selected);
    if (r.removed) commit(r.state);
    setSelected(new Set()); setConfirming(false);
  };
  const doAdd = () => {
    const r = focusManualRecord({ label: form.label || T.def, date: form.date, time: form.time, minutes: Number(form.minutes) }, Date.now(), () => `pomo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    if (!r.ok) { setError(T.errs[r.error]); return; }
    const a = focusApplyAdd(state(), r.rec);
    if (!a.kept) { setError(T.errs.old); return; }
    commit(a.state); setError(""); setAdding(false);
    setForm({ label: "", date: todayLocal(), time: "09:00", minutes: "25" });
  };
  const onKeyDown = (e) => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== "checkbox") return;
    if (e.key === "Escape") { e.preventDefault(); if (confirming) setConfirming(false); else setSelected(new Set()); }
    else if (e.key === "Delete" && selected.size) { e.preventDefault(); setConfirming(true); }
    else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") { e.preventDefault(); setSelected(new Set(shownIds)); }
  };

  const field = { background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "6px 8px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 };
  const btn = (on, col) => ({ border: `1px solid ${on ? col : cs.border}`, background: on ? col + "22" : "transparent", color: on ? col : cs.text, borderRadius: 8, padding: "6px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer" });
  const lbl = { fontSize: 12, color: soft, display: "flex", flexDirection: "column", gap: 3 };

  return (
    <div className="frp" dir={isAr ? "rtl" : "ltr"} onKeyDown={onKeyDown} style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${cs.border}`, borderRadius: 20, padding: 20, display: "flex", flexDirection: "column", gap: 12, color: cs.text }}>
      <style>{`.frp input::placeholder{color:${soft};opacity:1}`}</style>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 800 }}>{T.title} <span style={{ color: soft, fontWeight: 600 }}>{shown.length === records.length ? records.length : `${shown.length}/${records.length}`}</span></div>
        <button onClick={() => { setAdding((v) => !v); setError(""); }} style={btn(adding, accent)}>{adding ? T.cancel : `+ ${T.add}`}</button>
      </div>

      {adding && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-end" }}>
            <label style={lbl}>{T.date}<input type="date" value={form.date} max={todayLocal()} onChange={(e) => setForm({ ...form, date: e.target.value })} style={field} /></label>
            <label style={lbl}>{T.time}<input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} style={field} /></label>
            <label style={lbl}>{T.minutes}<input type="number" min={1} max={FOCUS_MANUAL_MAX_MIN} value={form.minutes} onChange={(e) => setForm({ ...form, minutes: e.target.value })} style={{ ...field, width: 72 }} /></label>
            <label style={{ ...lbl, flex: 1, minWidth: 120 }}>{T.label}<input value={form.label} maxLength={FOCUS_LABEL_MAX} placeholder={T.def} dir="auto" onChange={(e) => setForm({ ...form, label: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") doAdd(); if (e.key === "Escape") setAdding(false); }} style={field} /></label>
            <button onClick={doAdd} style={btn(true, accent)}>{T.save}</button>
          </div>
          <div dir={isAr ? "rtl" : "ltr"} style={{ fontSize: 12, color: soft, textAlign: "start" }}>{T.addNote}</div>
          {error && <div role="alert" style={{ fontSize: 12, color: danger }}>{error}</div>}
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <input value={filter.text} placeholder={T.search} dir="auto" aria-label={T.search} onChange={(e) => setFilter({ ...filter, text: e.target.value })} style={{ ...field, flex: 1, minWidth: 120 }} />
        <input type="date" value={filter.from} aria-label={T.from} title={T.from} onChange={(e) => setFilter({ ...filter, from: e.target.value })} style={field} />
        <input type="date" value={filter.to} aria-label={T.to} title={T.to} onChange={(e) => setFilter({ ...filter, to: e.target.value })} style={field} />
        <input type="number" min={0} value={filter.minMinutes} placeholder={T.min} aria-label={T.min} title={T.min} onChange={(e) => setFilter({ ...filter, minMinutes: e.target.value })} style={{ ...field, width: 110 }} />
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 32 }}>
        <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, cursor: "pointer" }}>
          <input type="checkbox" checked={allShownSelected} onChange={selectAll} style={{ accentColor: accent }} /> {T.all}
        </label>
        {selected.size > 0 && <span style={{ fontSize: 13, color: soft }}>{T.selected(selected.size)}</span>}
        <span style={{ flex: 1 }} />
        {selected.size > 0 && !confirming && <button onClick={() => setConfirming(true)} style={btn(true, danger)}>{T.del} ({selected.size})</button>}
      </div>

      {confirming && (
        <div role="alertdialog" style={{ border: `1px solid ${danger}`, borderRadius: 12, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          <div dir={isAr ? "rtl" : "ltr"} style={{ fontSize: 13, lineHeight: 1.6, textAlign: "start" }}>{T.confirm(selected.size, fmtDur(selSecs, isAr))}</div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={doDelete} style={btn(true, danger)}>{T.del} ({selected.size})</button>
            <button onClick={() => setConfirming(false)} style={btn(false, accent)}>{T.cancel}</button>
          </div>
        </div>
      )}

      <div style={{ maxHeight: 340, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
        {shown.length === 0 && <div style={{ padding: 16, textAlign: "center", color: soft, fontSize: 13 }}>{T.none}</div>}
        {shown.map((r) => {
          const on = selected.has(r.id);
          return (
            <label key={r.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 10px", borderRadius: 10, cursor: "pointer", background: on ? accent + "22" : "transparent", border: `1px solid ${on ? accent + "66" : "transparent"}` }}>
              <input type="checkbox" checked={on} onChange={() => {}} onClick={(e) => toggle(r.id, e)} style={{ accentColor: accent }} />
              <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 14, fontWeight: 600 }} dir="auto">{r.label || T.def}</span>
              <span style={{ fontSize: 12, color: soft, whiteSpace: "nowrap" }}>{fmtDateTime(new Date(Number(r.startedAt) || 0), settings)}</span>
              <bdi dir={isAr ? "rtl" : "ltr"} style={{ fontSize: 13, fontWeight: 700, minWidth: 48, textAlign: "end" }}>{fmtDur(r.durationSec, isAr)}</bdi>
            </label>
          );
        })}
      </div>
    </div>
  );
}
