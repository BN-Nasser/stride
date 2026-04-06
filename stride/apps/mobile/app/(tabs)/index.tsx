import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useStatsStore } from "@stride/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { colors, fontFamily, radius, space } from "@/constants/theme";

const ACTIONS: {
  href: "/tasks" | "/habits" | "/notes" | "/stats" | "/explore";
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  desc: string;
}[] = [
  { href: "/explore", label: "Explore", icon: "apps", desc: "Today, graph, courses, Pomodoro" },
  { href: "/tasks", label: "Tasks", icon: "list", desc: "Folders, tags, subtasks" },
  { href: "/habits", label: "Habits", icon: "flame", desc: "Streaks & archive (long press)" },
  { href: "/notes", label: "Notes", icon: "document-text", desc: "Folders v2 + search" },
  { href: "/stats", label: "Stats", icon: "stats-chart", desc: "Productivity snapshot" },
];

export default function HomeScreen() {
  const router = useRouter();
  const summary = useStatsStore();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <LinearGradient colors={["#1e1b4b", "#312e81", "#08080f"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.badge}>STRIDE</Text>
        <Text style={styles.headline}>Your life, organized</Text>
        <Text style={styles.sub}>Tasks, habits, notes — synced when you sign in.</Text>
        <View style={styles.scoreRow}>
          <View>
            <Text style={styles.scoreLabel}>Productivity</Text>
            <Text style={styles.scoreVal}>{summary.productivityScore}</Text>
          </View>
          <View style={styles.heroMetrics}>
            <Text style={styles.metricTiny}>Tasks {summary.tasksTotal}</Text>
            <Text style={styles.metricTiny}>Done today {summary.tasksDoneToday}</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.grid}>
        <GlassCard elevated style={styles.metricCard}>
          <Text style={styles.mLabel}>Tasks</Text>
          <Text style={styles.mVal}>{summary.tasksTotal}</Text>
        </GlassCard>
        <GlassCard elevated style={styles.metricCard}>
          <Text style={styles.mLabel}>Done today</Text>
          <Text style={styles.mVal}>{summary.tasksDoneToday}</Text>
        </GlassCard>
        <GlassCard elevated style={styles.metricCard}>
          <Text style={styles.mLabel}>Notes</Text>
          <Text style={styles.mVal}>{summary.notesCount}</Text>
        </GlassCard>
      </View>

      <Text style={styles.sectionTitle}>Jump in</Text>
      {ACTIONS.map((a) => (
        <Pressable
          key={a.href}
          onPress={() => {
            void Haptics.selectionAsync();
            router.push(a.href);
          }}
          style={({ pressed }) => [styles.actionRow, pressed && { opacity: 0.92 }]}
        >
          <LinearGradient colors={[colors.primaryMuted, "transparent"]} style={styles.actionIcon}>
            <Ionicons name={a.icon} size={22} color={colors.text} />
          </LinearGradient>
          <View style={styles.actionBody}>
            <Text style={styles.actionTitle}>{a.label}</Text>
            <Text style={styles.actionDesc}>{a.desc}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.mutedDark} />
        </Pressable>
      ))}

      <Pressable
        onPress={() => {
          void Haptics.selectionAsync();
          router.push("/settings");
        }}
        style={styles.settingsLink}
      >
        <Ionicons name="settings-outline" size={18} color={colors.primary} />
        <Text style={styles.settingsTxt}>Settings & developer</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: 120 },
  hero: {
    marginHorizontal: space.lg,
    marginTop: space.md,
    borderRadius: radius.xl,
    padding: space.xl,
    overflow: "hidden",
  },
  badge: {
    fontFamily: fontFamily.extrabold,
    fontSize: 12,
    letterSpacing: 4,
    color: "rgba(255,255,255,0.7)",
  },
  headline: { fontFamily: fontFamily.extrabold, fontSize: 26, color: "#fff", marginTop: 12 },
  sub: { fontFamily: fontFamily.regular, fontSize: 14, color: "rgba(255,255,255,0.75)", marginTop: 8, lineHeight: 20 },
  scoreRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 24,
  },
  scoreLabel: { fontFamily: fontFamily.medium, fontSize: 12, color: "rgba(255,255,255,0.7)" },
  scoreVal: { fontFamily: fontFamily.extrabold, fontSize: 42, color: "#fff", marginTop: 4 },
  heroMetrics: { alignItems: "flex-end", gap: 4 },
  metricTiny: { fontFamily: fontFamily.regular, fontSize: 12, color: "rgba(255,255,255,0.8)" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: space.lg, marginTop: space.lg },
  metricCard: { flex: 1, minWidth: "28%", padding: 14 },
  mLabel: { fontFamily: fontFamily.semibold, fontSize: 10, color: colors.muted, textTransform: "uppercase", letterSpacing: 0.5 },
  mVal: { fontFamily: fontFamily.extrabold, fontSize: 22, color: colors.text, marginTop: 6 },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 18,
    color: colors.text,
    marginHorizontal: space.lg,
    marginTop: space.xl,
    marginBottom: space.sm,
  },
  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: space.lg,
    padding: 14,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 10,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionBody: { flex: 1, marginLeft: 12 },
  actionTitle: { fontFamily: fontFamily.bold, fontSize: 16, color: colors.text },
  actionDesc: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, marginTop: 2 },
  settingsLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: space.lg,
    marginTop: space.lg,
    paddingVertical: 12,
  },
  settingsTxt: { fontFamily: fontFamily.semibold, fontSize: 15, color: colors.primary },
});
