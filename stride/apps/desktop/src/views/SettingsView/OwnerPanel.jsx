import { useEffect, useState } from "react";
import { loadOwnerStats, loadAdminConfig, saveAnnouncement, setFeatureFlag, setUserBlocked, loadAuditLog } from "../../utils/ownerClient";

/**
 * Owner panel. Rendered only when the server custom claim says owner.
 * Aggregate numbers only - private tasks/files of users are never shown here.
 */
export default function OwnerPanel({ db, user, isOwner, ar = false }) {
  const [stats, setStats] = useState(null);
  const [config, setConfig] = useState({ announcement: "", featureFlags: {} });
  const [audit, setAudit] = useState([]);
  const [blockUid, setBlockUid] = useState("");
  const [message, setMessage] = useState("");
  const L = (en, arText) => (ar ? arText : en);

  useEffect(() => {
    if (!isOwner || !db || !user) return;
    let alive = true;
    (async () => {
      try {
        const [s, c, a] = await Promise.all([loadOwnerStats(db), loadAdminConfig(db), loadAuditLog(db)]);
        if (!alive) return;
        setStats(s); setConfig(c); setAudit(a);
      } catch (err) {
        if (alive) setMessage(String(err?.message || err));
      }
    })();
    return () => { alive = false; };
  }, [isOwner, db, user]);

  if (!isOwner) return null;

  const row = { display: "flex", justifyContent: "space-between", padding: "6px 0", fontSize: 13 };
  const input = { flex: 1, padding: "8px 10px", borderRadius: 8, border: "1px solid rgba(128,128,128,.4)", background: "transparent", color: "inherit" };
  const btn = { padding: "8px 14px", borderRadius: 8, border: "none", cursor: "pointer" };

  return (
    <section data-testid="owner-panel" style={{ display: "grid", gap: 14 }}>
      <h3 style={{ margin: 0 }}>{L("Owner", "المالك")}</h3>
      {stats && (
        <div>
          <div style={row}><span>{L("Users", "المستخدمون")}</span><strong>{stats.users}</strong></div>
          <div style={row}><span>{L("Active today", "نشط اليوم")}</span><strong>{stats.activeToday}</strong></div>
          <div style={row}><span>Firebase / Drive / {L("Local", "محلي")}</span><strong>{stats.onFirebase} / {stats.onDrive} / {stats.localOnly}</strong></div>
          <div style={row}><span>{L("Quota today (reads / writes)", "كوتا اليوم (قراءة / كتابة)")}</span><strong>{stats.readsToday} / {stats.quotaReadsLimit} · {stats.writesToday} / {stats.quotaWritesLimit}</strong></div>
          <div style={row}><span>{L("Quota state", "حالة الكوتا")}</span><strong>{stats.quotaState}</strong></div>
        </div>
      )}
      <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
        {L("Announcement to all users", "إعلان لكل المستخدمين")}
        <span style={{ display: "flex", gap: 8 }}>
          <input style={input} value={config.announcement} onChange={(e) => setConfig({ ...config, announcement: e.target.value })} />
          <button style={btn} onClick={async () => { await saveAnnouncement(db, user, config.announcement); setMessage(L("Saved", "اتحفظ")); }}>{L("Save", "حفظ")}</button>
        </span>
      </label>
      <div style={{ display: "grid", gap: 6, fontSize: 13 }}>
        {Object.entries(config.featureFlags).map(([flag, on]) => (
          <label key={flag} style={row}>
            <span>{flag}</span>
            <input type="checkbox" checked={on} onChange={async (e) => setConfig(await setFeatureFlag(db, user, flag, e.target.checked))} />
          </label>
        ))}
      </div>
      <label style={{ display: "grid", gap: 6, fontSize: 13 }}>
        {L("Block abusive account (uid)", "حظر حساب مسيء (uid)")}
        <span style={{ display: "flex", gap: 8 }}>
          <input style={input} value={blockUid} onChange={(e) => setBlockUid(e.target.value)} />
          <button style={btn} onClick={async () => { if (blockUid.trim()) { await setUserBlocked(db, user, blockUid.trim(), true); setMessage(L("Blocked", "اتحظر")); } }}>{L("Block", "حظر")}</button>
          <button style={btn} onClick={async () => { if (blockUid.trim()) { await setUserBlocked(db, user, blockUid.trim(), false); setMessage(L("Unblocked", "اترفع الحظر")); } }}>{L("Unblock", "رفع الحظر")}</button>
        </span>
      </label>
      {message && <div style={{ fontSize: 13 }}>{message}</div>}
      <div style={{ display: "grid", gap: 4, fontSize: 12, opacity: 0.85 }}>
        <strong>{L("Audit log", "سجل التدقيق")}</strong>
        {audit.slice(0, 10).map((entry, i) => (
          <div key={i} style={row}><span>{entry.action} {entry.targetUid || ""}</span><span>{entry.at}</span></div>
        ))}
      </div>
    </section>
  );
}
