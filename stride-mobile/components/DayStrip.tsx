import React, { useRef, useEffect } from "react";
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Dimensions } from "react-native";
import * as Haptics from "expo-haptics";
import { toDateKey } from "../utils/helpers";

const { width } = Dimensions.get("window");
const ITEM_WIDTH = width / 7;

interface DayStripProps {
  focusDate: string;
  onSelect: (date: string) => void;
  accent: string;
  theme: any;
  lang: string;
}

export const DayStrip: React.FC<DayStripProps> = ({ focusDate, onSelect, accent, theme, lang }) => {
  const scrollRef = useRef<ScrollView>(null);

  const days: Date[] = [];
  const start = new Date();
  start.setDate(start.getDate() - 30);
  for (let i = 0; i < 90; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    days.push(d);
  }

  useEffect(() => {
    const idx = days.findIndex((d) => toDateKey(d) === focusDate);
    if (idx !== -1 && scrollRef.current) {
      scrollRef.current.scrollTo({ x: idx * ITEM_WIDTH - (width / 2 - ITEM_WIDTH / 2), animated: true });
    }
  }, [focusDate]);

  const getDayName = (d: Date) => {
    const namesAr = ["أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"];
    const namesEn = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return lang === "ar" ? namesAr[d.getDay()] : namesEn[d.getDay()];
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        snapToInterval={ITEM_WIDTH}
      >
        {days.map((d) => {
          const key = toDateKey(d);
          const isSelected = key === focusDate;
          const isToday = key === toDateKey(new Date());

          return (
            <TouchableOpacity
              key={key}
              style={[styles.item, { width: ITEM_WIDTH }]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSelect(key);
              }}
            >
              <Text style={[styles.dayName, { color: isSelected ? accent : theme.muted }]}>
                {getDayName(d)}
              </Text>
              <View
                style={[
                  styles.dot,
                  {
                    backgroundColor: isSelected ? accent : isToday ? theme.accent + "44" : "transparent",
                    borderColor: isToday ? accent : "transparent",
                    borderWidth: isToday ? 1 : 0,
                  },
                ]}
              >
                <Text style={[styles.dayNum, { color: isSelected ? "#fff" : theme.text }]}>
                  {d.getDate()}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 80,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.05)",
  },
  scrollContent: {
    paddingHorizontal: 10,
    alignItems: "center",
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
  },
  dayName: {
    fontSize: 10,
    fontWeight: "600",
    marginBottom: 6,
    textTransform: "uppercase",
  },
  dot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNum: {
    fontSize: 15,
    fontWeight: "bold",
  },
});
