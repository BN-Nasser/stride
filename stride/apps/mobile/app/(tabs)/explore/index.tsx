import React, { useState, useMemo } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView, TextInput, FlatList } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { 
  useTaskStore, 
  useStrideStore, 
  useHabitStore, 
  useNotesStore,
  getNotes
} from "@stride/shared";
import { colors, fontFamily, radius, space, shadows, lazySheet, useTheme, screenBg } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import {useLang, useT, useAccent } from "@/lib/prefs";
import { GlassCard } from "@/components/ui/GlassCard";

const LINKS: {
  href: any;
  title: string;
  desc: string;
  icon: string;
  grad: [string, string];
  ar?: { title: string; desc: string };
}[] = [
  { href: "/(tabs)/index", title: "Dashboard", desc: "Your productivity hub", icon: "layout-dashboard", grad: ["#6366f1", "#4f46e5"], ar: { title: "الرئيسية", desc: "مركز إنتاجيتك" } },
  { href: "/explore/pomodoro", title: "Pomodoro", desc: "Deep work timer", icon: "timer", grad: ["#ef4444", "#dc2626"], ar: { title: "بومودورو", desc: "مؤقت التركيز" } },
  { href: "/(tabs)/tasks", title: "Task Board", desc: "Nested subtasks", icon: "clipboard-list", grad: ["#10b981", "#059669"], ar: { title: "لوحة المهام", desc: "مهام فرعية متداخلة" } },
  { href: "/(tabs)/notes", title: "Note Books", desc: "Folders & pages", icon: "book-open", grad: ["#8b5cf6", "#7c3aed"], ar: { title: "دفاتر الملاحظات", desc: "مجلدات وصفحات" } },
  { href: "/explore/courses", title: "Courses", desc: "Sessions & subtasks", icon: "book-open", grad: ["#f59e0b", "#d97706"], ar: { title: "المقررات", desc: "جلسات ومهام فرعية" } },
  { href: "/explore/today", title: "Today", desc: "Tasks and habits for today", icon: "calendar-check", grad: ["#06b6d4", "#0891b2"], ar: { title: "اليوم", desc: "مهام وعادات اليوم" } },
  { href: "/explore/folders", title: "Life folders", desc: "Folder tree", icon: "folder-open", grad: ["#ec4899", "#db2777"], ar: { title: "مجلدات الحياة", desc: "شجرة المجلدات" } },
  { href: "/explore/graph", title: "Graph", desc: "Tasks, habits, courses", icon: "share-2", grad: ["#14b8a6", "#0d9488"], ar: { title: "الرسم البياني", desc: "مهام وعادات ومقررات" } },
];

