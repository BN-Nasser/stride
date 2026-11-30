import React, { useMemo, useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, type LayoutChangeEvent, type GestureResponderEvent } from "react-native";
import { SvgXml } from "react-native-svg";
import {
  BACKGROUND_SERIES, BACKGROUND_TINTS, NONE_ID, gallery, seriesOf, seriesSvg, seriesLabel,
  thumbnailCacheKey, lruTouch, DEFAULT_THUMB_CACHE_SIZE, DIM_MAX, type SeriesId, type BackgroundChoice,
} from "@stride/shared";
import { useMobileBackground } from "@/lib/useMobileBackground";
import { appPaletteIsDark } from "@/components/backgrounds/MobileBackdrop";
import { useAccent, useLang } from "@/lib/prefs";
import { colors, fontFamily, radius, space, lazySheet, useTheme, accentTextOn } from "@/constants/theme";

const THUMB_W = 96, THUMB_H = 60, DIM_STEP = 5;

// Thumbnail SVG strings, least recently used evicted (policy: shared lruTouch). Memory only, never persisted.
const thumbCache = new Map<string, string>();
let thumbOrder: string[] = [];
function thumbSvg(id: string, mode: BackgroundChoice["mode"], tint: string, dark: boolean): string | null {
  const key = thumbnailCacheKey(id, { width: THUMB_W, dark }) + `|${mode}|${tint}`;
  const hit = thumbCache.get(key);
  const touched = lruTouch(thumbOrder, key, DEFAULT_THUMB_CACHE_SIZE);
  thumbOrder = touched.order;
  touched.evicted.forEach((k) => thumbCache.delete(k));
  if (hit !== undefined) return hit;
  const svg = seriesSvg({ id, tint, mode, dim: 0 }, dark);
  if (svg) thumbCache.set(key, svg);
  return svg;
}

