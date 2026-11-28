import { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Alert,
  ScrollView,
  Linking,
  Share,
  Platform,
  Switch,
} from "react-native";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { LinearGradient } from "expo-linear-gradient";
import { STRIDE_DEVELOPER, useStrideStore, type GraphSettings, type StrideSettings } from "@stride/shared";
import { useT, useLang, useAccent, ACCENT_PRESETS, type Lang } from "@/lib/prefs";
import { MMKV } from "react-native-mmkv";
import { router } from "expo-router";
import { auth } from "@/lib/firebase";
import { useSyncUi } from "@/lib/sync-ui";
import { ThemeSection } from "@/components/ThemeSection";
import { BackupSection } from "@/components/BackupSection";
import { colors, fontFamily, radius, lazySheet, useTheme } from "@/constants/theme";

const storage = new MMKV({ id: "stride-mobile" });

export default function SettingsScreen() { useTheme();
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
  const t = useT();
  const lang = useLang();
  const accent = useAccent();
  const accentId = useStrideStore((s) => s.settings.accent);
  const patchSettings = (patch: Partial<StrideSettings>) => {
    useStrideStore.setState((st) => ({ settings: { ...st.settings, ...patch } }));
  };
  const graphSettings = useStrideStore((s) => s.graphSettings);
  const patchGraph = (patch: Partial<GraphSettings>) => {
    useStrideStore.setState((st) => ({ graphSettings: { ...st.graphSettings, ...patch } }));
  };

  useEffect(() => {
    if (!auth) {
      setAccountEmail(null);
      return;
    }
    return onAuthStateChanged(auth, (u) => setAccountEmail(u?.email ?? null));
  }, []);

  const signOutUser = () => {
    const a = auth;
    if (!a || !accountEmail) {
      router.replace("/login");
      return;
    }
    Alert.alert("Sign out", "You can sign in again anytime to resume cloud sync.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut(a);
          } catch {
            /* ignore */
          }
          router.replace("/login");
        },
      },
    ]);
  };

  const exportJson = async () => {
    const json = JSON.stringify(useStrideStore.getState().exportPayload(), null, 2);
    try {
      if (Platform.OS === "web") {
        const blob = new Blob([json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "stride-export-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        return;
      }
      await Share.share({ message: json, title: "Stride export" });
    } catch {
      Alert.alert("Export", "Open the developer menu to copy from logs, or try again.");
      console.log(json);
    }
  };

  const openUrl = (url: string) => {
    Linking.openURL(url).catch(() => Alert.alert("Could not open link"));
  };

  const clear = () => {
    Alert.alert("Reset", "Clear local cache and onboarding?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          storage.delete("stride-sync");
          storage.delete("onboarding_done");
          useStrideStore.getState().resetToDefaults();
          router.replace("/onboarding");
        },
      },
    ]);
  };

  return (
    <ScrollView style={[styles.wrap, { direction: lang === "ar" ? "rtl" : "ltr" }]} contentContainerStyle={styles.content}>
      <Text style={styles.h1}>{t("settings")}</Text>
      <View style={styles.profileRow}>
        <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.avatar}>
          <Text style={styles.avatarTxt}>MNA</Text>
        </LinearGradient>
        <View style={styles.profileText}>
          <Text style={styles.name}>{STRIDE_DEVELOPER.name}</Text>
          <Text style={styles.title}>
            {STRIDE_DEVELOPER.title} · {STRIDE_DEVELOPER.region}
          </Text>
        </View>
      </View>

      {accountEmail ? (
        <Text style={[styles.account, { color: accent }]}>{t("signedInAs")} {accountEmail}</Text>
      ) : (
        <Text style={styles.accountMuted}>{t("notSignedIn")}</Text>
      )}

      {accountEmail ? <SyncRow ar={lang === "ar"} /> : null}
      <BackupSection ar={lang === "ar"} />

      <View style={styles.links}>
        <Pressable style={styles.linkBtn} onPress={() => openUrl(`mailto:${STRIDE_DEVELOPER.email}`)}>
          <Text style={[styles.linkText, { color: accent }]}>{t("email")}</Text>
        </Pressable>
        <Pressable style={styles.linkBtn} onPress={() => openUrl(STRIDE_DEVELOPER.github)}>
          <Text style={[styles.linkText, { color: accent }]}>{t("github")}</Text>
        </Pressable>
        <Pressable style={styles.linkBtn} onPress={() => openUrl(STRIDE_DEVELOPER.linkedin)}>
          <Text style={[styles.linkText, { color: accent }]}>{t("linkedin")}</Text>
        </Pressable>
        <Pressable style={styles.linkBtn} onPress={() => openUrl(STRIDE_DEVELOPER.githubRepo)}>
          <Text style={[styles.linkText, { color: accent }]}>{t("repo")}</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("language")}</Text>
        <View style={styles.chipRow} accessibilityRole="radiogroup">
          {([["en", "English"], ["ar", "العربية"]] as [Lang, string][]).map(([id, name]) => (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ selected: lang === id }}
              style={[styles.chip, lang === id && { backgroundColor: accent, borderColor: accent }]}
              onPress={() => patchSettings({ lang: id })}
            >
              <Text style={[styles.chipTxt, lang === id && { color: "#fff" }]}>{name}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.hint}>{t("languageHint")}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("accent")}</Text>
        <View style={styles.chipRow}>
          {ACCENT_PRESETS.map((a) => (
            <Pressable
              key={a.id}
              accessibilityRole="radio"
              accessibilityLabel={a.name}
              accessibilityState={{ selected: accentId === a.id }}
              style={[styles.swatch, { backgroundColor: a.color }, accentId === a.id && styles.swatchOn]}
              onPress={() => patchSettings({ accent: a.id })}
            />
          ))}
        </View>
        <Text style={styles.hint}>{t("accentHint")}</Text>
      </View>

      <ThemeSection ar={lang === "ar"} />

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t("graph")}</Text>
        <View style={styles.switchRow}>
          <Text style={styles.switchLbl}>{t("showHabits")}</Text>
          <Switch
            value={graphSettings.showHabits !== false}
            onValueChange={(v) => patchGraph({ showHabits: v })}
            trackColor={{ false: colors.border, true: accent }}
            thumbColor={colors.text}
            {...({ activeThumbColor: "#ffffff" } as any)}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLbl}>{t("showCourses")}</Text>
          <Switch
            value={graphSettings.showCourses !== false}
            onValueChange={(v) => patchGraph({ showCourses: v })}
            trackColor={{ false: colors.border, true: accent }}
            thumbColor={colors.text}
            {...({ activeThumbColor: "#ffffff" } as any)}
          />
        </View>
      </View>

      <Pressable style={styles.btn} onPress={signOutUser}>
        <Text style={styles.btnText}>{accountEmail ? t("signOut") : t("goToSignIn")}</Text>
      </Pressable>

      <Pressable style={styles.btn} onPress={exportJson}>
        <Text style={styles.btnText}>{t("exportData")}</Text>
      </Pressable>
      <Pressable style={[styles.btn, styles.danger]} onPress={clear}>
        <Text style={styles.btnText}>{t("reset")}</Text>
      </Pressable>
    </ScrollView>
  );
}

