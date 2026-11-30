import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { SvgXml } from "react-native-svg";
import { NONE_ID, seriesSvg, seriesPlate, dimOverlayColor, clampDim, seriesDimAlpha } from "@stride/shared";
import { activeTheme, useTheme } from "@/constants/theme";
import { useMobileBackground } from "@/lib/useMobileBackground";

/** Is the active app palette dark? (the series art follows dark/light when the choice mode is "auto") */
export const appPaletteIsDark = (): boolean => !(activeTheme as any)?.isLight;

/**
 * Full-screen background art with a dim overlay. Render it once, first, behind the navigator. It never takes touches.
 * Returns null when no background is chosen, so the app looks exactly as before.
 * Screens only show it where their own root background is transparent (see the wiring patch).
 */
export function MobileBackdrop() {
  useTheme();
  const [choice] = useMobileBackground();
  const dark = appPaletteIsDark();
  const svg = useMemo(() => seriesSvg(choice, dark), [choice.id, choice.tint, choice.mode, dark]);
  if (choice.id === NONE_ID || !svg) return null;
  const plate = seriesPlate(choice, dark) || undefined;
  const dim = clampDim(seriesDimAlpha(choice));
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: plate }]}>
      <SvgXml xml={svg} width="100%" height="100%" />
      {dim > 0 ? <View style={[StyleSheet.absoluteFill, { backgroundColor: dimOverlayColor(dim) }]} /> : null}
    </View>
  );
}
