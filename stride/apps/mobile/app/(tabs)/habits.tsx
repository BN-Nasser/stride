import React, { useMemo, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, FlatList, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import {
  useHabitStore,
  toDateKey,
  longestStreakFromDates,
  getHabits,
  type HabitDefinition,
} from "@stride/shared";
import type { HabitDayMap } from "@stride/shared";
import { colors, fontFamily, radius, space } from "@/constants/theme";

function currentStreak(doneByDay: Record<string, boolean>): number {
  const d = new Date();
  let streak = 0;
  for (let i = 0; i < 400; i++) {
    const key = toDateKey(d);
    const done = doneByDay[key];
    if (done) {
      streak += 1;
      d.setDate(d.getDate() - 1);
    } else if (i === 0) {
      d.setDate(d.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function Last7({ habitId, map }: { habitId: string; map: HabitDayMap }) {
  const cells = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toDateKey(d);
    const on = Boolean(map[habitId]?.[key]);
    cells.push(<View key={key} style={[styles.heatCell, on && styles.heatCellOn]} />);
  }
  return <View style={styles.heatRow}>{cells}</View>;
}

export default function HabitsScreen() {
  const { habitDefs, habits, markHabitDone, createHabit, updateHabit } = useHabitStore();
  const [name, setName] = useState("");
  const today = toDateKey();
  const habitMap = habits as HabitDayMap;
  const visible = useMemo(() => getHabits(habitDefs), [habitDefs]);

  const add = () => {
    const v = name.trim();
    if (!v) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    createHabit({ id: `habit_${Date.now()}`, nameEn: v, color: colors.accent, iconKey: "flame" });
    setName("");
  };

  const renderHabit = ({ item: h }: { item: HabitDefinition }) => {
    const done = Boolean(habitMap?.[h.id]?.[today]);
    const byDay = habitMap[h.id] || {};
    const dates = Object.entries(byDay)
      .filter(([, v]) => v)
      .map(([d]) => d);
    const best = longestStreakFromDates(dates);
    const cur = currentStreak(byDay);

    return (
      <Pressable
        style={styles.card}
        onLongPress={() => {
          Alert.alert("Archive habit", `Hide "${h.nameEn || h.name}" from the list?`, [
            { text: "Cancel", style: "cancel" },
            { text: "Archive", onPress: () => updateHabit(h.id, { archived: true }) },
          ]);
        }}
      >
        <View style={styles.cardTop}>
          <LinearGradient
            colors={[h.color || colors.accent, colors.primary]}
            style={styles.iconBlob}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <Ionicons name="flame" size={20} color="#fff" />
          </LinearGradient>
          <View style={styles.cardInfo}>
            <Text style={styles.habitName}>{h.nameEn || h.name}</Text>
            <Text style={styles.streak}>
              🔥 {cur} day streak · best {best}
            </Text>
            <Last7 habitId={h.id} map={habitMap} />
          </View>
          <Pressable
            onPress={() => {
              void Haptics.notificationAsync(
                done ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Success
              );
              markHabitDone(h.id, today, !done);
            }}
            style={[styles.checkOuter, done && styles.checkOuterOn]}
          >
            {done ? <Ionicons name="checkmark" size={22} color="#fff" /> : null}
          </Pressable>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={["#12121c", "#08080f"]} style={styles.hero}>
        <Text style={styles.heroTitle}>Habits</Text>
        <Text style={styles.heroSub}>Daily check-ins, streaks, 7-day glance · long press to archive</Text>
      </LinearGradient>

      <View style={styles.compose}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="New habit name…"
          placeholderTextColor={colors.mutedDark}
          style={styles.input}
          onSubmitEditing={add}
        />
        <Pressable onPress={add} style={styles.addWrap}>
          <LinearGradient colors={[colors.accent, "#059669"]} style={styles.addBtn}>
            <Text style={styles.addTxt}>Add</Text>
          </LinearGradient>
        </Pressable>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🔥</Text>
            <Text style={styles.emptyTitle}>Start a streak</Text>
            <Text style={styles.emptySub}>Create your first habit — we will track today and the last 7 days.</Text>
          </View>
        }
        renderItem={renderHabit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.md },
  heroTitle: { fontFamily: fontFamily.extrabold, fontSize: 28, color: colors.text },
  heroSub: { fontFamily: fontFamily.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
  compose: { flexDirection: "row", gap: 10, paddingHorizontal: space.lg, marginBottom: 12 },
  input: {
    flex: 1,
    fontFamily: fontFamily.regular,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  addWrap: { borderRadius: radius.md, overflow: "hidden" },
  addBtn: { paddingHorizontal: 18, minHeight: 48, justifyContent: "center", alignItems: "center" },
  addTxt: { fontFamily: fontFamily.bold, color: "#fff", fontSize: 15 },
  listPad: { paddingHorizontal: space.lg, paddingBottom: 100 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space.md,
    marginBottom: 12,
  },
  cardTop: { flexDirection: "row", alignItems: "flex-start" },
  iconBlob: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1, marginLeft: 12 },
  habitName: { fontFamily: fontFamily.bold, fontSize: 17, color: colors.text },
  streak: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, marginTop: 4 },
  heatRow: { flexDirection: "row", gap: 4, marginTop: 10 },
  heatCell: {
    flex: 1,
    height: 10,
    borderRadius: 3,
    backgroundColor: colors.white10,
    maxWidth: 32,
  },
  heatCellOn: { backgroundColor: colors.accent },
  checkOuter: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.white10,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
  },
  checkOuterOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  empty: { alignItems: "center", paddingVertical: 40 },
  emptyEmoji: { fontSize: 40, marginBottom: 8 },
  emptyTitle: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text },
  emptySub: { fontFamily: fontFamily.regular, fontSize: 14, color: colors.muted, marginTop: 6, textAlign: "center", paddingHorizontal: 20 },
});
