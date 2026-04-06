import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Animated, Dimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { colors, fontFamily, radius } from "@/constants/theme";
import * as Haptics from "expo-haptics";
import { useStrideStore, type StrideFolder } from "@stride/shared";

type FolderDrawerProps = {
  isOpen: boolean;
  onClose: () => void;
  activeFilter: string; // 'inbox', 'today', 'next7', 'done', 'all', or folderId
  onSelectFilter: (filterId: string) => void;
  folders: StrideFolder[];
};

const SCREEN_WIDTH = Dimensions.get("window").width;

export function FolderDrawer({ isOpen, onClose, activeFilter, onSelectFilter, folders }: FolderDrawerProps) {
  const [anim] = useState(new Animated.Value(0));

  React.useEffect(() => {
    Animated.timing(anim, {
      toValue: isOpen ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [isOpen, anim]);

  if (!isOpen && anim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }) as any === 0) {
    return null;
  }

  const handleSelect = (id: string) => {
    void Haptics.selectionAsync();
    onSelectFilter(id);
    onClose();
  };

  const activeBg = "rgba(99,102,241,0.15)";
  const activeColor = colors.primary;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents={isOpen ? "auto" : "none"}>
      <Animated.View style={[styles.backdrop, { opacity: anim }]} pointerEvents={isOpen ? "auto" : "none"}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.drawer,
          {
            transform: [
              {
                translateX: anim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-SCREEN_WIDTH * 0.8, 0],
                }),
              },
            ],
          },
        ]}
      >
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          <Text style={styles.sectionTitle}>Smart Lists</Text>

          <Pressable
            style={[styles.item, activeFilter === "all" && { backgroundColor: activeBg }]}
            onPress={() => handleSelect("all")}
          >
            <Ionicons name="list" size={20} color={activeFilter === "all" ? activeColor : colors.muted} />
            <Text style={[styles.itemTxt, activeFilter === "all" && { color: activeColor, fontFamily: fontFamily.bold }]}>
              All Open
            </Text>
          </Pressable>

          <Pressable
            style={[styles.item, activeFilter === "inbox" && { backgroundColor: activeBg }]}
            onPress={() => handleSelect("inbox")}
          >
            <Ionicons name="apps" size={20} color={activeFilter === "inbox" ? activeColor : colors.muted} />
            <Text style={[styles.itemTxt, activeFilter === "inbox" && { color: activeColor, fontFamily: fontFamily.bold }]}>
              Inbox
            </Text>
          </Pressable>

          <Pressable
            style={[styles.item, activeFilter === "today" && { backgroundColor: activeBg }]}
            onPress={() => handleSelect("today")}
          >
            <Ionicons name="calendar" size={20} color={activeFilter === "today" ? activeColor : colors.muted} />
            <Text style={[styles.itemTxt, activeFilter === "today" && { color: activeColor, fontFamily: fontFamily.bold }]}>
              Today
            </Text>
          </Pressable>

          <Pressable
            style={[styles.item, activeFilter === "next7" && { backgroundColor: activeBg }]}
            onPress={() => handleSelect("next7")}
          >
            <Ionicons name="calendar-outline" size={20} color={activeFilter === "next7" ? activeColor : colors.muted} />
            <Text style={[styles.itemTxt, activeFilter === "next7" && { color: activeColor, fontFamily: fontFamily.bold }]}>
              Next 7 Days
            </Text>
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Lists / Folders</Text>
            <Pressable onPress={() => {}} hitSlop={10}>
              <Ionicons name="add" size={20} color={colors.muted} />
            </Pressable>
          </View>

          {folders.map((f) => (
            <Pressable
              key={f.id}
              style={[styles.item, activeFilter === f.id && { backgroundColor: activeBg }]}
              onPress={() => handleSelect(f.id)}
            >
              <Ionicons name="folder" size={20} color={f.color || (activeFilter === f.id ? activeColor : colors.muted)} />
              <Text
                style={[
                  styles.itemTxt,
                  activeFilter === f.id && { color: activeColor, fontFamily: fontFamily.bold },
                ]}
              >
                {f.name}
              </Text>
            </Pressable>
          ))}

          <View style={styles.divider} />

          <Pressable
            style={[styles.item, activeFilter === "done" && { backgroundColor: activeBg }]}
            onPress={() => handleSelect("done")}
          >
            <Ionicons name="checkmark-circle" size={20} color={activeFilter === "done" ? activeColor : colors.muted} />
            <Text style={[styles.itemTxt, activeFilter === "done" && { color: activeColor, fontFamily: fontFamily.bold }]}>
              Completed
            </Text>
          </Pressable>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 100,
  },
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: "80%",
    backgroundColor: "#12121c",
    zIndex: 101,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingTop: 50,
  },
  content: {
    flex: 1,
    paddingHorizontal: 12,
  },
  sectionTitle: {
    fontFamily: fontFamily.bold,
    fontSize: 12,
    color: colors.mutedDark,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    marginBottom: 4,
  },
  itemTxt: {
    fontFamily: fontFamily.medium,
    color: colors.text,
    fontSize: 15,
    marginLeft: 12,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
    marginHorizontal: 8,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingRight: 8,
  },
});
