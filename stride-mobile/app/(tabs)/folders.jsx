import React from "react";
import { View, Text, FlatList, TouchableOpacity, TextInput, Alert, ScrollView } from "react-native";
import { useStorage } from "../../src/hooks/useStorage";
import { Folder, ChevronRight, ChevronDown, Plus, Trash2, BookOpen, Lock, Unlock, ArrowUp, ArrowDown, Palette, Pencil, MoreHorizontal } from "lucide-react-native";
import Animated, { FadeInDown, Layout } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { COURSES_BASE, ACCENTS } from "../../src/config/appData";

export default function FoldersScreen() {
  try {
  const [folders, setFolders, loaded] = useStorage("mlpv4_folders", [
    { id: "my_life", name: "My Life", color: "#3b82f6", icon: "🌍", parentId: null, order: 0 },
    { id: "folder_work", name: "Work", color: "#ef4444", icon: "💼", parentId: "my_life", order: 1 },
    { id: "folder_personal", name: "Personal", color: "#ec4899", icon: "👤", parentId: "my_life", order: 2 },
    { id: "folder_content", name: "Content", color: "#f59e0b", icon: "📚", parentId: "my_life", order: 3 },
    { id: "folder_study", name: "Study", color: "#10b981", icon: "📖", parentId: "folder_content", order: 4 },
    { id: "folder_courses", name: "Courses", color: "#a855f7", icon: "🎓", parentId: "folder_content", order: 5 },
  ]);
  const [tasks] = useStorage("mlpv4_tasks", []);
  const [courseDefs, setCourseDefs, coursesLoaded] = useStorage("mlpv5_course_defs", COURSES_BASE);
  const router = useRouter();

  const [expanded, setExpanded] = React.useState(new Set(["my_life", "folder_content"]));
  const [editingId, setEditingId] = React.useState(null);
  const [tempName, setTempName] = React.useState("");
  const [showColorPicker, setShowColorPicker] = React.useState(null);

  React.useEffect(() => {
    if (coursesLoaded) {
      const existingIds = new Set(courseDefs.map(c => c.id));
      const missing = COURSES_BASE.filter(c => !existingIds.has(c.id));
      if (missing.length > 0) {
        setCourseDefs(prev => [...prev, ...missing]);
      }
    }
  }, [coursesLoaded]);

  React.useEffect(() => {
    if (loaded) {
      const hasMyLife = folders.some(f => f.id === "my_life");
      if (!hasMyLife) {
        setFolders(prev => [
          { id: "my_life", name: "My Life", color: "#3b82f6", icon: "🌍", parentId: null, order: 0 },
          { id: "folder_work", name: "Work", color: "#ef4444", icon: "💼", parentId: "my_life", order: 1 },
          { id: "folder_personal", name: "Personal", color: "#ec4899", icon: "👤", parentId: "my_life", order: 2 },
          { id: "folder_content", name: "Content", color: "#f59e0b", icon: "📚", parentId: "my_life", order: 3 },
          { id: "folder_study", name: "Study", color: "#10b981", icon: "📖", parentId: "folder_content", order: 4 },
          { id: "folder_courses", name: "Courses", color: "#a855f7", icon: "🎓", parentId: "folder_content", order: 5 },
          ...prev
        ]);
      }
    }
  }, [loaded, folders.length]);

  const toggleExpand = (id) => {
    setExpanded(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleLock = (id) => {
    setFolders(prev => prev.map(f => f.id === id ? { ...f, locked: !f.locked } : f));
  };

  const reorderFolder = (id, direction) => {
    setFolders(prev => {
      const fnd = prev.find(f => f.id === id);
      if (!fnd) return prev;
      const parentId = fnd.parentId;
      const sibs = prev.filter(f => f.parentId === parentId).sort((a, b) => (a.order || 0) - (b.order || 0));
      const idx = sibs.findIndex(f => f.id === id);
      if (direction === 'up' && idx > 0) {
        const nextIdx = idx - 1;
        const targetId = sibs[nextIdx].id;
        return prev.map(f => {
          if (f.id === id) return { ...f, order: idx - 1 };
          if (f.id === targetId) return { ...f, order: idx };
          return f;
        });
      }
      if (direction === 'down' && idx < sibs.length - 1) {
        const nextIdx = idx + 1;
        const targetId = sibs[nextIdx].id;
        return prev.map(f => {
          if (f.id === id) return { ...f, order: idx + 1 };
          if (f.id === targetId) return { ...f, order: idx };
          return f;
        });
      }
      return prev;
    });
  };

  const updateFolderColor = (id, color) => {
    setFolders(prev => prev.map(f => f.id === id ? { ...f, color } : f));
    setShowColorPicker(null);
  };

  const deleteFolder = (id, name) => {
    Alert.alert(
      "Delete Folder",
      `Are you sure you want to delete "${name}"? All tasks inside will become unassigned.`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: () => setFolders(prev => prev.filter(f => f.id !== id))
        }
      ]
    );
  };

  const updateFolderName = (id) => {
    setFolders(prev => prev.map(f => f.id === id ? { ...f, name: tempName } : f));
    setEditingId(null);
  };

  const getVisibleItems = () => {
    const items = [];
    const buildTree = (parentId, depth = 0) => {
      const children = folders.filter(f => {
        const pid = f.parentId;
        if (parentId === null) return !pid || pid === "";
        return pid === parentId;
      }).sort((a,b) => (a.order || 0) - (b.order || 0));
      
      children.forEach(f => {
        items.push({ ...f, depth, type: 'folder' });
        if (expanded.has(f.id)) {
          if (f.id === "folder_courses") {
            courseDefs.forEach(c => {
              items.push({ ...c, depth: depth + 1, type: 'course', parentId: f.id });
            });
          }
          buildTree(f.id, depth + 1);
        }
      });
    };
    buildTree(null);
    return items;
  };

  // Extracted as a standalone component so useState is valid
  const FolderItem = React.memo(({ item, index }) => {
    const [showMenu, setShowMenu] = React.useState(false);
    const isEditing = editingId === item.id;
    const isPickingColor = showColorPicker === item.id;
    const taskCount = item.type === 'folder' ? tasks.filter(t => t.folderId === item.id).length : 0;

    return (
      <Animated.View 
        entering={FadeInDown.delay(index * 50)} 
        layout={Layout.springify()}
        className="mb-3"
      >
        <View 
          className={`bg-white/5 border border-white/10 rounded-3xl p-4 flex-row items-center ${item.type === 'course' ? 'bg-primary/5 border-primary/20' : ''}`}
          style={{ 
            marginLeft: item.depth * 16,
            borderLeftWidth: item.type === 'folder' ? 4 : 1,
            borderLeftColor: item.color || "#3b82f6"
          }}
        >
          {item.depth > 0 && (
            <View className="absolute -left-3 top-0 bottom-0 w-[1px] bg-white/10" />
          )}

          <TouchableOpacity 
            onPress={() => {
              if (item.type === 'folder') {
                router.push({ pathname: "/(tabs)/tasks", params: { folderId: item.id } });
              } else {
                router.push({ pathname: "/course-detail", params: { id: item.id } });
              }
            }}
            className="flex-row flex-1 items-center"
            style={{ gap: 10 }}
          >
            <View className="w-10 h-10 rounded-xl items-center justify-center shadow-sm bg-white/10">
              {item.type === 'course' ? (
                <BookOpen size={22} color={item.color || "#3b82f6"} />
              ) : (
                <Folder size={22} color={item.color || "#3b82f6"} fill={item.color + "40"} />
              )}
            </View>
            <View className="flex-1 flex-row items-center">
              {isEditing ? (
                <TextInput 
                  className="text-white text-base font-bold bg-white/10 px-2 rounded py-1"
                  value={tempName}
                  onChangeText={setTempName}
                  onBlur={() => updateFolderName(item.id)}
                  onSubmitEditing={() => updateFolderName(item.id)}
                  autoFocus
                />
              ) : (
                <Text className="text-white text-lg font-bold mr-2" numberOfLines={1}>
                  {item.name || item.title}
                </Text>
              )}
              {item.locked && <Lock size={12} color="#ef4444" style={{ marginLeft: 4 }} />}
            </View>
            <Text className="text-gray-500 text-[10px] uppercase font-bold tracking-tight ml-2">
              {item.type === 'folder' ? `${taskCount} tasks` : 'Course Content'}
            </Text>
          </TouchableOpacity>

          <View className="flex-row items-center">
            <TouchableOpacity onPress={() => setShowMenu(!showMenu)} className="p-2">
              <MoreHorizontal size={24} color="#64748b" />
            </TouchableOpacity>
            {showMenu && (
              <View style={{ position: 'absolute', top: 40, right: 0, zIndex: 10, backgroundColor: '#222C', borderRadius: 12, padding: 8, minWidth: 150 }}>
                <TouchableOpacity onPress={() => { setEditingId(item.id); setTempName(item.name || item.title); setShowMenu(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 8 }}>
                  <Pencil size={18} color="#fff" />
                  <Text style={{ color: '#fff', marginLeft: 8 }}>تعديل الاسم</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setShowColorPicker(isPickingColor ? null : item.id); setShowMenu(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 8 }}>
                  <Palette size={18} color={item.color || "#fff"} />
                  <Text style={{ color: '#fff', marginLeft: 8 }}>تغيير اللون</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { reorderFolder(item.id, 'up'); setShowMenu(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 8 }}>
                  <ArrowUp size={16} color="#fff" />
                  <Text style={{ color: '#fff', marginLeft: 8 }}>تحريك لأعلى</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { reorderFolder(item.id, 'down'); setShowMenu(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 8 }}>
                  <ArrowDown size={16} color="#fff" />
                  <Text style={{ color: '#fff', marginLeft: 8 }}>تحريك لأسفل</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { toggleLock(item.id); setShowMenu(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 8 }}>
                  {item.locked ? <Lock size={18} color="#ef4444" /> : <Unlock size={18} color="#fff" />}
                  <Text style={{ color: '#fff', marginLeft: 8 }}>{item.locked ? 'إلغاء القفل' : 'قفل'}</Text>
                </TouchableOpacity>
                {!["my_life", "folder_content", "folder_courses"].includes(item.id) && (
                  <TouchableOpacity onPress={() => { deleteFolder(item.id, item.name); setShowMenu(false); }} style={{ flexDirection: 'row', alignItems: 'center', padding: 8 }}>
                    <Trash2 size={18} color="#ef4444" />
                    <Text style={{ color: '#ef4444', marginLeft: 8 }}>حذف</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
        
        {isPickingColor && (
          <Animated.View entering={FadeInDown} className="mt-2 px-4 py-3 bg-white/5 rounded-2xl flex-row justify-between items-center mx-4">
             {ACCENTS.map(acc => (
               <TouchableOpacity 
                 key={acc.id} 
                 onPress={() => updateFolderColor(item.id, acc.color)}
                 className={`w-7 h-7 rounded-full border-2 ${item.color === acc.color ? 'border-white' : 'border-transparent'}`}
                 style={{ backgroundColor: acc.color }}
               />
             ))}
          </Animated.View>
        )}
      </Animated.View>
    );
  });

  const renderItem = ({ item, index }) => <FolderItem item={item} index={index} />;

    return (
    <View className="flex-1 bg-background px-4 pt-14">
      <View className="flex-row justify-between items-end mb-8">
        <View>
          <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Organize</Text>
          <Text className="text-white text-3xl font-black">Folders</Text>
        </View>
        <TouchableOpacity 
          className="w-10 h-10 bg-white/5 rounded-full items-center justify-center border border-white/10"
          onPress={() => {
            const name = "New Folder " + (folders.length + 1);
            const newFolder = {
              id: Date.now().toString(),
              name,
              color: "#3b82f6",
              icon: "📁",
              parentId: "my_life",
              order: folders.length,
              locked: false
            };
            setFolders(prev => [...prev, newFolder]);
            setExpanded(prev => new Set(prev).add("my_life"));
          }}
        >
            <Plus size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={getVisibleItems()}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        ListEmptyComponent={
          <View className="items-center justify-center py-20">
            <Text className="text-gray-600 text-base">No folders found</Text>
          </View>
        }
      />
    </View>
    );
  } catch (err) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#111' }}>
        <Text style={{ color: 'red', fontSize: 18, fontWeight: 'bold', marginBottom: 8 }}>حدث خطأ في شاشة الفولدرات</Text>
        <Text style={{ color: '#fff', fontSize: 12 }}>{err?.message || 'Unknown error'}</Text>
      </View>
    );
  }
}
