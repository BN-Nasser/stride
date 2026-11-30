import { useEffect, useMemo, useState } from "react";
import {
  readBackupConfig,
  saveBackupConfig,
  backupChip,
  overdueOnStartup,
  nextBackupRunAt,
  listVisibleSnapshots,
  refreshSnapshotsMeta,
  planSnapshotRestore,
} from "./backupState";

// Settings > Account & Sync: scheduled backup card (S02/S03 wiring).
// Defaults come from DEFAULT_BACKUP_CONFIG: keepLast 2, timeOfDay 03:00, json.
// Snapshots are listed via visibleSnapshots and restores are PLANNED via
// planRestore only: execution lands with Stage 7 storage, so the restore
// button shows the plan steps and does not touch data yet.
export default function BackupScheduleCard({ lang, bg, accent, isMobile, user }) {
  const ar = lang === "ar";
  const ownerId = user?.uid || "local-device";
  const [cfg, setCfg] = useState(() => readBackupConfig(ownerId));
  const [planMsg, setPlanMsg] = useState("");
  const now = useMemo(() => Date.now(), []); // startup snapshot for the overdue check
  const overdue = overdueOnStartup(cfg, ownerId, now);
  const [snaps, setSnaps] = useState(() => listVisibleSnapshots(ownerId));
  useEffect(() => {
    let on = true;
    refreshSnapshotsMeta(ownerId).then(() => { if (on) setSnaps(listVisibleSnapshots(ownerId)); });
    return () => { on = false; };
  }, [ownerId]);
  const nextAt = nextBackupRunAt(cfg, ownerId, now);

  const save = (patch) => {
    const next = { ...cfg, ...patch };
    saveBackupConfig(ownerId, next);
    setCfg(next);
  };
  const restore = (id) => {
    const plan = planSnapshotRestore(ownerId, id);
    if (!plan.ok) {
      setPlanMsg(ar ? "لا يمكن الاستعادة الآن" : "Restore not possible: " + plan.reason);
      return;
    }
    // Plan only, NOT yet executing (Stage 7 store activates execution):
    // safety-copy -> restore -> verify.
    setPlanMsg(ar
      ? "خطة الاستعادة (لا تُنفَّذ بعد): نسخة أمان، استعادة، تحقق"
      : "Restore plan (not yet executing): safety-copy, restore, verify");
  };

  const card = { background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12, padding: "12px 14px", marginTop: 12 };
  const row = { display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, padding: "4px 0", flexWrap: "wrap" };
  const input = { background: bg.bg, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "6px 8px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 12 };
  const chip = { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "4px 10px", border: `1px solid ${overdue ? "#c0392b" : bg.border}`, color: overdue ? "#c0392b" : bg.muted };
  return (
    <div data-testid="backup-schedule-card" style={card} dir={ar ? "rtl" : "ltr"}>
      <div style={{ ...row, fontWeight: 700, justifyContent: "space-between" }}>
        <span>{ar ? "النسخ الاحتياطي المجدول" : "Scheduled backup"}</span>
        <span data-testid="backup-status-chip" style={chip}>{backupChip(cfg, ownerId, now, lang)}</span>
      </div>
      {overdue && (
        <div data-testid="backup-overdue-badge" style={{ fontSize: 11, color: "#c0392b", fontWeight: 700, marginTop: 4 }}>
          {ar ? "النسخة الاحتياطية متأخرة عن موعدها" : "A scheduled backup is overdue"}
        </div>
      )}
      <div style={row}>
        <label>
          {ar ? "التكرار" : "Frequency"}{" "}
          <select data-testid="backup-frequency" style={input} value={cfg.frequency} onChange={(e) => save({ frequency: e.target.value })}>
            <option value="off">{ar ? "متوقف" : "Off"}</option>
            <option value="daily">{ar ? "يومي" : "Daily"}</option>
            <option value="weekly">{ar ? "أسبوعي" : "Weekly"}</option>
          </select>
        </label>
        <label>
          {ar ? "الاحتفاظ بآخر" : "Keep last"}{" "}
          <input data-testid="backup-keep-last" type="number" min="1" max="30" style={{ ...input, width: 64 }} value={cfg.keepLast}
            onChange={(e) => save({ keepLast: Math.max(1, Math.round(Number(e.target.value) || 2)) })} />
        </label>
        <label>
          {ar ? "الوقت" : "Time"}{" "}
          <input data-testid="backup-time" type="time" style={input} value={cfg.timeOfDay} onChange={(e) => save({ timeOfDay: e.target.value || "03:00" })} />
        </label>
        <label>
          {ar ? "الصيغة" : "Format"}{" "}
          <select data-testid="backup-format" style={input} value={cfg.format} onChange={(e) => save({ format: e.target.value })}>
            <option value="json">json</option>
            <option value="sqlite">sqlite</option>
          </select>
        </label>
      </div>
      {cfg.frequency !== "off" && nextAt && (
        <div data-testid="backup-next-run" style={{ fontSize: 11, color: bg.muted, marginTop: 4 }}>
          {(ar ? "الموعد التالي: " : "Next run: ") + new Date(nextAt).toLocaleString(ar ? "ar-EG" : "en-US")}
        </div>
      )}
      <div data-testid="backup-snapshots" style={{ marginTop: 8 }}>
        <div style={{ fontSize: 10, color: bg.muted, marginBottom: 4 }}>
          {ar ? "الاستعادة تُخطَّط فقط الآن، لا تُنفَّذ بعد (تعمل مع مخزن المرحلة 7)" : "Restores are planned only, not yet executing (activates with the Stage 7 store)"}
        </div>
        {snaps.length === 0 ? (
          <div style={{ fontSize: 11, color: bg.muted }}>{ar ? "لا نسخ محفوظة بعد" : "No snapshots yet"}</div>
        ) : (
          snaps.map((s) => (
            <div key={s.id} style={{ ...row, justifyContent: "space-between" }}>
              <span>{new Date(s.createdAt).toLocaleString(ar ? "ar-EG" : "en-US")} · {Math.round(s.bytes / 1024)} KB · {s.format}</span>
              <button type="button" data-testid={`backup-restore-${s.id}`} onClick={() => restore(s.id)}
                style={{ background: "transparent", border: `1px solid ${bg.border}`, borderRadius: 9, color: accent, padding: "6px 10px", fontSize: 12, cursor: "pointer" }}>
                {ar ? "استعادة" : "Restore"}
              </button>
            </div>
          ))
        )}
        {planMsg && <div data-testid="backup-restore-plan" style={{ fontSize: 11, color: bg.muted, marginTop: 4 }}>{planMsg}</div>}
      </div>
    </div>
  );
}
