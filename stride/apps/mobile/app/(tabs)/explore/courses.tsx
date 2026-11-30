import React, { useState, useMemo } from "react";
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
  ScrollView,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useCourseStore, useStrideStore, flatSubsDeep, normalizeSubtasks, isCourseSessionFullyDone, courseCursor, withSessionDone, courseWithCompletion, toDateKey, type CourseProgressMap } from "@stride/shared";
import type { CourseDefinition, CourseSession } from "@stride/shared";
import {colors, fontFamily, radius, space, lazySheet, useTheme, screenBg, accentStrongFor, accentTextOn } from "@/constants/theme";
import {useT, useAccent, useLang } from "@/lib/prefs";
import LucideIcon from "@/components/common/LucideIcon";
import IconPickerSheet from "@/components/common/IconPickerSheet";
import { GlassCard } from "@/components/ui/GlassCard";
import CourseActionsSheet from "@/components/courses/CourseActionsSheet";
import { useCourseActions } from "@/components/courses/useCourseActions";
import SessionTaskActionsSheet, { type SessionTaskTarget } from "@/components/courses/SessionTaskActionsSheet";

const ACCENTS = ["#6366F1", "#8B5CF6", "#10B981", "#F59E0B", "#EF4444"];

function sessionTree(sess: CourseSession) {
  return normalizeSubtasks((sess.subtasks ?? sess.subs ?? []) as unknown[]);
}

