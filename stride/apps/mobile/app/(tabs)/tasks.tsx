import React, { useCallback, useMemo, useState } from "react";
import { FolderDrawer } from "@/components/tasks/FolderDrawer";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  FlatList,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Switch,
  Alert,
} from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import {
  useTaskStore,
  useStrideStore,
  toDateKey,
  calculateProgressDeep,
  type StrideTask,
  type TaskPriority,
  type SubtaskNode,
} from "@stride/shared";
import { colors, fontFamily, radius, space } from "@/constants/theme";

type FilterKey = "all" | "open" | "today" | "next7" | "inbox" | "done" | string; // string is for folderId

const PRIORITIES: TaskPriority[] = ["low", "medium", "high", "urgent"];

function priorityColor(p: TaskPriority): string {
  switch (p) {
    case "urgent":
      return colors.danger;
    case "high":
      return "#f59e0b";
    case "low":
      return colors.mutedDark;
    default:
      return colors.primary;
  }
}

function SubtaskTree({
  taskId,
  nodes,
  depth,
  onAddChild,
  onRemove,
  onMutate,
}: {
  taskId: string;
  nodes: SubtaskNode[];
  depth: number;
  onAddChild: (parentId: string | null) => void;
  onRemove: (subId: string) => void;
  onMutate: () => void;
}) {
  const { toggleSubtask } = useTaskStore();
  return (
    <>
      {nodes.map((n) => (
        <View key={n.id} style={{ marginLeft: depth * 12 }}>
          <View style={styles.subRow}>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                toggleSubtask(taskId, n.id);
                onMutate();
              }}
            >
              <Ionicons name={n.done ? "checkbox" : "square-outline"} size={20} color={n.done ? colors.accent : colors.muted} />
            </Pressable>
            <Text style={[styles.subTitle, n.done && styles.subDone]}>{n.title}</Text>
            <Pressable onPress={() => onAddChild(n.id)} hitSlop={6}>
              <Ionicons name="add-circle-outline" size={20} color={colors.secondary} />
            </Pressable>
            <Pressable
              onPress={() => {
                Alert.alert("Remove subtask", "Remove this item and its children?", [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Remove",
                    style: "destructive",
                    onPress: () => {
                      onRemove(n.id);
                      onMutate();
                    },
                  },
                ]);
              }}
              hitSlop={6}
            >
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            </Pressable>
          </View>
          {n.subtasks?.length ? (
            <SubtaskTree
              taskId={taskId}
              nodes={n.subtasks}
              depth={depth + 1}
              onAddChild={onAddChild}
              onRemove={onRemove}
              onMutate={onMutate}
            />
          ) : null}
        </View>
      ))}
    </>
  );
}

