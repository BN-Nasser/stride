// Google Drive for attachments: the client id, the linked accounts, and the
// connect action. Files go to the user's own Drive under drive.file; the
// account record keeps only the address, the id and the day it was linked.
// Access tokens stay in memory (utils/driveTokens) and never sync.
import React, { useState } from "react";
import {
  DRIVE_SCOPES,
  accountLabel,
  isDriveClientId,
  normalizeClientId,
  normalizeDriveAccount,
  normalizeDriveAccounts,
  MAX_DRIVE_ACCOUNTS,
} from "@stride/shared";
import { rememberToken, forgetToken, hasToken } from "../../utils/driveTokens";
import { formatBytes, normalizeAttachments, usageByAccount } from "@stride/shared";

const GIS_SRC = "https://accounts.google.com/gsi/client";
let gisLoading = null;

function loadGis() {
  if (typeof window === "undefined") return Promise.reject(new Error("no window"));
  if (window.google?.accounts?.oauth2) return Promise.resolve(window.google.accounts.oauth2);
  if (!gisLoading) {
    gisLoading = new Promise((resolve, reject) => {
      const el = document.createElement("script");
      el.src = GIS_SRC;
      el.async = true;
      el.defer = true;
      el.onload = () => (window.google?.accounts?.oauth2 ? resolve(window.google.accounts.oauth2) : reject(new Error("identity_unavailable")));
      el.onerror = () => reject(new Error("identity_unavailable"));
      document.head.appendChild(el);
    });
  }
  return gisLoading;
}

function requestToken(clientId) {
  return new Promise((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) return reject(new Error("identity_unavailable"));
    const client = oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPES,
      callback: (res) => (res && res.access_token ? resolve(res) : reject(new Error(res?.error || "no_token"))),
      error_callback: (err) => reject(new Error(err?.type || "cancelled")),
    });
    client.requestAccessToken({ prompt: "" });
  });
}

async function whoIs(token) {
  const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error("profile_failed");
  return res.json();
}

