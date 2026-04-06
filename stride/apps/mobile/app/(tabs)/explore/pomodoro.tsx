import { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, fontFamily, radius, space } from "@/constants/theme";

const FOCUS_SEC = 25 * 60;
const BREAK_SEC = 5 * 60;

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function PomodoroScreen() {
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [left, setLeft] = useState(FOCUS_SEC);
  const [running, setRunning] = useState(false);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) {
      if (tick.current) clearInterval(tick.current);
      tick.current = null;
      return;
    }
    tick.current = setInterval(() => {
      setLeft((x) => {
        if (x <= 1) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setRunning(false);
          return 0;
        }
        return x - 1;
      });
    }, 1000);
    return () => {
      if (tick.current) clearInterval(tick.current);
    };
  }, [running]);

  const reset = (m: "focus" | "break") => {
    setRunning(false);
    setMode(m);
    setLeft(m === "focus" ? FOCUS_SEC : BREAK_SEC);
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={["#1e1b4b", "#08080f"]} style={styles.hero}>
        <Text style={styles.mode}>{mode === "focus" ? "Focus" : "Break"}</Text>
        <Text style={styles.timer}>{fmt(left)}</Text>
        <View style={styles.row}>
          <Pressable style={styles.chip} onPress={() => reset("focus")}>
            <Text style={styles.chipTxt}>25 min</Text>
          </Pressable>
          <Pressable style={styles.chip} onPress={() => reset("break")}>
            <Text style={styles.chipTxt}>5 min</Text>
          </Pressable>
        </View>
      </LinearGradient>
      <Pressable
        onPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          setRunning((r) => !r);
        }}
        style={styles.mainBtn}
      >
        <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.mainGrad}>
          <Text style={styles.mainTxt}>{running ? "Pause" : left === 0 ? "Restart" : "Start"}</Text>
        </LinearGradient>
      </Pressable>
      {left === 0 ? (
        <Pressable
          onPress={() => {
            const next = mode === "focus" ? "break" : "focus";
            reset(next);
          }}
          style={styles.switchBtn}
        >
          <Text style={styles.switchTxt}>{mode === "focus" ? "Start break" : "Start focus"}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: space.lg },
  hero: { borderRadius: radius.xl, padding: space.xl, alignItems: "center" },
  mode: { fontFamily: fontFamily.semibold, fontSize: 14, color: "rgba(255,255,255,0.8)", textTransform: "uppercase" },
  timer: { fontFamily: fontFamily.extrabold, fontSize: 56, color: "#fff", marginVertical: 16 },
  row: { flexDirection: "row", gap: 10 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  chipTxt: { fontFamily: fontFamily.medium, color: "#fff", fontSize: 13 },
  mainBtn: { marginTop: 32, borderRadius: radius.lg, overflow: "hidden" },
  mainGrad: { paddingVertical: 18, alignItems: "center" },
  mainTxt: { fontFamily: fontFamily.bold, fontSize: 18, color: "#fff" },
  switchBtn: { marginTop: 16, alignItems: "center", padding: 12 },
  switchTxt: { fontFamily: fontFamily.semibold, color: colors.accent, fontSize: 16 },
});
