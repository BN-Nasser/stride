import { View, Text, StyleSheet, ScrollView } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useStatsStore, useStrideStore } from "@stride/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { colors, fontFamily, radius, space } from "@/constants/theme";

export default function StatsScreen() {
  const summary = useStatsStore();
  const tasks = useStrideStore((s) => s.tasks);
  const done = tasks.filter((t) => t.done).length;
  const open = tasks.filter((t) => !t.done).length;
  const pct = summary.productivityScore;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <LinearGradient colors={["#12121c", "#08080f"]} style={styles.hero}>
        <Text style={styles.heroTitle}>Statistics</Text>
        <Text style={styles.heroSub}>Live summary from your local workspace</Text>
      </LinearGradient>

      <View style={styles.ringWrap}>
        <LinearGradient colors={[colors.primary, colors.accent]} style={styles.ringOuter}>
          <View style={styles.ringInner}>
            <Text style={styles.ringScore}>{pct}</Text>
            <Text style={styles.ringLabel}>Productivity</Text>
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
          <Text style={styles.cardLabel}>Open tasks</Text>
          <Text style={styles.cardVal}>{open}</Text>
        </GlassCard>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>Completed</Text>
          <Text style={styles.cardVal}>{done}</Text>
        </GlassCard>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>Notes</Text>
          <Text style={styles.cardVal}>{summary.notesCount}</Text>
        </GlassCard>
        <GlassCard style={styles.card}>
          <Text style={styles.cardLabel}>Habits today</Text>
          <Text style={styles.cardVal}>{summary.habitsCompletedToday}</Text>
        </GlassCard>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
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
});
