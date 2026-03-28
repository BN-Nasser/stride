import {
  View, Text, FlatList, TouchableOpacity, TextInput,
  Modal, StatusBar, ScrollView, Dimensions
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useMemo, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '../../context/StateContext';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';

const ROOT_NOTES_FOLDER_ID = "notes_root";

const FOLDER_COLORS = [
  "#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b",
  "#10b981", "#ef4444", "#06b6d4", "#f97316",
  "#84cc16", "#6366f1", "#14b8a6", "#f43f5e"
];

const EMOJI_LIST = ["📄", "📝", "💡", "🎯", "🚀", "🎓", "📚", "🔥", "✨", "🌺", "🎨", "💻", "🧠", "⚡", "🌈", "🏆", "🌟", "💼", "🗓️", "📌", "📁", "📂", "📊", "📈"];

export default function NotesScreen() {
  const { bottom } = useSafeAreaInsets();
  const S = useApp();
  const router = useRouter();
  const { notes: rawNotes, setNotes, bg, accent } = S;

  const isAr = false;
  const TODAY = new Date().toISOString().slice(0, 10);

  const [activeNoteId, setActiveNoteId] = useState(null);
  const [activeFolderId, setActiveFolderId] = useState(ROOT_NOTES_FOLDER_ID);
  const [search, setSearch] = useState("");
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showAddFolder, setShowAddFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [newFolderParent, setNewFolderParent] = useState(null);
  const [showAddNote, setShowAddNote] = useState(false);
  const [newNoteTitle, setNewNoteTitle] = useState("");
  const [newNoteIcon, setNewNoteIcon] = useState("📄");
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [renamingFolderName, setRenamingFolderName] = useState("");

  // Normalize store
  const normalizeStore = (raw) => {
    if (raw && typeof raw === "object" && !Array.isArray(raw) && Array.isArray(raw.notes) && Array.isArray(raw.folders)) {
      return {
        version: 2,
        folders: raw.folders.length ? raw.folders : [{ id: ROOT_NOTES_FOLDER_ID, name: isAr ? "كل الملاحظات" : "All Notes", parentId: null, createdAt: TODAY }],
        notes: raw.notes.map(n => ({ ...n, folderId: n.folderId || ROOT_NOTES_FOLDER_ID })),
      };
    }
    const legacy = Array.isArray(raw) ? raw : [];
    return {
      version: 2,
      folders: [{ id: ROOT_NOTES_FOLDER_ID, name: isAr ? "كل الملاحظات" : "All Notes", parentId: null, createdAt: TODAY }],
      notes: legacy.map(n => ({
        id: n.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: n.title || (isAr ? "بدون عنوان" : "Untitled"),
        content: n.content || "",
        folderId: n.folderId || ROOT_NOTES_FOLDER_ID,
        created: n.created || TODAY,
        updatedAt: n.updatedAt || Date.now(),
        tags: Array.isArray(n.tags) ? n.tags : [],
        icon: n.icon || "📄",
        color: n.color || null
      })),
    };
  };

  const store = useMemo(() => normalizeStore(rawNotes), [rawNotes]);
  const folders = store.folders || [];
  const notesList = store.notes || [];

  const updateStore = useCallback((updater) => {
    setNotes(prev => {
      const normalized = normalizeStore(prev);
      const updated = updater(normalized);
      return updated;
    });
  }, [setNotes]);

  // Folder helpers
  const folderChildren = (pid) => folders.filter(f => f.parentId === (pid ?? null));

  const collectFolderIds = (rootId) => {
    const ids = new Set([rootId]);
    const find = (pid) => {
      folders.forEach(f => {
        if (f.parentId === pid) {
          ids.add(f.id);
          find(f.id);
        }
      });
    };
    find(rootId);
    return ids;
  };

  const activeScope = useMemo(() => collectFolderIds(activeFolderId), [activeFolderId, folders]);

  const filteredNotes = useMemo(() => {
    return notesList.filter(n => {
      if (activeFolderId !== ROOT_NOTES_FOLDER_ID) {
        if (!activeScope.has(n.folderId || ROOT_NOTES_FOLDER_ID)) return false;
      }
      if (!search.trim()) return true;
      const plain = (n.content || "").toLowerCase();
      const hay = [n.title, plain, (n.tags || []).join(" ")].join(" ").toLowerCase();
      return hay.includes(search.toLowerCase());
    });
  }, [notesList, activeScope, activeFolderId, search]);

  const countNotesInFolder = (folderId) => {
    if (folderId === ROOT_NOTES_FOLDER_ID) return notesList.length;
    const ids = collectFolderIds(folderId);
    return notesList.filter(n => ids.has(n.folderId || ROOT_NOTES_FOLDER_ID)).length;
  };

  // Actions
  const createNote = () => {
    if (!newNoteTitle.trim()) return;
    const id = `note_${Date.now()}`;
    const folderId = activeFolderId || ROOT_NOTES_FOLDER_ID;
    updateStore(s => ({
      ...s,
      notes: [{ 
        id, 
        title: newNoteTitle.trim(), 
        content: "", 
        folderId, 
        created: TODAY, 
        updatedAt: Date.now(), 
        tags: [], 
        icon: newNoteIcon,
        color: null 
      }, ...s.notes]
    }));
    setShowAddNote(false);
    setNewNoteTitle("");
    setNewNoteIcon("📄");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.push(`/notes/${id}`);
  };

  const deleteNote = (id) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    updateStore(s => ({ ...s, notes: s.notes.filter(n => n.id !== id) }));
    if (activeNoteId === id) setActiveNoteId(null);
  };

  const createFolder = () => {
    const finalName = newFolderName.trim();
    if (!finalName) return;
    const id = `fld_${Date.now()}`;
    const color = FOLDER_COLORS[Math.floor(Math.random() * FOLDER_COLORS.length)];
    updateStore(s => ({
      ...s,
      folders: [...s.folders, { id, name: finalName, color, parentId: newFolderParent, createdAt: TODAY }]
    }));
    setNewFolderName("");
    setShowAddFolder(false);
    setNewFolderParent(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const renameFolder = (folderId, newName) => {
    if (!newName.trim()) { setRenamingFolderId(null); return; }
    updateStore(s => ({
      ...s,
      folders: s.folders.map(f => f.id === folderId ? { ...f, name: newName.trim() } : f)
    }));
    setRenamingFolderId(null);
  };

  const deleteFolder = (folderId) => {
    if (folderId === ROOT_NOTES_FOLDER_ID) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const descendantIds = collectFolderIds(folderId);
    updateStore(s => ({
      ...s,
      folders: s.folders.filter(f => !descendantIds.has(f.id) || f.id === ROOT_NOTES_FOLDER_ID),
      notes: s.notes.map(n => descendantIds.has(n.folderId) ? { ...n, folderId: ROOT_NOTES_FOLDER_ID } : n)
    }));
    if (descendantIds.has(activeFolderId)) setActiveFolderId(ROOT_NOTES_FOLDER_ID);
  };

  const toggleFolderExpand = (folderId) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(folderId)) next.delete(folderId);
      else next.add(folderId);
      return next;
    });
  };

  const setFolderColor = (folderId, color) => {
    updateStore(s => ({
      ...s,
      folders: s.folders.map(f => f.id === folderId ? { ...f, color } : f)
    }));
  };

  // Render folder item
  const renderFolderItem = (f, depth = 0) => {
    const isSelected = activeFolderId === f.id;
    const children = folderChildren(f.id);
    const hasChildren = children.length > 0;
    const isExpanded = expandedFolders.has(f.id);
    const noteCount = countNotesInFolder(f.id);
    const isRenaming = renamingFolderId === f.id;
    const isRoot = f.id === ROOT_NOTES_FOLDER_ID;

    return (
      <View key={f.id} style={{ marginLeft: depth * 12 }}>
        <TouchableOpacity
          onPress={() => setActiveFolderId(f.id)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingVertical: 8,
            paddingHorizontal: 10,
            borderRadius: 10,
            backgroundColor: isSelected ? `${accent}15` : 'transparent',
            borderRightWidth: isSelected ? 3 : 0,
            borderRightColor: accent,
            marginBottom: 2
          }}
        >
          {hasChildren ? (
            <TouchableOpacity onPress={() => toggleFolderExpand(f.id)} style={{ width: 16, height: 16, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 10, color: bg.muted }}>{isExpanded ? "▾" : "▸"}</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ width: 16 }} />
          )}

          <View
            style={{
              width: 12, height: 12, borderRadius: 6,
              backgroundColor: f.color || "#3b82f6"
            }}
          />

          <Ionicons name="folder" size={16} color={f.color || "#facc15"} />

          {isRenaming ? (
            <TextInput
              autoFocus
              value={renamingFolderName}
              onChangeText={setRenamingFolderName}
              onSubmitEditing={() => renameFolder(f.id, renamingFolderName)}
              onBlur={() => renameFolder(f.id, renamingFolderName)}
              style={{
                flex: 1, fontSize: 12, color: bg.text,
                backgroundColor: 'rgba(0,0,0,0.3)',
                borderRadius: 6, paddingVertical: 2, paddingHorizontal: 6
              }}
            />
          ) : (
            <Text style={{
              flex: 1, fontSize: 12,
              fontWeight: isSelected ? '600' : '400',
              color: isSelected ? bg.text : bg.muted
            }} numberOfLines={1}>{f.name}</Text>
          )}

          {noteCount > 0 && !isRenaming && (
            <Text style={{
              fontSize: 10, color: bg.muted,
              backgroundColor: 'rgba(255,255,255,0.06)',
              borderRadius: 10, paddingVertical: 1, paddingHorizontal: 6,
              fontWeight: '600'
            }}>{noteCount}</Text>
          )}

          {!isRoot && !isRenaming && (
            <TouchableOpacity
              onPress={() => { setShowAddFolder(true); setNewFolderParent(f.id); }}
              style={{ padding: 4 }}
            >
              <Ionicons name="add" size={14} color={bg.muted} />
            </TouchableOpacity>
          )}

          {!isRoot && !isRenaming && (
            <TouchableOpacity
              onPress={() => { setRenamingFolderId(f.id); setRenamingFolderName(f.name); }}
              style={{ padding: 4 }}
            >
              <Ionicons name="pencil" size={12} color={bg.muted} />
            </TouchableOpacity>
          )}

          {!isRoot && !isRenaming && (
            <TouchableOpacity
              onPress={() => deleteFolder(f.id)}
              style={{ padding: 4 }}
            >
              <Ionicons name="trash" size={12} color="#ef4444" />
            </TouchableOpacity>
          )}
        </TouchableOpacity>

        {isExpanded && children.map(c => renderFolderItem(c, depth + 1))}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: bg.bg }}>
      <StatusBar barStyle="light-content" />
      
      <SafeAreaView edges={['top']} style={{ backgroundColor: bg.bg }}>
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingVertical: 14
        }}>
          <View>
            <Text style={{ fontSize: 28, fontWeight: '800', color: bg.text }}>Notes</Text>
            <Text style={{ fontSize: 13, color: bg.muted, marginTop: 2 }}>{notesList.length} notes</Text>
          </View>
          <TouchableOpacity
            onPress={() => setShowAddNote(true)}
            style={{
              width: 44, height: 44, borderRadius: 14,
              backgroundColor: accent,
              alignItems: 'center', justifyContent: 'center',
              shadowColor: accent,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4, shadowRadius: 8,
              elevation: 6
            }}
          >
            <Ionicons name="add" size={26} color="#fff" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <View style={{ flex: 1, flexDirection: 'row', gap: 8, padding: 8 }}>
        {/* Sidebar: Folders Tree */}
        {!isSidebarCollapsed && (
          <View style={{ 
            width: 200, 
            padding: 12,
            backgroundColor: 'rgba(255, 255, 255, 0.03)',
            borderRadius: 16,
            borderWidth: 1,
            borderColor: 'rgba(255, 255, 255, 0.08)'
          }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: accent }}>FOLDERS</Text>
              <TouchableOpacity onPress={() => setIsSidebarCollapsed(true)}>
                <Ionicons name="chevron-back" size={18} color={bg.muted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => { setShowAddFolder(true); setNewFolderParent(null); }}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingVertical: 8,
                paddingHorizontal: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderStyle: 'dashed',
                borderColor: `${accent}55`,
                marginBottom: 12
              }}
            >
              <Ionicons name="add" size={16} color={accent} />
              <Text style={{ fontSize: 12, color: accent, fontWeight: '600' }}>New Folder</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setActiveFolderId(ROOT_NOTES_FOLDER_ID)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                paddingVertical: 10,
                paddingHorizontal: 10,
                borderRadius: 10,
                backgroundColor: activeFolderId === ROOT_NOTES_FOLDER_ID ? `${accent}15` : 'transparent',
                borderRightWidth: activeFolderId === ROOT_NOTES_FOLDER_ID ? 3 : 0,
                borderRightColor: accent,
                marginBottom: 4
              }}
            >
              <View style={{ width: 16 }} />
              <Ionicons name="folder" size={16} color="#facc15" />
              <Text style={{ flex: 1, fontSize: 12, fontWeight: '700', color: bg.text }}>All Notes</Text>
              <Text style={{
                fontSize: 10, color: bg.muted,
                backgroundColor: 'rgba(255,255,255,0.06)',
                borderRadius: 10, paddingVertical: 1, paddingHorizontal: 6
              }}>{notesList.length}</Text>
            </TouchableOpacity>

            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {folderChildren(null).filter(f => f.id !== ROOT_NOTES_FOLDER_ID).map(f => renderFolderItem(f))}
            </ScrollView>
          </View>
        )}

        {/* Notes List */}
        <View style={{ 
          flex: 1, 
          padding: 12,
          backgroundColor: 'rgba(255, 255, 255, 0.03)',
          borderRadius: 16,
          borderWidth: 1,
          borderColor: 'rgba(255, 255, 255, 0.08)'
        }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            {isSidebarCollapsed && (
              <TouchableOpacity onPress={() => setIsSidebarCollapsed(false)}>
                <Ionicons name="chevron-forward" size={20} color={bg.muted} />
              </TouchableOpacity>
            )}
            <View style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: 'rgba(0,0,0,0.2)',
              borderRadius: 10,
              paddingHorizontal: 12,
              height: 40,
              borderWidth: 1,
              borderColor: `${bg.border}55`
            }}>
              <Ionicons name="search" size={16} color={bg.muted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder="Search notes..."
                placeholderTextColor={bg.muted}
                style={{
                  flex: 1,
                  marginLeft: 8,
                  color: bg.text,
                  fontSize: 13
                }}
              />
            </View>
          </View>

          <FlatList
            data={filteredNotes}
            keyExtractor={n => n.id}
            contentContainerStyle={{ gap: 8, paddingBottom: bottom + 20 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item: n }) => {
              const isSelected = activeNoteId === n.id;
              return (
                <TouchableOpacity
                  onPress={() => router.push(`/notes/${n.id}`)}
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    backgroundColor: isSelected ? 'rgba(255,255,255,0.06)' : 'transparent',
                    borderWidth: 1,
                    borderColor: isSelected ? `${accent}44` : 'rgba(255,255,255,0.04)'
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <Text style={{ fontSize: 16 }}>{n.icon || "📄"}</Text>
                    <Text style={{
                      flex: 1,
                      fontWeight: '700',
                      fontSize: 13,
                      color: isSelected ? accent : bg.text
                    }} numberOfLines={1}>{n.title}</Text>
                    <TouchableOpacity onPress={() => deleteNote(n.id)} style={{ padding: 4 }}>
                      <Ionicons name="trash-outline" size={16} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                  <Text style={{
                    fontSize: 11,
                    color: bg.muted,
                    lineHeight: 16
                  }} numberOfLines={2}>
                    {(n.content || "").slice(0, 100) || "No content"}
                  </Text>
                  <Text style={{
                    fontSize: 10,
                    color: bg.muted,
                    marginTop: 6
                  }}>
                    {new Date(n.updatedAt || n.created).toLocaleDateString()}
                  </Text>
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <View style={{ alignItems: 'center', paddingTop: 60 }}>
                <Text style={{ fontSize: 50, marginBottom: 16 }}>📝</Text>
                <Text style={{ fontSize: 18, fontWeight: '700', color: bg.text, marginBottom: 8 }}>No notes found</Text>
                <Text style={{ fontSize: 13, color: bg.muted }}>Tap + to create a new note</Text>
              </View>
            }
          />
        </View>
      </View>

      {/* Add Folder Modal */}
      <Modal
        visible={showAddFolder}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddFolder(false)}
      >
        <View style={{
          flex: 1, backgroundColor: '#0008',
          justifyContent: 'flex-end'
        }}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowAddFolder(false)} />
          <View style={{
            backgroundColor: bg.card, borderRadius: 24,
            padding: 24, paddingBottom: 24 + bottom
          }}>
            <View style={{
              width: 40, height: 4, borderRadius: 2,
              backgroundColor: bg.border,
              alignSelf: 'center', marginBottom: 20
            }} />
            <Text style={{
              fontSize: 20, fontWeight: '800',
              color: bg.text, marginBottom: 16
            }}>New Folder</Text>
            <TextInput
              autoFocus
              value={newFolderName}
              onChangeText={setNewFolderName}
              onSubmitEditing={createFolder}
              placeholder="Folder name..."
              placeholderTextColor={bg.muted}
              style={{
                backgroundColor: 'rgba(0,0,0,0.2)',
                borderRadius: 14, padding: 16,
                color: bg.text, fontSize: 16,
                borderWidth: 1, borderColor: `${accent}44`,
                marginBottom: 16
              }}
            />
            <TouchableOpacity onPress={createFolder} style={{
              backgroundColor: accent, borderRadius: 14,
              padding: 16, alignItems: 'center'
            }}>
              <Text style={{
                color: '#fff', fontSize: 16, fontWeight: '800'
              }}>Create Folder</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add Note Modal */}
      <Modal
        visible={showAddNote}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAddNote(false)}
      >
        <View style={{
          flex: 1, backgroundColor: '#0008',
          justifyContent: 'flex-end'
        }}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowAddNote(false)} />
          <View style={{
            backgroundColor: bg.card, borderRadius: 24,
            padding: 24, paddingBottom: 24 + bottom
          }}>
            <View style={{
              width: 40, height: 4, borderRadius: 2,
              backgroundColor: bg.border,
              alignSelf: 'center', marginBottom: 20
            }} />
            <Text style={{
              fontSize: 20, fontWeight: '800',
              color: bg.text, marginBottom: 16
            }}>New Note</Text>

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
              {EMOJI_LIST.map(emoji => (
                <TouchableOpacity
                  key={emoji}
                  onPress={() => setNewNoteIcon(emoji)}
                  style={{
                    width: 40, height: 40,
                    borderRadius: 10,
                    alignItems: 'center', justifyContent: 'center',
                    backgroundColor: newNoteIcon === emoji ? accent : 'rgba(0,0,0,0.2)',
                    borderWidth: 1,
                    borderColor: newNoteIcon === emoji ? accent : bg.border
                  }}
                >
                  <Text style={{ fontSize: 20 }}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TextInput
              autoFocus
              value={newNoteTitle}
              onChangeText={setNewNoteTitle}
              onSubmitEditing={createNote}
              placeholder="Note title..."
              placeholderTextColor={bg.muted}
              style={{
                backgroundColor: 'rgba(0,0,0,0.2)',
                borderRadius: 14, padding: 16,
                color: bg.text, fontSize: 16,
                borderWidth: 1, borderColor: `${accent}44`,
                marginBottom: 16
              }}
            />
            <TouchableOpacity onPress={createNote} style={{
              backgroundColor: accent, borderRadius: 14,
              padding: 16, alignItems: 'center'
            }}>
              <Text style={{
                color: '#fff', fontSize: 16, fontWeight: '800'
              }}>Create Note</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
