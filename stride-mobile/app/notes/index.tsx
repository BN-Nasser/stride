import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useApp } from "../../context/StateContext";

export default function NotesScreen() {
  const S = useApp();
  const router = useRouter();
  const { notes: rawNotes, folders, accent, bg, t, addNote } = S;
  
  const [search, setSearch] = useState("");
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null);

  // تأكد أن notes دائماً array
  const notesList = Array.isArray(rawNotes)
    ? rawNotes
    : Array.isArray(rawNotes?.notes)
      ? rawNotes.notes
      : [];

  const filteredNotes = useMemo(() => {
    let list = notesList || [];
    if (search) {
      list = list.filter((n: any) => n.title?.toLowerCase().includes(search.toLowerCase()));
    }
    if (activeFolderId) {
      list = list.filter((n: any) => n.folderId === activeFolderId);
    }
    return list;
  }, [notesList, search, activeFolderId]);

  const activeFolder = folders?.find((f: any) => f.id === activeFolderId);

  const createNewNote = () => {
    const id = "note_" + Date.now();
    addNote({ 
      id, 
      title: "New Note", 
      content: "", 
      folderId: activeFolderId || "root",
      updatedAt: new Date().toISOString()
    });
    router.push(`/notes/${id}`);
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: bg.bg }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={bg.text} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.title, { color: bg.text }]}>{activeFolder ? activeFolder.name : t.notes || "Notes"}</Text>
          {activeFolderId && (
            <TouchableOpacity onPress={() => setActiveFolderId(null)}>
              <Text style={{ color: accent, fontSize: 12 }}>Show All</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity onPress={createNewNote}>
          <Ionicons name="add" size={28} color={accent} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchSection}>
        <View style={[styles.searchBar, { backgroundColor: bg.card, borderColor: bg.border }]}>
          <Ionicons name="search" size={18} color={bg.muted} />
          <TextInput 
            value={search}
            onChangeText={setSearch}
            placeholder={t.searchNotes || "Search notes..."}
            placeholderTextColor={bg.muted}
            style={[styles.searchInput, { color: bg.text }]}
          />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {!activeFolderId && folders?.filter((f: any) => f.type === "note" || !f.type).length > 0 && (
          <View style={styles.folderGrid}>
            {folders.filter((f: any) => f.type === "note" || !f.type).map((f: any) => (
              <TouchableOpacity 
                key={f.id} 
                onPress={() => setActiveFolderId(f.id)}
                style={[styles.folderCard, { backgroundColor: bg.card, borderColor: bg.border }]}
              >
                <Ionicons name="folder" size={32} color={f.color || accent} />
                <Text style={[styles.folderName, { color: bg.text }]} numberOfLines={1}>{f.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <View style={styles.notesList}>
          {filteredNotes.map((note: any) => (
            <TouchableOpacity 
              key={note.id} 
              onPress={() => router.push(`/notes/${note.id}`)}
              style={[styles.noteItem, { borderBottomColor: bg.border }]}
            >
              <View style={styles.noteContent}>
                <Text style={[styles.noteTitle, { color: bg.text }]}>{note.title}</Text>
                <Text style={[styles.noteDate, { color: bg.muted }]}>
                  {new Date(note.updatedAt).toLocaleDateString()}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={bg.muted + "44"} />
            </TouchableOpacity>
          ))}
        </View>

        {filteredNotes.length === 0 && (
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={48} color={bg.muted + "22"} />
            <Text style={{ color: bg.muted, marginTop: 12 }}>No notes found</Text>
          </View>
        )}
      </ScrollView>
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
    padding: 20,
    gap: 15,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
  },
  searchSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  folderGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 20,
    gap: 12,
    marginBottom: 24,
  },
  folderCard: {
    width: "48%",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
  },
  folderName: {
    marginTop: 8,
    fontSize: 14,
    fontWeight: "600",
  },
  notesList: {
    paddingHorizontal: 20,
  },
  noteItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  noteContent: {
    flex: 1,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  noteDate: {
    fontSize: 12,
  },
  empty: {
    padding: 80,
    alignItems: "center",
  },
});
