import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  FlatList,
  Modal,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useNotesStore, getNotes, getNotesFolderList, notePreview } from "@stride/shared";
import { colors, fontFamily, radius, space } from "@/constants/theme";

export default function NotesScreen() {
  const { notes, createNote, updateNote, deleteNote, createFolder } = useNotesStore();
  const list = getNotes(notes);
  const nfFolders = getNotesFolderList(notes);
  const [active, setActive] = useState<string | null>(list[0]?.id ?? null);
  const [q, setQ] = useState("");
  const [folderFilter, setFolderFilter] = useState<string | "all">("all");
  const [folderModal, setFolderModal] = useState(false);
  const [folderName, setFolderName] = useState("");
  /** Plain-text body: RTL mode (Arabic-style flow; English also starts from the right). */
  const [bodyRtl, setBodyRtl] = useState(false);
  const selected = list.find((n) => n.id === active);

  useEffect(() => {
    setBodyRtl(false);
  }, [active]);

  const filtered = useMemo(() => {
    let rows = list;
    if (folderFilter !== "all") {
      rows = rows.filter((n) => n.folderId === folderFilter);
    }
    const needle = q.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter(
      (n) =>
        (n.title || "").toLowerCase().includes(needle) || (n.body || "").toLowerCase().includes(needle)
    );
  }, [list, q, folderFilter]);

  const newNote = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const id = `note_${Date.now()}`;
    createNote({
      id,
      title: "Untitled",
      body: "",
      folderId: folderFilter === "all" ? undefined : folderFilter,
      updatedAt: Date.now(),
      createdAt: Date.now(),
    });
    setActive(id);
  };

  const addFolder = () => {
    const v = folderName.trim();
    if (!v) return;
    createFolder({
      id: `nf_${Date.now()}`,
      name: v,
      parentId: null,
      createdAt: new Date().toISOString(),
    });
    setFolderName("");
    setFolderModal(false);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <View style={styles.screen}>
      <LinearGradient colors={["#12121c", "#08080f"]} style={styles.hero}>
        <Text style={styles.heroTitle}>Notes</Text>
        <Text style={styles.heroSub}>Note folders (v2) + search — synced with desktop</Text>
      </LinearGradient>

      <View style={styles.toolbar}>
        <Pressable onPress={newNote} style={styles.newWrap}>
          <LinearGradient colors={[colors.secondary, colors.primary]} style={styles.newBtn}>
            <Ionicons name="add" size={20} color="#fff" />
            <Text style={styles.newTxt}>New</Text>
          </LinearGradient>
        </Pressable>
        <Pressable onPress={() => setFolderModal(true)} style={styles.folderAdd}>
          <Ionicons name="folder-open-outline" size={20} color={colors.accent} />
        </Pressable>
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={colors.mutedDark} style={styles.searchIcon} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search…"
            placeholderTextColor={colors.mutedDark}
            style={styles.search}
          />
        </View>
      </View>

      <FlatList
        horizontal
        data={[{ id: "all", name: "All notes" }, ...nfFolders.map((f) => ({ id: f.id, name: f.name }))]}
        keyExtractor={(f) => f.id}
        style={styles.folderStrip}
        contentContainerStyle={styles.folderStripInner}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item: f }) => (
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setFolderFilter(f.id === "all" ? "all" : f.id);
            }}
            style={[styles.fChip, (folderFilter === f.id || (f.id === "all" && folderFilter === "all")) && styles.fChipOn]}
          >
            <Text style={styles.fChipTxt} numberOfLines={1}>
              {f.name}
            </Text>
          </Pressable>
        )}
      />

      <FlatList
        horizontal
        data={filtered}
        keyExtractor={(item) => item.id}
        style={styles.strip}
        contentContainerStyle={styles.stripContent}
        showsHorizontalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.stripEmpty}>
            <Text style={styles.stripEmptyTxt}>No notes in this filter.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => {
              void Haptics.selectionAsync();
              setActive(item.id);
            }}
            style={[styles.chip, active === item.id && styles.chipOn]}
          >
            <Text style={styles.chipText} numberOfLines={1}>
              {item.title || "Untitled"}
            </Text>
          </Pressable>
        )}
      />

      {selected ? (
        <View style={styles.editor}>
          <Text style={styles.lbl}>Assign folder</Text>
          <FlatList
            horizontal
            data={[{ id: "__none", name: "None" }, ...nfFolders]}
            keyExtractor={(f) => f.id}
            style={styles.assignStrip}
            renderItem={({ item: f }) => (
              <Pressable
                onPress={() =>
                  updateNote(selected.id, {
                    folderId: f.id === "__none" ? undefined : f.id,
                    updatedAt: Date.now(),
                  })
                }
                style={[
                  styles.miniChip,
                  (f.id === "__none" ? !selected.folderId : selected.folderId === f.id) && styles.miniChipOn,
                ]}
              >
                <Text style={styles.miniChipTxt} numberOfLines={1}>
                  {f.name}
                </Text>
              </Pressable>
            )}
          />
          <TextInput
            value={selected.title ?? ""}
            onChangeText={(t) => updateNote(selected.id, { title: t, updatedAt: Date.now() })}
            style={styles.title}
            placeholder="Title"
            placeholderTextColor={colors.mutedDark}
          />
          <View style={styles.rtlRow}>
            <Text style={styles.rtlLbl}>RTL</Text>
            <Pressable
              onPress={() => {
                void Haptics.selectionAsync();
                setBodyRtl((v) => !v);
              }}
              style={[styles.rtlChip, bodyRtl && styles.rtlChipOn]}
            >
              <Text style={styles.rtlChipTxt}>{bodyRtl ? "On" : "Off"}</Text>
            </Pressable>
            <Text style={styles.rtlHint} numberOfLines={2}>
              Right-to-left body (like ChatGPT Arabic mode). Rich editor: use web/desktop.
            </Text>
          </View>
          <TextInput
            multiline
            value={selected.body ?? ""}
            onChangeText={(t) => updateNote(selected.id, { body: t, updatedAt: Date.now() })}
            style={styles.body}
            placeholder="Write freely…"
            placeholderTextColor={colors.mutedDark}
            textAlignVertical="top"
            textAlign={bodyRtl ? "right" : "left"}
            {...(Platform.OS === "ios" ? { writingDirection: bodyRtl ? "rtl" : "ltr" } : {})}
          />
          <View style={styles.footer}>
            <View style={styles.savedRow}>
              <Ionicons name="cloud-done-outline" size={14} color={colors.accent} style={{ marginRight: 6 }} />
              <Text style={styles.saved} numberOfLines={2}>
                Saved · {notePreview(selected.body ?? "", 72)}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
                deleteNote(selected.id);
                const next = filtered.filter((n) => n.id !== selected.id);
                setActive(next[0]?.id ?? null);
              }}
            >
              <Text style={styles.del}>Delete note</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.empty}>
          <Text style={styles.emptyEmoji}>📝</Text>
          <Text style={styles.emptyTitle}>No note selected</Text>
        </View>
      )}

      <Modal visible={folderModal} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setFolderModal(false)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>New note folder</Text>
            <TextInput
              style={styles.modalInp}
              value={folderName}
              onChangeText={setFolderName}
              placeholder="Folder name"
              placeholderTextColor={colors.mutedDark}
            />
            <Pressable onPress={addFolder} style={styles.modalOk}>
              <Text style={styles.modalOkTxt}>Create</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  hero: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.sm },
  heroTitle: { fontFamily: fontFamily.extrabold, fontSize: 28, color: colors.text },
  heroSub: { fontFamily: fontFamily.regular, fontSize: 13, color: colors.muted, marginTop: 4 },
  toolbar: { flexDirection: "row", gap: 8, paddingHorizontal: space.lg, marginBottom: 10, alignItems: "center" },
  newWrap: { borderRadius: radius.md, overflow: "hidden" },
  newBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 12 },
  newTxt: { fontFamily: fontFamily.bold, color: "#fff", fontSize: 14 },
  folderAdd: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.white10,
    paddingHorizontal: 10,
  },
  searchIcon: { marginRight: 6 },
  search: { flex: 1, fontFamily: fontFamily.regular, color: colors.text, paddingVertical: 10 },
  folderStrip: { maxHeight: 44, marginBottom: 6 },
  folderStripInner: { paddingHorizontal: space.lg, gap: 8 },
  fChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fChipOn: { borderColor: colors.accent, backgroundColor: "rgba(16,185,129,0.12)" },
  fChipTxt: { fontFamily: fontFamily.medium, color: colors.text, fontSize: 12, maxWidth: 120 },
  strip: { maxHeight: 48, marginBottom: 8 },
  stripContent: { paddingHorizontal: space.lg, gap: 8 },
  stripEmpty: { paddingVertical: 12, paddingHorizontal: space.lg },
  stripEmptyTxt: { color: colors.muted, fontFamily: fontFamily.regular },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    marginRight: 8,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 160,
  },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryMuted },
  chipText: { fontFamily: fontFamily.medium, color: colors.text },
  editor: { flex: 1, paddingHorizontal: space.lg },
  lbl: { fontFamily: fontFamily.semibold, fontSize: 12, color: colors.muted, marginBottom: 6 },
  assignStrip: { maxHeight: 40, marginBottom: 10 },
  miniChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    marginRight: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  miniChipOn: { borderColor: colors.primary },
  miniChipTxt: { fontSize: 11, color: colors.text, fontFamily: fontFamily.medium, maxWidth: 90 },
  title: {
    fontFamily: fontFamily.bold,
    fontSize: 22,
    color: colors.text,
    borderBottomWidth: 1,
    borderColor: colors.white10,
    paddingVertical: 10,
  },
  rtlRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  rtlLbl: { fontFamily: fontFamily.semibold, fontSize: 12, color: colors.muted },
  rtlChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rtlChipOn: { borderColor: colors.accent, backgroundColor: "rgba(16,185,129,0.12)" },
  rtlChipTxt: { fontFamily: fontFamily.bold, fontSize: 12, color: colors.text },
  rtlHint: {
    flex: 1,
    minWidth: 120,
    fontFamily: fontFamily.regular,
    fontSize: 11,
    color: colors.muted,
  },
  body: {
    flex: 1,
    marginTop: 10,
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.text,
    minHeight: 200,
  },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 12, marginBottom: 24 },
  savedRow: { flex: 1, flexDirection: "row", alignItems: "center", marginRight: 12 },
  saved: { fontFamily: fontFamily.regular, fontSize: 11, color: colors.muted, flex: 1 },
  del: { fontFamily: fontFamily.semibold, fontSize: 13, color: colors.danger },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  emptyEmoji: { fontSize: 44, marginBottom: 8 },
  emptyTitle: { fontFamily: fontFamily.bold, fontSize: 18, color: colors.text },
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
  modalOk: { backgroundColor: colors.primary, borderRadius: radius.md, paddingVertical: 12, alignItems: "center" },
  modalOkTxt: { fontFamily: fontFamily.bold, color: "#fff" },
});
