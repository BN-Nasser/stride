import React, { useMemo } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { useStorage } from "../../src/hooks/useStorage";
import { Share2, Circle, ZoomIn, Maximize2 } from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useRouter } from "expo-router";

export default function GraphScreen() {
  const router = useRouter();
  const [folders] = useStorage("mlpv4_folders", []);
  const [tasks] = useStorage("mlpv4_tasks", []);

  const nodes = useMemo(() => {
    return folders.map((f, i) => {
      const taskCount = tasks.filter(t => t.folderId === f.id).length;
      return {
        id: f.id,
        name: f.name,
        color: f.color || "#3b82f6",
        taskCount,
        x: 180 + Math.cos((i / folders.length) * 2 * Math.PI) * 110,
        y: 180 + Math.sin((i / folders.length) * 2 * Math.PI) * 110,
      };
    });
  }, [folders, tasks]);

  return (
    <View className="flex-1 bg-background px-4 pt-14">
      <View className="mb-8">
        <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Visual Map</Text>
        <Text className="text-white text-3xl font-black">Graph View</Text>
      </View>

      <Animated.View 
        entering={FadeIn.duration(1000)}
        className="flex-1 bg-white/5 border border-white/10 rounded-[40px] overflow-hidden items-center justify-center"
      >
        <View className="absolute w-full h-full items-center justify-center opacity-40">
           <View className="absolute w-[200%] h-[1px] bg-primary/20 rotate-45" />
           <View className="absolute w-[200%] h-[1px] bg-primary/20 -rotate-45" />
        </View>

        <View className="relative w-full h-full items-center justify-center">
             {nodes.map((node, i) => (
               <TouchableOpacity 
                 key={node.id}
                 onPress={() => router.push({ pathname: "/(tabs)/tasks", params: { folderId: node.id } })}
                 className="absolute"
                 style={{ 
                    top: node.y, 
                    left: node.x,
                 }}
               >
                 <Animated.View 
                   entering={FadeInDown.delay(i * 100)}
                   className="w-14 h-14 bg-white/10 border border-white/20 rounded-full items-center justify-center"
                   style={{ backgroundColor: node.color + "40" }}
                 >
                   <Circle size={14} color={node.color} fill={node.color} />
                   <Text className="absolute -bottom-6 text-white text-[8px] font-bold uppercase whitespace-nowrap" numberOfLines={1}>
                      {node.name} ({node.taskCount})
                   </Text>
                 </Animated.View>
               </TouchableOpacity>
             ))}
             
             <View className="w-16 h-16 bg-primary/40 border-2 border-primary rounded-full items-center justify-center shadow-xl shadow-primary/50">
                <Share2 size={24} color="#fff" />
             </View>
        </View>

        <View className="absolute bottom-10 flex-row space-x-4">
            <TouchableOpacity className="bg-white/10 p-4 rounded-2xl">
                <ZoomIn size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity className="bg-white/10 p-4 rounded-2xl">
                <Maximize2 size={20} color="#fff" />
            </TouchableOpacity>
        </View>
        
        <View className="absolute top-6 right-6">
            <View className="bg-black/60 px-4 py-2 rounded-full border border-white/10">
                <Text className="text-white text-[10px] font-bold uppercase tracking-tighter">Live Sync</Text>
            </View>
        </View>
      </Animated.View>

      <View className="py-8">
        <Text className="text-gray-500 text-center text-xs">
          Interactive node mapping for your folders and tasks.
        </Text>
      </View>
    </View>
  );
}