export default function DriveSection({ settings, setSettings, bg, accent, isMobile, lang, tasks = [] }) {
  const ar = lang === "ar";
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const clientId = normalizeClientId(settings.driveClientId);
  const accounts = normalizeDriveAccounts(settings.driveAccounts);
  // What is already stored per account, from the pointers on the tasks themselves.
  const usage = (Array.isArray(tasks) ? tasks : []).reduce((acc, t) => {
    const byAccount = usageByAccount(normalizeAttachments(t && t.attachments));
    for (const [key, bytes] of Object.entries(byAccount)) acc[key] = (acc[key] || 0) + bytes;
    return acc;
  }, {});
  const inputStyle = { width: "100%", marginTop: 4, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px 10px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 12 };
  const btn = (extra = {}) => ({ padding: "7px 12px", borderRadius: 8, border: `1px solid ${bg.border}`, background: "transparent", color: bg.text, fontWeight: 700, cursor: "pointer", fontSize: 11, ...extra });

  const connect = async () => {
    if (!clientId || busy) return;
    setBusy("connect");
    setMsg("");
    try {
      await loadGis();
      const res = await requestToken(clientId);
      const profile = await whoIs(res.access_token);
      const account = normalizeDriveAccount(
        { id: profile.sub, email: profile.email, name: profile.name || "" },
        new Date().toISOString().slice(0, 10)
      );
      if (!account) throw new Error("no_address");
      rememberToken(account.id, res.access_token, res.expires_in);
      setSettings((p) => {
        const list = normalizeDriveAccounts(p.driveAccounts).filter((a) => a.email !== account.email);
        return { ...p, driveAccounts: [account, ...list].slice(0, MAX_DRIVE_ACCOUNTS) };
      });
      setMsg(ar ? "تم ربط الحساب" : "Account linked");
    } catch (err) {
      const reason = String(err?.message || err);
      setMsg(
        reason === "identity_unavailable"
          ? (ar ? "تعذّر تحميل تسجيل دخول Google" : "Google sign-in could not load")
          : reason === "cancelled" || reason === "popup_closed"
          ? (ar ? "أُلغيت الموافقة" : "Consent was cancelled")
          : (ar ? "تعذّر ربط الحساب" : "Could not link the account")
      );
    } finally {
      setBusy("");
    }
  };

  const remove = (account) => {
    forgetToken(account.id);
    setSettings((p) => ({ ...p, driveAccounts: normalizeDriveAccounts(p.driveAccounts).filter((a) => a.email !== account.email) }));
    setMsg("");
  };

  return (
    <div data-testid="drive-section" style={{ display: "grid", gap: 10 }}>
      <div style={{ fontSize: 11, color: bg.muted, lineHeight: 1.5 }}>
        {ar
          ? "ملفات المهام تُحفظ في Google Drive الخاص بك، وقاعدة البيانات تحتفظ بالرابط والحجم فقط. بدون حساب Google تبقى الملفات على هذا الجهاز."
          : "Task files are stored in your own Google Drive; the database keeps only the pointer and the size. With no Google account, files stay on this device."}
      </div>

      <label style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted }}>
        {ar ? "معرّف عميل OAuth (Google Cloud)" : "OAuth client id (Google Cloud)"}
        <input
          data-testid="drive-client-id"
          type="text"
          spellCheck={false}
          placeholder="000000000000-xxxxxxxx.apps.googleusercontent.com"
          value={settings.driveClientId || ""}
          onChange={(e) => setSettings((p) => ({ ...p, driveClientId: e.target.value }))}
          style={inputStyle}
        />
      </label>
      {settings.driveClientId && !clientId ? (
        <div style={{ fontSize: 11, color: "#e07a7a" }}>{ar ? "المعرّف غير مكتمل" : "That does not look like a client id yet"}</div>
      ) : null}

      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <button data-testid="drive-connect" onClick={connect} disabled={!clientId || busy === "connect"} style={btn({ border: `1px solid ${clientId ? accent : bg.border}`, color: clientId ? accent : bg.muted, opacity: clientId && busy !== "connect" ? 1 : 0.6, cursor: clientId && busy !== "connect" ? "pointer" : "default" })}>
          {busy === "connect" ? (ar ? "جارٍ الربط..." : "Linking...") : accounts.length ? (ar ? "ربط حساب آخر" : "Link another account") : (ar ? "ربط حساب Google" : "Link a Google account")}
        </button>
        {msg ? <span data-testid="drive-msg" style={{ fontSize: 11, color: msg.includes("linked") || msg.includes("ربط الحساب") ? accent : "#e07a7a" }}>{msg}</span> : null}
      </div>

      {accounts.length ? (
        <div style={{ display: "grid", gap: 6 }}>
          {accounts.map((a) => (
            <div key={a.email} data-testid="drive-account" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px 10px" }}>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: bg.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{accountLabel(a)}</div>
                <div style={{ fontSize: 10, color: bg.muted }}>
                  {(hasToken(a.id) ? (ar ? "متصل الآن" : "Connected now") : (ar ? "يحتاج إعادة اتصال" : "Needs reconnecting"))}
                  {a.connectedOn ? ` · ${a.connectedOn}` : ""}
                  {` · ${ar ? "المخزّن" : "stored"} ${formatBytes(usage[a.id] || 0, ar)}`}
                </div>
              </div>
              <button data-testid={`drive-remove-${a.email}`} onClick={() => remove(a)} style={btn({ padding: "5px 10px", color: bg.muted })}>{ar ? "إزالة" : "Remove"}</button>
            </div>
          ))}
        </div>
      ) : (
        <div data-testid="drive-empty" style={{ fontSize: 11, color: bg.muted }}>
          {ar ? "لا يوجد حساب مرتبط. الملفات ستُحفظ على هذا الجهاز فقط." : "No account linked yet. Files stay on this device only."}
        </div>
      )}
      {isDriveClientId(settings.driveClientId) ? null : (
        <div style={{ fontSize: 10, color: bg.muted }}>
          {ar ? "أنشئ معرّف عميل من نوع تطبيق سطح مكتب في Google Cloud وفعّل Drive API." : "Create a desktop-app OAuth client in Google Cloud and enable the Drive API."}
        </div>
      )}
    </div>
  );
}
