import "../global.css";
import { useEffect, useState, useRef } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { useFonts, Inter_400Regular, Inter_700Bold, Inter_800ExtraBold } from "@expo-google-fonts/inter";
import * as SplashScreen from "expo-splash-screen";
import { auth } from "../src/auth/firebase";
import { onAuthStateChanged } from "firebase/auth";
import { View, ActivityIndicator } from "react-native";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter: Inter_400Regular,
    InterBold: Inter_700Bold,
    InterBlack: Inter_800ExtraBold,
  });

  const [user, setUser] = useState(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const authTimeout = useRef(null);
  
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    let unsub = () => {};
    
    // Timeout: if Firebase doesn't respond in 3 seconds, proceed anyway
    authTimeout.current = setTimeout(() => {
      if (!authLoaded) {
        console.warn("Firebase auth timed out, proceeding without auth");
        setAuthLoaded(true);
      }
    }, 3000);

    try {
      unsub = onAuthStateChanged(auth, (u) => {
        if (authTimeout.current) clearTimeout(authTimeout.current);
        setUser(u);
        setAuthLoaded(true);
      });
    } catch (e) {
      console.warn("Firebase auth init failed:", e);
      if (authTimeout.current) clearTimeout(authTimeout.current);
      setAuthLoaded(true);
    }
    
    return () => {
      unsub();
      if (authTimeout.current) clearTimeout(authTimeout.current);
    };
  }, []);

  useEffect(() => {
    if (fontsLoaded && authLoaded) {
      SplashScreen.hideAsync();
      
      // Initialize Google Sign-in once
      try {
        const { GoogleSignin } = require('@react-native-google-signin/google-signin');
        GoogleSignin.configure({
          webClientId: '105297902094-1i6f1571f3m8g8q9p5r40u1v61n6q5n8.apps.googleusercontent.com',
        });
      } catch (e) {
        console.warn("Google Sign-in config failed", e);
      }
    }
  }, [fontsLoaded, authLoaded]);

  useEffect(() => {
    if (!authLoaded) return;

    const inAuthGroup = segments[0] === "auth";

    if (user && inAuthGroup) {
      router.replace("/(tabs)/tasks");
    }
  }, [user, segments, authLoaded]);

  if (!fontsLoaded || !authLoaded) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0a0a0a" }}>
        <ActivityIndicator size="large" color="#3b82f6" />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
      <Stack.Screen name="auth" options={{ animation: "slide_from_bottom" }} />
    </Stack>
  );
}
