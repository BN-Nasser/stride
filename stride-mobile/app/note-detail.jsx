import React, { useState, useEffect, useMemo } from "react";
import { View, Text, TextInput, TouchableOpacity, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator, Alert } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStorage } from "../src/hooks/useStorage";
import { ChevronLeft, Save, Trash2, Clock, Sparkles, Wand2, Folder as FolderIcon, Type, List, Bold, Italic } from "lucide-react-native";
import Animated, { FadeIn, SlideInDown } from "react-native-reanimated";

export default function NoteDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [notes, setNotes] = useStorage("mlpv4_notes", []);
  const [folders] = useStorage("mlpv4_folders", []);
  
  const [note, setNote] = useState(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [folderId, setFolderId] = useState(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [showFolderPicker, setShowFolderPicker] = useState(false);

  useEffect(() => {
    if (notes.length > 0) {
      const found = notes.find(n => n.id === id);
      if (found) {
        setNote(found);
        setTitle(found.title || "");
        setContent(found.content || found.html || "");
        setFolderId(found.folderId || null);
      }
    }
  }, [id, notes]);

  const saveNote = () => {
    setNotes(prev => prev.map(n => 
      n.id === id ? { ...n, title, content, folderId, updatedAt: new Date().toISOString() } : n
    ));
    router.back();
  };

  const deleteNote = () => {
    Alert.alert("Delete Note", "Are you sure you want to delete this note?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => {
        setNotes(prev => prev.filter(n => n.id !== id));
        router.back();
      }}
    ]);
  };

  const handleAIAction = async (prompt, label) => {
    setIsAiLoading(true);
    try {
      const res = await fetch("https://text.pollinations.ai/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "system", content: "Expert editor. Output clean text or markdown." },
            { role: "user", content: `${prompt}\n\n${content}` }
          ],
          model: "openai"
        })
      });
      const text = await res.text();
      setContent(prev => prev + `\n\n--- ${label} ---\n` + text.trim());
    } catch (err) {
      Alert.alert("Error", "AI request failed. Check your connection.");
    } finally {
      setIsAiLoading(false);
    }
  };

  if (!note) return null;

  const currentFolder = folders.find(f => f.id === folderId);

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-background"
    >
      <View className="flex-1 px-4 pt-14">
        <View className="flex-row justify-between items-center mb-4">
          <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
            <ChevronLeft size={28} color="#fff" />
          </TouchableOpacity>
          <View className="flex-row items-center">
            <TouchableOpacity 
              onPress={deleteNote}
              className="p-2 mr-2"
            >
              <Trash2 size={20} color="#ef4444" />
            </TouchableOpacity>
            <TouchableOpacity 
              onPress={saveNote}
              className="bg-primary px-6 py-2 rounded-full flex-row items-center"
            >
              <Save size={18} color="#fff" />
              <Text className="text-white font-bold ml-2">Save</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* AI Toolbar */}
        <View className="flex-row space-x-2 mb-4">
           <TouchableOpacity 
             onPress={() => handleAIAction("Summarize key points in professional bullets.", "Summary")}
             disabled={isAiLoading}
             className="bg-white/5 border border-white/10 px-4 py-2 rounded-2xl flex-row items-center"
           >
              {isAiLoading ? <ActivityIndicator size="small" color="#a855f7" /> : <Sparkles size={16} color="#a855f7" />}
              <Text className="text-white text-xs font-bold ml-2">Summary</Text>
           </TouchableOpacity>
           <TouchableOpacity 
             onPress={() => handleAIAction("Enhance the logic and flow of this text.", "Logic")}
             disabled={isAiLoading}
             className="bg-white/5 border border-white/10 px-4 py-2 rounded-2xl flex-row items-center"
           >
              {isAiLoading ? <ActivityIndicator size="small" color="#3b82f6" /> : <Wand2 size={16} color="#3b82f6" />}
              <Text className="text-white text-xs font-bold ml-2">Logic</Text>
           </TouchableOpacity>
           <TouchableOpacity 
             onPress={() => setShowFolderPicker(true)}
             className="bg-white/5 border border-white/10 px-4 py-2 rounded-2xl flex-row items-center flex-1"
           >
              <FolderIcon size={16} color="#eab308" />
              <Text className="text-white text-xs font-bold ml-2 flex-1" numberOfLines={1}>
                {currentFolder ? currentFolder.name : "Uncategorized"}
              </Text>
           </TouchableOpacity>
        </View>

        <TextInput
          className="text-white text-3xl font-black mb-2"
          placeholder="Note Title"
          placeholderTextColor="#475569"
          value={title}
          onChangeText={setTitle}
          multiline
        />

        <View className="flex-row items-center mb-6 opacity-40">
           <Clock size={12} color="#fff" />
           <Text className="text-white text-[10px] uppercase font-bold ml-2">
             Last edited {new Date(note.updatedAt).toLocaleTimeString()}
           </Text>
        </View>

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          {/* Quick Markdown Bar */}
          <View className="flex-row space-x-4 mb-4 opacity-60">
             <TouchableOpacity onPress={() => setContent(c => c + "**Bold**")}><Bold size={18} color="#fff" /></TouchableOpacity>
             <TouchableOpacity onPress={() => setContent(c => c + "*Italic*")}><Italic size={18} color="#fff" /></TouchableOpacity>
             <TouchableOpacity onPress={() => setContent(c => c + "\n- [ ] ")}><List size={18} color="#fff" /></TouchableOpacity>
          </View>
          
          <TextInput
            className="text-gray-300 text-lg leading-7 pb-20"
            placeholder="Start typing your thoughts..."
            placeholderTextColor="#334155"
            value={content}
            onChangeText={setContent}
            multiline
            textAlignVertical="top"
            autoFocus={false}
          />
        </ScrollView>
      </View>

      {showFolderPicker && (
        <View className="absolute inset-0 bg-black/80 items-center justify-center px-6">
           <Animated.View entering={SlideInDown} className="bg-card w-full rounded-3xl p-6 border border-white/10">
              <Text className="text-white text-xl font-bold mb-4">Select Folder</Text>
              <ScrollView className="max-h-80">
                 <TouchableOpacity 
                    onPress={() => { setFolderId(null); setShowFolderPicker(false); }}
                    className="py-4 border-b border-white/5"
                 >
                    <Text className="text-white opacity-60">Uncategorized</Text>
                 </TouchableOpacity>
                 {folders.map(f => (
                    <TouchableOpacity 
                       key={f.id}
                       onPress={() => { setFolderId(f.id); setShowFolderPicker(false); }}
                       className="py-4 border-b border-white/5 flex-row items-center justify-between"
                    >
                       <Text className="text-white">{f.name}</Text>
                       {f.id === folderId && <View className="w-2 h-2 rounded-full bg-primary" />}
                    </TouchableOpacity>
                 ))}
              </ScrollView>
              <TouchableOpacity 
                onPress={() => setShowFolderPicker(false)}
                className="mt-6 bg-white/5 p-4 rounded-2xl items-center"
              >
                 <Text className="text-white font-bold">Cancel</Text>
              </TouchableOpacity>
           </Animated.View>
        </View>
      )}
    </KeyboardAvoidingView>
  );
}