/** Background picker: series tabs, thumbnails, dim slider, light/dark mode and (doodle) tint. Stored on this device only. */
export function BackgroundPickerSection() {
  useTheme();
  const ar = useLang() === "ar";
  const accent = useAccent();
  const L = (en: string, a: string) => (ar ? a : en);
  const [choice, setChoice] = useMobileBackground();
  const dark = appPaletteIsDark();
  const groups = useMemo(() => gallery(), []);
  const [tab, setTab] = useState<SeriesId>(() => (seriesOf(choice.id) as SeriesId | null) || BACKGROUND_SERIES[0].id);
  const items = groups.find((g) => g.series.id === tab)?.items || [];
  const [trackW, setTrackW] = useState(0);
  const dimMax = Math.round(DIM_MAX * 100);
  const setDimFromTouch = (e: GestureResponderEvent) => {
    if (!trackW) return;
    const pct = Math.round(((e.nativeEvent.locationX / trackW) * dimMax) / DIM_STEP) * DIM_STEP;
    setChoice({ dim: Math.min(dimMax, Math.max(0, pct)) });
  };
  const onTrack = (e: LayoutChangeEvent) => setTrackW(e.nativeEvent.layout.width);
  const chip = (on: boolean) => [styles.chip, { borderColor: on ? accent : colors.border, backgroundColor: on ? accent : "transparent" }];
  const chipText = (on: boolean) => [styles.chipText, { color: on ? accentTextOn(accent) : colors.text }];
  return (
    <View style={styles.card}>
      <Text style={[styles.title, ar && styles.rtl]}>{L("Background", "الخلفية")}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.tabs, ar && { flexDirection: "row-reverse" }]}>
        {BACKGROUND_SERIES.map((s) => (
          <Pressable key={s.id} accessibilityRole="tab" accessibilityState={{ selected: tab === s.id }} onPress={() => setTab(s.id)} style={chip(tab === s.id)}>
            <Text style={chipText(tab === s.id)}>{ar ? s.ar : s.en}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={[styles.grid, ar && { flexDirection: "row-reverse" }]}>
        <Pressable
          accessibilityRole="radio" accessibilityLabel={L("None", "بدون")} accessibilityState={{ selected: choice.id === NONE_ID }}
          onPress={() => setChoice({ id: NONE_ID })}
          style={[styles.thumb, styles.none, { borderColor: choice.id === NONE_ID ? accent : colors.border, borderWidth: choice.id === NONE_ID ? 2 : 1 }]}
        >
          <Text style={styles.noneText}>{seriesLabel(NONE_ID, ar ? "ar" : "en")}</Text>
        </Pressable>
        {items.map((it) => {
          const on = choice.id === it.id;
          const svg = thumbSvg(it.id, choice.mode, choice.tint, dark);
          return (
            <Pressable
              key={it.id} accessibilityRole="radio" accessibilityLabel={ar ? it.ar : it.en} accessibilityState={{ selected: on }}
              onPress={() => setChoice({ id: it.id })}
              style={[styles.thumb, { borderColor: on ? accent : colors.border, borderWidth: on ? 2 : 1 }]}
            >
              {svg ? <SvgXml xml={svg} width={THUMB_W - 4} height={THUMB_H - 4} /> : null}
              <Text style={styles.thumbLabel} numberOfLines={1}>{ar ? it.ar : it.en}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[styles.label, ar && styles.rtl]}>{L("Dim", "التعتيم")} {choice.dim}%</Text>
      <View style={[styles.dimRow, ar && { flexDirection: "row-reverse" }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={L("Less dim", "تعتيم أقل")} onPress={() => setChoice({ dim: Math.max(0, choice.dim - DIM_STEP) })} style={styles.step}><Text style={styles.stepText}>-</Text></Pressable>
        <View
          style={styles.track} onLayout={onTrack} accessibilityRole="adjustable" accessibilityValue={{ min: 0, max: dimMax, now: choice.dim }}
          onStartShouldSetResponder={() => true} onResponderGrant={setDimFromTouch} onResponderMove={setDimFromTouch}
        >
          <View pointerEvents="none" style={[styles.fill, { width: `${(choice.dim / dimMax) * 100}%`, backgroundColor: accent }]} />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={L("More dim", "تعتيم أكثر")} onPress={() => setChoice({ dim: Math.min(dimMax, choice.dim + DIM_STEP) })} style={styles.step}><Text style={styles.stepText}>+</Text></Pressable>
      </View>
      <Text style={[styles.label, ar && styles.rtl]}>{L("Light or dark art", "فاتح أو داكن")}</Text>
      <View style={[styles.row, ar && { flexDirection: "row-reverse" }]}>
        {([["auto", "Auto", "تلقائي"], ["dark", "Dark", "داكن"], ["light", "Light", "فاتح"]] as const).map(([m, en, a]) => (
          <Pressable key={m} accessibilityRole="radio" accessibilityState={{ selected: choice.mode === m }} onPress={() => setChoice({ mode: m })} style={chip(choice.mode === m)}>
            <Text style={chipText(choice.mode === m)}>{L(en, a)}</Text>
          </Pressable>
        ))}
      </View>
      {tab === "doodle" ? (
        <>
          <Text style={[styles.label, ar && styles.rtl]}>{L("Tint", "اللون")}</Text>
          <View style={[styles.row, ar && { flexDirection: "row-reverse" }]}>
            {BACKGROUND_TINTS.map((t) => (
              <Pressable key={t.id} accessibilityRole="radio" accessibilityLabel={ar ? t.ar : t.en} accessibilityState={{ selected: choice.tint === t.id }} onPress={() => setChoice({ tint: t.id })} style={chip(choice.tint === t.id)}>
                <Text style={chipText(choice.tint === t.id)}>{ar ? t.ar : t.en}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      <Text style={[styles.hint, ar && styles.rtl]}>{L("Saved on this device only. It is not synced and not part of backups.", "تُحفظ على هذا الجهاز فقط. لا تتم مزامنتها ولا تدخل في النسخ الاحتياطي.")}</Text>
    </View>
  );
}

const styles = lazySheet(() => ({
  card: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: space.md, gap: space.sm },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16 },
  rtl: { textAlign: "right" as const, writingDirection: "rtl" as const },
  tabs: { gap: space.sm, paddingVertical: 2 },
  row: { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: space.sm },
  grid: { flexDirection: "row" as const, flexWrap: "wrap" as const, gap: space.sm },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { fontFamily: fontFamily.medium, fontSize: 13 },
  thumb: { width: THUMB_W, height: THUMB_H + 16, borderRadius: radius.md, overflow: "hidden" as const, alignItems: "center" as const, backgroundColor: colors.surface },
  none: { justifyContent: "center" as const },
  noneText: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 12 },
  thumbLabel: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 10, paddingHorizontal: 2 },
  label: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 12, marginTop: space.xs },
  dimRow: { flexDirection: "row" as const, alignItems: "center" as const, gap: space.sm },
  step: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: colors.border, alignItems: "center" as const, justifyContent: "center" as const },
  stepText: { color: colors.text, fontSize: 18, fontFamily: fontFamily.bold },
  track: { flex: 1, height: 28, borderRadius: 14, backgroundColor: colors.white10, justifyContent: "center" as const, overflow: "hidden" as const },
  fill: { height: 28, borderRadius: 14 },
  hint: { color: colors.muted, fontFamily: fontFamily.regular, fontSize: 11 },
}));
