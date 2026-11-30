import React, { useState } from "react";
import { useBackgroundChoice } from "../../hooks/useBackgroundChoice";
import { isSketchChoice } from "../../hooks/backgroundScope";
import { DoodleBackgroundSection } from "./DoodleBackgroundSection";
import { NightSketchSection } from "./NightSketchSection";

/** Two-segment switcher at the top of the background area: Classic | Night Sketch.
 *  One panel at a time; the default tab is whichever holds the current choice.
 *  Flex row + logical properties keep it RTL-safe. */
export function BackgroundPickerTabs({ bg, accent, lang, isMobile }) {
  const choice = useBackgroundChoice();
  const ar = lang === "ar";
  const [picked, setPicked] = useState(null);
  const active = picked || (isSketchChoice(choice && choice.id) ? "sketch" : "classic");
  const fs = isMobile ? "var(--mob-font-base)" : 11;
  const Tab = ({ id, children }) => (
    <button type="button" data-testid={"bg-tab-" + id} onClick={() => setPicked(id)} style={{ flex: 1, padding: "6px 10px", borderRadius: 9, border: `1px solid ${active === id ? accent : bg.border}`, background: active === id ? accent + "22" : "transparent", color: active === id ? accent : bg.muted, fontSize: fs, fontWeight: 800, cursor: "pointer" }}>
      {children}
    </button>
  );
  return (
    <div data-testid="background-picker-tabs">
      <div dir={ar ? "rtl" : "ltr"} style={{ display: "flex", gap: 6, marginTop: 10 }}>
        <Tab id="classic">{ar ? "الكلاسيكي" : "Classic"}</Tab>
        <Tab id="sketch">{ar ? "رسم الليل" : "Night Sketch"}</Tab>
      </div>
      {active === "classic"
        ? <DoodleBackgroundSection bg={bg} accent={accent} lang={lang} isMobile={isMobile} />
        : <NightSketchSection bg={bg} accent={accent} lang={lang} isMobile={isMobile} />}
    </div>
  );
}
