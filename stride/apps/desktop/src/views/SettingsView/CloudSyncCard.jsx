import { useState } from "react";
import { readCloudChoice, saveCloudChoice, autoSyncChip } from "./cloudSyncState";

// Settings > Account & Sync: cloud switch + auto-sync status chip.
// Auto sync stays OFF until the real-host sync gate closes: there is no enable
// toggle, the stored config keeps enabled=false, and the chip reports the
// scheduler's initial state for the stored prefs.
export default function CloudSyncCard({ lang, bg, accent, isMobile }) {
  const ar = lang === "ar";
  const [cloud, setCloud] = useState(readCloudChoice);
  const [, forceChip] = useState(0);
  const toggle = (on) => {
    const next = { cloud: on ? "on" : "off" };
    saveCloudChoice(next);
    setCloud(next);
    forceChip((n) => n + 1);
  };
  const card = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12, padding: "12px 14px", marginBottom: 12 };
  const row = { display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-lg)" : 13, color: bg.text, padding: "4px 0" };
  const chip = { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: bg.muted, border: `1px solid ${bg.border}`, borderRadius: 999, padding: "4px 10px", marginTop: 8 };
  return (
    <div data-testid="cloud-sync-card" style={card} dir={ar ? "rtl" : "ltr"}>
      <label style={{ ...row, fontWeight: 700, cursor: "pointer" }}>
        <input type="checkbox" role="switch" data-testid="cloud-sync-switch" checked={cloud.cloud === "on"} onChange={(e) => toggle(e.target.checked)} />
        {ar ? "المزامنة السحابية" : "Cloud sync"}
      </label>
      <div data-testid="auto-sync-status-chip" style={chip}>
        <span style={{ width: 7, height: 7, borderRadius: 99, background: cloud.cloud === "on" ? accent : bg.muted, display: "inline-block" }} />
        {autoSyncChip(lang)}
      </div>
    </div>
  );
}