export default function ExploreHomeScreen() { useTheme();
  const router = useRouter();
  const [q, setQ] = useState("");
  
  const { tasks } = useTaskStore();
  const isAr = useLang() === "ar";
  const tr = useT();
  const accent = useAccent();
  const { notes: notesBlob } = useNotesStore();
  const { habitDefs: habits } = useHabitStore();
  const { folders } = useStrideStore();

  const notes = useMemo(() => getNotes(notesBlob), [notesBlob]);

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];

    const out: any[] = [];

    // Search Folders
    folders.forEach((f: any) => {
      if (f.name.toLowerCase().includes(needle)) {
        out.push({ id: f.id, type: "Folder", title: f.name, icon: "folder", color: f.color || accent, href: "/(tabs)/tasks" });
      }
    });

    // Search Tasks
    tasks.forEach((t: any) => {
      if (t.title.toLowerCase().includes(needle)) {
        out.push({ id: t.id, type: "Task", title: t.title, desc: t.note, icon: "check-circle", color: colors.accent, href: "/(tabs)/tasks" });
      }
    });

    // Search Notes
    notes.forEach((n: any) => {
      if ((n.title || "").toLowerCase().includes(needle)) {
        out.push({ id: n.id, type: "Note", title: n.title, icon: "file-text", color: colors.secondary, href: "/(tabs)/notes" });
      }
    });

    return out.slice(0, 10);
  }, [q, tasks, notes, folders]);

  const renderResult = ({ item }: { item: any }) => (
    <GlassCard 
      style={styles.resCard} 
      onPress={() => {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        if (item.href) router.push(item.href);
      }}
    >
      <View style={[styles.resIcon, { backgroundColor: item.color + "20" }]}>
        <LucideIcon name={item.icon} size={18} color={item.color} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={styles.resType}>{item.type}</Text>
        <Text style={styles.resTitle} numberOfLines={1}>{item.title}</Text>
      </View>
      <LucideIcon name="arrow-up-right" size={16} color={colors.mutedDark} />
    </GlassCard>
  );

  return (
    <View style={styles.screen}>
      <LinearGradient colors={[colors.surface, colors.bg]} style={styles.hero}>
        <Text style={styles.head}>{tr("exCommandHub")}</Text>
        <View style={styles.searchBox}>
          <LucideIcon name="search" size={20} color={colors.muted} style={{ marginLeft: 12 }} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={tr("exSearchPh")}
            placeholderTextColor={colors.muted}
            style={styles.input}
            autoFocus={false}
          />
          {q.length > 0 && (
            <Pressable onPress={() => setQ("")} hitSlop={10} style={{ marginRight: 12 }}>
              <LucideIcon name="x-circle" size={18} color={colors.mutedDark} />
            </Pressable>
          )}
        </View>
      </LinearGradient>

      {q.length > 0 ? (
        <FlatList
          data={results}
          renderItem={renderResult}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listPad}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTxt}>{tr("exNoResults")} "{q}"</Text>
            </View>
          }
        />
      ) : (
        <ScrollView contentContainerStyle={styles.pad}>
          <Text style={styles.sectionTitle}>{tr("exQuickNav")}</Text>
          <View style={styles.grid}>
            {LINKS.map((item) => (
              <Pressable
                key={item.href}
                onPress={() => {
                  void Haptics.selectionAsync();
                  router.push(item.href);
                }}
                style={styles.gridCard}
              >
                <LinearGradient colors={item.grad} style={styles.iconWrap}>
                  <LucideIcon name={item.icon} size={24} color="#fff" />
                </LinearGradient>
                <Text style={styles.gridTitle}>{isAr && item.ar ? item.ar.title : item.title}</Text>
                <Text style={styles.gridDesc} numberOfLines={1}>{isAr && item.ar ? item.ar.desc : item.desc}</Text>
              </Pressable>
            ))}
          </View>
          
          <Text style={styles.sectionTitle}>{tr("exTips")}</Text>
          <GlassCard style={styles.tipCard}>
             <LucideIcon name="sparkles" size={20} color={colors.warning} />
             <Text style={styles.tipTxt}>{tr("exTip1")}</Text>
          </GlassCard>
        </ScrollView>
      )}
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },
  hero: { paddingTop: 60, paddingBottom: 20, paddingHorizontal: space.lg },
  head: { fontFamily: fontFamily.extrabold, fontSize: 32, color: colors.text, marginBottom: 16 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.white10,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 12,
    color: colors.text,
    fontFamily: fontFamily.medium,
    fontSize: 16,
  },
  pad: { padding: space.lg, paddingBottom: 100 },
  listPad: { padding: space.lg, paddingBottom: 100 },
  sectionTitle: { 
    fontFamily: fontFamily.bold, 
    fontSize: 12, 
    color: colors.muted, 
    letterSpacing: 1, 
    marginBottom: 16,
    marginTop: 8
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  gridCard: {
    width: "48%",
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  gridTitle: { fontFamily: fontFamily.bold, fontSize: 16, color: colors.text },
  gridDesc: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, marginTop: 4 },
  
  resCard: { 
    flexDirection: "row", 
    alignItems: "center", 
    marginBottom: 10,
    padding: 12
  },
  resIcon: { 
    width: 38, 
    height: 38, 
    borderRadius: 10, 
    alignItems: "center", 
    justifyContent: "center" 
  },
  resType: { 
    fontFamily: fontFamily.bold, 
    fontSize: 10, 
    color: colors.mutedDark, 
    textTransform: "uppercase" 
  },
  resTitle: { fontFamily: fontFamily.semibold, fontSize: 15, color: colors.text, marginTop: 1 },
  
  tipCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  tipTxt: { flex: 1, fontFamily: fontFamily.medium, fontSize: 13, color: colors.muted, lineHeight: 18 },
  empty: { alignItems: "center", marginTop: 60 },
  emptyTxt: { fontFamily: fontFamily.medium, color: colors.muted, fontSize: 14 },
}));

