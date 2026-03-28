import {
  View, Text, TouchableOpacity,
  TextInput, Modal, Alert, StatusBar, ScrollView, Platform
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useState, useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { useApp } from '../../context/StateContext';

const FOLDER_COLORS = [
  '#3b82f6','#8b5cf6','#10b981','#f59e0b',
  '#ec4899','#ef4444','#06b6d4','#f97316',
  '#84cc16','#6366f1','#14b8a6','#64748b'
];

const ROOT_MY_LIFE_ID = 'my_life';

// Get all descendant folder IDs (with safety limit)
const getAllFolderIds = (folders: any[], folderId: string): Set<string> => {
  const allIds = new Set([folderId]);
  let changed = true;
  let iterations = 0;
  const maxIterations = 100; // Safety limit
  while (changed && iterations < maxIterations) {
    changed = false;
    iterations++;
    (folders || []).forEach((f: any) => {
      if (f?.parentId && allIds.has(f.parentId) && !allIds.has(f.id)) {
        allIds.add(f.id);
        changed = true;
      }
    });
  }
  return allIds;
};

export default function FoldersScreen() {
  const { bottom } = useSafeAreaInsets();
  const router = useRouter();
  const S = useApp();
  const {
    folders, setFolders, tasks, setTasks, bg, accent
  } = S;

  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [addParentId, setAddParentId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [colorPickerId, setColorPickerId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  // Track rendered folders to prevent infinite recursion
  const [renderedIds] = useState(() => new Set<string>());

  // Memoize folder counts to avoid recalculation on every render
  const folderCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    const folderList = folders || [];
    const taskList = tasks || [];
    
    folderList.forEach((f: any) => {
      const allIds = getAllFolderIds(folderList, f.id);
      counts[f.id] = taskList.filter((t: any) => allIds.has(t?.folderId) && !t?.done).length;
    });
    return counts;
  }, [folders, tasks]);

  const getFolderCount = (folderId: string) => folderCounts[folderId] || 0;

  const addFolder = (name: string, parentId: string | null = null) => {
    const id = `folder_${Date.now()}`;
    const color = FOLDER_COLORS[Math.floor(Math.random() * FOLDER_COLORS.length)];
    setFolders((p: any[]) => [...(p || []), { id, name, color, parentId }]);
  };

  const renameFolder = (id: string, name: string) => {
    setFolders((prev: any[]) => (prev||[]).map((f: any) =>
      f.id === id ? { ...f, name } : f
    ));
  };

  const changeColor = (id: string, color: string) => {
    setFolders((prev: any[]) => (prev||[]).map((f: any) =>
      f.id === id ? { ...f, color } : f
    ));
    setColorPickerId(null);
  };

  const deleteFolder = (folderId: string) => {
    if (folderId === ROOT_MY_LIFE_ID) return;
    const idsToDelete = getAllFolderIds(folders || [], folderId);
    setFolders((p: any[]) => (p || []).filter((f: any) => !idsToDelete.has(f.id)));
    setTasks((p: any[]) => (p || []).filter((task: any) => !idsToDelete.has(task?.folderId)));
  };

  const renderFolder = (folder: any, depth = 0, visited = new Set<string>()): React.ReactElement | null => {
    // Prevent infinite recursion from circular references
    if (visited.has(folder.id)) return null;
    visited.add(folder.id);
    
    const children = (folders||[]).filter((f: any) => f.parentId === folder.id && !visited.has(f.id));
    const count = getFolderCount(folder.id);
    const isCollapsed = collapsed[folder.id];
    const isEditing = editingId === folder.id;
    const folderColor = folder.color || accent;
    const isRoot = folder.id === ROOT_MY_LIFE_ID;

    return (
      <View key={folder.id}>
        <TouchableOpacity
          onPress={() => router.push(`/folders/${folder.id}`)}
          onLongPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            setEditingId(folder.id);
            setEditName(folder.name);
          }}
          activeOpacity={0.7}
          style={{
            flexDirection: 'row', alignItems: 'center',
            paddingLeft: 16 + depth * 18,
            paddingRight: 16, paddingVertical: 13,
            backgroundColor: bg.card,
            borderRadius: 14,
            marginBottom: 6,
            marginHorizontal: 16,
            borderWidth: 1, borderColor: bg.border,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 2 },
            shadowOpacity: 0.08, shadowRadius: 4,
            elevation: 2
          }}
        >
          {/* Color dot + picker */}
          <TouchableOpacity
            onPress={(e) => {
              e.stopPropagation();
              Haptics.selectionAsync();
              setColorPickerId(
                colorPickerId === folder.id ? null : folder.id
              );
            }}
            style={{
              width: 14, height: 14, borderRadius: 7,
              backgroundColor: folderColor,
              marginRight: 10,
              shadowColor: folderColor,
              shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.6, shadowRadius: 4,
              elevation: 2
            }}
          />

          {/* Icon */}
          <Text style={{ fontSize: 18, marginRight: 10 }}>📁</Text>

          {/* Name */}
          {isEditing ? (
            <TextInput
              autoFocus
              value={editName}
              onChangeText={setEditName}
              onSubmitEditing={() => {
                if (editName.trim()) renameFolder(folder.id, editName.trim());
                setEditingId(null);
              }}
              onBlur={() => {
                if (editName.trim()) renameFolder(folder.id, editName.trim());
                setEditingId(null);
              }}
              style={{
                flex: 1, color: bg.text, fontSize: 15,
                fontWeight: '600', borderBottomWidth: 1,
                borderBottomColor: accent
              }}
            />
          ) : (
            <Text style={{
              flex: 1, fontSize: 15, fontWeight: '600', color: bg.text
            }} numberOfLines={1}>
              {folder.name}
            </Text>
          )}

          {/* Count badge */}
          {count > 0 && (
            <View style={{
              backgroundColor: accent + '22', borderRadius: 99,
              paddingHorizontal: 8, paddingVertical: 2, marginRight: 8
            }}>
              <Text style={{
                fontSize: 11, fontWeight: '700', color: accent
              }}>{count}</Text>
            </View>
          )}

          {/* Actions */}
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {/* Add subfolder */}
            <TouchableOpacity
              onPress={(e) => {
                e.stopPropagation();
                setAddParentId(folder.id);
                setShowAdd(true);
              }}
              style={{
                width: 28, height: 28, borderRadius: 7,
                backgroundColor: bg.surface || bg.card,
                alignItems: 'center', justifyContent: 'center'
              }}
            >
              <Text style={{ color: bg.muted, fontSize: 16 }}>+</Text>
            </TouchableOpacity>

            {/* Collapse if has children */}
            {children.length > 0 && (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  setCollapsed(p => ({
                    ...p, [folder.id]: !p?.[folder.id]
                  }));
                }}
                style={{
                  width: 28, height: 28, borderRadius: 7,
                  backgroundColor: bg.surface || bg.card,
                  alignItems: 'center', justifyContent: 'center'
                }}
              >
                <Text style={{ color: bg.muted, fontSize: 12 }}>
                  {isCollapsed ? '▸' : '▾'}
                </Text>
              </TouchableOpacity>
            )}

            {/* Delete (not root) */}
            {!isRoot && (
              <TouchableOpacity
                onPress={(e) => {
                  e.stopPropagation();
                  if (Platform.OS === 'web') {
                    if (window.confirm(`Delete "${folder.name}" and all its contents?`)) {
                      deleteFolder(folder.id);
                    }
                  } else {
                    Alert.alert(
                      'Delete Folder',
                      `Delete "${folder.name}" and all its contents?`,
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Delete', style: 'destructive',
                          onPress: () => deleteFolder(folder.id)
                        }
                      ]
                    );
                  }
                }}
                style={{
                  width: 28, height: 28, borderRadius: 7,
                  backgroundColor: '#ef444418',
                  alignItems: 'center', justifyContent: 'center'
                }}
              >
                <Text style={{ color: '#ef4444', fontSize: 13 }}>×</Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>

        {/* Color Picker */}
        {colorPickerId === folder.id && (
          <View style={{
            marginHorizontal: 16 + depth * 18,
            marginBottom: 8, marginTop: -2,
            backgroundColor: bg.card,
            borderRadius: 12, padding: 10,
            borderWidth: 1, borderColor: bg.border,
            flexDirection: 'row', flexWrap: 'wrap', gap: 8
          }}>
            {FOLDER_COLORS.map(c => (
              <TouchableOpacity
                key={c}
                onPress={() => changeColor(folder.id, c)}
                style={{
                  width: 28, height: 28, borderRadius: 14,
                  backgroundColor: c,
                  borderWidth: folder.color === c ? 3 : 0,
                  borderColor: '#fff',
                  transform: [{ scale: folder.color === c ? 1.15 : 1 }]
                }}
              />
            ))}
          </View>
        )}

        {/* Children */}
        {!isCollapsed && children.map((child: any) =>
          renderFolder(child, depth + 1, new Set(visited))
        )}
      </View>
    );
  };

  const rootFolders = (folders||[]).filter((f: any) => !f.parentId);
  const totalOpenTasks = (tasks||[]).filter((t: any) => !t.done).length;

  return (
    <View style={{ flex: 1, backgroundColor: bg.bg }}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: bg.bg }}>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20, paddingVertical: 16
        }}>
          <View>
            <Text style={{
              fontSize: 28, fontWeight: '800', color: bg.text
            }}>Folders</Text>
            <Text style={{
              fontSize: 13, color: bg.muted, marginTop: 2
            }}>
              {(folders||[]).length} folders · {totalOpenTasks} open tasks
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              setAddParentId(null);
              setShowAdd(true);
            }}
            style={{
              width: 44, height: 44, borderRadius: 14,
              backgroundColor: accent,
              alignItems: 'center', justifyContent: 'center',
              shadowColor: accent,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.4, shadowRadius: 8, elevation: 6
            }}
          >
            <Ionicons name="add" size={26} color="#fff" />
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <ScrollView
        contentContainerStyle={{ paddingBottom: 80 + bottom, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        {rootFolders.map((f: any) => renderFolder(f, 0))}

        {/* Add root folder button */}
        <TouchableOpacity
          onPress={() => { setAddParentId(null); setShowAdd(true); }}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 10,
            marginHorizontal: 16, marginTop: 8,
            padding: 14, borderRadius: 14, borderWidth: 1,
            borderStyle: 'dashed', borderColor: bg.border
          }}
        >
          <View style={{
            width: 28, height: 28, borderRadius: 8,
            backgroundColor: accent + '18',
            alignItems: 'center', justifyContent: 'center'
          }}>
            <Text style={{ color: accent, fontSize: 18 }}>+</Text>
          </View>
          <Text style={{ color: bg.muted, fontSize: 14, fontWeight: '500' }}>
            New Folder
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Add Folder Modal */}
      <Modal
        visible={showAdd}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAdd(false)}
      >
        <View style={{ flex: 1, backgroundColor: '#0008', justifyContent: 'flex-end' }}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => setShowAdd(false)} />
          <View style={{
            backgroundColor: bg.card, borderRadius: 24,
            padding: 24, paddingBottom: 24 + bottom
          }}>
            <View style={{
              width: 40, height: 4, borderRadius: 2,
              backgroundColor: bg.border, alignSelf: 'center', marginBottom: 20
            }} />
            <Text style={{
              fontSize: 20, fontWeight: '800', color: bg.text, marginBottom: 6
            }}>
              {addParentId
                ? `New subfolder in "${(folders||[]).find((f: any)=>f.id===addParentId)?.name}"`
                : 'New Folder'
              }
            </Text>
            <TextInput
              autoFocus
              value={newName}
              onChangeText={setNewName}
              onSubmitEditing={() => {
                if (newName.trim()) {
                  addFolder(newName.trim(), addParentId);
                  setNewName('');
                  setShowAdd(false);
                }
              }}
              placeholder="Folder name..."
              placeholderTextColor={bg.muted}
              style={{
                backgroundColor: bg.surface || 'rgba(0,0,0,0.2)',
                borderRadius: 14,
                padding: 16, color: bg.text, fontSize: 16,
                borderWidth: 1, borderColor: accent + '44', marginBottom: 16
              }}
            />
            <TouchableOpacity
              onPress={() => {
                if (newName.trim()) {
                  addFolder(newName.trim(), addParentId);
                  setNewName('');
                  setShowAdd(false);
                }
              }}
              style={{
                backgroundColor: accent, borderRadius: 14,
                padding: 16, alignItems: 'center'
              }}
            >
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>
                Create Folder
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
