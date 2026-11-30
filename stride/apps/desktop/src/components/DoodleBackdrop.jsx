import React, { useMemo } from "react";
import { backgroundSvg, backgroundPlate } from "@stride/shared";
import { useBackgroundChoice, isDarkColor } from "../hooks/useBackgroundChoice";

/** Gallery background behind the content. Renders nothing for "None", so today's look is unchanged. */
export function DoodleBackdrop({ bg }) {
  const choice = useBackgroundChoice();
  const appIsDark = isDarkColor(bg && bg.bg);
  const art = useMemo(() => {
    try { return { svg: backgroundSvg(choice, appIsDark), plate: backgroundPlate(choice, appIsDark) }; } catch { return { svg: null, plate: null }; }
  }, [choice, appIsDark]);
  if (!art.svg) return null;
  const layer = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0 };
  return (
    <>
      <div data-testid="doodle-backdrop" style={{ ...layer, background: art.plate || "transparent", backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(art.svg)}")`, backgroundSize: "cover", backgroundPosition: "center" }} />
      {choice.dim > 0 && <div style={{ ...layer, background: `rgba(0,0,0,${(choice.dim / 100).toFixed(2)})` }} />}
    </>
  );
}
