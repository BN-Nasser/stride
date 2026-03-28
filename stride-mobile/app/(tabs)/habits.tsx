import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
    FlatList,
    Modal,
    StatusBar,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { HabitCard } from '../../components/HabitCard';
import { ColorPicker, EmojiPicker } from '../../components/Pickers';
import * as AppData from "../../config/appData";
import { useApp } from '../../context/StateContext';

export default function HabitsScreen() {
  const { bottom } = useSafeAreaInsets();
  const S = useApp();
  const {
    habitDefs, habits, habHist, settings,
    todayDateKey, bg, accent, t, getHabitIcon
  } = S;

  const [showAdd, setShowAdd] = useState(false);
  const [editingHabit, setEditingHabit] = useState<any>(null);
  const [newHabitName, setNewHabitName] = useState('');
  const [newColor, setNewColor] = useState(accent);
  const [newEmoji, setNewEmoji] = useState('✨');

  const todayH = habits?.[todayDateKey] || {};

  // Local mapped habits for display (renamed to avoid conflicts)
  const mappedHabits = (habitDefs || []).map((h: any) => ({
    ...h,
    name: settings?.lang === 'ar' ? h.nameAr : h.nameEn || h.name
  }));

  const addNewHabit = () => {
    if (!newHabitName.trim()) return;
    S.addHabit?.({ name: newHabitName.trim(), color: newColor, icon: newEmoji });
    setNewHabitName('');
    setShowAdd(false);
    Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success
    );
  };

  const updateHabit = () => {
    if (!editingHabit || !newHabitName.trim()) return;
    S.updateHabit?.(editingHabit.id, { name: newHabitName.trim(), color: newColor, icon: newEmoji });
    setEditingHabit(null);
    setNewHabitName('');
    setShowAdd(false);
  };

  const handleDeleteHabit = () => {
    if (!editingHabit) return;
    S.deleteHabit?.(editingHabit.id);
    setEditingHabit(null);
    setNewHabitName('');
    setShowAdd(false);
  };

  const openEditor = (habit?: any) => {
    if (habit) {
      setEditingHabit(habit);
      setNewHabitName(habit.name);
      setNewColor(habit.color || accent);
      setNewEmoji(habit.icon || '✨');
    } else {
      setEditingHabit(null);
      setNewHabitName('');
      setNewColor(accent);
      setNewEmoji('✨');
    }
    setShowAdd(true);
  };

  // Streak function - local fallback
  const localStreakFn = (habitId: string) => {
    let streak = 0;
    const today = new Date();
    for (let i = 0; i < 365; i++) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      if (habHist?.[key]?.[habitId]) {
        streak++;
      } else if (i > 0) {
        break;
      }
    }
    return streak;
  };

  // Week done function - local fallback  
  const localGetHabitWeekDone = (habitId: string) => {
    const today = new Date();
    const day = today.getDay();
    const diffToMonday = (day + 6) % 7;
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - diffToMonday);
    let done = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      if (habHist?.[key]?.[habitId]) done += 1;
    }
    return done;
  };

  // Use actions from useHabitActions
  const { 
    addHabit, addInlineHabit, renameHabit,
    startHabitRename, commitHabitRename, cancelHabitRename,
    openHabitEditor, closeHabitEditor, saveHabitEditor,
    deleteHabit, streakFn: streakFromHook, getHabitWeekDone: weekDoneFromHook,
    toggleHab, toggleHabitForDate
  } = S;

  // Use hook functions if available, otherwise fallback to local
  const streakFn = streakFromHook || localStreakFn;
  const getHabitWeekDone = weekDoneFromHook || localGetHabitWeekDone;

  // Use toggleHab from hook or provide fallback
  const handleToggleHab = (habitId: string, dateKey?: string) => {
    if (toggleHab) {
      toggleHab(habitId, dateKey);
    } else {
      const key = dateKey || todayDateKey;
      S.setHabHist?.((prev: any) => {
        const day = { ...(prev[key] || {}) };
        day[habitId] = !day[habitId];
        return { ...prev, [key]: day };
      });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: bg.bg }}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <SafeAreaView edges={['top']}
        style={{ backgroundColor: bg.bg }}>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20, paddingVertical: 14
        }}>
          <View>
            <Text style={{
              fontSize: 28, fontWeight: '800', color: bg.text
            }}>{t.habits || "Habits"}</Text>
            <Text style={{
              fontSize: 13, color: bg.muted, marginTop: 2
            }}>
              {mappedHabits.filter((h: any) => todayH[h.id]).length}/
              {mappedHabits.length} done today
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => openEditor()}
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

        {/* Progress bar */}
        <View style={{
          marginHorizontal: 20, marginBottom: 14,
          height: 6, backgroundColor: bg.border,
          borderRadius: 99, overflow: 'hidden'
        }}>
          <View style={{
            height: '100%',
            width: mappedHabits.length > 0
              ? `${Math.round(
                  mappedHabits.filter((h: any) => todayH[h.id]).length
                  / mappedHabits.length * 100
                )}%`
              : '0%',
            backgroundColor: accent,
            borderRadius: 99
          }} />
        </View>
      </SafeAreaView>

      {/* Habits List */}
      <FlatList
        data={mappedHabits}
        keyExtractor={(h: any) => h.id}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: 80 + bottom
        }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: habit }) => (
          <TouchableOpacity onPress={() => openEditor(habit)} activeOpacity={0.8}>
            <HabitCard
              habit={habit}
              habHist={habHist}
              todayH={todayH}
              todayKey={todayDateKey}
              cs={bg}
              accent={accent}
              streakFn={streakFn}
              getWeekDone={getHabitWeekDone}
              getHabitIcon={getHabitIcon}
              onToggleToday={() => handleToggleHab(habit.id)}
              onToggleDay={(dateKey: string) =>
                handleToggleHab(habit.id, dateKey)
              }
            />
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={{
            alignItems: 'center', paddingTop: 80
          }}>
            <Text style={{ fontSize: 50, marginBottom: 16 }}>
              🔄
            </Text>
            <Text style={{
              fontSize: 20, color: bg.text, fontWeight: '700',
              marginBottom: 8
            }}>No habits yet</Text>
            <Text style={{
              fontSize: 14, color: bg.muted, textAlign: 'center'
            }}>
              Add your first habit to{'\n'}start building streaks
            </Text>
          </View>
        }
      />

      {/* Add/Edit Habit Modal */}
      <Modal
        visible={showAdd}
        transparent
        animationType="slide"
        onRequestClose={() => setShowAdd(false)}
      >
        <View style={{
          flex: 1, backgroundColor: '#0008',
          justifyContent: 'flex-end'
        }}>
          <TouchableOpacity
            style={{ flex: 1 }}
            onPress={() => setShowAdd(false)}
          />
          <View style={{
            backgroundColor: bg.card,
            borderRadius: 24, padding: 24,
            paddingBottom: 24 + bottom,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.3, shadowRadius: 16,
            elevation: 10
          }}>
            {/* Handle */}
            <View style={{
              width: 40, height: 4, borderRadius: 2,
              backgroundColor: bg.border,
              alignSelf: 'center', marginBottom: 20
            }} />

            <Text style={{
              fontSize: 20, fontWeight: '800',
              color: bg.text, marginBottom: 16
            }}>{editingHabit ? t.editHabit || "Edit Habit" : t.addHabit || "New Habit"}</Text>

            <TextInput
              autoFocus
              value={newHabitName}
              onChangeText={setNewHabitName}
              onSubmitEditing={editingHabit ? updateHabit : addNewHabit}
              placeholder={t.habitName || "Habit name..."}
              placeholderTextColor={bg.muted}
              style={{
                backgroundColor: bg.card,
                borderRadius: 14, padding: 16,
                color: bg.text, fontSize: 16,
                borderWidth: 1, borderColor: accent + '44',
                marginBottom: 16
              }}
            />

            <Text style={{
              fontSize: 14, fontWeight: '600',
              color: bg.text, marginBottom: 8
            }}>{t.icon || "Icon"}</Text>
            <EmojiPicker
              emojis={["✨", "💪", "💧", "🧘", "📚", "🍎", "🏃", "😴", "🎸", "🌱"]}
              selected={newEmoji}
              onSelect={setNewEmoji}
              theme={bg}
            />

            <Text style={{
              fontSize: 14, fontWeight: '600',
              color: bg.text, marginBottom: 8, marginTop: 16
            }}>{t.color || "Color"}</Text>
            <ColorPicker
              colors={AppData.ACCENTS}
              selected={newColor}
              onSelect={setNewColor}
            />

            {editingHabit && (
              <TouchableOpacity
                onPress={handleDeleteHabit}
                style={{
                  marginTop: 12,
                  padding: 12,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: '#ef4444',
                  alignItems: 'center'
                }}
              >
                <Text style={{ color: '#ef4444', fontWeight: '600' }}>
                  {t.delete || "Delete"}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={editingHabit ? updateHabit : addNewHabit}
              style={{
                backgroundColor: accent,
                borderRadius: 14, padding: 16,
                alignItems: 'center', marginTop: 20,
                shadowColor: accent,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.4, shadowRadius: 8,
                elevation: 6
              }}
            >
              <Text style={{
                color: '#fff', fontSize: 16,
                fontWeight: '800'
              }}>{t.save || "Save"}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}
