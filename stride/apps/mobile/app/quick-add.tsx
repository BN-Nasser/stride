import { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useNotesStore } from "@stride/shared";

/**
 * Target of the quick-settings tile and of stride://quick-add. Deliberately one field and one button: the point is to
 * capture a thought in a couple of seconds and get out. The note lands in the notes root and syncs like any other.
 */
export default function QuickAddScreen() {
  const createNote = useNotesStore((s) => s.createNote);
  const [text, setText] = useState("");
  const [saved, setSaved] = useState(false);

  const save = () => {
    const body = text.trim();
    if (!body) return;
    const now = Date.now();
    const firstLine = body.split("\n").map((s) => s.trim()).find(Boolean) ?? "Quick note";
    createNote({
      id: "qa_" + now.toString(36) + Math.random().toString(36).slice(2, 8),
      title: firstLine.length > 60 ? firstLine.slice(0, 59).trimEnd() + "…" : firstLine,
      body,
      html: body
        .split("\n")
        .map((line) => "<p>" + (line ? line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") : "<br>") + "</p>")
        .join(""),
      folderId: "notes_root",
      createdAt: now,
      updatedAt: now,
    });
    setText("");
    setSaved(true);
    setTimeout(() => {
      if (router.canGoBack()) router.back();
      else router.replace("/notes");
    }, 600);
  };

  return (
    <KeyboardAvoidingView
      style={styles.wrap}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={80}
    >
      <Text style={styles.title}>Quick add</Text>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={(v) => {
          setText(v);
          setSaved(false);
        }}
        placeholder="What is on your mind?"
        placeholderTextColor="#6b6b80"
        multiline
        autoFocus
        textAlignVertical="top"
      />
      <View style={styles.row}>
        <Pressable onPress={save} disabled={!text.trim()} style={[styles.btn, !text.trim() && styles.btnOff]}>
          <Text style={styles.btnText}>{saved ? "Saved" : "Save note"}</Text>
        </Pressable>
        <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/notes"))} style={styles.btnGhost}>
          <Text style={styles.btnGhostText}>Close</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#14151f", padding: 20, paddingTop: 48 },
  title: { color: "#e8e8ef", fontSize: 20, fontWeight: "700", marginBottom: 12 },
  input: { flex: 1, color: "#e8e8ef", fontSize: 16, backgroundColor: "#1d1f2c", borderRadius: 12, padding: 14 },
  row: { flexDirection: "row", gap: 10, marginTop: 14 },
  btn: { flex: 1, backgroundColor: "#8b5cf6", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnOff: { opacity: 0.45 },
  btnText: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  btnGhost: { paddingVertical: 14, paddingHorizontal: 18, borderRadius: 12, backgroundColor: "#2a2d3f", alignItems: "center" },
  btnGhostText: { color: "#e8e8ef", fontWeight: "600", fontSize: 15 },
});
