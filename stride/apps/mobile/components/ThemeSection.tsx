import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, Platform } from "react-native";
import { colors, fontFamily, radius, activeThemeId, applyThemeId, lazySheet, useTheme } from "@/constants/theme";
import { THEMES } from "@/constants/themes";
import { useStrideStore } from "@stride/shared";

export function ThemeSection({ ar }: { ar: boolean }) {
  useTheme();
  const L = (en: string, a: string) => (ar ? a : en);
  const pick = (id: string) => {
    // Same setting the desktop app uses, so the choice follows the account. The palette switches immediately.
    applyThemeId(id);
    useStrideStore.setState((st) => ({ settings: { ...st.settings, theme: id } }));
  };
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{L("Theme", "السمة")}</Text>
      <View style={styles.row}>
        {THEMES.map((t) => {
          const on = activeThemeId === t.id;
          return (
            <Pressable
              key={t.id}
              accessibilityRole="radio"
              accessibilityLabel={ar ? t.nameAr : t.name}
              accessibilityState={{ selected: on }}
              onPress={() => pick(t.id)}
              style={[styles.item, { backgroundColor: t.bg, borderColor: on ? t.accent : t.border, borderWidth: on ? 2 : 1 }]}
            >
              <View style={[styles.dot, { backgroundColor: t.accent }]} />
              <Text style={[styles.name, { color: t.text }]} numberOfLines={1}>{ar ? t.nameAr : t.name}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.hint}>
        {L("Same theme names as the desktop app. The change applies immediately and follows your account when synced.", "نفس أسماء سمات تطبيق سطح المكتب. يُطبَّق التغيير فورًا ويتبع حسابك عند المزامنة.")}
      </Text>
    </View>
  );
}

const styles = lazySheet(() => ({
  card: { marginTop: 16, padding: 16, borderRadius: radius.lg, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  title: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 16, marginBottom: 12 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 8, paddingHorizontal: 12, borderRadius: radius.md, minWidth: 104 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  name: { fontFamily: fontFamily.semibold, fontSize: 12, flexShrink: 1 },
  hint: { marginTop: 10, color: colors.muted, fontSize: 12, fontFamily: fontFamily.regular },
  btn: { marginTop: 12, paddingVertical: 10, borderRadius: radius.md, alignItems: "center" },
  btnTxt: { color: "#fff", fontFamily: fontFamily.bold },
}));
