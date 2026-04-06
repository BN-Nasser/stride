import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { colors, fontFamily, radius, space } from "@/constants/theme";

const LINKS: {
  href: "/explore/today" | "/explore/graph" | "/explore/courses" | "/explore/pomodoro" | "/explore/folders";
  title: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
  grad: [string, string];
}[] = [
  { href: "/explore/today", title: "Today", desc: "Due today & habits", icon: "sunny", grad: ["#f59e0b", "#ea580c"] },
  { href: "/explore/graph", title: "Graph", desc: "Tasks · habits · courses map", icon: "git-network", grad: ["#6366f1", "#7c3aed"] },
  { href: "/explore/courses", title: "Courses", desc: "Sessions & lesson trees", icon: "school", grad: ["#8b5cf6", "#6366f1"] },
  { href: "/explore/pomodoro", title: "Pomodoro", desc: "Focus timer", icon: "timer", grad: ["#10b981", "#059669"] },
  { href: "/explore/folders", title: "Life folders", desc: "Organize areas of life", icon: "folder-open", grad: ["#38bdf8", "#0ea5e9"] },
];

export default function ExploreHomeScreen() {
  const router = useRouter();

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.pad}>
      <Text style={styles.head}>Workspace</Text>
      <Text style={styles.sub}>Everything from Stride desktop — adapted for phone.</Text>
      {LINKS.map((item) => (
        <Pressable
          key={item.href}
          onPress={() => {
            void Haptics.selectionAsync();
            router.push(item.href);
          }}
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.94 }]}
        >
          <LinearGradient colors={item.grad} style={styles.iconWrap}>
            <Ionicons name={item.icon} size={24} color="#fff" />
          </LinearGradient>
          <View style={styles.body}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc}>{item.desc}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.mutedDark} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  pad: { padding: space.lg, paddingBottom: 100 },
  head: { fontFamily: fontFamily.extrabold, fontSize: 28, color: colors.text },
  sub: { fontFamily: fontFamily.regular, fontSize: 14, color: colors.muted, marginTop: 6, marginBottom: 20 },
  card: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, marginLeft: 14 },
  title: { fontFamily: fontFamily.bold, fontSize: 17, color: colors.text },
  desc: { fontFamily: fontFamily.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
});
