import { colors, lazySheet, useTheme } from "@/constants/theme";
import { useRef, useState } from "react";
import { View, Text, Pressable, StyleSheet, FlatList, Dimensions } from "react-native";
import { router } from "expo-router";
import { MMKV } from "react-native-mmkv";

const storage = new MMKV({ id: "stride-mobile" });
const { width } = Dimensions.get("window");

const SLIDES = [
  { title: "Conquer Your Tasks", body: "Nested subtasks, priorities, and smart filters." },
  { title: "Build Lasting Habits", body: "Streaks and daily rhythm that stick." },
  { title: "Synced Everywhere", body: "Firebase keeps every device aligned in realtime." },
];

export default function OnboardingScreen() { useTheme();
  const [i, setI] = useState(0);
  const ref = useRef<FlatList>(null);

  const finish = () => {
    storage.set("onboarding_done", true);
    router.replace("/(tabs)");
  };

  return (
    <View style={styles.wrap}>
      <FlatList
        ref={ref}
        data={SLIDES}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(_, k) => String(k)}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.body}</Text>
          </View>
        )}
      />
      <View style={styles.row}>
        {i < SLIDES.length - 1 ? (
          <>
            <Pressable onPress={finish}>
              <Text style={styles.skip}>Skip</Text>
            </Pressable>
            <Pressable
              style={styles.next}
              onPress={() => {
                ref.current?.scrollToIndex({ index: i + 1, animated: true });
              }}
            >
              <Text style={styles.nextText}>Next</Text>
            </Pressable>
          </>
        ) : (
          <Pressable style={styles.next} onPress={finish}>
            <Text style={styles.nextText}>Get Started</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = lazySheet(() => ({
  wrap: { flex: 1, backgroundColor: colors.bg, paddingTop: 48 },
  slide: { flex: 1, justifyContent: "center", paddingHorizontal: 24 },
  title: { fontSize: 26, fontWeight: "800", color: "#fff" },
  body: { marginTop: 12, fontSize: 16, color: "#94a3b8" },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", padding: 24 },
  skip: { color: colors.muted, fontSize: 16 },
  next: { backgroundColor: "#6366f1", paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  nextText: { color: "#fff", fontWeight: "700" },
}));

