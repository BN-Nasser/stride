import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  TextInput,
  Modal,
  Alert,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import * as Haptics from "expo-haptics";
import { useStrideStore, createFolderEntry, renameStrideFolder, deleteFolderCascade, type StrideFolder } from "@stride/shared";
import {colors, fontFamily, radius, space, lazySheet, useTheme, accentStrongFor, accentTextOn, screenBg } from "@/constants/theme";
import {useT, useAccent } from "@/lib/prefs";
import LucideIcon from "@/components/common/LucideIcon";

function flattenFolders(list: StrideFolder[], parentId: string | null, depth: number): { f: StrideFolder; depth: number }[] {
  const kids = list.filter((x) => x.parentId === parentId);
  const out: { f: StrideFolder; depth: number }[] = [];
  for (const f of kids) {
    out.push({ f, depth });
    out.push(...flattenFolders(list, f.id, depth + 1));
  }
  return out;
}

export default function LifeFoldersScreen() { useTheme();
  const tr = useT();
  const accent = useAccent();
  const folders = useStrideStore((s) => s.folders);
  const rows = useMemo(() => flattenFolders(folders, null, 0), [folders]);
  const [renameId, setRenameId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [addParentId, setAddParentId] = useState<string | null | "ROOT">(null);
  const [addName, setAddName] = useState("");

  const applyFolders = (next: StrideFolder[]) => {
    useStrideStore.setState({ folders: next });
  };

  const startRename = (f: StrideFolder) => {
    setRenameId(f.id);
    setRenameText(f.name);
  };

  const commitRename = () => {
    const v = renameText.trim();
    if (!renameId || !v) return;
    applyFolders(renameStrideFolder(folders, renameId, v));
    setRenameId(null);
    void Haptics.selectionAsync();
  };

  const remove = (f: StrideFolder) => {
    Alert.alert(tr("fdDelFolder"), tr("fdRemoveQ"), [
      { text: tr("hbCancel"), style: "cancel" },
      {
        text: tr("ntDelete"),
        style: "destructive",
        onPress: () => {
          applyFolders(deleteFolderCascade(folders, f.id));
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        },
      },
    ]);
  };

  const commitAdd = () => {
    const v = addName.trim();
    if (!v || addParentId === null) return;
    const parentId = addParentId === "ROOT" ? null : addParentId;
    applyFolders(
      createFolderEntry(folders, {
        name: v,
        parentId,
        color: "#6366f1",
      })
    );
    setAddParentId(null);
    setAddName("");
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  return (
    <View style={styles.screen}>
      <Text style={styles.hint}>{tr("fdHint")}</Text>
      <Pressable
        style={styles.addRoot}
        onPress={() => {
          setAddParentId("ROOT");
          setAddName("");
        }}
      >
        <LucideIcon name="plus-circle" size={22} color={accent} />
        <Text style={[styles.addRootTxt, { color: accent }]}>{tr("fdAddRoot")}</Text>
      </Pressable>
      <FlatList
        data={rows}
        keyExtractor={(r) => r.f.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>{tr("fdEmpty")}</Text>}
        renderItem={({ item: { f, depth } }) => (
          <View style={[styles.row, { paddingLeft: 12 + depth * 18 }]}>
            <View style={[styles.dot, { backgroundColor: f.color || accent }]} />
            <View style={styles.rowBody}>
              <Text style={styles.name}>{f.name}</Text>
              <Text style={styles.id}>{f.id}</Text>
            </View>
            <Pressable
              onPress={() => {
                setAddParentId(f.id);
                setAddName("");
              }}
              hitSlop={8}
            >
              <LucideIcon name="folder-open" size={20} color={colors.muted} />
            </Pressable>
            <Pressable onPress={() => startRename(f)} hitSlop={8} style={{ marginLeft: 8 }}>
              <LucideIcon name="pencil" size={18} color={colors.muted} />
            </Pressable>
            <Pressable onPress={() => remove(f)} hitSlop={8} style={{ marginLeft: 8 }}>
              <LucideIcon name="trash-2" size={18} color={colors.danger} />
            </Pressable>
          </View>
        )}
      />

      <Modal visible={renameId !== null} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setRenameId(null)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{tr("ntRenFolder")}</Text>
            <TextInput
              style={styles.modalInp}
              value={renameText}
              onChangeText={setRenameText}
              placeholder={tr("fdName")}
              placeholderTextColor={colors.muted}
            />
            <Pressable onPress={commitRename} style={[styles.modalOk, { backgroundColor: accentStrongFor(accent) }]}>
              <Text style={[styles.modalOkTxt, { color: accentTextOn(accent) }]}>{tr("hbSave")}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal visible={addParentId !== null} transparent animationType="fade">
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.modalWrap}>
          <Pressable style={styles.modalBackdrop} onPress={() => setAddParentId(null)} />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{tr("fdNewFolder")}</Text>
            <TextInput
              style={styles.modalInp}
              value={addName}
              onChangeText={setAddName}
              placeholder={tr("ntFolderName")}
              placeholderTextColor={colors.muted}
            />
            <Pressable onPress={commitAdd} style={[styles.modalOk, { backgroundColor: accentStrongFor(accent) }]}>
              <Text style={[styles.modalOkTxt, { color: accentTextOn(accent) }]}>{tr("ntCreate")}</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },
  hint: { fontFamily: fontFamily.regular, fontSize: 13, color: colors.muted, padding: space.lg, paddingBottom: 8 },
  addRoot: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: space.lg, marginBottom: 12 },
  addRootTxt: { fontFamily: fontFamily.semibold, color: colors.primary, fontSize: 15 },
  list: { paddingHorizontal: space.lg, paddingBottom: 100 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.white10,
  },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 10 },
  rowBody: { flex: 1 },
  name: { fontFamily: fontFamily.semibold, color: colors.text, fontSize: 15 },
  id: { fontFamily: fontFamily.regular, fontSize: 11, color: colors.mutedDark, marginTop: 2 },
  empty: { textAlign: "center", color: colors.muted, marginTop: 32, fontFamily: fontFamily.regular },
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
  modalOkTxt: { fontFamily: fontFamily.bold, color: colors.onAccent },
}));

