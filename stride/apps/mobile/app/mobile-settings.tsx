import { ScrollView, View, StyleSheet } from "react-native";
import { Stack } from "expo-router";
import { useLang } from "@/lib/prefs";
import { MobileSettingsSection } from "@/components/settings/MobileSettingsSection";
import { colors, space, lazySheet, useTheme, screenBg } from "@/constants/theme";

/** Notifications, date and time, smart lists, about. Open it from Settings with router.push("/mobile-settings"). */
export default function MobileSettingsScreen() {
  useTheme();
  const ar = useLang() === "ar";
  return (
    <View style={styles.root}>
      <Stack.Screen options={{ title: ar ? "إعدادات الجهاز" : "Device settings" }} />
      <ScrollView contentContainerStyle={styles.pad} keyboardShouldPersistTaps="handled">
        <MobileSettingsSection />
      </ScrollView>
    </View>
  );
}

const styles = lazySheet(() => StyleSheet.create({
  root: { flex: 1, backgroundColor: screenBg() },
  pad: { padding: space.lg },
}));