export default function TasksScreen() {
  const folders = useStrideStore((s) => s.folders);
  const { tasks, createTask, updateTask, deleteTask, addSubtask, toggleSubtask, removeSubtask } = useTaskStore();
  const [title, setTitle] = useState("");
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [modalTask, setModalTask] = useState<StrideTask | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [draftNote, setDraftNote] = useState("");
  const [draftTags, setDraftTags] = useState("");
  const [draftStart, setDraftStart] = useState("");
  const [draftDue, setDraftDue] = useState("");
  const [draftPriority, setDraftPriority] = useState<TaskPriority>("medium");
  const [draftFolderId, setDraftFolderId] = useState<string | undefined>(undefined);
  const [draftPinned, setDraftPinned] = useState(false);
  const [subParent, setSubParent] = useState<string | null>(null);
  const [subDraft, setSubDraft] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const today = toDateKey();
  
  // Calculate next7
  const next7Date = new Date();
  next7Date.setDate(next7Date.getDate() + 7);
  const next7 = next7Date.toISOString().slice(0, 10);

  const openModal = (t: StrideTask) => {
    void Haptics.selectionAsync();
    setModalTask(t);
    setDraftTitle(t.title);
    setDraftNote(t.note ?? "");
    setDraftTags((t.tags || []).join(", "));
    setDraftStart(t.startDate ?? "");
    setDraftDue(t.dueDate ?? "");
    setDraftPriority((t.priority as TaskPriority) || "medium");
    setDraftFolderId(t.folderId);
    setDraftPinned(Boolean(t.pinned));
    setSubParent(null);
    setSubDraft("");
  };

  const saveModal = () => {
    if (!modalTask) return;
    const tags = draftTags
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    updateTask(modalTask.id, {
      title: draftTitle.trim() || modalTask.title,
      note: draftNote,
      tags,
      startDate: draftStart.trim() || undefined,
      dueDate: draftDue.trim() || undefined,
      priority: draftPriority,
      folderId: draftFolderId,
      pinned: draftPinned,
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setModalTask(null);
  };

  const filtered = useMemo(() => {
    let list = tasks;
    const needle = q.trim().toLowerCase();
    if (needle) list = list.filter((t) => t.title.toLowerCase().includes(needle) || (t.note || "").toLowerCase().includes(needle));
    
    if (filter === "open") list = list.filter((t) => !t.done);
    else if (filter === "done") list = list.filter((t) => t.done);
    else if (filter === "today") list = list.filter((t) => !t.done && (t.dueDate === today || t.startDate === today));
    else if (filter === "next7") list = list.filter((t) => !t.done && (t.dueDate! >= today && t.dueDate! <= next7));
    else if (filter === "inbox") list = list.filter((t) => (!t.folderId || t.folderId === "my_life") && !t.done);
    else if (filter !== "all") list = list.filter((t) => t.folderId === filter && !t.done);

    return list;
  }, [tasks, q, filter, today, next7]);

  const add = () => {
    const v = title.trim();
    if (!v) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    createTask({
      title: v,
      folderId: folders[0]?.id ?? "my_life",
      priority: "medium",
      startDate: today,
      dueDate: today,
      tags: [],
      subtasks: [],
      done: false,
    });
    setTitle("");
  };

  const toggleDone = useCallback(
    (t: StrideTask) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      updateTask(t.id, { done: !t.done, completedOn: !t.done ? today : null });
    },
    [updateTask, today]
  );

  const currentFilterLabel = useMemo(() => {
    if (filter === "all") return "All Open";
    if (filter === "inbox") return "Inbox";
    if (filter === "today") return "Today";
    if (filter === "next7") return "Next 7 Days";
    if (filter === "done") return "Completed";
    const found = folders.find((f) => f.id === filter);
    return found ? found.name : "Tasks";
  }, [filter, folders]);

  const subProgress = modalTask ? calculateProgressDeep(modalTask.subtasks || []) : { done: 0, total: 0, pct: 0 };

  const refreshModalTask = () => {
    if (!modalTask) return;
    const t = useStrideStore.getState().tasks.find((x) => x.id === modalTask.id);
    if (t) setModalTask(t);
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={["#12121c", "#08080f"]} style={styles.hero}>
        <View style={styles.heroHeader}>
          <Text style={styles.heroTitle}>{currentFilterLabel}</Text>
          <Pressable onPress={() => setDrawerOpen(true)} style={styles.menuBtn}>
            <Ionicons name="menu" size={28} color={colors.text} />
          </Pressable>
        </View>
        <Text style={styles.heroSub}>Folders · tags · dates · nested subtasks (desktop parity)</Text>
      </LinearGradient>

      <View style={styles.compose}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Add a task…"
          placeholderTextColor={colors.mutedDark}
          style={styles.input}
          onSubmitEditing={add}
        />
        <Pressable onPress={add} style={styles.addBtn}>
          <LinearGradient colors={[colors.primary, colors.secondary]} style={styles.addGrad}>
            <Ionicons name="add" size={22} color="#fff" />
          </LinearGradient>
        </Pressable>
      </View>

      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="Search title & notes"
        placeholderTextColor={colors.mutedDark}
        style={styles.search}
      />



      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listPad}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📋</Text>
            <Text style={styles.emptyTitle}>Nothing here</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Swipeable
            renderLeftActions={() => (
              <Pressable style={styles.swipeLeft} onPress={() => toggleDone(item)}>
                <Ionicons name="checkmark-done" size={26} color="#fff" />
                <Text style={styles.swipeLbl}>Done</Text>
              </Pressable>
            )}
            renderRightActions={() => (
              <Pressable
                style={styles.swipeRight}
                onPress={() => {
                  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                  deleteTask(item.id);
                }}
              >
                <Ionicons name="trash-outline" size={24} color="#fff" />
                <Text style={styles.swipeLbl}>Delete</Text>
              </Pressable>
            )}
          >
            <Pressable onPress={() => openModal(item)} style={styles.row}>
              <View style={[styles.prioDot, { backgroundColor: priorityColor(item.priority as TaskPriority) }]} />
              <View style={styles.rowBody}>
                <Text style={[styles.rowTitle, item.done && styles.rowDone]} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.meta} numberOfLines={1}>
                  {(item.tags || []).join(" · ") || "No tags"}
                  {item.folderId ? ` · ${item.folderId}` : ""}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedDark} />
            </Pressable>
          </Swipeable>
        )}
      />

      <Modal visible={modalTask !== null} animationType="slide" transparent>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalOverlay}>
          <Pressable style={styles.modalBackdrop} onPress={() => setModalTask(null)} />
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.sheetTitle}>Task detail</Text>
              <Text style={styles.progressLbl}>
                Subtasks {subProgress.done}/{subProgress.total} ({subProgress.pct}%)
              </Text>
              <TextInput style={styles.sheetInp} value={draftTitle} onChangeText={setDraftTitle} placeholder="Title" />
              <TextInput
                style={[styles.sheetInp, styles.sheetMulti]}
                value={draftNote}
                onChangeText={setDraftNote}
                placeholder="Description / note"
                multiline
              />
              <Text style={styles.lbl}>Tags (comma separated)</Text>
              <TextInput style={styles.sheetInp} value={draftTags} onChangeText={setDraftTags} placeholder="work, deep" />
              <Text style={styles.lbl}>Dates (YYYY-MM-DD)</Text>
              <TextInput style={styles.sheetInp} value={draftStart} onChangeText={setDraftStart} placeholder="Start" />
              <TextInput style={styles.sheetInp} value={draftDue} onChangeText={setDraftDue} placeholder="Due" />
              <Text style={styles.lbl}>Folder</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.folderStrip}>
                <Pressable
                  onPress={() => setDraftFolderId(undefined)}
                  style={[styles.folderChip, !draftFolderId && styles.folderChipOn]}
                >
                  <Text style={styles.folderChipTxt}>None</Text>
                </Pressable>
                {folders.map((f) => (
                  <Pressable
                    key={f.id}
                    onPress={() => setDraftFolderId(f.id)}
                    style={[styles.folderChip, draftFolderId === f.id && styles.folderChipOn]}
                  >
                    <Text style={styles.folderChipTxt} numberOfLines={1}>
                      {f.name}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              <Text style={styles.lbl}>Priority</Text>
              <View style={styles.prioRow}>
                {PRIORITIES.map((p) => (
                  <Pressable
                    key={p}
                    onPress={() => setDraftPriority(p)}
                    style={[styles.prioChip, draftPriority === p && { borderColor: priorityColor(p) }]}
                  >
                    <Text style={[styles.prioChipTxt, draftPriority === p && { color: priorityColor(p) }]}>{p}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.pinRow}>
                <Text style={styles.lbl}>Pinned</Text>
                <Switch value={draftPinned} onValueChange={setDraftPinned} trackColor={{ true: colors.primaryMuted }} />
              </View>

              <Text style={styles.lbl}>Subtasks {subParent ? `(under child)` : "(root level)"}</Text>
              {modalTask ? (
                <SubtaskTree
                  taskId={modalTask.id}
                  nodes={modalTask.subtasks || []}
                  depth={0}
                  onAddChild={(pid) => {
                    setSubParent(pid);
                    void Haptics.selectionAsync();
                  }}
                  onRemove={(sid) => {
                    if (modalTask) removeSubtask(modalTask.id, sid);
                  }}
                  onMutate={refreshModalTask}
                />
              ) : null}
              <View style={styles.addSubRow}>
                <TextInput
                  style={styles.addSubInp}
                  placeholder={subParent ? "New under selected…" : "New root subtask…"}
                  placeholderTextColor={colors.mutedDark}
                  value={subDraft}
                  onChangeText={setSubDraft}
                />
                <Pressable
                  onPress={() => {
                    const v = subDraft.trim();
                    if (!v || !modalTask) return;
                    addSubtask(modalTask.id, v, subParent);
                    setSubDraft("");
                    setSubParent(null);
                    refreshModalTask();
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  style={styles.addSubBtn}
                >
                  <Text style={styles.addSubBtnTxt}>Add</Text>
                </Pressable>
              </View>
              <Pressable
                onPress={() => {
                  setSubParent(null);
                  void Haptics.selectionAsync();
                }}
                style={styles.clearParent}
              >
                <Text style={styles.clearParentTxt}>Clear “add under” target</Text>
              </Pressable>

              <Pressable onPress={saveModal} style={styles.saveBtn}>
                <LinearGradient colors={[colors.primary, "#4f46e5"]} style={styles.saveGrad}>
                  <Text style={styles.saveTxt}>Save task</Text>
                </LinearGradient>
              </Pressable>
              <Pressable
                onPress={() => {
                  if (modalTask) toggleDone(modalTask);
                  const fresh = modalTask ? useStrideStore.getState().tasks.find((t) => t.id === modalTask.id) : null;
                  if (fresh) setModalTask(fresh);
                }}
                style={styles.secondaryBtn}
              >
                <Text style={styles.secondaryTxt}>Toggle completed</Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <FolderDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeFilter={filter}
        onSelectFilter={setFilter}
        folders={folders}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.md },
  heroHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  heroTitle: { fontFamily: fontFamily.extrabold, fontSize: 28, color: colors.text },
  menuBtn: { padding: 4 },
  heroSub: { fontFamily: fontFamily.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
  compose: { flexDirection: "row", gap: 10, paddingHorizontal: space.lg, marginBottom: 10 },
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
  addBtn: { borderRadius: radius.md, overflow: "hidden" },
  addGrad: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  search: {
    marginHorizontal: space.lg,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    color: colors.text,
    backgroundColor: colors.surface,
    fontFamily: fontFamily.regular,
    marginBottom: 10,
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingHorizontal: space.lg, marginBottom: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.white10,
  },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  chipTxt: { fontFamily: fontFamily.semibold, fontSize: 12, color: colors.muted },
  chipTxtOn: { color: colors.text },
  listPad: { paddingHorizontal: space.lg, paddingBottom: 120 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  prioDot: { width: 6, height: 36, borderRadius: 3, marginRight: 12 },
  rowBody: { flex: 1 },
  rowTitle: { fontFamily: fontFamily.semibold, fontSize: 16, color: colors.text },
  rowDone: { textDecorationLine: "line-through", color: colors.mutedDark },
  meta: { fontFamily: fontFamily.regular, fontSize: 11, color: colors.mutedDark, marginTop: 4 },
  swipeLeft: {
    backgroundColor: colors.accent,
    justifyContent: "center",
    alignItems: "center",
    width: 88,
    borderRadius: radius.md,
    marginBottom: 10,
    marginRight: 8,
  },
  swipeRight: {
    backgroundColor: colors.danger,
    justifyContent: "center",
    alignItems: "center",
    width: 88,
    borderRadius: radius.md,
    marginBottom: 10,
    marginLeft: 8,
  },
  swipeLbl: { color: "#fff", fontSize: 11, fontFamily: fontFamily.semibold, marginTop: 4 },
  empty: { alignItems: "center", paddingVertical: 40 },
  emptyEmoji: { fontSize: 40 },
  emptyTitle: { fontFamily: fontFamily.bold, color: colors.muted, marginTop: 8 },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.55)" },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: "92%",
    paddingBottom: 28,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.white10,
    marginTop: 10,
    marginBottom: 8,
  },
  sheetTitle: { fontFamily: fontFamily.bold, fontSize: 20, color: colors.text, paddingHorizontal: space.lg },
  progressLbl: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, paddingHorizontal: space.lg, marginBottom: 8 },
  sheetInp: {
    marginHorizontal: space.lg,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    padding: 12,
    color: colors.text,
    fontFamily: fontFamily.regular,
    marginBottom: 10,
  },
  sheetMulti: { minHeight: 72, textAlignVertical: "top" },
  lbl: { fontFamily: fontFamily.semibold, fontSize: 12, color: colors.muted, marginHorizontal: space.lg, marginBottom: 6 },
  folderStrip: { marginBottom: 12, paddingLeft: space.lg, maxHeight: 40 },
  folderChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 140,
  },
  folderChipOn: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  folderChipTxt: { fontFamily: fontFamily.medium, color: colors.text, fontSize: 12 },
  prioRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginHorizontal: space.lg, marginBottom: 12 },
  prioChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.white10,
  },
  prioChipTxt: { fontFamily: fontFamily.medium, fontSize: 12, color: colors.muted, textTransform: "capitalize" },
  pinRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: space.lg,
    marginBottom: 12,
  },
  subRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6, marginHorizontal: space.lg },
  subTitle: { flex: 1, fontFamily: fontFamily.regular, color: colors.text, fontSize: 14 },
  subDone: { textDecorationLine: "line-through", color: colors.mutedDark },
  addSubRow: { flexDirection: "row", gap: 8, marginHorizontal: space.lg, marginTop: 8, marginBottom: 8 },
  addSubInp: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.white10,
    borderRadius: radius.md,
    paddingHorizontal: 10,
    paddingVertical: 10,
    color: colors.text,
    fontFamily: fontFamily.regular,
  },
  addSubBtn: { justifyContent: "center", paddingHorizontal: 16, backgroundColor: colors.primaryMuted, borderRadius: radius.md },
  addSubBtnTxt: { fontFamily: fontFamily.bold, color: colors.text },
  clearParent: { marginHorizontal: space.lg, marginBottom: 12 },
  clearParentTxt: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.secondary },
  saveBtn: { marginHorizontal: space.lg, borderRadius: radius.md, overflow: "hidden", marginTop: 8 },
  saveGrad: { paddingVertical: 14, alignItems: "center" },
  saveTxt: { fontFamily: fontFamily.bold, color: "#fff", fontSize: 16 },
  secondaryBtn: { paddingVertical: 14, alignItems: "center" },
  secondaryTxt: { fontFamily: fontFamily.semibold, color: colors.primary, fontSize: 15 },
});