export default function CoursesScreen() { useTheme();
  const tr = useT();
  const accent = useAccent();
  const ar = useLang() === "ar";
  const courseActions = useCourseActions(ar);
  const [actionsForId, setActionsForId] = useState<string | null>(null);
  const [stTarget, setStTarget] = useState<SessionTaskTarget | null>(null);
  const { courseDefs, progress, toggleSessionSub, addSessionSub, createCourse, addSession } =
    useCourseStore();
  const [editing, setEditing] = useState<CourseDefinition | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<string>(colors.primary);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [sessExpanded, setSessExpanded] = useState<Record<string, boolean>>({});
  const [newCourseName, setNewCourseName] = useState("");
  const [newSubByKey, setNewSubByKey] = useState<Record<string, string>>({});
  const [sessionModalCourseId, setSessionModalCourseId] = useState<string | null>(null);
  const [sessionModalName, setSessionModalName] = useState("");

  const patchCourses = (fn: (c: CourseDefinition[]) => CourseDefinition[]) => {
    useStrideStore.setState((st) => ({ courseDefs: fn(st.courseDefs) }));
  };
  const setProgress = (fn: (p: CourseProgressMap) => CourseProgressMap) => {
    useStrideStore.setState((st) => ({ progress: fn(st.progress) }));
  };

  const toggleExp = (id: string) => setExpanded((e) => ({ ...e, [id]: !e[id] }));
  const toggleSessExp = (id: string) => setSessExpanded((e) => ({ ...e, [id]: !e[id] }));

  const advanceSession = (cid: string) => {
    const c = courseDefs.find((x) => x.id === cid);
    if (!c) return;
    const curIdx = courseCursor(progress[cid], c.sessions.length);
    
    if (!isCourseSessionFullyDone(courseDefs, cid, curIdx)) {
      Alert.alert(tr("crInProgress"), tr("crFinishFirst"));
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Keep desktop's shape: progress[cid] is the list of finished session indices (legacy numbers are normalised).
    const nextDone = withSessionDone(progress[cid], curIdx, true);
    setProgress((p) => ({ ...p, [cid]: nextDone }));
    patchCourses((prev) => prev.map((cd) => (cd.id === cid ? courseWithCompletion(cd, nextDone, toDateKey()) : cd)));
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
    const curIdx = Math.min(courseCursor(progress[c.id], c.sessions.length), Math.max(0, c.sessions.length - 1));
    
    let totalItems = 0;
    let doneItems = 0;
    c.sessions.forEach(s => {
      const tree = sessionTree(s);
      const flat = flatSubsDeep(tree);
      totalItems += flat.length || 1;
      doneItems += flat.filter((x: any) => x.done).length || ((s as any).done ? 1 : 0);
    });
    const totalPct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

    return (
      <GlassCard elevated style={styles.card}>
        <Pressable
          onPress={() => toggleExp(c.id)}
          onLongPress={() => {
            if (c.locked) return;
            setEditing(c);
            setEditName(c.name || "");
            setEditColor(c.color || colors.primary);
          }}
          style={styles.cardHead}
        >
          <LinearGradient colors={[c.color || colors.primary, colors.secondary]} style={styles.courseIcon}>
            <LucideIcon name={c.iconKey || "graduation-cap"} size={22} color="#fff" />
          </LinearGradient>
          <View style={styles.cardTitle}>
            <Text style={styles.courseName}>{c.name}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.metaText}>{"⁦"}{totalPct}{"⁩"}% {tr("crComplete")}</Text>
              <Text style={styles.metaDot}>•</Text>
              <Text style={styles.metaText}>{"⁦"}{c.sessions.length}{"⁩"} {tr("crSessionsWord")}</Text>
            </View>
          </View>
          {c.locked ? <LucideIcon name="lock" size={16} color={colors.muted} /> : null}
          <Pressable onPress={() => setActionsForId(c.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Course actions">
            <LucideIcon name="more-horizontal" size={20} color={colors.muted} />
          </Pressable>
          <LucideIcon name={open ? "chevron-up" : "chevron-down"} size={20} color={colors.muted} />
        </Pressable>

        <View style={styles.outerProgressContainer}>
            <View style={[styles.outerProgressBar, { width: `${totalPct}%`, backgroundColor: c.color || colors.primary }]} />
        </View>

        {open && (
          <View style={styles.body}>
            {c.sessions.map((sess, si) => {
              const tree = sessionTree(sess);
              const flat = flatSubsDeep(tree);
              const isCurrent = si === curIdx;
              const sessId = `${c.id}_${si}`;
              const sessOpen = sessExpanded[sessId] || isCurrent;
              const sessionColor = ACCENTS[si % ACCENTS.length];
              
              const sessDone = flat.length > 0 ? flat.every((f: any) => f.done) : (sess as any).done;

              return (
                <View key={si} style={[styles.sessContainer, isCurrent && { borderColor: sessionColor + "44", borderWidth: 1 }]}>
                  <Pressable style={styles.sessHeader} onPress={() => toggleSessExp(sessId)}>
                    <View style={[styles.sessIndicator, { backgroundColor: sessDone ? colors.accent : sessionColor }]}>
                      {sessDone ? <LucideIcon name="check" size={12} color="#fff" /> : <Text style={styles.sessNum}>{si + 1}</Text>}
                    </View>
                    <Text style={[styles.sessName, sessDone && styles.textMuted]}>{sess.name}</Text>
                    {isCurrent && <View style={[styles.currBadge, { backgroundColor: sessionColor }]}><Text style={styles.currBadgeTxt}>{tr("crCurrent")}</Text></View>}
                    <Pressable onPress={() => setStTarget({ kind: "session", courseId: c.id, si })} hitSlop={10} accessibilityRole="button" accessibilityLabel="Session actions">
                      <LucideIcon name="more-horizontal" size={16} color={colors.mutedDark} />
                    </Pressable>
                    <LucideIcon name={sessOpen ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedDark} />
                  </Pressable>

                  {sessOpen && (
                    <View style={styles.sessBody}>
                      {flat.length === 0 ? (
                        <Text style={styles.emptySess}>{tr("crNoItems")}</Text>
                      ) : (
                        flat.map((sub) => (
                          <Pressable
                            key={sub.id}
                            onPress={() => {
                              void Haptics.selectionAsync();
                              toggleSessionSub(c.id, si, sub.id);
                            }}
                            onLongPress={() => setStTarget({ kind: "task", courseId: c.id, si, taskId: sub.id, title: sub.title, topLevel: sub._depth === 0 })}
                            style={[styles.subRow, { paddingLeft: 8 + sub._depth * 14 }]}
                          >
                            <LucideIcon 
                                name={sub.done ? "check-circle-2" : "circle"} 
                                size={20} 
                                color={sub.done ? colors.accent : colors.muted} 
                            />
                            <Text style={[styles.subTxt, sub.done && styles.subDone]}>{sub.title}</Text>
                          </Pressable>
                        ))
                      )}
                      
                      {isCurrent && (
                        <View style={styles.addRow}>
                            <TextInput
                            placeholder={tr("crAddTaskPh")}
                            placeholderTextColor={colors.muted}
                            style={styles.addInp}
                            value={newSubByKey[sessId] ?? ""}
                            onChangeText={(t) => setNewSubByKey((m) => ({ ...m, [sessId]: t }))}
                            />
                            <Pressable
                            onPress={() => {
                                const t = (newSubByKey[sessId] || "").trim();
                                if (!t) return;
                                addSessionSub(c.id, si, t, null);
                                setNewSubByKey((m) => ({ ...m, [sessId]: "" }));
                                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                            }}
                            style={[styles.addBtn, { backgroundColor: sessionColor }]}
                            >
                            <LucideIcon name="plus" size={18} color="#fff" />
                            </Pressable>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              );
            })}

            <View style={styles.courseActions}>
                <Pressable
                onPress={() => {
                    if (c.locked) { Alert.alert(ar ? "المقرر مقفل" : "Course is locked", ar ? "افتح القفل لإضافة جلسة." : "Unlock the course to add a session."); return; }
                    setSessionModalCourseId(c.id);
                    setSessionModalName("");
                }}
                style={styles.actionBtnSecondary}
                >
                <LucideIcon name="plus-circle" size={16} color={accent} />
                <Text style={styles.secondaryTxt}>{tr("crAddSession")}</Text>
                </Pressable>

                <Pressable onPress={() => advanceSession(c.id)} style={styles.actionBtnPrimary}>
                    <LucideIcon name="arrow-right-circle" size={18} color="#fff" />
                    <Text style={styles.primaryTxt}>{tr("crAdvance")}</Text>
                </Pressable>

                <Pressable
                onPress={() => {
                    if (c.locked) { Alert.alert(ar ? "المقرر مقفل" : "Course is locked", ar ? "افتح القفل لحذفه." : "Unlock the course to delete it."); return; }
                    Alert.alert(tr("crDeleteCourse"), tr("crRemoveQ") + (ar ? "\n\nسيتم أيضًا حذف تقدم هذا المقرر نهائيًا." : "\n\nThis course's progress is deleted with it and cannot be restored."), [
                    { text: tr("hbCancel"), style: "cancel" },
                    { text: tr("ntDelete"), style: "destructive", onPress: () => courseActions.remove(c.id) },
                    ]);
                }}
                style={styles.actionBtnDanger}
                >
                    <LucideIcon name="trash-2" size={16} color={colors.danger} />
                </Pressable>
            </View>
          </View>
        )}
      </GlassCard>
    );
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={[colors.bg, colors.surface]} style={styles.topSection}>
        <Text style={styles.headerTitle}>{tr("crHeader")}</Text>
        <Text style={styles.headerSub}>{tr("crSub")}</Text>
        <View style={styles.compose}>
            <TextInput
            style={styles.inp}
            placeholder={tr("crCoursePh")}
            placeholderTextColor={colors.muted}
            value={newCourseName}
            onChangeText={setNewCourseName}
            />
            <Pressable onPress={addRootCourse} style={[styles.go, { backgroundColor: accentStrongFor(accent) }]}>
                <LucideIcon name="plus" size={24} color={accentTextOn(accent)} />
            </Pressable>
        </View>
      </LinearGradient>

      <FlatList
        data={courseDefs}
        keyExtractor={(c) => c.id}
        renderItem={renderCourse}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
            <View style={styles.emptyContainer}>
                <LucideIcon name="book-open" size={48} color={colors.mutedDark} />
                <Text style={styles.empty}>{tr("crEmpty")}</Text>
            </View>
        }
      />

      <Modal visible={sessionModalCourseId !== null} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setSessionModalCourseId(null)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{tr("crNewSession")}</Text>
            <TextInput
              style={styles.modalInp}
              placeholder={tr("crSessionPh")}
              placeholderTextColor={colors.muted}
              value={sessionModalName}
              onChangeText={setSessionModalName}
              autoFocus
            />
            <Pressable onPress={commitSession} style={[styles.modalOk, { backgroundColor: accentStrongFor(accent) }]}>
              <Text style={[styles.modalOkTxt, { color: accentTextOn(accent) }]}>{tr("crCreateSession")}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={Boolean(editing)} transparent animationType="slide">
        <View style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setEditing(null)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{tr("crSettings")}</Text>
            <TextInput
              style={styles.modalInp}
              placeholder={tr("crCourseNamePh")}
              placeholderTextColor={colors.muted}
              value={editName}
              onChangeText={setEditName}
            />
            <View style={styles.editorRow}>
              <Pressable style={styles.iconPickBtn} onPress={() => setIconPickerOpen(true)}>
                <LucideIcon name={editing?.iconKey || "graduation-cap"} size={17} color={colors.text} />
                <Text style={styles.iconPickTxt}>{tr("hbChangeIcon")}</Text>
              </Pressable>
              <View style={styles.colorRow}>
                {ACCENTS.map((c) => (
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
              style={[styles.modalOk, { backgroundColor: accentStrongFor(accent) }]}
            >
              <Text style={[styles.modalOkTxt, { color: accentTextOn(accent) }]}>{tr("crSaveChanges")}</Text>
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
      <SessionTaskActionsSheet
        visible={!!stTarget}
        target={stTarget}
        courses={courseDefs}
        ar={ar}
        actions={courseActions}
        onClose={() => setStTarget(null)}
      />
      <CourseActionsSheet
        visible={!!actionsForId}
        course={courseDefs.find((x) => x.id === actionsForId) ?? null}
        index={courseDefs.findIndex((x) => x.id === actionsForId)}
        count={courseDefs.length}
        ar={ar}
        actions={courseActions}
        onClose={() => setActionsForId(null)}
        onEdit={(c) => { setEditing(c); setEditName(c.name || ""); setEditColor(c.color || colors.primary); }}
        onDelete={(c) => Alert.alert(tr("crDeleteCourse"), tr("crRemoveQ") + (ar ? "\n\nسيتم أيضًا حذف تقدم هذا المقرر نهائيًا." : "\n\nThis course's progress is deleted with it and cannot be restored."), [
          { text: tr("hbCancel"), style: "cancel" },
          { text: tr("ntDelete"), style: "destructive", onPress: () => courseActions.remove(c.id) },
        ])}
      />
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },
  topSection: { padding: space.lg, paddingTop: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerTitle: { fontFamily: fontFamily.extrabold, fontSize: 28, color: colors.text, letterSpacing: -1 },
  headerSub: { fontFamily: fontFamily.medium, fontSize: 14, color: colors.muted, marginTop: 4 },
  compose: { flexDirection: "row", gap: 10, marginTop: 24, marginBottom: 10 },
  inp: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.white10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.text,
    fontFamily: fontFamily.regular,
    fontSize: 16,
  },
  go: { backgroundColor: colors.primary, width: 54, height: 54, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  list: { padding: space.lg, paddingBottom: 120 },
  card: {
    marginBottom: 16,
    overflow: "hidden",
  },
  cardHead: { flexDirection: "row", alignItems: "center", padding: 16 },
  courseIcon: { width: 48, height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  cardTitle: { flex: 1, marginLeft: 16 },
  courseName: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  metaText: { fontFamily: fontFamily.semibold, fontSize: 12, color: colors.muted },
  metaDot: { color: colors.mutedDark, fontSize: 10 },
  outerProgressContainer: { height: 4, backgroundColor: "rgba(255,255,255,0.05)", width: "100%" },
  outerProgressBar: { height: "100%" },
  body: { padding: 12 },
  sessContainer: { 
    backgroundColor: "rgba(255,255,255,0.03)", 
    borderRadius: radius.md, 
    marginBottom: 8,
    overflow: "hidden"
  },
  sessHeader: { flexDirection: "row", alignItems: "center", padding: 12, gap: 12 },
  sessIndicator: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  sessNum: { color: "#fff", fontFamily: fontFamily.bold, fontSize: 11 },
  sessName: { flex: 1, fontFamily: fontFamily.bold, fontSize: 15, color: colors.text },
  currBadge: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, marginRight: 8 },
  currBadgeTxt: { color: "#fff", fontFamily: fontFamily.extrabold, fontSize: 9 },
  sessBody: { paddingHorizontal: 12, paddingBottom: 12, borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.05)", paddingTop: 8 },
  subRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  subTxt: { flex: 1, fontFamily: fontFamily.medium, color: colors.text, fontSize: 14 },
  subDone: { textDecorationLine: "line-through", color: colors.mutedDark },
  addRow: { flexDirection: "row", gap: 8, marginTop: 10, paddingHorizontal: 4 },
  addInp: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.03)",
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
    fontFamily: fontFamily.regular,
  },
  addBtn: { width: 40, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center" },
  courseActions: { flexDirection: "row", gap: 8, marginTop: 12, paddingHorizontal: 4 },
  actionBtnPrimary: { flex: 1, height: 44, borderRadius: radius.md, backgroundColor: colors.accent, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  actionBtnSecondary: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: 16, height: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  actionBtnDanger: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: "rgba(239, 68, 68, 0.1)", alignItems: "center", justifyContent: "center" },
  primaryTxt: { fontFamily: fontFamily.bold, color: "#fff", fontSize: 14 },
  secondaryTxt: { fontFamily: fontFamily.bold, color: colors.text, fontSize: 14 },
  textMuted: { color: colors.mutedDark },
  emptyContainer: { alignItems: "center", justifyContent: "center", marginTop: 60, paddingHorizontal: 40 },
  empty: { textAlign: "center", color: colors.muted, fontFamily: fontFamily.medium, marginTop: 16, lineHeight: 22 },
  modalWrap: { flex: 1, justifyContent: "center", padding: 24 },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.8)" },
  modalBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: space.xl,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalTitle: { fontFamily: fontFamily.extrabold, fontSize: 22, color: colors.text, marginBottom: 16 },
  modalInp: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: radius.md,
    padding: 16,
    color: colors.text,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: colors.white10
  },
  editorRow: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 20 },
  iconPickBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border
  },
  iconPickTxt: { color: colors.text, fontFamily: fontFamily.bold, fontSize: 14 },
  colorRow: { flexDirection: "row", gap: 10, flex: 1, justifyContent: "flex-end" },
  colorDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 3 },
  modalOk: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 16, alignItems: "center" },
  modalOkTxt: { fontFamily: fontFamily.bold, color: colors.onAccent, fontSize: 16 },
  emptySess: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.mutedDark, textAlign: "center", marginVertical: 10 }
}));

