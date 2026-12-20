import { colors, activeTheme, useTheme, screenBg } from "@/constants/theme";
import { MobileBackdrop } from "@/components/backgrounds/MobileBackdrop";
import { View } from "react-native";
import "react-native-gesture-handler";
import { DarkTheme, DefaultTheme, ThemeProvider } from "@react-navigation/native";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import "react-native-reanimated";

import { useColorScheme } from "@/components/useColorScheme";
import { StrideProvider } from "@/providers/StrideProvider";
import { NotificationSync } from "@/components/NotificationSync";
import { useT } from "@/lib/prefs";
import { followSharedTheme } from "@/lib/theme-follow";
import { useCaptureDrain } from "@/lib/useCaptureDrain";
import { useWidgetData } from "@/lib/useWidgetData";

export { ErrorBoundary } from "expo-router";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => followSharedTheme(), []);
  useCaptureDrain();
  useWidgetData();
  const [loaded, error] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BottomSheetModalProvider>
        <StrideProvider>
          <NotificationSync />
          <RootLayoutNav />
        </StrideProvider>
      </BottomSheetModalProvider>
    </GestureHandlerRootView>
  );
}

function RootLayoutNav() { useTheme();
  const colorScheme = useColorScheme();
  const t = useT();

  return (
    <ThemeProvider value={activeTheme ? (activeTheme.isLight ? DefaultTheme : DarkTheme) : colorScheme === "dark" ? DarkTheme : DefaultTheme}>
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <MobileBackdrop />
      <Stack
        screenOptions={{
          contentStyle: { backgroundColor: screenBg() },
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          headerTitleStyle: { fontFamily: "Inter_600SemiBold" },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="settings" options={{ title: t("settings") }} />
      </Stack>
      </View>
    </ThemeProvider>
  );
}



