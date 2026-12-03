import React from "react";
import { WIRED_MODULES, MODULE_LABELS, isFixedModule, edgeColor } from "@stride/shared";
import { useModuleConfig } from "../../utils/stores/modulesStore";

// Show or hide parts of the app. Tasks and Settings stay on so nobody can be left without a way back.
// Stored on this device only. Hiding a module hides its entry in the side bar, bottom bar and icon rail; nothing is deleted.
export default function ModulesCard({ lang, bg, accent, isMobile }) {
  const [config, setModuleOn, reset] = useModuleConfig();
  const ar = lang === "ar";
  const offEdge = edgeColor(bg.muted, bg.text, bg.surface);
  const on = (id) => config.entries.some((e) => e.id === id && e.on);
  const card = { background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? 14 : 18, display: "flex", flexDirection: "column", gap: 12 };
  return (
    <div style={card} dir={ar ? "rtl" : "ltr"} data-testid="modules-card">
      <div>
        <div style={{ fontSize: 14, fontWeight: 800, color: bg.text }}>{ar ? "أجزاء التطبيق" : "App modules"}</div>
        <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{ar ? "اختر ما يظهر في الشريط الجانبي والشريط السفلي. الإخفاء لا يحذف شيئا. يُحفظ على هذا الجهاز فقط." : "Choose what shows in the side bar, bottom bar and icon rail. Hiding deletes nothing. Saved on this device only."}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {WIRED_MODULES.map((id) => {
          const fixed = isFixedModule(id);
          const enabled = on(id);
          return (
            <div key={id} style={{ display: "flex", alignItems: "center", gap: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "8px 12px" }}>
              <span style={{ flex: 1, fontSize: 13, fontWeight: 700, color: bg.text }}>{MODULE_LABELS[id][ar ? "ar" : "en"]}</span>
              {fixed && <span style={{ fontSize: 11, color: bg.muted }}>{ar ? "دائما ظاهر" : "Always on"}</span>}
              <button type="button" role="switch" aria-checked={enabled} aria-label={MODULE_LABELS[id][ar ? "ar" : "en"]} disabled={fixed}
                data-testid={`module-switch-${id}`} onClick={() => setModuleOn(id, !enabled)}
                style={{ width: 40, height: 22, borderRadius: 99, border: `2px solid ${enabled ? accent : offEdge}`, background: enabled ? accent : "transparent", position: "relative", cursor: fixed ? "not-allowed" : "pointer", opacity: fixed ? 0.85 : 1, padding: 0, boxSizing: "border-box" }}>
                <span style={{ position: "absolute", top: 2, insetInlineStart: enabled ? 20 : 2, width: 14, height: 14, borderRadius: 99, background: enabled ? "#fff" : offEdge }} />
              </button>
            </div>
          );
        })}
      </div>
      <div>
        <button type="button" onClick={reset} style={{ border: `1px solid ${bg.border}`, background: "transparent", color: bg.text, borderRadius: 8, padding: "6px 12px", fontSize: 12, cursor: "pointer", fontWeight: 700 }}>{ar ? "إعادة الضبط (إظهار الكل)" : "Reset (show all)"}</button>
      </div>
    </div>
  );
}
