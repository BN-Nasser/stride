import React from "react";
import { View, Text, ScrollView, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStorage } from "../src/hooks/useStorage";
import { COURSES_BASE } from "../src/config/appData";
import { ChevronLeft, CheckCircle, Play, Lock } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [courseDefs] = useStorage("mlpv5_course_defs", COURSES_BASE);
  const [progress, setProgress] = useStorage("mlpv4_prog", {});

  const course = courseDefs.find(c => c.id === id);
  const courseProgress = progress[id] || {};

  if (!course) return null;

  const toggleSession = (sessionName) => {
    setProgress(prev => {
        const currentCourseProg = prev[id] || {};
        const isDone = currentCourseProg[sessionName]?.done;
        return {
            ...prev,
            [id]: {
                ...currentCourseProg,
                [sessionName]: { done: !isDone }
            }
        };
    });
  };

  return (
    <View className="flex-1 bg-background px-4 pt-14">
      <View className="flex-row items-center mb-8">
        <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2">
          <ChevronLeft size={28} color="#fff" />
        </TouchableOpacity>
        <Text className="text-white text-xl font-black ml-2" numberOfLines={1}>{course.name}</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
        {course.sessions?.map((session, index) => {
          const isDone = courseProgress[session.name]?.done;
          return (
            <Animated.View key={index} entering={FadeInDown.delay(index * 100)} className="mb-6">
              <View className="flex-row items-start">
                 <TouchableOpacity 
                    onPress={() => toggleSession(session.name)}
                    className="mr-4 mt-1"
                 >
                    {isDone ? (
                        <CheckCircle size={24} color="#10b981" />
                    ) : (
                        <View className="w-6 h-6 rounded-full border-2 border-white/10" />
                    )}
                 </TouchableOpacity>

                 <View className="flex-1">
                    <Text className={`text-lg font-bold ${isDone ? 'text-gray-500 line-through' : 'text-white'}`}>
                        {session.name}
                    </Text>
                    
                    <View className="mt-2 space-y-2">
                        {session.subs?.map((sub, sIdx) => (
                            <View key={sIdx} className="flex-row items-center">
                                <View className="w-1.5 h-1.5 rounded-full bg-primary/40 mr-2" />
                                <Text className="text-gray-500 text-sm">{sub}</Text>
                            </View>
                        ))}
                    </View>
                 </View>

                 {!isDone && (
                    <TouchableOpacity className="bg-primary/20 p-2 rounded-xl">
                        <Play size={16} color="#3b82f6" fill="#3b82f6" />
                    </TouchableOpacity>
                 )}
              </View>
            </Animated.View>
          );
        })}
      </ScrollView>
    </View>
  );
}
