import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from "react-native";
import { useApp } from "../../context/StateContext";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useLocalSearchParams } from "expo-router";
import { RichTextEditor } from "../../components/RichTextEditor";
import * as Haptics from "expo-haptics";

export default function NoteDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const S = useApp();
  const { notes, updateNote, bg, accent, t } = S;

  const note = notes?.find((n: any) => n.id === id);
  
  const [title, setTitle] = useState(note?.title || "");
  const [content, setContent] = useState(note?.content || "");

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
    }
  }, [note?.id]);

  const handleSave = () => {
    updateNote(id as string, { 
      title, 
      content, 
      updatedAt: new Date().toISOString() 
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  if (!note) return null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={bg.text} />
        </TouchableOpacity>
        <TextInput 
          value={title}
          onChangeText={setTitle}
          style={[styles.titleInput, { color: bg.text }]}
          placeholder="Note Title"
          placeholderTextColor={bg.muted}
        />
        <TouchableOpacity onPress={handleSave}>
          <Text style={[styles.saveBtn, { color: accent }]}>{t.save || "Save"}</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.editorContainer}
      >
        <RichTextEditor 
          initialHtml={content}
          onChange={setContent}
          theme={bg}
          accent={accent}
          placeholder="Start writing..."
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 15,
    gap: 15,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  titleInput: {
    flex: 1,
    fontSize: 18,
    fontWeight: "bold",
  },
  saveBtn: {
    fontSize: 16,
    fontWeight: "700",
    paddingHorizontal: 10,
  },
  editorContainer: {
    flex: 1,
  },
});
