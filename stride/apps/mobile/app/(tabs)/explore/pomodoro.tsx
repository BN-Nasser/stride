import React, { useEffect, useRef, useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable, Animated, Dimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { colors, fontFamily, radius, space } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import { ProgressOrbit } from "@/components/common/ProgressOrbit";
import { GlassCard } from "@/components/ui/GlassCard";

const { width } = Dimensions.get("window");

const MODES = {
  focus: { label: "Deep Work", sec: 25 * 60, color: colors.primary, icon: "brain" },
  short: { label: "Short Break", sec: 5 * 60, color: colors.accent, icon: "coffee" },
  long: { label: "Long Break", sec: 15 * 60, color: colors.secondary, icon: "battery-charging" },
};

type ModeKey = keyof typeof MODES;

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function PomodoroProScreen() {
  const params = useLocalSearchParams();
  const initialMode = (params.mode as ModeKey) || "focus";
  const taskTitle = params.taskTitle as string | undefined;

  const [mode, setMode] = useState<ModeKey>(initialMode);
  const [left, setLeft] = useState(MODES[initialMode].sec);
  const [running, setRunning] = useState(false);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);

  const total = MODES[mode].sec;
  const pct = Math.round(((total - left) / total) * 100);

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

  const reset = (m: ModeKey) => {
    setRunning(false);
    setMode(m);
    setLeft(MODES[m].sec);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const toggle = () => {
    setRunning(!running);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={["#08080f", "#10101a"]} style={styles.bg} />
      
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Focus Mode</Text>
        {taskTitle && (
            <View style={styles.taskBadge}>
                <LucideIcon name="target" size={12} color={colors.primary} />
                <Text style={styles.taskTitle} numberOfLines={1}>{taskTitle}</Text>
            </View>
        )}
      </View>

      <View style={styles.orbitWrap}>
        <ProgressOrbit
          size={width * 0.8}
          primaryPct={pct}
          secondaryPct={pct > 0 ? 100 : 0}
          accentColor={MODES[mode].color}
          label={fmt(left)}
          subLabel={MODES[mode].label}
        />
      </View>

      <View style={styles.controls}>
        <View style={styles.modeTabs}>
          {(Object.keys(MODES) as ModeKey[]).map((mk) => (
            <Pressable
              key={mk}
              onPress={() => reset(mk)}
              style={[styles.modeTab, mode === mk && { backgroundColor: MODES[mk].color + "22", borderColor: MODES[mk].color }]}
            >
              <LucideIcon name={MODES[mk].icon as any} size={18} color={mode === mk ? MODES[mk].color : colors.muted} />
              <Text style={[styles.modeTabTxt, mode === mk && { color: colors.text, fontFamily: fontFamily.bold }]}>
                {mk.charAt(0).toUpperCase() + mk.slice(1)}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.mainActions}>
          <Pressable onPress={() => reset(mode)} style={styles.iconAction}>
             <LucideIcon name="rotate-ccw" size={24} color={colors.muted} />
          </Pressable>

          <Pressable onPress={toggle} style={[styles.playBtn, { backgroundColor: MODES[mode].color }]}>
             <LucideIcon name={running ? "pause" : "play"} size={32} color="#fff" />
          </Pressable>

          <Pressable onPress={() => {}} style={styles.iconAction}>
             <LucideIcon name="settings" size={24} color={colors.muted} />
          </Pressable>
        </View>
      </View>

      <GlassCard elevated style={styles.tipCard}>
         <LucideIcon name="zap" size={20} color={colors.warning} />
         <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>Deep Work Tip</Text>
            <Text style={styles.tipDesc}>Put your phone face down and focus on a single task for maximum efficiency.</Text>
         </View>
      </GlassCard>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  bg: { ...StyleSheet.absoluteFillObject },
  header: { paddingTop: 60, paddingHorizontal: 24, alignItems: "center" },
  headerTitle: { fontFamily: fontFamily.extrabold, fontSize: 24, color: colors.text, letterSpacing: -0.5 },
  taskBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.white05, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, marginTop: 12, maxWidth: "80%" },
  taskTitle: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.muted },
  orbitWrap: { flex: 1, justifyContent: "center", alignItems: "center" },
  controls: { paddingHorizontal: 24, paddingBottom: 40 },
  modeTabs: { flexDirection: "row", gap: 10, marginBottom: 32 },
  modeTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.white10, backgroundColor: colors.white05 },
  modeTabTxt: { fontFamily: fontFamily.semibold, fontSize: 13, color: colors.muted },
  mainActions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20 },
  playBtn: { 
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    alignItems: "center", 
    justifyContent: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  iconAction: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.white05, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.white10 },
  tipCard: { marginHorizontal: 24, marginBottom: 40, flexDirection: "row", gap: 16, padding: 16, alignItems: "center" },
  tipTitle: { fontFamily: fontFamily.bold, color: colors.text, fontSize: 15 },
  tipDesc: { fontFamily: fontFamily.medium, color: colors.muted, fontSize: 12, marginTop: 2, lineHeight: 18 },
});
