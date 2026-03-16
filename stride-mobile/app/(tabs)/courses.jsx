import React, { useMemo } from "react";
import { View, Text, FlatList, TouchableOpacity } from "react-native";
import { useStorage } from "../../src/hooks/useStorage";
import { COURSES_BASE } from "../../src/config/appData";
import { Book, ChevronRight, PlayCircle, CheckCircle } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";

export default function CoursesScreen() {
  const router = useRouter();
  const [courseDefs] = useStorage("mlpv5_course_defs", COURSES_BASE);
  const [progress] = useStorage("mlpv4_prog", {});

  const renderCourse = ({ item, index }) => {
    const courseProgress = progress[item.id] || {};
    const totalSessions = item.sessions?.length || 0;
    const completedSessions = item.sessions?.filter(s => courseProgress[s.name]?.done).length || 0;
    const percent = totalSessions ? Math.round((completedSessions / totalSessions) * 100) : 0;

    return (
      <Animated.View entering={FadeInDown.delay(index * 100)} className="mb-4">
        <TouchableOpacity 
          className="bg-white/5 border border-white/10 rounded-3xl p-5"
          activeOpacity={0.7}
          onPress={() => router.push({ pathname: "/course-detail", params: { id: item.id } })}
        >
          <View className="flex-row justify-between items-start mb-4">
            <View className="w-12 h-12 bg-white/10 rounded-2xl items-center justify-center">
              <Book size={24} color={item.color || "#3b82f6"} />
            </View>
            <View className="bg-primary/20 px-3 py-1 rounded-full">
              <Text className="text-primary text-[10px] font-bold uppercase">{percent}% Done</Text>
            </View>
          </View>

          <Text className="text-white text-xl font-black mb-1">{item.name}</Text>
          <Text className="text-gray-500 text-sm mb-4">{totalSessions} sessions available</Text>

          <View className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-4">
            <View className="h-full bg-primary" style={{ width: `${percent}%` }} />
          </View>

          <View className="flex-row justify-between items-center">
            <View className="flex-row -space-x-2">
              {[1, 2, 3].map(i => (
                <View key={i} className="w-6 h-6 rounded-full bg-gray-800 border-2 border-[#0a0a0a] items-center justify-center">
                  <Text className="text-[8px] text-gray-400">P{i}</Text>
                </View>
              ))}
            </View>
            <TouchableOpacity className="flex-row items-center">
              <Text className="text-primary font-bold text-sm mr-1">Continue</Text>
              <PlayCircle size={16} color="#3b82f6" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <View className="flex-1 bg-background px-4 pt-14">
      <View className="mb-8">
        <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Your Learning</Text>
        <Text className="text-white text-3xl font-black">Courses</Text>
      </View>

      <FlatList
        data={courseDefs}
        renderItem={renderCourse}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 20 }}
      />
    </View>
  );
}
