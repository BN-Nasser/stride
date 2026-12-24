import React, { useCallback, useEffect, useMemo, useState } from "react";
import { createOwnerClient, firestoreOwnerStore } from "../../utils/ownerClient";

/**
 * Owner panel, mounted in Settings only when the server custom claim says
 * owner. Aggregate numbers only: this panel reads/writes the admin*
 * collections through ownerClient, which refuses any other collection, so
 * private tasks/files of users are never shown or touched here.
 */
export default function OwnerPanel({ db, user, isOwner, ar = false, bg, accent, client: injectedClient }) {
  const client = useMemo(
    () => injectedClient || (db ? createOwnerClient(firestoreOwnerStore(db)) : null),
    [injectedClient, db],
  );
  const [stats, setStats] = useState(null);
  const [config, setConfig] = useState({ announcement: "", featureFlags: {} });
  const [audit, setAudit] = useState([]);
  const [blockedUsers, setBlockedUsers] = useState([]);
  const [blockUid, setBlockUid] = useState("");
  const [newFlag, setNewFlag] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const L = (en, arText) => (ar ? arText : en);

  const surface = bg?.surface || "transparent";
  const card = bg?.card || "transparent";
  const border = bg?.border || "rgba(128,128,128,.4)";
  const text = bg?.text || "inherit";
  const muted = bg?.muted || "inherit";
  const accentColor = accent || "#3b82f6";

  const refresh = useCallback(async () => {
    if (!client) return;
    const [s, c, a, b] = await Promise.all([
      client.loadOwnerStats(),
      client.loadAdminConfig(),
      client.loadAuditLog(),
      client.loadBlockedUsers(),
    ]);
    setStats(s);
    setConfig(c);
    setAudit(a);
    setBlockedUsers(b);
  }, [client]);

  useEffect(() => {
    if (!isOwner || !client || !user) return;
    let alive = true;
    refresh().catch((err) => {
      if (alive) setMessage(String(err?.message || err));
    });
    return () => { alive = false; };
  }, [isOwner, client, user, refresh]);

  if (!isOwner) return null;

  const run = async (action, doneText) => {
    if (busy || !client || !user) return;
    setBusy(true);
    setMessage("");
    try {
      await action();
      await refresh();
      if (doneText) setMessage(doneText);
    } catch (err) {
      setMessage(String(err?.message || err));
    } finally {
      setBusy(false);
    }
  };

  const row = {
    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
    minHeight: 38, padding: "7px 14px", fontSize: 13, color: text,
    background: surface, borderBottom: `1px solid ${border}`,
  };
  const tile = { background: surface, padding: "10px 14px", borderInlineEnd: `1px solid ${border}` };
  const tileLabel = { fontSize: 10, color: muted, textTransform: "uppercase", letterSpacing: 0.6 };
  const tileValue = { fontSize: 22, fontWeight: 900, color: accentColor, fontVariantNumeric: "tabular-nums", lineHeight: 1.25 };
  const head = {
    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
    padding: "12px 14px 8px", fontSize: 13, fontWeight: 800, color: text, background: card,
  };
  const input = {
    flex: 1, minWidth: 0, padding: "8px 10px", borderRadius: 8,
    border: `1px solid ${border}`, background: surface, color: text, fontSize: 13,
  };
  const btn = {
    padding: "8px 14px", borderRadius: 8, border: "none", cursor: busy ? "default" : "pointer",
    background: accentColor, color: "#fff", fontWeight: 700, fontSize: 12, opacity: busy ? 0.6 : 1,
  };
  const ghostBtn = { ...btn, background: "transparent", color: text, border: `1px solid ${border}` };
  const formRow = { display: "flex", gap: 8, padding: "8px 14px 12px", background: card, flexWrap: "wrap" };

  const quotaBar = (used, limit) => (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <span style={{ width: 120, height: 6, background: border, display: "inline-block" }}>
        <span style={{
          display: "block", height: "100%",
          width: `${Math.min(100, limit ? (used / limit) * 100 : 0)}%`,
          background: stats?.quotaState === "exhausted" ? "#dc2626" : stats?.quotaState === "near" ? "#d97706" : accentColor,
        }} />
      </span>
      <strong style={{ fontVariantNumeric: "tabular-nums" }}>{used} / {limit}</strong>
    </span>
  );

  const tiles = stats ? [
    { label: L("Users", "المستخدمون"), value: stats.users, testid: "owner-users" },
    { label: L("Active today", "نشط اليوم"), value: stats.activeToday, testid: "owner-active-today" },
    { label: "Firebase", value: stats.onFirebase, testid: "owner-on-firebase" },
    { label: "Drive", value: stats.onDrive, testid: "owner-on-drive" },
    { label: L("Local", "محلي"), value: stats.localOnly, testid: "owner-local-only" },
  ] : [];

  return (
    <section data-testid="owner-panel" style={{ display: "grid", gap: 1, background: border }}>
      <div style={{ ...head, paddingTop: 4 }}>
        <span>{L("Owner", "المالك")}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color: muted, border: `1px solid ${border}`, borderRadius: 999, padding: "3px 10px" }}>
          {L("Aggregate only", "أرقام مجمعة فقط")}
        </span>
      </div>

      {stats && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 1, background: border }}>
          {tiles.map((t) => (
            <div key={t.testid} data-testid={t.testid} style={tile}>
              <div style={tileLabel}>{t.label}</div>
              <div style={tileValue}>{t.value}</div>
            </div>
          ))}
        </div>
      )}

      {stats && (
        <div data-testid="owner-quota">
          <div style={row}>
            <span>{L("Reads reported today", "قراءات اليوم المُبلَّغ عنها")}</span>
            {quotaBar(stats.readsToday, stats.quotaReadsLimit)}
          </div>
          <div style={row}>
            <span>{L("Writes reported today", "كتابات اليوم المُبلَّغ عنها")}</span>
            {quotaBar(stats.writesToday, stats.quotaWritesLimit)}
          </div>
          <div style={row}>
            <span>{L("Quota state", "حالة الكوتا")}</span>
            <strong data-testid="owner-quota-state">{stats.quotaState}</strong>
          </div>
        </div>
      )}

      <div style={head}><span>{L("Announcement to all users", "إعلان لكل المستخدمين")}</span></div>
      <div style={formRow}>
        <input
          data-testid="owner-announcement-input"
          style={input}
          value={config.announcement}
          maxLength={500}
          onChange={(e) => setConfig({ ...config, announcement: e.target.value })}
          placeholder={L("Announcement", "الإعلان")}
        />
        <button
          type="button"
          data-testid="owner-announcement-save"
          style={btn}
          disabled={busy}
          onClick={() => run(() => client.saveAnnouncement(user, config.announcement), L("Saved", "اتحفظ"))}
        >
          {L("Save", "حفظ")}
        </button>
        <button
          type="button"
          data-testid="owner-announcement-clear"
          style={ghostBtn}
          disabled={busy}
          onClick={() => run(() => client.saveAnnouncement(user, ""), L("Cleared", "اتمسح"))}
        >
          {L("Clear", "مسح")}
        </button>
      </div>

      <div style={head}>
        <span>{L("Feature flags", "أعلام المزايا")}</span>
        <span style={{ color: muted, fontVariantNumeric: "tabular-nums" }}>{Object.keys(config.featureFlags).length}</span>
      </div>
      <div data-testid="owner-feature-flags">
        {Object.entries(config.featureFlags).sort(([a], [b]) => a.localeCompare(b)).map(([flag, on]) => (
          <label key={flag} style={{ ...row, cursor: "pointer" }}>
            <span>{flag}</span>
            <input
              type="checkbox"
              data-testid={`owner-flag-${flag}`}
              checked={on}
              disabled={busy}
              onChange={(e) => run(() => client.setFeatureFlag(user, flag, e.target.checked))}
            />
          </label>
        ))}
      </div>
      <div style={formRow}>
        <input
          data-testid="owner-flag-input"
          style={input}
          value={newFlag}
          onChange={(e) => setNewFlag(e.target.value)}
          placeholder={L("New flag name", "اسم علم جديد")}
        />
        <button
          type="button"
          data-testid="owner-flag-add"
          style={btn}
          disabled={busy || !newFlag.trim()}
          onClick={() => run(async () => {
            await client.setFeatureFlag(user, newFlag.trim(), true);
            setNewFlag("");
          }, L("Saved", "اتحفظ"))}
        >
          {L("Add", "إضافة")}
        </button>
      </div>

      <div style={head}>
        <span>{L("Blocked accounts", "الحسابات المحظورة")}</span>
        <span style={{ color: muted, fontVariantNumeric: "tabular-nums" }}>{blockedUsers.length}</span>
      </div>
      <div style={formRow}>
        <input
          data-testid="owner-block-input"
          style={input}
          value={blockUid}
          onChange={(e) => setBlockUid(e.target.value)}
          placeholder={L("User id (uid)", "معرّف المستخدم (uid)")}
        />
        <button
          type="button"
          data-testid="owner-block"
          style={btn}
          disabled={busy || !blockUid.trim()}
          onClick={() => run(async () => {
            await client.setUserBlocked(user, blockUid.trim(), true);
            setBlockUid("");
          }, L("Blocked", "اتحظر"))}
        >
          {L("Block", "حظر")}
        </button>
        <button
          type="button"
          data-testid="owner-unblock"
          style={ghostBtn}
          disabled={busy || !blockUid.trim()}
          onClick={() => run(async () => {
            await client.setUserBlocked(user, blockUid.trim(), false);
            setBlockUid("");
          }, L("Unblocked", "اترفع الحظر"))}
        >
          {L("Unblock", "رفع الحظر")}
        </button>
      </div>
      <div data-testid="owner-blocked-list">
        {blockedUsers.map((entry) => (
          <div key={entry.uid} style={row}>
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{entry.uid}</span>
            <button
              type="button"
              data-testid={`owner-unblock-${entry.uid}`}
              style={ghostBtn}
              disabled={busy}
              onClick={() => run(() => client.setUserBlocked(user, entry.uid, false), L("Unblocked", "اترفع الحظر"))}
            >
              {L("Unblock", "رفع الحظر")}
            </button>
          </div>
        ))}
      </div>

      {message && (
        <div data-testid="owner-message" style={{ padding: "8px 14px", fontSize: 13, color: text, background: card }}>
          {message}
        </div>
      )}

      <div style={head}>
        <span>{L("Audit log", "سجل التدقيق")}</span>
        <span style={{ color: muted, fontVariantNumeric: "tabular-nums" }}>{audit.length}</span>
      </div>
      <div data-testid="owner-audit-log">
        {audit.slice(0, 20).map((entry, i) => (
          <div key={`${entry.at}-${i}`} style={{ ...row, fontSize: 12 }}>
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {entry.action}{entry.targetUid ? ` · ${entry.targetUid}` : ""}{entry.detail ? ` · ${entry.detail}` : ""}
            </span>
            <span style={{ color: muted, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{entry.at}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
