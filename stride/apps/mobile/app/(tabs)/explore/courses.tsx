import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useCourseStore, useStrideStore, flatSubsDeep, normalizeSubtasks, isCourseSessionFullyDone } from "@stride/shared";
import type { CourseDefinition, CourseSession } from "@stride/shared";
import { colors, fontFamily, radius, space } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import IconPickerSheet from "@/components/common/IconPickerSheet";

function sessionTree(sess: CourseSession) {
  return normalizeSubtasks((sess.subtasks ?? sess.subs ?? []) as unknown[]);
}

export default function CoursesScreen() {
  const { courseDefs, progress, toggleSessionSub, addSessionSub, createCourse, deleteCourse, addSession } =
    useCourseStore();
  const [editing, setEditing] = useState<CourseDefinition | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<string>(colors.primary);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [newCourseName, setNewCourseName] = useState("");
  const [newSubByKey, setNewSubByKey] = useState<Record<string, string>>({});
  const [sessionModalCourseId, setSessionModalCourseId] = useState<string | null>(null);
  const [sessionModalName, setSessionModalName] = useState("");

  const patchCourses = (fn: (c: CourseDefinition[]) => CourseDefinition[]) => {
    useStrideStore.setState((st) => ({ courseDefs: fn(st.courseDefs) }));
  };
  const setProgress = (fn: (p: Record<string, number>) => Record<string, number>) => {
    useStrideStore.setState((st) => ({ progress: fn(st.progress) }));
  };

  const toggleExp = (id: string) => setExpanded((e) => ({ ...e, [id]: !e[id] }));

  const advanceSession = (cid: string) => {
    const c = courseDefs.find((x) => x.id === cid);
    if (!c) return;
    const cur = progress[cid] ?? 0;
    if (cur >= c.sessions.length) return;
    if (!isCourseSessionFullyDone(courseDefs, cid, cur)) {
      Alert.alert("Session open", "Check off every item in the current session before advancing.");
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const nextIdx = cur + 1;
    setProgress((p) => ({ ...p, [cid]: nextIdx }));
    if (nextIdx >= c.sessions.length) {
      patchCourses((prev) =>
        prev.map((cd) => (cd.id === cid ? { ...cd, done: true, completedAt: Date.now() } : cd))
      );
    }
  };

  const addRootCourse = () => {
    const v = newCourseName.trim();
    if (!v) return;
    createCourse(v);
    setNewCourseName("");
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const commitSession = () => {
    const name = sessionModalName.trim();
    const cid = sessionModalCourseId;
    if (!cid || !name) return;
    addSession(cid, name);
    setSessionModalCourseId(null);
    setSessionModalName("");
  };

  const renderCourse = ({ item: c }: { item: CourseDefinition }) => {
    const open = expanded[c.id];
    const curIdx = Math.min(progress[c.id] ?? 0, Math.max(0, c.sessions.length - 1));
    return (
      <View style={styles.card}>
        <Pressable
          onPress={() => toggleExp(c.id)}
          onLongPress={() => {
            setEditing(c);
            setEditName(c.name || "");
            setEditColor(c.color || colors.primary);
          }}
          style={styles.cardHead}
        >
          <LinearGradient colors={[c.color || "#8b5cf6", "#4f46e5"]} style={styles.courseIcon}>
            <LucideIcon name={c.iconKey || "graduation-cap"} size={18} color="#fff" />
          </LinearGradient>
          <View style={styles.cardTitle}>
            <Text style={styles.courseName}>{c.name}</Text>
            <Text style={styles.meta}>
              {c.sessions.length} sessions · at session {curIdx + 1}
              {c.done ? " · completed" : ""}
            </Text>
          </View>
          <LucideIcon name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
        </Pressable>
        {open && (
          <View style={styles.body}>
            {c.sessions.map((sess, si) => {
              const tree = sessionTree(sess);
              const flat = flatSubsDeep(tree);
              const isCurrent = si === (progress[c.id] ?? 0);
              const keyBase = `${c.id}_${si}`;
              return (
                <View key={si} style={[styles.sess, isCurrent && styles.sessActive]}>
                  <Text style={styles.sessName}>{sess.name}</Text>
                  {flat.length === 0 ? (
                    <Text style={styles.emptySess}>No items — add below.</Text>
                  ) : (
                    flat.map((sub) => (
                      <Pressable
                        key={sub.id}
                        onPress={() => {
                          void Haptics.selectionAsync();
                          toggleSessionSub(c.id, si, sub.id);
                        }}
                        style={[styles.subRow, { paddingLeft: 12 + sub._depth * 14 }]}
                      >
                        <LucideIcon name={sub.done ? "check-square" : "square"} size={20} color={sub.done ? colors.accent : colors.muted} />
                        <Text style={[styles.subTxt, sub.done && styles.subDone]}>{sub.title}</Text>
                      </Pressable>
                    ))
                  )}
                  <View style={styles.addRow}>
                    <TextInput
                      placeholder="Add item…"
                      placeholderTextColor={colors.mutedDark}
                      style={styles.addInp}
                      value={newSubByKey[keyBase] ?? ""}
                      onChangeText={(t) => setNewSubByKey((m) => ({ ...m, [keyBase]: t }))}
                    />
                    <Pressable
                      onPress={() => {
                        const t = (newSubByKey[keyBase] || "").trim();
                        if (!t) return;
                        addSessionSub(c.id, si, t, null);
                        setNewSubByKey((m) => ({ ...m, [keyBase]: "" }));
                        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }}
                      style={styles.addBtn}
                    >
                      <Text style={styles.addBtnTxt}>Add</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
            <Pressable
              onPress={() => {
                setSessionModalCourseId(c.id);
                setSessionModalName("");
              }}
              style={styles.secondary}
            >
              <Text style={styles.secondaryTxt}>+ Add session</Text>
            </Pressable>
            <Pressable onPress={() => advanceSession(c.id)} style={styles.primary}>
              <Text style={styles.primaryTxt}>Complete current session & advance</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                Alert.alert("Delete course", `Remove "${c.name}"?`, [
                  { text: "Cancel", style: "cancel" },
                  { text: "Delete", style: "destructive", onPress: () => deleteCourse(c.id) },
                ]);
              }}
              style={styles.danger}
            >
              <Text style={styles.dangerTxt}>Delete course</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={styles.screen}>
      <View style={styles.compose}>
        <TextInput
          style={styles.inp}
          placeholder="New course name…"
          placeholderTextColor={colors.mutedDark}
          value={newCourseName}
          onChangeText={setNewCourseName}
        />
        <Pressable onPress={addRootCourse} style={styles.go}>
          <Text style={styles.goTxt}>Create</Text>
        </Pressable>
      </View>
      <FlatList
        data={courseDefs}
        keyExtractor={(c) => c.id}
        renderItem={renderCourse}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No courses yet — same data as desktop / web.</Text>}
      />

      <Modal visible={sessionModalCourseId !== null} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setSessionModalCourseId(null)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>New session</Text>
            <TextInput
              style={styles.modalInp}
              placeholder="Session name"
              placeholderTextColor={colors.mutedDark}
              value={sessionModalName}
              onChangeText={setSessionModalName}
            />
            <Pressable onPress={commitSession} style={styles.modalOk}>
              <Text style={styles.modalOkTxt}>Add</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={Boolean(editing)} transparent animationType="slide">
        <View style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEditing(null)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Course editor</Text>
            <TextInput
              style={styles.modalInp}
              placeholder="Course name"
              placeholderTextColor={colors.mutedDark}
              value={editName}
              onChangeText={setEditName}
            />
            <View style={styles.editorRow}>
              <Pressable style={styles.iconPickBtn} onPress={() => setIconPickerOpen(true)}>
                <LucideIcon name={editing?.iconKey || "graduation-cap"} size={17} color={colors.text} />
                <Text style={styles.iconPickTxt}>Icon</Text>
              </Pressable>
              <View style={styles.colorRow}>
                {["#3b82f6", "#8b5cf6", "#10b981", "#f97316", "#ef4444"].map((c) => (
                  <Pressable key={c} onPress={() => setEditColor(c)} style={[styles.colorDot, { backgroundColor: c, borderColor: editColor === c ? "#fff" : "transparent" }]} />
                ))}
              </View>
            </View>
            <Pressable
              onPress={() => {
                if (!editing) return;
                const name = editName.trim() || editing.name;
                useStrideStore.setState((st) => ({
                  courseDefs: st.courseDefs.map((x) => (x.id === editing.id ? { ...x, name, color: editColor } : x)),
                }));
                setEditing(null);
              }}
              style={styles.modalOk}
            >
              <Text style={styles.modalOkTxt}>Save</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <IconPickerSheet
        visible={iconPickerOpen}
        current={editing?.iconKey || "graduation-cap"}
        onClose={() => setIconPickerOpen(false)}
        onSelect={(iconName) => {
          if (!editing) return;
          useStrideStore.setState((st) => ({
            courseDefs: st.courseDefs.map((x) => (x.id === editing.id ? { ...x, iconKey: iconName } : x)),
          }));
          setIconPickerOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  compose: { flexDirection: "row", gap: 10, padding: space.lg, paddingBottom: 8 },
  inp: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.white10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.text,
    fontFamily: fontFamily.regular,
  },
  go: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 18, justifyContent: "center" },
  goTxt: { fontFamily: fontFamily.bold, color: "#fff" },
  list: { paddingHorizontal: space.lg, paddingBottom: 100 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 12,
    overflow: "hidden",
  },
  cardHead: { flexDirection: "row", alignItems: "center", padding: 14 },
  courseIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardTitle: { flex: 1, marginLeft: 12 },
  courseName: { fontFamily: fontFamily.bold, fontSize: 17, color: colors.text },
  meta: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, marginTop: 2 },
  body: { paddingHorizontal: 14, paddingBottom: 14, borderTopWidth: 1, borderTopColor: colors.white10 },
  sess: { marginTop: 12, padding: 10, borderRadius: radius.md, backgroundColor: colors.surface },
  sessActive: { borderWidth: 1, borderColor: colors.primaryMuted },
  sessName: { fontFamily: fontFamily.semibold, color: colors.text, marginBottom: 8 },
  emptySess: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, marginBottom: 8 },
  subRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6 },
  subTxt: { flex: 1, fontFamily: fontFamily.regular, color: colors.text, fontSize: 14 },
  subDone: { textDecorationLine: "line-through", color: colors.mutedDark },
  addRow: { flexDirection: "row", gap: 8, marginTop: 8 },
  addInp: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: colors.text,
    fontSize: 13,
    fontFamily: fontFamily.regular,
  },
  addBtn: { justifyContent: "center", paddingHorizontal: 12, backgroundColor: colors.primaryMuted, borderRadius: radius.sm },
  addBtnTxt: { fontFamily: fontFamily.semibold, color: colors.text, fontSize: 13 },
  secondary: { marginTop: 12, paddingVertical: 10, alignItems: "center" },
  secondaryTxt: { fontFamily: fontFamily.semibold, color: colors.secondary },
  primary: {
    marginTop: 8,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 12,
    alignItems: "center",
  },
  primaryTxt: { fontFamily: fontFamily.bold, color: "#fff" },
  danger: { marginTop: 10, alignItems: "center", paddingVertical: 8 },
  dangerTxt: { fontFamily: fontFamily.semibold, color: colors.danger },
  empty: { textAlign: "center", color: colors.muted, fontFamily: fontFamily.regular, marginTop: 24 },
  modalWrap: { flex: 1, justifyContent: "center", padding: 24 },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  modalBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text, marginBottom: 12 },
  modalInp: {
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    padding: 12,
    color: colors.text,
    fontFamily: fontFamily.regular,
    marginBottom: 14,
  },
  editorRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  iconPickBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  iconPickTxt: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 12 },
  colorRow: { flexDirection: "row", gap: 8, flex: 1, justifyContent: "flex-end" },
  colorDot: { width: 20, height: 20, borderRadius: 99, borderWidth: 2 },
  modalOk: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: "center" },
  modalOkTxt: { fontFamily: fontFamily.bold, color: "#fff" },
});
