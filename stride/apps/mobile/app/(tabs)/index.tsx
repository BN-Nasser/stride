import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useStrideStore, useHabitStore, toDateKey, habitDoneAt } from "@stride/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import { ProgressOrbit } from "@/components/common/ProgressOrbit";
import { useT, useAccent } from "@/lib/prefs";

const { width } = Dimensions.get("window");

const QUICK_ACTIONS = [
  { id: "today", label: "myDay", icon: "calendar-check", get color() { return colors.primary; }, path: "/tasks" },
  { id: "focus", label: "focus", icon: "timer", get color() { return colors.secondary; }, path: "/explore/pomodoro" },
  { id: "notes", label: "tabNotes", icon: "file-text", get color() { return colors.accent; }, path: "/notes" },
  { id: "stats", label: "tabStats", icon: "bar-chart-2", get color() { return colors.warning; }, path: "/stats" },
];

export default function HomeDashboard() { useTheme();
  const router = useRouter();
  const t = useT();
  const accent = useAccent();
  const profileName = useStrideStore((s) => s.settings.profileDisplayName);
  const tasks = useStrideStore((s) => s.tasks);
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const habits = useStrideStore((s) => s.habits);
  const progress = useStrideStore((s) => s.progress);
  
  const today = toDateKey();

  const stats = useMemo(() => {
    const openTasks = tasks.filter(t => !t.done).length;
    const completedToday = tasks.filter(t => t.done && t.completedOn === today).length;

    const totalHabits = habitDefs.filter(h => !h.archived).length;
    const doneHabits = habitDefs.filter(h => habitDoneAt(habits, h.id, today)).length;
    const habitPct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 0;

    const courseIds = Object.keys(progress);
    const coursePct = courseIds.length > 0
      ? Math.round(courseIds.reduce((acc, id) => acc + ((progress[id] as any)?.percent || 0), 0) / courseIds.length)
      : 0;

    return { openTasks, completedToday, habitPct, coursePct, totalHabits, doneHabits };
  }, [tasks, habitDefs, habits, progress, today]);

  const focusTasks = useMemo(() => {
    const rank: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
    return tasks
      .filter((x) => !x.done)
      .sort((a, b) => (rank[a.priority ?? "medium"] ?? 2) - (rank[b.priority ?? "medium"] ?? 2))
      .slice(0, 3);
  }, [tasks]);

  const productivityScore = Math.round((stats.habitPct + stats.coursePct) / 2) || 0;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.welcome}>{t("welcome")}</Text>
          <Text style={styles.userName}>{profileName || "Stride"}</Text>
        </View>
        <Pressable onPress={() => router.push("/settings")} style={styles.avatarBtn}>
           <LucideIcon name="user" size={20} color={colors.text} />
        </Pressable>
      </View>

      <View style={styles.orbitContainer}>
        <ProgressOrbit
          size={width * 0.7}
          primaryPct={stats.habitPct}
          secondaryPct={stats.coursePct}
          accentColor={accent}
          label={`${productivityScore}%`}
          subLabel={t("dailyProductivity")}
        />
        <View style={styles.floatingStats}>
           <GlassCard style={styles.floatStat}>
              <Text style={styles.floatVal}>{stats.doneHabits}/{stats.totalHabits}</Text>
              <Text style={styles.floatLab}>{t("habitsLbl")}</Text>
           </GlassCard>
           <GlassCard style={styles.floatStat}>
              <Text style={styles.floatVal}>{stats.completedToday}</Text>
              <Text style={styles.floatLab}>{t("doneLbl")}</Text>
           </GlassCard>
        </View>
      </View>

      <View style={styles.actionGrid}>
        {QUICK_ACTIONS.map(action => (
          <Pressable 
            key={action.id} 
            style={styles.gridItem}
            onPress={() => {
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              router.push(action.path as any);
            }}
          >
            <View style={[styles.gridIcon, { backgroundColor: action.color + "15" }]}>
               <LucideIcon name={action.icon} size={24} color={action.color} />
            </View>
            <Text style={styles.gridLabel}>{t(action.label as any)}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>{t("deepFocus")}</Text>
        <Pressable onPress={() => router.push("/tasks")}>
           <Text style={styles.seeAll}>{t("seePlan")}</Text>
        </Pressable>
      </View>

      <GlassCard elevated style={styles.agendaCard}>
         <View style={styles.agendaHead}>
            <View style={styles.agendaIndicator} />
            <Text style={styles.agendaTitle}>{t("openTasksTitle")} · {stats.openTasks}</Text>
         </View>
         <View style={styles.agendaBody}>
            {focusTasks.length === 0 ? (
              <Text style={styles.itemSub}>{t("noOpenTasks")}</Text>
            ) : (
              focusTasks.map((task, idx) => (
                <React.Fragment key={task.id}>
                  {idx > 0 && <View style={styles.divider} />}
                  <Pressable style={styles.agendaItem} onPress={() => router.push("/tasks")}>
                    <View style={[styles.marker, { backgroundColor: task.priority === "urgent" || task.priority === "high" ? colors.danger : accent }]} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.itemTitle} numberOfLines={1}>{task.title}</Text>
                      <Text style={styles.itemSub}>
                        {task.priority === "urgent" ? t("prioUrgent") : task.priority === "high" ? t("prioHigh") : task.priority === "low" ? t("prioLow") : t("prioMed")}
                      </Text>
                    </View>
                    <LucideIcon name="chevron-right" size={16} color={colors.muted} />
                  </Pressable>
                </React.Fragment>
              ))
            )}
            {stats.openTasks > focusTasks.length ? (
              <>
                <View style={styles.divider} />
                <Pressable style={styles.agendaItem} onPress={() => router.push("/tasks")}>
                  <Text style={[styles.itemTitle, { flex: 1, color: accent }]}>{t("viewAllOpen").replace("{n}", String(stats.openTasks))}</Text>
                  <LucideIcon name="chevron-right" size={16} color={accent} />
                </Pressable>
              </>
            ) : null}
         </View>
      </GlassCard>

      <View style={styles.footer}>
         <Text style={styles.footerTxt}>{t("quote")}</Text>
         <View style={styles.dotRow}>
            <View style={styles.dot} />
            <View style={[styles.dot, { opacity: 0.3 }]} />
            <View style={[styles.dot, { opacity: 0.1 }]} />
         </View>
      </View>
    </ScrollView>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { paddingBottom: 100 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 24, paddingTop: 60, marginBottom: 20 },
  welcome: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.muted, textTransform: "uppercase", letterSpacing: 1 },
  userName: { fontFamily: fontFamily.extrabold, fontSize: 24, color: colors.text, marginTop: 2 },
  avatarBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  orbitContainer: { alignItems: "center", paddingVertical: 20, position: "relative" },
  floatingStats: { flexDirection: "row", gap: 15, position: "absolute", bottom: -10 },
  floatStat: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 16, alignItems: "center", shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 5 },
  floatVal: { fontFamily: fontFamily.extrabold, fontSize: 16, color: colors.text },
  floatLab: { fontFamily: fontFamily.medium, fontSize: 10, color: colors.muted, textTransform: "uppercase", marginTop: 2 },
  actionGrid: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 24, marginTop: 40, marginBottom: 30 },
  gridItem: { alignItems: "center", gap: 8 },
  gridIcon: { width: 60, height: 60, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.white10 },
  gridLabel: { fontFamily: fontFamily.bold, fontSize: 12, color: colors.text },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 24, marginBottom: 16 },
  sectionTitle: { fontFamily: fontFamily.extrabold, fontSize: 18, color: colors.text },
  seeAll: { fontFamily: fontFamily.bold, fontSize: 13, color: colors.primary },
  agendaCard: { marginHorizontal: 24, padding: 0, overflow: "hidden" },
  agendaHead: { flexDirection: "row", alignItems: "center", gap: 10, padding: 16, borderBottomWidth: 1, borderBottomColor: colors.white05 },
  agendaIndicator: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent },
  agendaTitle: { fontFamily: fontFamily.bold, fontSize: 14, color: colors.text },
  agendaBody: { padding: 8 },
  agendaItem: { flexDirection: "row", alignItems: "center", padding: 12, gap: 12 },
  marker: { width: 4, height: 24, borderRadius: 2 },
  itemTitle: { fontFamily: fontFamily.semibold, fontSize: 15, color: colors.text },
  itemSub: { fontFamily: fontFamily.medium, fontSize: 11, color: colors.muted, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.white05, marginHorizontal: 12 },
  footer: { alignItems: "center", marginTop: 40, gap: 12 },
  footerTxt: { fontFamily: fontFamily.medium, fontSize: 12, color: colors.mutedDark, letterSpacing: 0.5 },
  dotRow: { flexDirection: "row", gap: 6 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.mutedDark }
}));

