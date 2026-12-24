import React from "react";
import { db } from "../auth/firebase";
import { checkBlocked, loadAdminConfig, publishPresence } from "../utils/ownerClient";

/**
 * Signed-in side of the owner panel: publish aggregate presence (day + sync
 * mode only, never private content), show the owner's announcement, and
 * surface a block. Everything here is best-effort: offline or local-only use
 * is never interrupted, and local data stays usable even when blocked
 * (Firestore rules stop cloud sync for a blocked account).
 */
export function AdminNotice({ user, syncMode, isRTL, cs, accent }) {
  const [announcement, setAnnouncement] = React.useState("");
  const [blocked, setBlocked] = React.useState(false);
  const [dismissed, setDismissed] = React.useState("");
  const publishedRef = React.useRef("");

  React.useEffect(() => {
    if (!db || !user?.uid) {
      setAnnouncement("");
      setBlocked(false);
      return undefined;
    }
    let alive = true;
    const mode = syncMode === "drive" || syncMode === "firebase" ? syncMode : "local";
    const publishKey = `${user.uid}:${mode}:${new Date().toISOString().slice(0, 10)}`;
    (async () => {
      let reportedReads = 0;
      try {
        const [config, isBlockedNow] = await Promise.all([
          loadAdminConfig(db),
          checkBlocked(db, user.uid),
        ]);
        reportedReads = 2;
        if (!alive) return;
        const flags = config?.featureFlags || {};
        setAnnouncement(flags.announcements === false ? "" : String(config?.announcement || ""));
        setBlocked(Boolean(isBlockedNow));
      } catch {
        // Offline / rules not deployed yet: stay silent, local-first.
      }
      // Report only the reads/writes this notice itself made; the panel
      // labels them "reported" because total Spark use lives in Firebase.
      if (alive && publishedRef.current !== publishKey) {
        publishedRef.current = publishKey;
        publishPresence(db, user, mode, { reads: reportedReads, writes: 1 }).catch(() => {});
      }
    })();
    return () => { alive = false; };
  }, [user?.uid, syncMode]);

  const showAnnouncement = announcement && dismissed !== announcement;
  if (!blocked && !showAnnouncement) return null;

  return (
    <div>
      {blocked && (
        <div
          role="alert"
          data-testid="admin-blocked-banner"
          style={{ padding: "8px 14px", background: "#7f1d1d", color: "#fff", fontSize: 13, fontWeight: 600 }}
        >
          {isRTL
            ? "هذا الحساب محظور من المزامنة السحابية. بياناتك المحلية على هذا الجهاز كما هي."
            : "This account is blocked from cloud sync. Your local data on this device is unchanged."}
        </div>
      )}
      {showAnnouncement && (
        <div
          data-testid="admin-announcement-banner"
          style={{
            display: "flex", alignItems: "center", gap: 10, padding: "8px 14px",
            background: cs?.surface || "#16213a", color: cs?.text || "#eee",
            borderBottom: `1px solid ${cs?.border || "rgba(128,128,128,.4)"}`,
            fontSize: 13, fontWeight: 600,
          }}
        >
          <span style={{ flex: 1, minWidth: 0 }}>{announcement}</span>
          <button
            type="button"
            data-testid="admin-announcement-dismiss"
            aria-label={isRTL ? "إغلاق" : "Dismiss"}
            onClick={() => setDismissed(announcement)}
            style={{
              padding: "4px 10px", borderRadius: 8, cursor: "pointer",
              border: `1px solid ${cs?.border || "rgba(128,128,128,.4)"}`,
              background: "transparent", color: accent || cs?.text || "#eee", fontWeight: 700,
            }}
          >
            {isRTL ? "إغلاق" : "Dismiss"}
          </button>
        </div>
      )}
    </div>
  );
}
