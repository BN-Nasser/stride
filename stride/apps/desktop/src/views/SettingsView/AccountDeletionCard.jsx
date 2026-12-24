// Stage 7 Batch C (Z27): account deletion PLAN SCREEN ONLY. This card renders
// the shared buildDeletionPlan + confirmMatches flow as a preview: no delete
// call is wired anywhere, no network is touched, and the confirm button stays
// disabled even when the typed phrase matches. Real deletion stays gated on
// the owner's explicit approval upstream.
import React, { useState } from "react";
import { buildDeletionPlan, confirmMatches } from "@stride/shared";

export default function AccountDeletionCard({ lang, bg, accent, isMobile, configured }) {
  const isAr = lang === "ar";
  const [confirmInput, setConfirmInput] = useState("");
  const [open, setOpen] = useState(false);
  const plan = buildDeletionPlan(!!configured);
  const matched = confirmMatches(confirmInput, plan);

  return (
    <div style={{ background: bg.card, borderTop: "1px solid #ef444433", padding: "10px 14px" }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} style={{ display: "flex", width: "100%", alignItems: "center", justifyContent: "space-between", background: "transparent", border: "none", cursor: "pointer", padding: 0, fontFamily: "inherit" }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: "#ef4444" }}>{isAr ? "حذف الحساب" : "Delete account"}</span>
        <span style={{ fontSize: 12, color: bg.muted }}>{open ? "−" : "+"}</span>
      </button>
      {open && (<div style={{ marginTop: 10 }}>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#f59e0b", marginBottom: 10, lineHeight: 1.5 }}>
        {isAr
          ? "معاينة الخطة فقط - لا يتم تنفيذ أي حذف في هذا الإصدار."
          : "Plan preview only - nothing is executed in this build."}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 12 }}>
        {plan.steps.map((s, i) => (
          <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "8px 12px" }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: bg.muted, minWidth: 18 }}>{i + 1}.</span>
            <span style={{ flex: 1, fontSize: 12, color: bg.text }}>{isAr ? s.labelAr : s.labelEn}</span>
            {s.destructive && (
              <span style={{ fontSize: 9, fontWeight: 800, color: "#ef4444", border: "1px solid #ef444466", borderRadius: 999, padding: "2px 8px", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                {isAr ? "نهائي" : "Destructive"}
              </span>
            )}
          </div>
        ))}
      </div>

      <label style={{ fontSize: 11, fontWeight: 700, color: bg.muted, display: "block", marginBottom: 6 }}>
        {isAr ? `اكتب ${plan.confirmPhrase.ar} للتأكيد` : `Type ${plan.confirmPhrase.en} to confirm`}
      </label>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <input
          value={confirmInput}
          onChange={(e) => setConfirmInput(e.target.value)}
          placeholder={isAr ? plan.confirmPhrase.ar : plan.confirmPhrase.en}
          style={{ flex: 1, minWidth: 140, background: bg.surface, border: `1px solid ${matched ? accent : bg.border}`, borderRadius: 10, padding: "8px 12px", color: bg.text, fontSize: 13, outline: "none" }}
        />
        <button
          type="button"
          disabled
          title={isAr ? "الحذف غير متاح في هذا الإصدار" : "Deletion is not available in this build"}
          style={{ background: "#ef444422", color: "#ef444488", border: "1px solid #ef444444", borderRadius: 10, padding: "8px 16px", fontSize: 12, fontWeight: 800, cursor: "not-allowed" }}
        >
          {isAr ? "حذف نهائي (غير مفعّل)" : "Delete permanently (disabled)"}
        </button>
      </div>
      <div style={{ fontSize: 10, color: bg.muted, marginTop: 8 }}>
        {isAr
          ? "حتى لو طابقت عبارة التأكيد، لا يوجد أي إجراء حذف موصول. الحذف الفعلي يتطلب موافقة صريحة من المالك."
          : "Even when the confirm phrase matches, no delete action is wired. Actual deletion requires the owner's explicit approval."}
      </div>
      </div>)}
    </div>
  );
}
