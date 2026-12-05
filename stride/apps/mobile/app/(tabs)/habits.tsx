import React, { useMemo, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, FlatList, Alert, Modal } from "react-native";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import {
  useHabitStore,
  toDateKey,
  longestStreakFromDates,
  getHabits,
  habitDoneAt,
  habitDoneDays,
  type HabitDefinition,
} from "@stride/shared";
import type { HabitDayMap } from "@stride/shared";
import {colors, fontFamily, radius, space, shadows, lazySheet, useTheme, accentStrongFor, accentTextOn, screenBg } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import IconPickerSheet from "@/components/common/IconPickerSheet";
import { NOTE_COLORS } from "@/constants/iconPool";
import { useT, useAccent } from "@/lib/prefs";
import { GlassCard } from "@/components/ui/GlassCard";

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

function Last7({ habitId, map }: { habitId: string; map: HabitDayMap }) { useTheme();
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

export default function HabitsScreen() { useTheme();
  const tr = useT();
  const accentC = useAccent();
  const { habitDefs, habits, toggleHabit, createHabit, updateHabit } = useHabitStore();
  const [name, setName] = useState("");
  const today = toDateKey();
  const habitMap = habits as HabitDayMap;
  const visible = useMemo(() => getHabits(habitDefs), [habitDefs]);
  const [editing, setEditing] = useState<HabitDefinition | null>(null);
  const [editName, setEditName] = useState("");
  const [iconPickerOpen, setIconPickerOpen] = useState(false);

  const add = () => {
    const v = name.trim();
    if (!v) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    createHabit({ id: `habit_${Date.now()}`, nameEn: v, color: colors.accent, iconKey: "flame" });
    setName("");
  };

  const renderHabit = ({ item: h }: { item: HabitDefinition }) => {
    const done = habitDoneAt(habitMap, h.id, today);
    const dates = habitDoneDays(habitMap, h.id);
    const byDay: Record<string, boolean> = Object.fromEntries(dates.map((d) => [d, true]));
    const best = longestStreakFromDates(dates);
    const cur = currentStreak(byDay);

    return (
      <GlassCard
        style={styles.card}
        onPress={() => {
          setEditing(h);
          setEditName(h.nameEn || h.name || "");
        }}
        onLongPress={() => {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          Alert.alert(tr("hbArchiveTitle"), tr("hbHideQ"), [
            { text: tr("hbCancel"), style: "cancel" },
            { text: tr("hbArchive"), style: "destructive", onPress: () => updateHabit(h.id, { archived: true }) },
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
            <LucideIcon name={h.iconKey || "flame"} size={22} color="#fff" />
          </LinearGradient>
          <View style={styles.cardInfo}>
            <Text style={styles.habitName} numberOfLines={1}>{h.nameEn || h.name}</Text>
            <View style={styles.streakBadge}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><LucideIcon name="flame" size={13} color={colors.accent} /><Text style={styles.streakTxt}>{"⁦"}{cur}{"⁩"} {tr("hbDayStreak")}</Text></View>
              <View style={styles.dotSeparator} />
              <Text style={styles.bestTxt}>{tr("hbBest")} {"⁦"}{best}{"⁩"}</Text>
            </View>
          </View>
          <Pressable
            onPress={() => {
              void Haptics.notificationAsync(
                done ? Haptics.NotificationFeedbackType.Warning : Haptics.NotificationFeedbackType.Success
              );
              toggleHabit(h.id, today, done, h.target);
            }}
            style={[styles.checkOuter, done && styles.checkOuterOn]}
          >
            {done ? <LucideIcon name="check" size={20} color="#fff" strokeWidth={4} /> : <View style={styles.checkInner} />}
          </Pressable>
        </View>
        <View style={styles.cardBottom}>
          <Text style={styles.historyLbl}>{tr("hbLast7")}</Text>
          <Last7 habitId={h.id} map={habitMap} />
        </View>
      </GlassCard>
    );
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={[colors.surface, colors.bg]} style={styles.hero}>
        <Text style={styles.heroTitle}>{tr("hbTitle")}</Text>
        <Text style={styles.heroSub}>{tr("hbSub")}</Text>
      </LinearGradient>

      <View style={styles.compose}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={tr("hbNew")}
          placeholderTextColor={colors.muted}
          style={styles.input}
          onSubmitEditing={add}
        />
        <Pressable onPress={add} style={styles.addWrap}>
          <LinearGradient colors={[accentStrongFor(accentC), accentStrongFor(accentC)]} style={styles.addBtn}>
            <Text style={[styles.addTxt, { color: accentTextOn(accentC) }]}>{tr("hbAdd")}</Text>
          </LinearGradient>
        </Pressable>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        ListEmptyComponent={
          <View style={styles.empty}>
            <LucideIcon name="flame" size={40} color={colors.muted} />
            <Text style={styles.emptyTitle}>{tr("hbEmpty")}</Text>
            <Text style={styles.emptySub}>{tr("hbEmptySub")}</Text>
          </View>
        }
        renderItem={renderHabit}
      />

      <Modal visible={Boolean(editing)} transparent animationType="slide">
        <View style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEditing(null)} />
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tr("hbEditor")}</Text>
            <TextInput
              value={editName}
              onChangeText={setEditName}
              placeholder={tr("hbNamePh")}
              placeholderTextColor={colors.muted}
              style={styles.modalInp}
            />
            <View style={styles.modalRow}>
              <Pressable style={styles.iconPickBtn} onPress={() => setIconPickerOpen(true)}>
                <LucideIcon name={editing?.iconKey || "flame"} size={18} color={editing?.color || colors.text} />
                <Text style={styles.iconPickTxt}>{tr("hbChangeIcon")}</Text>
              </Pressable>
              
              <View style={styles.modalSwatches}>
                {NOTE_COLORS.filter(c => c !== 'transparent').slice(0, 5).map(c => (
                  <Pressable
                    key={c}
                    onPress={() => {
                      if (editing) setEditing({ ...editing, color: c });
                      void Haptics.selectionAsync();
                    }}
                    style={[
                      styles.modalSwatch,
                      { backgroundColor: c },
                      editing?.color === c && styles.modalSwatchOn
                    ]}
                  />
                ))}
              </View>
              <Pressable
                style={styles.archiveBtn}
                onPress={() => {
                  if (!editing) return;
                  updateHabit(editing.id, { archived: true });
                  setEditing(null);
                }}
              >
                <Text style={styles.archiveTxt}>{tr("hbArchive")}</Text>
              </Pressable>
            </View>
            <Pressable
              style={styles.saveBtn}
              onPress={() => {
                if (!editing) return;
                const nameNext = editName.trim() || editing.nameEn || editing.name || "Habit";
                updateHabit(editing.id, { 
                  nameEn: nameNext, 
                  name: nameNext, 
                  color: editing.color,
                  iconKey: editing.iconKey
                });
                setEditing(null);
              }}
            >
              <Text style={styles.saveTxt}>{tr("hbSave")}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <IconPickerSheet
        visible={iconPickerOpen}
        current={editing?.iconKey || "flame"}
        onClose={() => setIconPickerOpen(false)}
        onSelect={(iconName) => {
          if (!editing) return;
          updateHabit(editing.id, { iconKey: iconName });
          setIconPickerOpen(false);
        }}
      />
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },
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
    padding: space.md,
    marginBottom: 16,
  },
  cardTop: { flexDirection: "row", alignItems: "center" },
  iconBlob: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: { flex: 1, marginLeft: 16 },
  habitName: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text },
  streakBadge: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  streakTxt: { fontFamily: fontFamily.bold, fontSize: 11, color: colors.warning, textTransform: "uppercase", letterSpacing: 0.5 },
  bestTxt: { fontFamily: fontFamily.medium, fontSize: 11, color: colors.muted, textTransform: "uppercase" },
  dotSeparator: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.mutedDark, marginHorizontal: 8 },
  checkOuter: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.white10,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
    backgroundColor: colors.white05,
  },
  checkInner: { width: 4, height: 4, borderRadius: 2, backgroundColor: colors.mutedDark },
  checkOuterOn: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
    ...shadows.md,
  },
  cardBottom: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.white05
  },
  historyLbl: { fontFamily: fontFamily.semibold, fontSize: 10, color: colors.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 8 },
  heatRow: { flexDirection: "row", gap: 6 },
  heatCell: {
    flex: 1,
    height: 6,
    borderRadius: 2,
    backgroundColor: colors.white10,
  },
  heatCellOn: { backgroundColor: colors.accent },
  empty: { alignItems: "center", paddingVertical: 40 },
  emptyEmoji: { fontSize: 40, marginBottom: 8 },
  emptyTitle: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text },
  emptySub: { fontFamily: fontFamily.regular, fontSize: 14, color: colors.muted, marginTop: 6, textAlign: "center", paddingHorizontal: 20 },
  modalWrap: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    paddingBottom: 28,
  },
  modalTitle: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text, marginBottom: 12 },
  modalInp: {
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontFamily: fontFamily.regular,
  },
  modalRow: { flexDirection: "row", marginTop: 12, gap: 10 },
  iconPickBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  iconPickTxt: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 13 },
  modalSwatch: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "transparent" },
  modalSwatchOn: { borderColor: "#fff" },
  modalSwatches: { flexDirection: "row", gap: 8, alignItems: "center" },
  archiveBtn: { justifyContent: "center", paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: "rgba(239,68,68,0.16)" },
  archiveTxt: { color: colors.danger, fontFamily: fontFamily.bold, fontSize: 12 },
  saveBtn: { marginTop: 12, backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: "center" },
  saveTxt: { color: "#fff", fontFamily: fontFamily.bold, fontSize: 14 },
}));

