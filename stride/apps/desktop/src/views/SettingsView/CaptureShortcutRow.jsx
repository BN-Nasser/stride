import React, { useCallback, useEffect, useState } from "react";
import { validateAccelerator } from "@stride/shared";

/** Settings row for the desktop Quick Capture shortcut. Desktop (Electron) only; renders nothing in a plain browser. */
export default function CaptureShortcutRow({ lang, bg, accent }) {
  const api = typeof window !== "undefined" ? window.strideCapture : null;
  const ar = lang === "ar";
  const [st, setSt] = useState(null); const [val, setVal] = useState(""); const [msg, setMsg] = useState("");
  const refresh = useCallback(() => { api?.getStatus?.().then((s) => { setSt(s); setVal((v) => v || s?.config?.accelerator || s?.accelerator || ""); }).catch(() => {}); }, [api]);
  useEffect(() => { refresh(); }, [refresh]);
  if (!api) return null;
  const save = async (acc) => {
    setMsg("");
    if (acc !== null) { const v = validateAccelerator(acc); if (!v.ok) { setMsg(ar ? "اختصار غير صالح" : `Not a valid shortcut (${v.error})`); return; } acc = v.normalized; }
    const r = await api.setShortcut(acc); if (acc === null) setVal("");
    if (!r) setMsg(ar ? "تعذر الحفظ" : "Could not save"); else if (r.error) setMsg(r.error); else if (!r.registered) setMsg(r.wayland ? (ar ? "Wayland لا يسمح بهذا الاختصار هنا" : "Wayland did not allow a global shortcut. Use the tray menu instead.") : (ar ? "الاختصار مستخدم" : "That shortcut is taken")); else setMsg(ar ? `تم: ${r.accelerator}` : `Registered ${r.accelerator}`);
    refresh();
  };
  const enabled = st?.config?.enabled !== false;
  const toggle = async (on) => {
    setMsg("");
    const r = await api.setEnabled?.(on);
    if (!r) setMsg(ar ? "تعذر الحفظ" : "Could not save");
    else if (r.error) setMsg(r.error);
    refresh();
  };
  const box = { marginTop: 14, padding: 10, border: `1px solid ${bg.border}`, borderRadius: 8, fontSize: 12 };
  return (
    <div data-testid="capture-shortcut-row" style={box}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{ar ? "الالتقاط السريع" : "Quick Capture"}</div>
      <label style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, cursor: "pointer" }}>
        <input type="checkbox" checked={enabled} onChange={(e) => toggle(e.target.checked)} />
        {ar ? "تفعيل الاختصار العام" : "Enable global shortcut"}
      </label>
      <div style={{ color: bg.muted, marginBottom: 6 }}>
        {st?.registered ? (ar ? `الاختصار الحالي: ${st.accelerator}` : `Shortcut: ${st.accelerator}`) : (ar ? "لا يوجد اختصار عام مسجل" : `No global shortcut registered${st?.reason ? ` (${st.reason})` : ""}`)}
      </div>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Control+Alt+N" style={{ padding: 5, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: "inherit", minWidth: 160 }} />
        <button onClick={() => save(val)} style={{ padding: "5px 10px", borderRadius: 6, border: `1px solid ${accent}`, background: accent + "22", color: "inherit", cursor: "pointer" }}>{ar ? "حفظ" : "Save"}</button>
        <button onClick={() => save(null)} style={{ padding: "5px 10px", borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: "inherit", cursor: "pointer" }}>{ar ? "الافتراضي" : "Default"}</button>
        <button onClick={() => api.open()} style={{ padding: "5px 10px", borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: "inherit", cursor: "pointer" }}>{ar ? "فتح الآن" : "Open now"}</button>
      </div>
      {msg ? <div style={{ marginTop: 6, color: bg.muted }}>{msg}</div> : null}
    </div>
  );
}
