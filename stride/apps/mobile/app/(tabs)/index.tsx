import React, { useMemo } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Dimensions } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useStrideStore, useHabitStore, toDateKey } from "@stride/shared";
import { GlassCard } from "@/components/ui/GlassCard";
import { colors, fontFamily, radius, space } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import { ProgressOrbit } from "@/components/common/ProgressOrbit";

const { width } = Dimensions.get("window");

const QUICK_ACTIONS = [
  { id: "today", label: "My Day", icon: "calendar-check", color: colors.primary, path: "/tasks" },
  { id: "focus", label: "Focus", icon: "timer", color: colors.secondary, path: "/explore/pomodoro" },
  { id: "notes", label: "Notes", icon: "file-text", color: colors.accent, path: "/notes" },
  { id: "stats", label: "Stats", icon: "bar-chart-2", color: colors.warning, path: "/stats" },
];

export default function HomeDashboard() {
  const router = useRouter();
  const tasks = useStrideStore((s) => s.tasks);
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const habits = useStrideStore((s) => s.habits);
  const progress = useStrideStore((s) => s.progress);
  
  const today = toDateKey();

  const stats = useMemo(() => {
    const openTasks = tasks.filter(t => !t.done).length;
    const completedToday = tasks.filter(t => t.done && t.completedOn === today).length;

    const totalHabits = habitDefs.filter(h => !h.archived).length;
    const doneHabits = habitDefs.filter(h => habits[today]?.[h.id]).length;
    const habitPct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 0;

    const courseIds = Object.keys(progress);
    const coursePct = courseIds.length > 0
      ? Math.round(courseIds.reduce((acc, id) => acc + ((progress[id] as any)?.percent || 0), 0) / courseIds.length)
      : 0;

    return { openTasks, completedToday, habitPct, coursePct, totalHabits, doneHabits };
  }, [tasks, habitDefs, habits, progress, today]);

  const productivityScore = Math.round((stats.habitPct + stats.coursePct) / 2) || 0;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <View style={styles.topBar}>
        <View>
          <Text style={styles.welcome}>Welcome back,</Text>
          <Text style={styles.userName}>Stride Pro</Text>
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
          accentColor={colors.primary}
          label={`${productivityScore}%`}
          subLabel="Daily Productivity"
        />
        <View style={styles.floatingStats}>
           <GlassCard style={styles.floatStat}>
              <Text style={styles.floatVal}>{stats.doneHabits}/{stats.totalHabits}</Text>
              <Text style={styles.floatLab}>Habits</Text>
           </GlassCard>
           <GlassCard style={styles.floatStat}>
              <Text style={styles.floatVal}>{stats.completedToday}</Text>
              <Text style={styles.floatLab}>Done</Text>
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
            <Text style={styles.gridLabel}>{action.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Deep Focus</Text>
        <Pressable onPress={() => router.push("/tasks")}>
           <Text style={styles.seeAll}>See Plan</Text>
        </Pressable>
      </View>

      <GlassCard elevated style={styles.agendaCard}>
         <View style={styles.agendaHead}>
            <View style={styles.agendaIndicator} />
            <Text style={styles.agendaTitle}>Active Sessions</Text>
         </View>
         <View style={styles.agendaBody}>
            <View style={styles.agendaItem}>
                <View style={[styles.marker, { backgroundColor: colors.primary }]} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>Master React Native</Text>
                    <Text style={styles.itemSub}>Course · 3 items left</Text>
                </View>
                <LucideIcon name="chevron-right" size={16} color={colors.muted} />
            </View>
            <View style={styles.divider} />
            <View style={styles.agendaItem}>
                <View style={[styles.marker, { backgroundColor: colors.accent }]} />
                <View style={{ flex: 1 }}>
                    <Text style={styles.itemTitle}>Leg Day Gym Session</Text>
                    <Text style={styles.itemSub}>Task · High Priority</Text>
                </View>
                <LucideIcon name="chevron-right" size={16} color={colors.muted} />
            </View>
         </View>
      </GlassCard>

      <View style={styles.footer}>
         <Text style={styles.footerTxt}>Stay consistent. Stay focused.</Text>
         <View style={styles.dotRow}>
            <View style={styles.dot} />
            <View style={[styles.dot, { opacity: 0.3 }]} />
            <View style={[styles.dot, { opacity: 0.1 }]} />
         </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
});
