import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  NativeModules,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as FileSystem from "expo-file-system";

const LATEST_URL =
  "https://github.com/BN-Nasser/stride-releases/releases/latest/download/latest.json";

type NativeCapture = {
  appVersion?: () => Promise<{ versionCode: number; versionName: string }>;
  installApk?: (path: string) => Promise<boolean>;
};

const Native = NativeModules.StrideCapture as NativeCapture | undefined;

type Latest = {
  versionCode: number;
  versionName: string;
  notes?: string;
  apkUrl: string;
  sha256?: string;
};

/**
 * In-app APK updater. OTA updates (expo-updates) ship JS; this ships a new binary. It reads the same latest.json the
 * release publishes, compares it with the build that is actually installed, and hands the downloaded APK to the
 * system installer. Nothing here runs unless the person taps.
 */
export function UpdateSection() {
  const [current, setCurrent] = useState<{ versionCode: number; versionName: string } | null>(null);
  const [latest, setLatest] = useState<Latest | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (Native?.appVersion) {
          const v = await Native.appVersion();
          if (alive) setCurrent(v);
        }
      } catch {
        // leave the current version unknown; the check still works
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const check = useCallback(async () => {
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch(LATEST_URL, { headers: { "Cache-Control": "no-cache" } });
      if (!res.ok) throw new Error("server said " + res.status);
      const j = (await res.json()) as Latest;
      setLatest(j);
      const mine = current?.versionCode ?? 0;
      setStatus(
        j.versionCode > mine
          ? "Version " + j.versionName + " (build " + j.versionCode + ") is available."
          : "This build is the latest one."
      );
    } catch (e: any) {
      setStatus("Could not check for updates. " + (e?.message ?? "unknown error"));
    } finally {
      setBusy(false);
    }
  }, [current]);

  const install = useCallback(async () => {
    if (!latest) return;
    if (Platform.OS !== "android") {
      Alert.alert("Android only", "Installing a build this way works on Android.");
      return;
    }
    if (!Native?.installApk) {
      Alert.alert("Not available", "This build cannot hand an APK to the installer.");
      return;
    }
    setBusy(true);
    setStatus("Downloading " + latest.versionName + "...");
    try {
      const target = (FileSystem.cacheDirectory ?? "") + "stride-update.apk";
      const dl = await FileSystem.downloadAsync(latest.apkUrl, target);
      if (dl.status !== 200) throw new Error("download failed (" + dl.status + ")");
      await Native.installApk(dl.uri);
      setStatus("Downloaded. Confirm the install in the system prompt.");
    } catch (e: any) {
      setStatus("Update failed. " + (e?.message ?? "unknown error"));
    } finally {
      setBusy(false);
    }
  }, [latest]);

  const newer = !!latest && latest.versionCode > (current?.versionCode ?? 0);

  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>App updates</Text>
      <Text style={styles.line}>
        {current ? "Installed: " + current.versionName + " (build " + current.versionCode + ")" : "Installed: unknown"}
      </Text>
      {status ? <Text style={styles.line}>{status}</Text> : null}
      <View style={styles.row}>
        <Pressable
          onPress={check}
          disabled={busy}
          style={({ pressed }) => [styles.btn, pressed && styles.btnPressed, busy && styles.btnDisabled]}
        >
          <Text style={styles.btnText}>Check for updates</Text>
        </Pressable>
        {newer ? (
          <Pressable
            onPress={install}
            disabled={busy}
            style={({ pressed }) => [styles.btn, styles.btnPrimary, pressed && styles.btnPressed, busy && styles.btnDisabled]}
          >
            <Text style={[styles.btnText, styles.btnPrimaryText]}>Download and install</Text>
          </Pressable>
        ) : null}
      </View>
      {busy ? <ActivityIndicator style={styles.spinner} color="#8b5cf6" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: 12 },
  title: { fontSize: 16, fontWeight: "600", color: "#e8e8ef", marginBottom: 6 },
  line: { fontSize: 13, color: "#a9a9bb", marginBottom: 4 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 },
  btn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, backgroundColor: "#2a2d3f" },
  btnPrimary: { backgroundColor: "#8b5cf6" },
  btnPressed: { opacity: 0.75 },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontSize: 14, fontWeight: "600", color: "#e8e8ef" },
  btnPrimaryText: { color: "#ffffff" },
  spinner: { marginTop: 10 },
});
