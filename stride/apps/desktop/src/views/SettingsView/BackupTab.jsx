// A full local backup of this device's data, on its own tab and deliberately apart
// from sync: nothing here reads or writes the sync path, and a restore only replaces
// the categories that are inside the file. Copies are per account, the count is the
// user's choice, and the newest copy is never the one that goes.
import React, { useEffect, useState } from "react";
import { readBackupConfig, saveBackupConfig, listVisibleSnapshots, refreshSnapshotsMeta, executeSnapshotRestore, accountMarkers } from "./backupState";

const size = (bytes) => {
  const n = Number(bytes) || 0;
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
};

export default function BackupTab({ lang, bg, accent, isMobile, user, dataCounts = [], onBuildBackupText, onParseBackup, onApplyBackup }) {
  const ar = lang === "ar";
  const ownerId = user?.uid || "local-device";
  const [cfg, setCfg] = useState(() => readBackupConfig(ownerId));
  const [snaps, setSnaps] = useState(() => listVisibleSnapshots(ownerId));
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [confirmId, setConfirmId] = useState("");

  const refresh = async () => { await refreshSnapshotsMeta(ownerId); setSnaps(listVisibleSnapshots(ownerId)); };
  useEffect(() => { let on = true; refreshSnapshotsMeta(ownerId).then(() => { if (on) setSnaps(listVisibleSnapshots(ownerId)); }); return () => { on = false; }; }, [ownerId]);

  const save = (patch) => { const next = { ...cfg, ...patch }; saveBackupConfig(ownerId, next); setCfg(next); };

  const backupNow = async () => {
    const api = typeof window !== "undefined" ? window.deviceBackup : null;
    if (!api || typeof api.writeSnapshot !== "function") { setMsg(ar ? "النسخ المحلي غير متاح هنا" : "Local backups are not available here"); return; }
    setBusy("manual");
    setMsg(ar ? "جارٍ إنشاء النسخة..." : "Writing the backup...");
    try {
      const r = await api.writeSnapshot(ownerId, { kind: "manual", keepLast: cfg.keepLast, markers: accountMarkers(ownerId) });
      await refresh();
      setMsg(r && r.ok ? (ar ? "تم إنشاء نسخة جديدة" : "A new backup was written") : (ar ? "تعذّر إنشاء النسخة" : "Could not write the backup"));
    } catch {
      setMsg(ar ? "تعذّر إنشاء النسخة" : "Could not write the backup");
    } finally { setBusy(""); }
  };

  const restore = async (id) => {
    setConfirmId("");
    setBusy(id);
    setMsg(ar ? "جارٍ الاستعادة... (نسخة أمان أولاً)" : "Restoring... (a safety copy is written first)");
    try {
      const buildText = onBuildBackupText || (async () => {
        const api = typeof window !== "undefined" ? window.deviceBackup : null;
        const built = api && api.buildText ? await api.buildText() : null;
        return built && built.ok ? built.text : null;
      });
      const r = await executeSnapshotRestore(ownerId, id, {
        buildText,
        parseText: (text) => onParseBackup?.({ text: async () => text }),
        apply: (parsed) => onApplyBackup?.(parsed),
        keepLast: cfg.keepLast,
      });
      await refresh();
      if (r.ok) setMsg((ar ? "تمت الاستعادة: " : "Restored: ") + (r.restored || []).join(", ") + (ar ? " — واحتُفظ بنسخة أمان" : " - safety copy kept"));
      else {
        const friendly = { "foreign-account-marker": ar ? "الملف يخص حساباً آخر" : "The file belongs to another account", "safety-failed": ar ? "تعذّر إنشاء نسخة الأمان؛ لم يتغير شيء" : "The safety copy failed; nothing changed", "bad-payload": ar ? "الملف غير صالح" : "The file is not a valid backup", "apply-failed": ar ? "فشل التطبيق" : "Applying it failed", "no-store": ar ? "مخزن النسخ غير متاح" : "The snapshot store is unavailable" };
        setMsg((friendly[r.reason] || (ar ? "لا يمكن الاستعادة الآن" : "Restore not possible")) + (r.reason ? " (" + r.reason + ")" : ""));
      }
    } finally { setBusy(""); }
  };

  const row = { display: "flex", alignItems: "center", gap: 10, fontSize: isMobile ? "var(--mob-font-base)" : 12.5, color: bg.text, padding: "6px 0", flexWrap: "wrap" };
  const input = { background: bg.bg, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "6px 8px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 12.5 };
  const btn = (primary) => ({ border: primary ? "none" : `1px solid ${bg.border}`, background: primary ? accent : "transparent", color: primary ? "#fff" : accent, borderRadius: 9, padding: "7px 12px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" });

  return (
    <div data-testid="backup-tab" dir={ar ? "rtl" : "ltr"} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }}>
        {[
          { label: ar ? "النسخ" : "Copies", value: `${snaps.length} / ${cfg.keepLast}` },
          { label: ar ? "آخر نسخة" : "Last backup", value: snaps.length ? new Date(Math.max(...snaps.map(s => s.createdAt || 0))).toLocaleDateString(ar ? "ar-EG" : "en-US") : (ar ? "لا نسخ" : "None") },
          { label: ar ? "الحجم الكلي" : "Total size", value: size(snaps.reduce((n, s) => n + (Number(s.bytes) || 0), 0)) },
          { label: ar ? "الجدولة" : "Schedule", value: cfg.frequency === "off" ? (ar ? "متوقفة" : "Off") : `${cfg.frequency === "daily" ? (ar ? "يومي" : "Daily") : (ar ? "أسبوعي" : "Weekly")} · ${cfg.timeOfDay}` },
          { label: ar ? "الحساب" : "Account", value: user?.email || user?.displayName || (ar ? "محلي" : "Local") },
        ].map(item => (
          <div key={item.label} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px 11px", minWidth: 0 }}>
            <div style={{ fontSize: 10, color: bg.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>{item.label}</div>
            <div style={{ fontSize: 15, fontWeight: 800, color: bg.text, fontVariantNumeric: "tabular-nums", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.value}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <button type="button" data-testid="backup-now" disabled={!!busy} onClick={backupNow} style={btn(true)}>
          {busy === "manual" ? (ar ? "جارٍ النسخ..." : "Backing up...") : (ar ? "انسخ الآن" : "Back up now")}
        </button>
        <label style={row}>
          {ar ? "نسخة كل" : "Back up every"}{" "}
          <select data-testid="backup-interval" style={input} value={cfg.frequency} onChange={(e) => save({ frequency: e.target.value })}>
            <option value="off">{ar ? "متوقف" : "Off"}</option>
            <option value="daily">{ar ? "يوم" : "Day"}</option>
            <option value="weekly">{ar ? "أسبوع" : "Week"}</option>
          </select>
        </label>
        <label style={row}>
          {ar ? "احتفظ بعدد" : "Keep"}{" "}
          <input data-testid="backup-copies" type="number" min="1" max="30" style={{ ...input, width: 64 }} value={cfg.keepLast}
            onChange={(e) => save({ keepLast: Math.min(30, Math.max(1, Math.round(Number(e.target.value) || 1))) })} />
          {ar ? "نسخة" : "copies"}
        </label>
        <label style={row}>
          {ar ? "الوقت" : "At"}{" "}
          <input data-testid="backup-time" type="time" style={input} value={cfg.timeOfDay} onChange={(e) => save({ timeOfDay: e.target.value || "03:00" })} />
        </label>
      </div>

      <div style={{ borderTop: `1px solid ${bg.border}`, paddingTop: 8 }}>
        <div style={{ fontSize: 11, color: bg.muted, marginBottom: 4 }}>
          {ar ? `النسخ المحفوظة لهذا الحساب (${snaps.length})` : `Backups kept for this account (${snaps.length})`}
        </div>
        {snaps.length === 0 ? (
          <div style={{ fontSize: 12, color: bg.muted }}>{ar ? "لا نسخ بعد" : "No backups yet"}</div>
        ) : snaps.map((s) => (
          <div key={s.id} style={{ ...row, justifyContent: "space-between", borderBottom: `1px solid ${bg.border}44` }} data-testid={`backup-row-${s.id}`}>
            <span style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap" }}>
              <bdi dir="ltr">{new Date(s.createdAt).toLocaleString(ar ? "ar-EG" : "en-US")}</bdi>
              <bdi dir="ltr" style={{ color: bg.muted }}>{size(s.bytes)}</bdi>
              <span style={{ fontSize: 10.5, color: bg.muted, textTransform: "uppercase", letterSpacing: 0.4 }}>{s.kind}</span>
            </span>
            {confirmId === s.id ? (
              <span style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span style={{ fontSize: 11.5, color: bg.text }}>{ar ? "تستعيد دي؟" : "Restore this one?"}</span>
                <button type="button" data-testid={`backup-confirm-${s.id}`} onClick={() => restore(s.id)} style={btn(true)}>{ar ? "استعادة" : "Restore"}</button>
                <button type="button" onClick={() => setConfirmId("")} style={btn(false)}>{ar ? "إلغاء" : "Cancel"}</button>
              </span>
            ) : (
              <button type="button" data-testid={`backup-restore-${s.id}`} disabled={!!busy} onClick={() => setConfirmId(s.id)} style={btn(false)}>
                {ar ? "استعادة" : "Restore"}
              </button>
            )}
          </div>
        ))}
      </div>
      {dataCounts.length > 0 && (
        <div style={{ borderTop: `1px solid ${bg.border}`, paddingTop: 10 }}>
          <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{ar ? "بيانات هذا الجهاز" : "Data on this device"}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 8 }}>
            {dataCounts.map(item => (
              <div key={item.label} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px 11px" }}>
                <div style={{ fontSize: 10, color: bg.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>{item.label}</div>
                <div style={{ fontSize: 19, fontWeight: 900, color: accent, fontVariantNumeric: "tabular-nums", lineHeight: 1.25 }}>{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      )}
      {msg && <div data-testid="backup-msg" style={{ fontSize: 11.5, color: bg.muted }}>{msg}</div>}
    </div>
  );
}
