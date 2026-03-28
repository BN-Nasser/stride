import * as Haptics from 'expo-haptics';
import {
    Dimensions,
    Text, TouchableOpacity,
    View
} from 'react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export function HabitCard({
  habit, habHist, todayH, todayKey, cs, accent,
  onToggleToday, onToggleDay, streakFn, getWeekDone,
  getHabitIcon
}: {
  habit: any;
  habHist: any;
  todayH: any;
  todayKey: string;
  cs: any;
  accent: string;
  onToggleToday?: () => void;
  onToggleDay?: (dateKey: string) => void;
  streakFn?: (id: string) => number;
  getWeekDone?: (id: string) => number;
  getHabitIcon?: (key: string) => string;
}) {
  const isDoneToday = !!(todayH?.[habit.id]);
  const streak = streakFn?.(habit.id) || 0;
  const weekDone = getWeekDone?.(habit.id) || 0;
  const targetDays = habit.targetDays || 7;
  const pct = Math.min(100, Math.round(weekDone / targetDays * 100));

  // Get icon from context's getHabitIcon function
  const habitIcon = getHabitIcon ? getHabitIcon(habit.iconKey) : (habit.iconKey || '✅');

  // أيام الأسبوع
  const today = new Date();
  const diffToMonday = (today.getDay() + 6) % 7;
  const monday = new Date(today);
  monday.setDate(today.getDate() - diffToMonday);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const y = d.getFullYear();
    const m = String(d.getMonth()+1).padStart(2,'0');
    const day = String(d.getDate()).padStart(2,'0');
    const iso = `${y}-${m}-${day}`;
    return {
      iso, isToday: iso === todayKey,
      label: ['Mo','Tu','We','Th','Fr','Sa','Su'][i]
    };
  });

  const habitColor = habit.color || accent;

  return (
    <View style={{
      backgroundColor: isDoneToday
        ? habitColor + '18' : cs.card,
      borderRadius: 18, marginBottom: 12,
      overflow: 'hidden', borderWidth: 1,
      borderColor: isDoneToday
        ? habitColor + '55' : cs.border,
      shadowColor: isDoneToday ? habitColor : '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDoneToday ? 0.2 : 0.1,
      shadowRadius: 8, elevation: isDoneToday ? 4 : 2,
    }}>

      {/* Header */}
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onToggleToday?.();
        }}
        style={{
          flexDirection: 'row', alignItems: 'center',
          gap: 12, padding: 14
        }}
        activeOpacity={0.7}
      >
        {/* أيقونة */}
        <View style={{
          width: 52, height: 52, borderRadius: 14,
          backgroundColor: isDoneToday
            ? habitColor : habitColor + '22',
          borderWidth: 2,
          borderColor: habitColor + '55',
          alignItems: 'center', justifyContent: 'center'
        }}>
          <Text style={{ fontSize: 28 }}>
            {habitIcon}
          </Text>
        </View>

        <View style={{ flex: 1 }}>
          <Text style={{
            fontSize: 16, fontWeight: '700',
            color: cs.text, marginBottom: 4
          }} numberOfLines={1}>
            {habit.name}
          </Text>

          {isDoneToday ? (
            <View style={{
              flexDirection: 'row', alignItems: 'center',
              gap: 4, alignSelf: 'flex-start',
              backgroundColor: habitColor + '22',
              paddingHorizontal: 8, paddingVertical: 3,
              borderRadius: 99
            }}>
              <Text style={{
                fontSize: 11, fontWeight: '700',
                color: habitColor
              }}>✓ Done today</Text>
            </View>
          ) : (
            <Text style={{ fontSize: 12, color: cs.muted }}>
              Tap to complete
            </Text>
          )}
        </View>

        {/* زر التأكيد الكبير */}
        <View style={{
          width: 36, height: 36, borderRadius: 18,
          backgroundColor: isDoneToday
            ? habitColor : 'transparent',
          borderWidth: 2,
          borderColor: isDoneToday ? habitColor : cs.border,
          alignItems: 'center', justifyContent: 'center'
        }}>
          {isDoneToday && (
            <Text style={{
              color: '#fff', fontSize: 16, fontWeight: '800'
            }}>✓</Text>
          )}
        </View>
      </TouchableOpacity>

      {/* Divider */}
      <View style={{
        height: 1, backgroundColor: cs.border + '44',
        marginHorizontal: 14
      }} />

      {/* Week Strip */}
      <View style={{
        flexDirection: 'row', alignItems: 'center',
        paddingHorizontal: 14, paddingVertical: 12, gap: 8
      }}>
        {/* Streak */}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          gap: 3, minWidth: 55
        }}>
          <Text style={{ fontSize: 16 }}>🔥</Text>
          <Text style={{
            fontSize: 15, fontWeight: '800',
            color: streak > 0 ? '#f59e0b' : cs.muted
          }}>{streak}</Text>
        </View>

        {/* أيام الأسبوع */}
        <View style={{
          flex: 1, flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: 4
        }}>
          {weekDays.map(day => {
            const done = !!(habHist?.[day.iso]?.[habit.id]);
            return (
              <TouchableOpacity
                key={day.iso}
                onPress={() => {
                  Haptics.selectionAsync();
                  onToggleDay?.(day.iso);
                }}
                style={{ alignItems: 'center', gap: 4 }}
              >
                <Text style={{
                  fontSize: 10, fontWeight: '700',
                  color: day.isToday ? habitColor : cs.muted
                }}>{day.label}</Text>
                <View style={{
                  width: 32, height: 32, borderRadius: 16,
                  backgroundColor: done ? habitColor : 'transparent',
                  borderWidth: 2,
                  borderColor: done ? habitColor
                    : day.isToday ? habitColor + '88' : cs.border,
                  alignItems: 'center', justifyContent: 'center'
                }}>
                  {done && (
                    <Text style={{
                      color: '#fff', fontSize: 13,
                      fontWeight: '800'
                    }}>✓</Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* عداد */}
        <Text style={{ minWidth: 32, textAlign: 'right' }}>
          <Text style={{
            fontSize: 15, fontWeight: '800',
            color: weekDone >= targetDays ? '#10b981' : habitColor
          }}>{weekDone}</Text>
          <Text style={{
            fontSize: 11, color: cs.muted
          }}>/{targetDays}</Text>
        </Text>
      </View>

      {/* Progress bar */}
      <View style={{
        height: 4, backgroundColor: cs.border + '44'
      }}>
        <View style={{
          height: '100%',
          width: `${pct}%`,
          backgroundColor: pct >= 100 ? '#10b981' : habitColor,
          borderBottomRightRadius: 4,
          borderTopRightRadius: 4,
        }} />
      </View>
    </View>
  );
}
