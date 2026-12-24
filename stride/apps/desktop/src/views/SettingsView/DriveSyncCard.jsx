import { useEffect, useState } from "react";
import { driveStatus, connectDrive, disconnectDrive } from "../../utils/driveSyncClient";

// Settings > Account & Sync: the user's own Google Drive. One automatic
// "Stride" folder there holds attachments (voice, images, PDFs) and the
// quota-fallback sync copy. Nothing file-like ever goes to Firebase.
export default function DriveSyncCard({ lang, bg, accent, isMobile }) {
  const ar = lang === "ar";
  const [status, setStatus] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const refresh = async () => setStatus(await driveStatus());
  useEffect(() => { refresh(); }, []);

  const act = async (fn) => {
    setBusy(true);
    setError("");
    try {
      const r = await fn();
      if (r && r.ok === false) setError(r.reason === "not-configured"
        ? (ar ? "غير مهيأ في هذه النسخة" : "Not configured in this build")
        : String(r.reason || (ar ? "فشل الاتصال" : "Connection failed")));
      else if (r && r.tokenPersisted === false) {
        setError(ar ? "متصل لهذه الجلسة فقط: تعذر حفظ تسجيل الدخول على هذا الجهاز" : "Connected for this session only: sign-in could not be saved on this device");
      }
    } catch (e) {
      setError(String(e?.message || e));
    }
    await refresh();
    setBusy(false);
  };

  const card = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 12 };
  const title = { fontSize: isMobile ? "var(--mob-font-lg)" : 13, fontWeight: 700, color: bg.text };
  const sub = { fontSize: 11, color: bg.muted, marginTop: 2, lineHeight: 1.5 };
  const btn = { padding: "7px 14px", borderRadius: 9, border: "none", background: accent, color: "#fff", fontWeight: 800, cursor: busy ? "wait" : "pointer", fontSize: 12, fontFamily: "inherit" };
  const ghost = { ...btn, background: "transparent", color: bg.muted, border: `1px solid ${bg.border}` };

  const stateText = !status
    ? (ar ? "جارٍ الفحص…" : "Checking…")
    : !status.configured
      ? (ar ? "غير مهيأ في هذه النسخة" : "Not configured in this build")
      : status.connected
        ? (ar ? "متصل — مجلد Stride على Drive الخاص بك" : "Connected — the Stride folder on your Drive")
        : (ar ? "غير متصل" : "Not connected");

  return (
    <div data-testid="drive-sync-card" style={card} dir={ar ? "rtl" : "ltr"}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
        <div>
          <div style={title}>{ar ? "Google Drive — المرفقات والنسخة الاحتياطية" : "Google Drive — attachments & fallback"}</div>
          <div style={sub}>
            {ar
              ? "التسجيلات والصور والملفات تذهب إلى مجلد Stride واحد على Drive الخاص بك، لا إلى Firebase أبدًا. وإذا انتهت حصة Firebase المجانية تكمل المزامنة من Drive."
              : "Voice, images and files go to one Stride folder on your own Drive, never to Firebase. If the free Firebase quota runs out, sync continues through Drive."}
          </div>
          <div data-testid="drive-sync-state" style={{ ...sub, fontWeight: 700, color: status?.connected ? accent : bg.muted }}>{stateText}</div>
          {error ? <div style={{ ...sub, color: "#dc2626" }}>{error}</div> : null}
        </div>
        {status?.connected ? (
          <button type="button" data-testid="drive-disconnect" disabled={busy} style={ghost} onClick={() => act(disconnectDrive)}>
            {ar ? "قطع الاتصال" : "Disconnect"}
          </button>
        ) : (
          <button type="button" data-testid="drive-connect" disabled={busy || (status && !status.configured)} style={btn} onClick={() => act(connectDrive)}>
            {busy ? (ar ? "جارٍ الاتصال…" : "Connecting…") : (ar ? "ربط Google Drive" : "Connect Google Drive")}
          </button>
        )}
      </div>
    </div>
  );
}
