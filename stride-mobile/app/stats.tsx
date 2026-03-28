import React from "react";
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity } from "react-native";
import { useApp } from "../context/StateContext";
import { Ionicons } from "@expo/vector-icons";
import { ProgressRing } from "../components/ProgressRing";
import { useRouter } from "expo-router";

export default function StatsScreen() {
  const S = useApp();
  const router = useRouter();
  const { stats, bg, accent, t } = S;

  if (!stats) return null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={bg.text} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: bg.text }]}>{t.stats || "Statistics"}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.summaryRow}>
          <View style={[styles.statCard, { backgroundColor: bg.card, borderColor: bg.border }]}>
            <Text style={[styles.statVal, { color: accent }]}>{stats.tasksDoneToday}</Text>
            <Text style={[styles.statLabel, { color: bg.muted }]}>Today's Tasks</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: bg.card, borderColor: bg.border }]}>
            <Text style={[styles.statVal, { color: "#10b981" }]}>{stats.activeStreaks}</Text>
            <Text style={[styles.statLabel, { color: bg.muted }]}>Active Streaks</Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: bg.text, marginTop: 24 }]}>Course Progress</Text>
        {stats.courseProgress.map((cp: any) => (
          <View key={cp.id} style={[styles.courseRow, { backgroundColor: bg.card, borderColor: bg.border }]}>
            <ProgressRing progress={cp.percent} color={cp.color || accent} size={40} />
            <View style={styles.courseInfo}>
              <Text style={[styles.courseName, { color: bg.text }]}>{cp.name}</Text>
              <Text style={[styles.courseDetails, { color: bg.muted }]}>
                {cp.completed} / {cp.total} sessions
              </Text>
            </View>
          </View>
        ))}

        <Text style={[styles.sectionTitle, { color: bg.text, marginTop: 24 }]}>Habit History (7 Days)</Text>
        {stats.habitHist.map((hh: any) => (
          <View key={hh.id} style={[styles.statCard, { backgroundColor: bg.card, borderColor: bg.border, marginBottom: 10 }]}>
             <View style={styles.habitHeader}>
                <Text style={{ fontSize: 16 }}>{hh.icon}</Text>
                <Text style={[styles.habitName, { color: bg.text }]}>{hh.name}</Text>
                <Text style={{ color: accent, fontWeight: "bold" }}>{hh.completedCount}/7</Text>
             </View>
             <View style={styles.strip}>
                {hh.history.map((done: boolean, idx: number) => (
                  <View 
                    key={idx} 
                    style={[
                      styles.dot, 
                      { backgroundColor: done ? accent : bg.border, opacity: done ? 1 : 0.3 }
                    ]} 
                  />
                ))}
             </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    marginLeft: 12,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 12,
  },
  statCard: {
    flex: 1,
    padding: 16,
    borderRadius: 18,
    borderWidth: 1,
  },
  statVal: {
    fontSize: 24,
    fontWeight: "bold",
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 16,
    textTransform: "uppercase",
    letterSpacing: 1,
    opacity: 0.6,
  },
  courseRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
  },
  courseInfo: {
    flex: 1,
    marginLeft: 12,
  },
  courseName: {
    fontSize: 15,
    fontWeight: "600",
  },
  courseDetails: {
    fontSize: 12,
  },
  habitHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  habitName: {
    flex: 1,
    fontSize: 15,
    fontWeight: "600",
  },
  strip: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
