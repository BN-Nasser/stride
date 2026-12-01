import React from "react";
import { seriesSvg, seriesPlate, seriesDimAlpha } from "@stride/shared";
import { useBackgroundChoice, isDarkColor } from "../hooks/useBackgroundChoice";
import { useSketchScope, isSketchChoice, sketchVisibleOn } from "../hooks/backgroundScope";

/** Night Sketch art layer (replaces the removed DoodleBackdrop). Mounts at the
 *  shell like the other series layers, but renders only when the current
 *  surface is on in stride_sketch_surfaces_v1; classic series stay in
 *  BgPattern with today's global behaviour. Dark/light follows the resolved
 *  app theme (backgroundSeries), never a stored mode. */
export function SketchBackdrop({ bg, tab, folderPageType }) {
  const choice = useBackgroundChoice();
  const scope = useSketchScope();
  if (!choice || !isSketchChoice(choice.id)) return null;
  if (!sketchVisibleOn(scope, tab, folderPageType)) return null;
  const appIsDark = isDarkColor(bg && bg.bg);
  let svg = null; try { svg = seriesSvg(choice, appIsDark); } catch { svg = null; }
  if (!svg) return null;
  const layer = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0 };
  const dim = seriesDimAlpha(choice);
  return (
    <>
      <div data-testid="sketch-backdrop" style={{ ...layer, backgroundColor: seriesPlate(choice, appIsDark) || (bg && bg.bg), backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundSize: "cover", backgroundPosition: "center" }} />
      {dim > 0 && <div style={{ ...layer, background: `rgba(0,0,0,${dim.toFixed(2)})` }} />}
    </>
  );
}