function SyncRow({ ar }: { ar: boolean }) { useTheme();
  const { status, pending, dirty, error, conflict, requestSync } = useSyncUi();
  const L = (en: string, a: string) => (ar ? a : en);
  let label = L("Synced", "تمت المزامنة");
  let canSync = false;
  if (conflict) label = L("Sync paused: choose a version", "المزامنة متوقفة: اختر نسخة");
  else if (status === "error") { label = error ? `${L("Sync failed", "فشلت المزامنة")}: ${error}` : L("Sync failed", "فشلت المزامنة"); canSync = true; }
  else if (pending || status === "pulling" || status === "saving") label = L("Syncing", "جارٍ المزامنة");
  else if (dirty) { label = L("Unsaved changes", "تغييرات غير محفوظة"); canSync = true; }
  return (
    <View style={{ flexDirection: ar ? "row-reverse" : "row", alignItems: "center", gap: 10, marginBottom: 8 }}>
      <Text style={styles.accountMuted}>{label}</Text>
      {canSync ? (
        <Pressable onPress={() => requestSync()} style={styles.linkBtn}>
          <Text style={styles.btnText}>{L("Sync now", "مزامنة الآن")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = lazySheet(() => ({
  wrap: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  h1: { fontFamily: fontFamily.extrabold, fontSize: 24, color: colors.text },
  profileRow: { flexDirection: "row", alignItems: "center", marginTop: 20, marginBottom: 8, gap: 16 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarTxt: { fontFamily: fontFamily.extrabold, fontSize: 22, color: "#fff" },
  profileText: { flex: 1 },
  name: { fontSize: 16, fontFamily: fontFamily.bold, color: colors.text },
  title: { fontSize: 13, fontFamily: fontFamily.regular, color: "#94a3b8", marginTop: 4, marginBottom: 4 },
  account: { fontSize: 13, fontFamily: fontFamily.semibold, color: "#a5b4fc", marginBottom: 8 },
  accountMuted: { fontSize: 12, fontFamily: fontFamily.regular, color: colors.muted, marginBottom: 8 },
  links: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  linkBtn: {
    backgroundColor: colors.card,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.25)",
  },
  linkText: { color: "#a5b4fc", fontFamily: fontFamily.semibold, fontSize: 13 },
  btn: {
    backgroundColor: colors.card,
    padding: 14,
    borderRadius: radius.md,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.2)",
  },
  danger: { borderColor: "rgba(248,113,113,0.5)" },
  btnText: { color: "#a5b4fc", textAlign: "center", fontFamily: fontFamily.semibold },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.2)",
  },
  cardTitle: { fontFamily: fontFamily.bold, fontSize: 16, color: colors.text, marginBottom: 12 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: radius.md, borderWidth: 1, borderColor: "rgba(99,102,241,0.3)", backgroundColor: colors.surface },
  chipTxt: { color: colors.muted, fontFamily: fontFamily.semibold, fontSize: 14 },
  swatch: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: "rgba(255,255,255,0.2)" },
  swatchOn: { borderColor: colors.text },
  hint: { marginTop: 10, color: colors.muted, fontSize: 12, fontFamily: fontFamily.regular },
  switchLbl: { fontFamily: fontFamily.regular, color: colors.text, fontSize: 14 },
}));

