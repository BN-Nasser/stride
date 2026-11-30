import { View, Text, StyleSheet, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useStatsStore, useStrideStore, normalizeHabitMap, doneSessionIndices } from "@stride/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { colors, fontFamily, radius, space, lazySheet, useTheme, screenBg } from "@/constants/theme";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { useSyncUi } from "@/lib/sync-ui";
import { useLang, useT } from "@/lib/prefs";

function useSyncCardLabel(): string {
  const ar = useLang() === "ar";
  const L = (en: string, a: string) => (ar ? a : en);
  const [signedIn, setSignedIn] = useState<boolean>(!!(auth as any)?.currentUser);
  useEffect(() => {
    try { return onAuthStateChanged(auth as any, (u) => setSignedIn(!!u)); } catch { return undefined; }
  }, []);
  const { status, pending, dirty, conflict } = useSyncUi();
  if (!signedIn) return L("Not signed in", "غير مسجل الدخول");
  if (conflict) return L("Paused: choose a version", "متوقفة: اختر نسخة");
  if (status === "error") return L("Sync failed", "فشلت المزامنة");
  if (pending || status === "pulling" || status === "saving") return L("Syncing", "جارٍ المزامنة");
  if (dirty) return L("Unsaved changes", "تغييرات غير محفوظة");
  return L("Synced", "تمت المزامنة");
}

export default function StatsScreen() { useTheme();
  const tr = useT();
  const syncLabel = useSyncCardLabel();
  const summary = useStatsStore();
  const tasks = useStrideStore((s) => s.tasks);
  const habits = useStrideStore((s) => s.habits);
  const courseDefs = useStrideStore((s) => s.courseDefs);
  const progress = useStrideStore((s) => s.progress);
  const done = tasks.filter((t) => t.done).length;
  const open = tasks.filter((t) => !t.done).length;
  const pct = summary.productivityScore;
  const totalSessions = courseDefs.reduce((n, c) => n + (c.sessions?.length || 0), 0);
  const doneSessions = courseDefs.reduce((n, c) => n + doneSessionIndices(progress[c.id]).filter((i) => i < (c.sessions?.length || 0)).length, 0);

  const last7 = Array.from({ length: 7 }).map((_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - idx));
    const key = d.toISOString().slice(0, 10);
    const dayDone = tasks.filter((t) => t.completedOn === key).length;
    const habitsDone = Object.values(normalizeHabitMap(habits)[key] || {}).filter((v) => v === true).length;
    return { key, val: dayDone + habitsDone };
  });
  const peak = Math.max(1, ...last7.map((x) => x.val));

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <LinearGradient colors={[colors.surface, colors.bg]} style={styles.hero}>
        <Text style={styles.heroTitle}>{tr("stTitle")}</Text>
        <Text style={styles.heroSub}>{tr("stSub")}</Text>
      </LinearGradient>

      <View style={styles.ringWrap}>
        <LinearGradient colors={[colors.primary, colors.accent]} style={styles.ringOuter}>
          <View style={styles.ringInner}>
            <Text style={styles.ringScore}>{pct}</Text>
            <Text style={styles.ringLabel}>{tr("stProductivity")}</Text>
          </View>
        </LinearGradient>
      </View>

      <View style={styles.barTrack}>
        <LinearGradient
          colors={[colors.primary, colors.secondary]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.barFill, { width: `${Math.min(100, Math.max(0, pct))}%` }]}
        />
      </View>

      <View style={styles.grid}>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>{tr("stOpenTasks")}</Text>
          <Text style={styles.cardVal}>{open}</Text>
        </GlassCard>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>{tr("stCompleted")}</Text>
          <Text style={styles.cardVal}>{done}</Text>
        </GlassCard>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>{tr("stNotes")}</Text>
          <Text style={styles.cardVal}>{summary.notesCount}</Text>
        </GlassCard>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>{tr("stHabitsToday")}</Text>
          <Text style={styles.cardVal}>{summary.habitsCompletedToday}</Text>
        </GlassCard>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>{tr("stCourseSessions")}</Text>
          <Text style={styles.cardVal}>
            {doneSessions}/{totalSessions}
          </Text>
        </GlassCard>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>{tr("stSyncStatus")}</Text>
          <Text style={styles.cardVal}>{syncLabel}</Text>
        </GlassCard>
      </View>

      <View style={styles.weekCard}>
        <Text style={styles.weekTitle}>{tr("hbLast7")}</Text>
        <View style={styles.weekBars}>
          {last7.map((d) => (
            <View key={d.key} style={styles.weekCol}>
              <View style={[styles.weekBar, { height: `${Math.max(8, Math.round((d.val / peak) * 100))}%` }]} />
              <Text style={styles.weekVal}>{d.val}</Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },
  content: { paddingBottom: 120 },
  hero: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.md },
  heroTitle: { fontFamily: fontFamily.extrabold, fontSize: 28, color: colors.text },
  heroSub: { fontFamily: fontFamily.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
  ringWrap: { alignItems: "center", marginTop: 8 },
  ringOuter: {
    padding: 4,
    borderRadius: 999,
  },
  ringInner: {
    width: 140,
    height: 140,
    borderRadius: 999,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  ringScore: { fontFamily: fontFamily.extrabold, fontSize: 44, color: colors.text },
  ringLabel: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.muted, marginTop: 4 },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.white10,
    marginHorizontal: space.xl,
    marginTop: 24,
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 4 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    paddingHorizontal: space.lg,
    marginTop: space.xl,
  },
  card: { flex: 1, minWidth: "42%", padding: 16 },
  cardLabel: { fontFamily: fontFamily.semibold, fontSize: 11, color: colors.muted, textTransform: "uppercase" },
  cardVal: { fontFamily: fontFamily.extrabold, fontSize: 26, color: colors.text, marginTop: 8 },
  weekCard: {
    marginTop: 16,
    marginHorizontal: space.lg,
    padding: 14,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  weekTitle: { fontFamily: fontFamily.bold, color: colors.text, fontSize: 14, marginBottom: 10 },
  weekBars: { height: 110, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 8 },
  weekCol: { flex: 1, alignItems: "center", justifyContent: "flex-end" },
  weekBar: { width: "100%", borderRadius: 6, backgroundColor: colors.primary },
  weekVal: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 11, marginTop: 4 },
}));

