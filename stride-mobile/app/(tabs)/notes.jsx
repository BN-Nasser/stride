import React, { useState, useMemo } from "react";
import { View, Text, ScrollView, TouchableOpacity, TextInput } from "react-native";
import { useStorage } from "../../src/hooks/useStorage";
import { Search, Plus, StickyNote, Folder, ChevronRight, Clock } from "lucide-react-native";
import Animated, { FadeInUp, FadeInRight, Layout } from "react-native-reanimated";
import { useRouter } from "expo-router";

export default function NotesScreen() {
  const [notes, setNotes] = useStorage("mlpv4_notes", []);
  const [folders] = useStorage("mlpv4_folders", []);
  const [search, setSearch] = useState("");
  const [selectedFolder, setSelectedFolder] = useState(null);
  const router = useRouter();

  const filteredNotes = useMemo(() => {
    let result = notes;
    if (selectedFolder) {
      result = result.filter(n => n.folderId === selectedFolder);
    }
    if (search) {
      result = result.filter(n => 
        n.title.toLowerCase().includes(search.toLowerCase()) || 
        (n.content || "").toLowerCase().includes(search.toLowerCase())
      );
    }
    return result.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }, [notes, search, selectedFolder]);

  const addNote = () => {
    const newNote = {
      id: Date.now().toString(),
      title: "New Note",
      content: "",
      folderId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setNotes(prev => [newNote, ...prev]);
    router.push({ pathname: "/note-detail", params: { id: newNote.id } });
  };

  const renderNote = (note, index) => {
    const folder = folders.find(f => f.id === note.folderId);
    return (
      <Animated.View 
        key={note.id} 
        entering={FadeInRight.delay(index * 100)}
        layout={Layout.springify()}
      >
        <TouchableOpacity 
          className="bg-white/5 border border-white/10 rounded-3xl p-5 mb-4"
          onPress={() => router.push({ pathname: "/note-detail", params: { id: note.id } })}
        >
          <View className="flex-row justify-between items-start mb-2">
            <View className="flex-row items-center">
              <StickyNote size={18} color="#a855f7" />
              <Text className="text-white font-bold ml-2 text-lg">{note.title || "Untitled"}</Text>
            </View>
            <View className="bg-white/10 px-2 py-1 rounded-lg">
                <Text className="text-[8px] text-gray-400 font-bold uppercase tracking-tighter">
                    {new Date(note.updatedAt).toLocaleDateString()}
                </Text>
            </View>
          </View>
          
          <Text className="text-gray-500 text-sm mb-4" numberOfLines={2}>
            {note.content || "No content yet..."}
          </Text>

          <View className="flex-row items-center justify-between border-t border-white/5 pt-3">
            <View className="flex-row items-center">
                <Folder size={12} color={folder?.color || "#64748b"} />
                <Text className="text-gray-500 text-[10px] font-bold ml-1 uppercase">
                    {folder?.name || "Uncategorized"}
                </Text>
            </View>
            <ChevronRight size={16} color="#334155" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View className="flex-1 bg-background px-4 pt-14">
      <View className="flex-row justify-between items-end mb-8">
        <View>
          <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Brain Dump</Text>
          <Text className="text-white text-3xl font-black">Zettelkasten</Text>
        </View>
        <TouchableOpacity 
          className="w-12 h-12 bg-primary rounded-2xl items-center justify-center shadow-lg shadow-primary/40"
          onPress={addNote}
        >
          <Plus size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <View className="flex-row items-center bg-white/5 border border-white/10 rounded-2xl px-4 py-3 mb-6">
        <Search size={18} color="#64748b" />
        <TextInput 
          className="flex-1 ml-3 text-white text-sm"
          placeholder="Search your knowledge..."
          placeholderTextColor="#475569"
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View className="mb-6">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
            <TouchableOpacity 
              onPress={() => setSelectedFolder(null)}
              className={`px-4 py-2 rounded-full mr-2 ${!selectedFolder ? 'bg-primary' : 'bg-white/5 border border-white/10'}`}
            >
                <Text className={`text-xs font-bold ${!selectedFolder ? 'text-white' : 'text-gray-500'}`}>All</Text>
            </TouchableOpacity>
            {folders.map(f => (
              <TouchableOpacity 
                key={f.id}
                onPress={() => setSelectedFolder(f.id)}
                className={`px-4 py-2 rounded-full mr-2 flex-row items-center ${selectedFolder === f.id ? 'bg-primary' : 'bg-white/5 border border-white/10'}`}
              >
                  <Text className="text-sm mr-2">{f.icon || "📁"}</Text>
                  <Text className={`text-xs font-bold ${selectedFolder === f.id ? 'text-white' : 'text-gray-500'}`}>{f.name}</Text>
              </TouchableOpacity>
            ))}
        </ScrollView>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 100 }}>
        {filteredNotes.map((note, index) => renderNote(note, index))}
        {filteredNotes.length === 0 && (
          <View className="items-center justify-center py-20">
             <Text className="text-gray-600">No notes found</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
