import React, { useState } from "react";
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Alert } from "react-native";
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithCredential, GoogleAuthProvider } from "firebase/auth";
import { auth } from "../src/auth/firebase";
import { Mail, Lock, Chrome, ArrowRight, X } from "lucide-react-native";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";
import { useRouter } from "expo-router";

// Safe import for GoogleSignin since it's a native module and crashes in standard Expo Go
let GoogleSignin = null;
try {
  GoogleSignin = require('@react-native-google-signin/google-signin').GoogleSignin;
} catch (e) {
  console.warn("GoogleSignin native module is not available. Native builds are required.");
}

export default function AuthScreen() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState("");

  const handleAuth = async () => {
    if (!email || !password) return;
    setLoading(true);
    setError("");
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
      router.back();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogle = async () => {
    if (!GoogleSignin) {
      Alert.alert(
        "Feature Unavailable", 
        "Google Sign-In requires a custom native build and is not available in standard Expo Go. Please use Email/Password sign-in for testing, or build the app with 'expo run:android'.",
        [{ text: "OK" }]
      );
      return;
    }

    setLoading(true);
    setError("");
    try {
      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();
      const googleCredential = GoogleAuthProvider.credential(userInfo.data.idToken);
      await signInWithCredential(auth, googleCredential);
      router.back();
    } catch (e) {
      setError("Google sign-in failed: " + e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-background"
    >
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <View className="flex-1 justify-center px-6 py-12">
          <TouchableOpacity 
            onPress={() => router.back()}
            className="absolute top-12 right-6 w-10 h-10 items-center justify-center bg-white/10 rounded-full z-10"
          >
            <X size={20} color="#fff" />
          </TouchableOpacity>

          <Animated.View entering={FadeInUp.delay(200).duration(1000)} className="items-center mb-10">
            <View className="w-20 h-20 bg-primary/20 rounded-3xl items-center justify-center border border-primary/30 mb-4">
              <Text className="text-primary text-4xl font-black">S</Text>
            </View>
            <Text className="text-white text-3xl font-black tracking-tighter">STRIDE</Text>
            <Text className="text-gray-400 text-sm mt-1">Elevate your productivity</Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(400).duration(1000)} className="bg-white/5 border border-white/10 rounded-3xl p-6">
            <Text className="text-white text-xl font-bold mb-6">
              {isLogin ? "Welcome Back" : "Create Account"}
            </Text>

            <View className="space-y-4">
              <View className="space-y-2">
                <Text className="text-gray-400 text-xs font-semibold uppercase ml-1">Email Address</Text>
                <View className="flex-row items-center bg-black/40 border border-white/10 rounded-2xl px-4 py-3">
                  <Mail size={18} color="#94a3b8" />
                  <TextInput
                    className="flex-1 ml-3 text-white"
                    placeholder="name@example.com"
                    placeholderTextColor="#475569"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                </View>
              </View>

              <View className="space-y-2 mt-4">
                <Text className="text-gray-400 text-xs font-semibold uppercase ml-1">Password</Text>
                <View className="flex-row items-center bg-black/40 border border-white/10 rounded-2xl px-4 py-3">
                  <Lock size={18} color="#94a3b8" />
                  <TextInput
                    className="flex-1 ml-3 text-white"
                    placeholder="••••••••"
                    placeholderTextColor="#475569"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                  />
                </View>
              </View>

              {error ? <Text className="text-red-400 text-xs mt-2 ml-1">{error}</Text> : null}

              <TouchableOpacity 
                onPress={handleAuth}
                disabled={loading}
                className="bg-primary rounded-2xl py-4 mt-6 flex-row items-center justify-center"
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text className="text-white font-bold text-lg mr-2">
                      {isLogin ? "Sign In" : "Get Started"}
                    </Text>
                    <ArrowRight size={20} color="#fff" />
                  </>
                )}
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center my-8">
              <View className="flex-1 h-[1px] bg-white/10" />
              <Text className="mx-4 text-gray-500 text-xs font-bold uppercase">Or continue with</Text>
              <View className="flex-1 h-[1px] bg-white/10" />
            </View>

            <TouchableOpacity 
              onPress={signInWithGoogle}
              className="bg-white/5 border border-white/10 rounded-2xl py-4 flex-row items-center justify-center"
            >
              <Chrome size={20} color="#fff" />
              <Text className="text-white font-bold ml-3">Google Account</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              onPress={() => setIsLogin(!isLogin)}
              className="mt-8 items-center"
            >
              <Text className="text-gray-400 text-sm">
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <Text className="text-primary font-bold">{isLogin ? "Sign Up" : "Log In"}</Text>
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
