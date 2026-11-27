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
import { STRIDE_DEVELOPER, useStrideStore, type GraphSettings } from "@stride/shared";
import { MMKV } from "react-native-mmkv";
import { router } from "expo-router";
import { auth } from "@/lib/firebase";
import { colors, fontFamily, radius } from "@/constants/theme";

const storage = new MMKV({ id: "stride-mobile" });

export default function SettingsScreen() {
  const [accountEmail, setAccountEmail] = useState<string | null>(null);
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
    <ScrollView style={styles.wrap} contentContainerStyle={styles.content}>
      <Text style={styles.h1}>Settings</Text>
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
        <Text style={styles.account}>Signed in as {accountEmail}</Text>
      ) : (
        <Text style={styles.accountMuted}>Not signed in — cloud sync is off until you log in.</Text>
      )}

      <View style={styles.links}>
        <Pressable style={styles.linkBtn} onPress={() => openUrl(`mailto:${STRIDE_DEVELOPER.email}`)}>
          <Text style={styles.linkText}>Email</Text>
        </Pressable>
        <Pressable style={styles.linkBtn} onPress={() => openUrl(STRIDE_DEVELOPER.github)}>
          <Text style={styles.linkText}>GitHub</Text>
        </Pressable>
        <Pressable style={styles.linkBtn} onPress={() => openUrl(STRIDE_DEVELOPER.linkedin)}>
          <Text style={styles.linkText}>LinkedIn</Text>
        </Pressable>
        <Pressable style={styles.linkBtn} onPress={() => openUrl(STRIDE_DEVELOPER.githubRepo)}>
          <Text style={styles.linkText}>Repo</Text>
        </Pressable>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Graph (Explore)</Text>
        <View style={styles.switchRow}>
          <Text style={styles.switchLbl}>Show habits</Text>
          <Switch
            value={graphSettings.showHabits !== false}
            onValueChange={(v) => patchGraph({ showHabits: v })}
            trackColor={{ true: colors.primaryMuted }}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLbl}>Show courses</Text>
          <Switch
            value={graphSettings.showCourses !== false}
            onValueChange={(v) => patchGraph({ showCourses: v })}
            trackColor={{ true: colors.primaryMuted }}
          />
        </View>
      </View>

      <Pressable style={styles.btn} onPress={signOutUser}>
        <Text style={styles.btnText}>{accountEmail ? "Sign out" : "Go to sign in"}</Text>
      </Pressable>

      <Pressable style={styles.btn} onPress={exportJson}>
        <Text style={styles.btnText}>Export data (share / console)</Text>
      </Pressable>
      <Pressable style={[styles.btn, styles.danger]} onPress={clear}>
        <Text style={styles.btnText}>Reset onboarding & cache</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#08080f" },
  content: { padding: 20, paddingBottom: 40 },
  h1: { fontFamily: fontFamily.extrabold, fontSize: 24, color: "#fff" },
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
  name: { fontSize: 16, fontFamily: fontFamily.bold, color: "#e2e8f0" },
  title: { fontSize: 13, fontFamily: fontFamily.regular, color: "#94a3b8", marginTop: 4, marginBottom: 4 },
  account: { fontSize: 13, fontFamily: fontFamily.semibold, color: "#a5b4fc", marginBottom: 8 },
  accountMuted: { fontSize: 12, fontFamily: fontFamily.regular, color: "#64748b", marginBottom: 8 },
  links: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 20 },
  linkBtn: {
    backgroundColor: "#141420",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.25)",
  },
  linkText: { color: "#a5b4fc", fontFamily: fontFamily.semibold, fontSize: 13 },
  btn: {
    backgroundColor: "#141420",
    padding: 14,
    borderRadius: radius.md,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.2)",
  },
  danger: { borderColor: "rgba(248,113,113,0.5)" },
  btnText: { color: "#a5b4fc", textAlign: "center", fontFamily: fontFamily.semibold },
  card: {
    backgroundColor: "#141420",
    borderRadius: radius.md,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "rgba(99,102,241,0.2)",
  },
  cardTitle: { fontFamily: fontFamily.bold, fontSize: 16, color: "#fff", marginBottom: 12 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  switchLbl: { fontFamily: fontFamily.regular, color: "#e2e8f0", fontSize: 14 },
});

