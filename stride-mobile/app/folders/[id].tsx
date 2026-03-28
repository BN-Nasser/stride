import {
  View, Text, ScrollView, TouchableOpacity,
  TextInput, StatusBar, FlatList, Alert, Modal, Platform
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useMemo, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useApp } from '../../context/StateContext';
import { TaskCard } from '../../components/TaskCard';
import { HabitCard } from '../../components/HabitCard';
import { CourseCard } from '../../components/CourseCard';

export default function FolderDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { bottom } = useSafeAreaInsets();
  const S = useApp();
  const {
    folders, tasks, habitDefs, habits, habHist,
    courseDefs, courseProgress, setCourseProgress, subProg, setSubProg, notes,
    bg, accent, settings, TODAY, ACCENTS, ROOT_MY_LIFE_ID,
    toggleTaskDone, toggleHabit, toggleSubtask, addSubtaskToTask,
    renameFolder, folderPages, coreFolderPages, activeFolderPageId, setActiveFolderPageId,
    newFolderPageName, setNewFolderPageName, addFolderCustomPage, deleteFolderCustomPage,
    editingPageId, setEditingPageId, editingPageName, setEditingPageName,
    commitRenameFolderPage, cancelRenameFolderPage, beginRenameFolderPage,
    setActiveFolderId
  } = S;

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [showAddTask, setShowAddTask] = useState(false);
  const [showAddPage, setShowAddPage] = useState(false);

  // Folder Settings Modal
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [editingFolderName, setEditingFolderName] = useState('');

  const folder = (folders||[]).find((f: any) => f.id === id);

  if (!folder) {
    return (
      <View style={{ flex: 1, backgroundColor: bg.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: bg.muted }}>Folder not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={{ color: accent, marginTop: 8 }}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Generate dynamic pages
  const folderViewPages = useMemo(() => {
    let pages: any[] = [];
    if (coreFolderPages?.tasks?.enabled) {
      pages.push({ id: "tasks", name: coreFolderPages.tasks.nameEn, nameAr: coreFolderPages.tasks.nameAr || "مهام", pageType: "tasks" });
    }
    if (coreFolderPages?.habits?.enabled) {
      pages.push({ id: "habits", name: coreFolderPages.habits.nameEn, nameAr: coreFolderPages.habits.nameAr || "عادات", pageType: "habits" });
    }
    if (coreFolderPages?.courses?.enabled) {
      pages.push({ id: "courses", name: coreFolderPages.courses.nameEn, nameAr: coreFolderPages.courses.nameAr || "كورسات", pageType: "courses" });
    }
    if (folderPages) {
      const existingIds = new Set(pages.map(p => p.id));
      const customPages = folderPages.filter((p: any) => 
        (!p.folderId || p.folderId === id || p.folderId === ROOT_MY_LIFE_ID) && 
        !existingIds.has(p.id)
      );
      pages = [...pages, ...customPages];
    }
    return pages;
  }, [coreFolderPages, folderPages, id, ROOT_MY_LIFE_ID]);

  // Set default active tab if not set or invalid
  useEffect(() => {
    setActiveFolderId(id);
    if (folderViewPages.length > 0) {
      if (!activeFolderPageId || !folderViewPages.some(p => p.id === activeFolderPageId)) {
        setActiveFolderPageId(folderViewPages[0].id);
      }
    }
  }, [folderViewPages, activeFolderPageId]);

  const activePage = folderViewPages.find(p => p.id === activeFolderPageId) || folderViewPages[0];
  const activePageType = activePage?.pageType || 'tasks';

  // Collect all IDs for folder and its children (used only for core 'tasks'/'habits'/'courses' roll-up)
  const allFolderIds = useMemo(() => {
    const ids = new Set([id as string]);
    let changed = true;
    while (changed) {
      changed = false;
      (folders||[]).forEach((f: any) => {
        if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
          ids.add(f.id);
          changed = true;
        }
      });
    }
    return ids;
  }, [folders, id]);

  const childFolders = (folders||[]).filter((f: any) => f.parentId === id);
  
  // Filter items based on active page
  const folderTasks = (tasks||[]).filter((t: any) => {
    if (activePage?.id === 'tasks') return allFolderIds.has(t.folderId);
    return t.pageId === activeFolderPageId && t.folderId === id;
  });

  const folderHabits = (habitDefs||[]).filter((h: any) => allFolderIds.has(h.folderId || ROOT_MY_LIFE_ID)).map((h: any) => ({
    ...h, name: settings?.lang === 'ar' ? h.nameAr : h.nameEn || h.name
  }));
  const folderCourses = (courseDefs||[]).filter((c: any) => allFolderIds.has(c.folderId || ROOT_MY_LIFE_ID));
  const notesList = Array.isArray(notes) ? notes : (notes?.notes || []);
  const folderNotes = notesList.filter((n: any) => allFolderIds.has(n.folderId || 'notes_root'));

  const todayH = habits?.[TODAY] || {};
  const folderColor = folder.color || accent;
  const isAr = settings?.lang === 'ar';

  const openTasksCount = folderTasks.filter((t: any) => !t.done).length;

  const getChildFolderCount = (folderId: string) => {
    const childIds = new Set([folderId]);
    let changed = true;
    while (changed) {
      changed = false;
      (folders||[]).forEach((f: any) => {
        if (f.parentId && childIds.has(f.parentId) && !childIds.has(f.id)) {
          childIds.add(f.id);
          changed = true;
        }
      });
    }
    return (tasks||[]).filter((t: any) => childIds.has(t.folderId) && !t.done).length;
  };

  const addTask = () => {
    if (!newTaskTitle.trim()) return;
    const newTask = {
      id: `task_${Date.now()}`,
      title: newTaskTitle.trim(),
      folderId: id,
      pageId: activeFolderPageId,
      priority: 'medium',
      dueDate: TODAY,
      done: false,
      tags: [],
      subtasks: [],
      note: '',
      createdAt: Date.now()
    };
    S.setTasks((prev: any) => [newTask, ...(prev||[])]);
    setNewTaskTitle('');
    setShowAddTask(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const doSess = (courseId: string, sessionIdx: number) => {
    setCourseProgress((prev: any) => ({ ...prev, [courseId]: (prev?.[courseId] || 0) + 1 }));
  };

  const doSub = (courseId: string, sessionIdx: number, subIdx: number) => {
    const key = `${courseId}_${sessionIdx}`;
    setSubProg((prev: any) => ({ ...prev, [key]: (prev?.[key] || 0) + 1 }));
  };
  
  const handleRenameFolder = () => {
    if (editingFolderName.trim()) {
      renameFolder(folder.id, editingFolderName.trim(), folderColor, folder.iconKey);
    }
    setShowSettingsModal(false);
  };

  const handleUpdateFolderColor = (color: string) => {
    renameFolder(folder.id, folder.name, color, folder.iconKey);
  };

  const renderContent = () => {
    if (activePageType === 'tasks') {
      return (
        <>
          {showAddTask && (
            <View style={{ marginBottom: 10, flexDirection: 'row', gap: 8 }}>
              <TextInput
                autoFocus
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                onSubmitEditing={activePageType === 'habits' ? () => {
                   if (newTaskTitle.trim()) {
                     S.addHabit?.(newTaskTitle.trim(), id);
                     setNewTaskTitle('');
                     setShowAddTask(false);
                   }
                } : addTask}
                placeholder={activePageType === 'habits' ? (isAr ? "عادة جديدة..." : "New habit...") : (isAr ? "مهمة جديدة..." : "New task...")}
                placeholderTextColor={bg.muted}
                style={{
                  flex: 1, backgroundColor: bg.card, borderRadius: 12, padding: 12,
                  color: bg.text, fontSize: 14, borderWidth: 1, borderColor: accent + '44'
                }}
              />
              <TouchableOpacity onPress={activePageType === 'habits' ? () => {
                   if (newTaskTitle.trim()) {
                     S.addHabit?.(newTaskTitle.trim(), id);
                     setNewTaskTitle('');
                     setShowAddTask(false);
                   }
              } : addTask} style={{
                backgroundColor: accent, borderRadius: 12, paddingHorizontal: 16, justifyContent: 'center'
              }}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>{isAr ? 'إضافة' : 'Add'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setShowAddTask(false)} style={{
                backgroundColor: bg.surface || bg.card, borderRadius: 12, paddingHorizontal: 12, justifyContent: 'center'
              }}>
                <Text style={{ color: bg.muted, fontSize: 18 }}>×</Text>
              </TouchableOpacity>
            </View>
          )}

          {folderTasks.filter((t: any) => !t.done).map((task: any) => (
            <TaskCard
              key={task.id}
              task={task}
              theme={bg}
              accent={accent}
              onToggle={() => toggleTaskDone?.(task.id)}
              onPress={() => router.push(`/task/${task.id}`)}
              onToggleSubtask={(taskId: string, subId: string) => toggleSubtask?.(taskId, subId)}
            />
          ))}

          {folderTasks.filter((t: any) => !t.done).length === 0 && (
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 40, marginBottom: 12 }}>✅</Text>
              <Text style={{ fontSize: 16, color: bg.muted, fontWeight: '600' }}>
                {isAr ? 'لا مهام في هذا المجلد' : 'No tasks in this folder'}
              </Text>
            </View>
          )}
        </>
      );
    }

    if (activePageType === 'habits') {
      return (
        <>
          {folderHabits.map((habit: any) => (
            <HabitCard
              key={habit.id} habit={habit} habHist={habHist} todayH={todayH}
              todayKey={TODAY} cs={bg} accent={accent}
              onToggleToday={() => toggleHabit?.(habit.id)}
            />
          ))}
          {folderHabits.length === 0 && (
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 40, marginBottom: 12 }}>🔄</Text>
              <Text style={{ fontSize: 16, color: bg.muted, fontWeight: '600' }}>
                {isAr ? 'لا عادات في هذا المجلد' : 'No habits in this folder'}
              </Text>
            </View>
          )}
        </>
      );
    }

    if (activePageType === 'courses') {
      return (
        <>
          {folderCourses.map((course: any) => (
            <CourseCard
              key={course.id} course={course} progress={courseProgress?.[course.id] || 0}
              theme={bg} accent={accent}
              onDoSess={(sessIdx: number) => doSess(course.id, sessIdx)}
              onDoSub={(sessIdx: number, subIdx: number) => doSub(course.id, sessIdx, subIdx)}
            />
          ))}
          {folderCourses.length === 0 && (
            <View style={{ alignItems: 'center', paddingTop: 60 }}>
              <Text style={{ fontSize: 40, marginBottom: 12 }}>🎓</Text>
              <Text style={{ fontSize: 16, color: bg.muted, fontWeight: '600' }}>
                {isAr ? 'لا كورسات في هذا المجلد' : 'No courses in this folder'}
              </Text>
            </View>
          )}
        </>
      );
    }
    
    // Fallback notes 
    return (
      <View style={{ alignItems: 'center', paddingTop: 60 }}>
        <Text style={{ fontSize: 40, marginBottom: 12 }}>📝</Text>
        <Text style={{ fontSize: 16, color: bg.muted, fontWeight: '600' }}>
          {isAr ? 'صفحة غير مدعومة' : 'Page type not supported yet'}
        </Text>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: bg.bg }}>
      <StatusBar barStyle="light-content" />

      <SafeAreaView edges={['top']} style={{ backgroundColor: bg.bg }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16, gap: 12, paddingBottom: 0 }}>
          <TouchableOpacity onPress={() => router.back()} style={{
            width: 38, height: 38, borderRadius: 10, backgroundColor: bg.surface || bg.card,
            alignItems: 'center', justifyContent: 'center'
          }}>
            <Ionicons name="arrow-back" size={20} color={bg.text} />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => {
            setEditingFolderName(folder.name);
            setShowSettingsModal(true);
          }} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{
              width: 14, height: 14, borderRadius: 7, backgroundColor: folderColor,
              shadowColor: folderColor, shadowOffset: { width: 0, height: 0 },
              shadowOpacity: 0.6, shadowRadius: 4
            }} />
            <Text style={{ fontSize: 22, fontWeight: '800', color: bg.text }}>
              {folder.name}
            </Text>
          </TouchableOpacity>

          {/* Add item button */}
          <TouchableOpacity onPress={() => { setShowAddTask(true); }} style={{
            width: 38, height: 38, borderRadius: 10, backgroundColor: accent,
            alignItems: 'center', justifyContent: 'center'
          }}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
        
        {/* Folder color picker */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 12, gap: 8 }}>
            {(ACCENTS || []).map((a: any) => (
              <TouchableOpacity
                key={a.id}
                onPress={() => handleUpdateFolderColor(a.color)}
                style={{
                  width: 20, height: 20, borderRadius: 10,
                  backgroundColor: a.color,
                  borderWidth: folderColor === a.color ? 2 : 0,
                  borderColor: bg.text
                }}
              />
            ))}
        </ScrollView>

        {/* Page Tabs */}
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {folderViewPages.map(page => {
              const isActive = activeFolderPageId === page.id;
              const isEditing = editingPageId === page.id;
              
              if (isEditing) {
                return (
                  <View key={page.id} style={{
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                    paddingHorizontal: 14, paddingVertical: 6,
                    borderRadius: 99, borderWidth: 1, borderColor: accent, backgroundColor: bg.card
                  }}>
                    <TextInput
                      autoFocus
                      value={editingPageName}
                      onChangeText={setEditingPageName}
                      onSubmitEditing={commitRenameFolderPage}
                      onBlur={cancelRenameFolderPage}
                      style={{ color: bg.text, fontSize: 13, minWidth: 60 }}
                    />
                  </View>
                );
              }
              
              return (
                <TouchableOpacity
                  key={page.id}
                  onPress={() => setActiveFolderPageId(page.id)}
                  onLongPress={() => {
                    Haptics.impactAsync();
                    beginRenameFolderPage(page);
                  }}
                  style={{
                    flexDirection: 'row', alignItems: 'center', gap: 6,
                    paddingHorizontal: 14, paddingVertical: 8,
                    borderRadius: 99, borderWidth: 1,
                    backgroundColor: isActive ? accent : 'transparent',
                    borderColor: isActive ? accent : bg.border
                  }}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: isActive ? '#fff' : bg.muted }}>
                    {isAr ? (page.nameAr || page.name) : (page.nameEn || page.name)}
                  </Text>
                  
                  {isActive && (
                    <TouchableOpacity 
                      onPress={(e) => {
                        e.stopPropagation();
                        // Show a simple menu/alert for settings
                        if (Platform.OS === 'web') {
                          const action = window.prompt(
                            isAr ? '1. إعادة تسمية\n2. حذف الصفحة\nاكتب الرقم:' : '1. Rename\n2. Delete Page\nType number:'
                          );
                          if (action === '1') beginRenameFolderPage(page);
                          else if (action === '2' && !["tasks", "habits", "courses"].includes(page.id)) {
                             if (window.confirm(isAr ? 'حذف؟' : 'Delete?')) deleteFolderCustomPage(page.id);
                          }
                        } else {
                          Alert.alert(
                            isAr ? 'إعدادات الصفحة' : 'Page Settings',
                            '',
                            [
                              { text: isAr ? 'إعادة تسمية' : 'Rename', onPress: () => beginRenameFolderPage(page) },
                      { 
                        text: isAr ? 'حذف' : 'Delete', 
                        onPress: () => {
                          if (["tasks", "habits", "courses"].includes(page.id)) {
                             Alert.alert(isAr ? 'عذراً' : 'Sorry', isAr ? 'لا يمكن حذف الصفحات الأساسية' : 'Core pages cannot be deleted');
                          } else {
                             deleteFolderCustomPage(page.id);
                          }
                        }, 
                        style: 'destructive'
                      },
                              { text: isAr ? 'إلغاء' : 'Cancel', style: 'cancel' }
                            ]
                          );
                        }
                      }}
                      style={{ marginLeft: 6, padding: 2 }}
                    >
                      <Ionicons name="ellipsis-horizontal" size={14} color="#fff" />
                    </TouchableOpacity>
                  )}
                </TouchableOpacity>
              );
            })}
            
            {showAddPage ? (
              <View style={{
                flexDirection: 'row', alignItems: 'center', gap: 6,
                paddingHorizontal: 14, paddingVertical: 6,
                borderRadius: 99, borderWidth: 1, borderColor: accent, backgroundColor: bg.card
              }}>
                <TextInput
                  autoFocus
                  value={newFolderPageName}
                  onChangeText={setNewFolderPageName}
                  onSubmitEditing={() => {
                    addFolderCustomPage('tasks');
                    setShowAddPage(false);
                  }}
                  onBlur={() => setShowAddPage(false)}
                  placeholder={isAr ? "اسم الصفحة" : "Page name"}
                  placeholderTextColor={bg.muted}
                  style={{ color: bg.text, fontSize: 13, minWidth: 80 }}
                />
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => {
                  setNewFolderPageName('');
                  setShowAddPage(true);
                }}
                style={{
                  flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
                  paddingHorizontal: 16, paddingVertical: 8,
                  borderRadius: 99, borderWidth: 1, borderStyle: 'dashed',
                  borderColor: bg.border, backgroundColor: 'transparent'
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: bg.muted }}>+ {isAr ? 'صفحة' : 'Page'}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>

      {/* Content */}
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 80 + bottom, gap: 8, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Subfolder Grid */}
        {activePageType === 'tasks' && childFolders.length > 0 && (
          <View style={{ marginBottom: 16 }}>
            <Text style={{
              fontSize: 13, fontWeight: '700', color: bg.muted, letterSpacing: 1,
              textTransform: 'uppercase', marginBottom: 10
            }}>
              {isAr ? '📁 المجلدات الفرعية' : '📁 Subfolders'}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {childFolders.map((child: any) => {
                const childColor = child.color || accent;
                const childCount = getChildFolderCount(child.id);
                return (
                  <TouchableOpacity
                    key={child.id} onPress={() => router.push(`/folders/${child.id}`)}
                    style={{
                      width: '47%', backgroundColor: bg.card, borderRadius: 16, padding: 16,
                      borderWidth: 1, borderColor: bg.border + '44',
                      shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
                      shadowOpacity: 0.08, shadowRadius: 8, elevation: 2
                    }}
                  >
                    <View style={{
                      width: 12, height: 12, borderRadius: 6, backgroundColor: childColor,
                      shadowColor: childColor, shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: 0.6, shadowRadius: 4, marginBottom: 10
                    }} />
                    <Text style={{ fontSize: 15, fontWeight: '700', color: bg.text, marginBottom: 4 }} numberOfLines={1}>
                      {child.name}
                    </Text>
                    <Text style={{ fontSize: 11, color: bg.muted, fontWeight: '500' }}>
                      {childCount} {isAr ? 'مهمة' : 'tasks'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {renderContent()}
      </ScrollView>

      {/* Settings Modal */}
      <Modal visible={showSettingsModal} animationType="fade" transparent>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' }}>
          <View style={{ width: '85%', backgroundColor: bg.card, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: bg.border }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: bg.text, marginBottom: 16 }}>
              {isAr ? 'تعديل المجلد' : 'Edit Folder'}
            </Text>
            
            <TextInput
              value={editingFolderName}
              onChangeText={setEditingFolderName}
              placeholder={isAr ? "اسم المجلد..." : "Folder name..."}
              placeholderTextColor={bg.muted}
              style={{
                backgroundColor: bg.surface || bg.bg, borderRadius: 12, padding: 14,
                color: bg.text, fontSize: 16, borderWidth: 1, borderColor: bg.border, marginBottom: 20
              }}
            />
            
            <View style={{ flexDirection: 'row', gap: 12, justifyContent: 'flex-end' }}>
              <TouchableOpacity onPress={() => setShowSettingsModal(false)} style={{ paddingVertical: 10, paddingHorizontal: 16 }}>
                <Text style={{ color: bg.muted, fontWeight: '600' }}>{isAr ? 'إلغاء' : 'Cancel'}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleRenameFolder} style={{ backgroundColor: accent, paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12 }}>
                <Text style={{ color: '#fff', fontWeight: '700' }}>{isAr ? 'حفظ' : 'Save'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

    </View>
  );
}
