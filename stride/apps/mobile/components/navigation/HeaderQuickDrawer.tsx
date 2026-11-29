import React, { useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import { ProgressOrbit } from "@/components/common/ProgressOrbit";
import { useStrideStore, habitDoneAt, type StrideFolder } from "@stride/shared";
import { useT } from "@/lib/prefs";

type Props = {
  visible: boolean;
  onClose: () => void;
};

const NAV_ITEMS = [
  { id: "all_tasks", labelKey: "tkAllTasks", icon: "list-todo", path: "/tasks" },
  { id: "today", labelKey: "ft_today", icon: "calendar-days", path: "/tasks?filter=today" },
  { id: "notes", labelKey: "ntNotes", icon: "file-text", path: "/notes" },
  { id: "habits", labelKey: "tdHabits", icon: "flame", path: "/habits" },
  { id: "courses", labelKey: "exNavCourses", icon: "book-open", path: "/explore/courses" },
];

function flattenFolders(list: StrideFolder[], parentId: string | null, depth: number): { f: StrideFolder; depth: number }[] {
  const kids = list.filter((x) => x.parentId === parentId);
  const out: { f: StrideFolder; depth: number }[] = [];
  for (const f of kids) {
    out.push({ f, depth });
    out.push(...flattenFolders(list, f.id, depth + 1));
  }
  return out;
}

export function HeaderQuickDrawer({ visible, onClose }: Props) { useTheme();
  const tr = useT();
  const router = useRouter();
  const tasks = useStrideStore((s) => s.tasks);
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const progress = useStrideStore((s) => s.progress);
  const habits = useStrideStore((s) => s.habits);
  const folders = useStrideStore((s) => s.folders);

  const [foldersExp, setFoldersExp] = useState(true);

  const flatFolders = useMemo(() => flattenFolders(folders, null, 0), [folders]);

  const stats = useMemo(() => {
    const openTasks = tasks.filter(t => !t.done).length;
    const today = new Date().toISOString().slice(0, 10);
    const tasksToday = tasks.filter(t => !t.done && t.dueDate === today).length;

    const totalHabits = habitDefs.length;
    const doneHabits = habitDefs.filter(h => habitDoneAt(habits, h.id, today)).length;
    const habitPct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 0;

    const courseIds = Object.keys(progress);
    const coursePct = courseIds.length > 0
      ? Math.round(courseIds.reduce((acc, id) => acc + ((progress[id] as any)?.percent || 0), 0) / courseIds.length)
      : 0;

    return { openTasks, tasksToday, habitPct, coursePct };
  }, [tasks, habitDefs, habits, progress]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.wrap}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.drawer}>
          <ScrollView bounces={false} contentContainerStyle={styles.scrollContent}>
            <View style={styles.header}>
              <Text style={styles.title}>Stride Pro</Text>
              <Pressable onPress={onClose} style={styles.closeBtn}>
                <LucideIcon name="x" size={20} color={colors.muted} />
              </Pressable>
            </View>

            {/* Orbit Summary Section */}
            <View style={styles.orbitContainer}>
              <ProgressOrbit
                size={160}
                primaryPct={stats.habitPct}
                secondaryPct={stats.coursePct}
                label={`${stats.habitPct}%`}
                subLabel={tr("qdGoal")}
                accentColor={colors.accent}
              />
              <View style={styles.statsGrid}>
                <View style={styles.miniStat}>
                  <Text style={styles.miniStatVal}>{stats.openTasks}</Text>
                  <Text style={styles.miniStatLab}>{tr("qdOpenTasks")}</Text>
                </View>
                <View style={[styles.miniStat, { borderLeftWidth: 1, borderLeftColor: colors.white10 }]}>
                  <Text style={styles.miniStatVal}>{stats.tasksToday}</Text>
                  <Text style={styles.miniStatLab}>{tr("qdDueToday")}</Text>
                </View>
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{tr("qdQuickAccess")}</Text>
              {NAV_ITEMS.map((it) => (
                <Pressable
                  key={it.id}
                  style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
                  onPress={() => {
                    onClose();
                    router.push(it.path as any);
                  }}
                >
                  <View style={styles.iconBox}>
                    <LucideIcon name={it.icon} size={18} color={colors.text} />
                  </View>
                  <Text style={styles.rowTxt}>{tr(it.labelKey as any)}</Text>
                </Pressable>
              ))}
            </View>

            {/* Folders Section */}
            <View style={styles.section}>
              <Pressable style={styles.sectionHeader} onPress={() => setFoldersExp(!foldersExp)}>
                <Text style={styles.sectionTitle}>{tr("qdLifeFolders")}</Text>
                <LucideIcon name={foldersExp ? "chevron-up" : "chevron-down"} size={14} color={colors.muted} />
              </Pressable>
              
              {foldersExp && flatFolders.map(({ f, depth }) => (
                <Pressable
                  key={f.id}
                  style={({ pressed }) => [
                    styles.folderRow, 
                    { marginLeft: depth * 12 },
                    pressed && styles.rowPressed
                  ]}
                  onPress={() => {
                    onClose();
                    router.push(`/tasks?filter=${f.id}`);
                  }}
                >
                  <View style={[styles.folderDot, { backgroundColor: f.color || colors.primary }]} />
                  <Text style={styles.folderTxt} numberOfLines={1}>{f.name}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.footer}>
              <Pressable
                onPress={() => {
                  onClose();
                  router.push("/settings");
                }}
                style={styles.footerRow}
              >
                <LucideIcon name="settings" size={18} color={colors.muted} />
                <Text style={styles.footerRowTxt}>{tr("qdSettings")}</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = lazySheet(() => ({
  wrap: { flex: 1, flexDirection: "row", justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  drawer: {
    width: "82%",
    backgroundColor: colors.bg,
    borderLeftWidth: 1,
    borderLeftColor: colors.border,
  },
  scrollContent: { paddingTop: 54, paddingBottom: 60, paddingHorizontal: 20 },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  title: { color: colors.text, fontFamily: fontFamily.extrabold, fontSize: 22, letterSpacing: -0.5 },
  closeBtn: { padding: 4 },
  orbitContainer: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: "row",
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: colors.white10,
    width: "100%",
  },
  miniStat: { flex: 1, alignItems: "center", paddingVertical: 12 },
  miniStatVal: { color: colors.text, fontFamily: fontFamily.extrabold, fontSize: 18 },
  miniStatLab: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 10, textTransform: "uppercase" },
  section: { marginBottom: 24 },
  sectionHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  sectionTitle: {
    color: colors.muted,
    fontFamily: fontFamily.bold,
    fontSize: 12,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 8,
  },
  rowPressed: { backgroundColor: colors.cardHover, transform: [{ scale: 0.98 }] },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: colors.primaryMuted,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  rowTxt: { flex: 1, color: colors.text, fontFamily: fontFamily.semibold, fontSize: 15 },
  folderRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    marginBottom: 2,
  },
  folderDot: { width: 8, height: 8, borderRadius: 4, marginRight: 12 },
  folderTxt: { color: colors.text, fontFamily: fontFamily.medium, fontSize: 14 },
  footer: { borderTopWidth: 1, borderTopColor: colors.white10, paddingTop: 16 },
  footerRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  footerRowTxt: { color: colors.muted, fontFamily: fontFamily.medium, fontSize: 14 },
}));


