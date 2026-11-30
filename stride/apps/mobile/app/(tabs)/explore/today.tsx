import { View, Text, StyleSheet, FlatList, Pressable } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useTaskStore, useHabitStore, toDateKey, getHabits, habitDoneAt, type StrideTask } from "@stride/shared";
import { colors, fontFamily, radius, space, lazySheet, useTheme, screenBg } from "@/constants/theme";
import { useT, useAccent } from "@/lib/prefs";

export default function TodayScreen() { useTheme();
  const tr = useT();
  const accent = useAccent();
  const { tasks, updateTask } = useTaskStore();
  const { habitDefs, habits, markHabitDone } = useHabitStore();
  const today = toDateKey();
  const habitMap = habits as Record<string, Record<string, boolean>>;

  const todayTasks = tasks.filter(
    (t) => !t.done && (t.dueDate === today || t.startDate === today)
  );

  const toggleTask = (t: StrideTask) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateTask(t.id, { done: !t.done, completedOn: !t.done ? today : null });
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={[accent + "55", colors.bg]} style={styles.hero}>
        <Text style={styles.heroTitle}>{today}</Text>
        <Text style={styles.heroSub}>{tr("tdHeroSub")}</Text>
      </LinearGradient>

      <Text style={styles.section}>{tr("tdTasks")} ({"⁦"}{todayTasks.length}{"⁩"})</Text>
      <FlatList
        data={todayTasks}
        keyExtractor={(i) => i.id}
        style={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>{tr("tdEmpty")}</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => toggleTask(item)} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: accent }, item.priority === "urgent" && { backgroundColor: colors.danger }]} />
            <Text style={styles.rowTitle}>{item.title}</Text>
            <Text style={styles.doneHint}>{tr("tdTap")}</Text>
          </Pressable>
        )}
      />

      <Text style={styles.section}>{tr("tdHabits")}</Text>
      <FlatList
        data={getHabits(habitDefs)}
        keyExtractor={(h) => h.id}
        scrollEnabled={false}
        renderItem={({ item: h }) => {
          const done = habitDoneAt(habitMap, h.id, today);
          return (
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                markHabitDone(h.id, today, !done);
              }}
              style={styles.hRow}
            >
              <Text style={styles.hName}>{h.nameEn || h.name}</Text>
              <Text style={[styles.hState, done && { color: colors.accent }]}>{done ? tr("tdDone") : tr("tdMark")}</Text>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },
  hero: { padding: space.lg },
  heroTitle: { fontFamily: fontFamily.extrabold, fontSize: 22, color: "#fff" },
  heroSub: { fontFamily: fontFamily.regular, fontSize: 13, color: "rgba(255,255,255,0.75)", marginTop: 6 },
  section: {
    fontFamily: fontFamily.bold,
    fontSize: 15,
    color: colors.text,
    marginHorizontal: space.lg,
    marginTop: 12,
    marginBottom: 8,
  },
  list: { maxHeight: 220, paddingHorizontal: space.lg },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    backgroundColor: colors.card,
    padding: 14,
    borderRadius: radius.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginRight: 10 },
  rowTitle: { flex: 1, fontFamily: fontFamily.semibold, color: colors.text, fontSize: 15 },
  doneHint: { fontFamily: fontFamily.regular, fontSize: 11, color: colors.muted },
  empty: { fontFamily: fontFamily.regular, color: colors.muted, paddingVertical: 16, paddingHorizontal: space.lg },
  hRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: space.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.white10,
  },
  hName: { fontFamily: fontFamily.medium, color: colors.text, fontSize: 15 },
  hState: { fontFamily: fontFamily.semibold, color: colors.muted, fontSize: 14 },
}));

