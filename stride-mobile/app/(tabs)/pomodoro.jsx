import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Timer, Play, Pause, RotateCcw, Coffee, Target } from "lucide-react-native";
import Animated, { useAnimatedStyle, withSpring, withTiming, useSharedValue, interpolate, Extrapolate } from "react-native-reanimated";

export default function PomodoroScreen() {
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [mode, setMode] = useState("focus"); // focus, break
  
  const progress = useSharedValue(1);

  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(t => t - 1);
        progress.value = timeLeft / (mode === "focus" ? 25 * 60 : 5 * 60);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      // alert or vibrate would go here
      const nextMode = mode === "focus" ? "break" : "focus";
      setMode(nextMode);
      setTimeLeft(nextMode === "focus" ? 25 * 60 : 5 * 60);
      progress.value = 1;
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  const formatTime = (seconds) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  const toggleTimer = () => setIsActive(!isActive);
  
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(mode === "focus" ? 25 * 60 : 5 * 60);
    progress.value = 1;
  };

  return (
    <View className="flex-1 bg-background px-4 pt-14 items-center">
      <View className="w-full mb-12">
        <Text className="text-gray-500 text-xs font-bold uppercase tracking-widest">Productivity</Text>
        <Text className="text-white text-3xl font-black">Focus Timer</Text>
      </View>

      <View className="items-center justify-center relative py-10">
        <View className="w-72 h-72 rounded-full border-8 border-white/5 items-center justify-center">
           <View className="items-center">
              <Text className={`text-6xl font-black ${mode === 'focus' ? 'text-primary' : 'text-green-500'}`}>
                {formatTime(timeLeft)}
              </Text>
              <Text className="text-gray-500 font-bold uppercase tracking-widest mt-2">{mode}</Text>
           </View>
        </View>
      </View>

      <View className="flex-row mt-12 gap-6">
        <TouchableOpacity 
          onPress={resetTimer}
          className="w-16 h-16 bg-white/5 rounded-full items-center justify-center border border-white/10"
        >
          <RotateCcw size={24} color="#64748b" />
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={toggleTimer}
          className={`w-20 h-20 ${isActive ? 'bg-orange-500' : 'bg-primary'} rounded-full items-center justify-center shadow-lg ${isActive ? 'shadow-orange-500/50' : 'shadow-primary/50'}`}
        >
          {isActive ? <Pause size={32} color="#fff" /> : <Play size={32} color="#fff" className="ml-1" />}
        </TouchableOpacity>

        <TouchableOpacity 
          onPress={() => {
            const nextMode = mode === "focus" ? "break" : "focus";
            setMode(nextMode);
            setTimeLeft(nextMode === "focus" ? 25 * 60 : 5 * 60);
            setIsActive(false);
            progress.value = 1;
          }}
          className="w-16 h-16 bg-white/5 rounded-full items-center justify-center border border-white/10"
        >
          {mode === 'focus' ? <Coffee size={24} color="#10b981" /> : <Target size={24} color="#3b82f6" />}
        </TouchableOpacity>
      </View>

      <View className="mt-20 w-full bg-white/5 rounded-3xl p-6 border border-white/10">
         <Text className="text-white font-bold mb-1">Focus Sessions</Text>
         <Text className="text-gray-500 text-xs mb-4">You have completed 4 sessions today</Text>
         <View className="flex-row gap-2">
            {[1, 2, 3, 4].map(i => (
              <View key={i} className="w-10 h-1.5 rounded-full bg-primary" />
            ))}
            <View className="w-10 h-1.5 rounded-full bg-white/10" />
         </View>
      </View>
    </View>
  );
}
