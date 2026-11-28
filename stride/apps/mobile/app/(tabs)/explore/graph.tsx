import { useMemo } from "react";
import { View, Text, StyleSheet, ScrollView, Dimensions } from "react-native";
import Svg, { Line, Circle } from "react-native-svg";
import { useStrideStore } from "@stride/shared";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";
import { useT } from "@/lib/prefs";

const { width: WIN_W } = Dimensions.get("window");
const W = Math.min(WIN_W - 32, 400);
const H = 480;

export default function GraphScreen() { useTheme();
  const tr = useT();
  const tasks = useStrideStore((s) => s.tasks);
  const habitDefs = useStrideStore((s) => s.habitDefs);
  const courseDefs = useStrideStore((s) => s.courseDefs);
  const graphSettings = useStrideStore((s) => s.graphSettings);

  const { nodes, links } = useMemo(() => {
    const n: { id: string; x: number; y: number; c: string; lab: string }[] = [];
    let i = 0;
    const cols = 4;
    const cellX = (W - 32) / cols;
    const cellY = 56;
    const push = (id: string, lab: string, c: string) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      n.push({ id, lab: lab.slice(0, 14), c, x: 24 + col * cellX, y: 28 + row * cellY });
      i++;
    };
    if (graphSettings.showHabits !== false) {
      habitDefs.slice(0, 12).forEach((h) => push(h.id, h.nameEn || h.name || "·", "#10b981"));
    }
    if (graphSettings.showCourses !== false) {
      courseDefs.slice(0, 8).forEach((c) => push(c.id, c.name, "#a78bfa"));
    }
    tasks.slice(0, 16).forEach((t) => push(t.id, t.title, t.done ? "#475569" : "#6366f1"));
    const lk: { x1: number; y1: number; x2: number; y2: number }[] = [];
    for (let j = 1; j < Math.min(n.length, 28); j++) {
      lk.push({ x1: n[j - 1].x, y1: n[j - 1].y, x2: n[j].x, y2: n[j].y });
    }
    return { nodes: n, links: lk };
  }, [tasks, habitDefs, courseDefs, graphSettings.showHabits, graphSettings.showCourses]);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.pad}>
      <Text style={styles.hint}>
        Same task / habit / course data as desktop. Indigo = tasks, emerald = habits, violet = courses.
      </Text>
      <View style={styles.canvas}>
        <Svg width={W} height={H}>
          {links.map((l, idx) => (
            <Line
              key={idx}
              x1={l.x1}
              y1={l.y1}
              x2={l.x2}
              y2={l.y2}
              stroke="rgba(99,102,241,0.35)"
              strokeWidth={1.5}
            />
          ))}
          {nodes.map((n) => (
            <Circle key={n.id} cx={n.x} cy={n.y} r={10} fill={n.c} opacity={0.95} />
          ))}
        </Svg>
      </View>
      <Text style={styles.legendTitle}>{tr("grKey")}</Text>
      {nodes.slice(0, 12).map((n) => (
        <Text key={n.id} style={styles.legendLine} numberOfLines={1}>
          ● {n.lab}
        </Text>
      ))}
      {nodes.length > 12 ? <Text style={styles.more}>+{nodes.length - 12} {tr("grMore")}</Text> : null}
    </ScrollView>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  pad: { padding: space.lg, paddingBottom: 100 },
  hint: { fontFamily: fontFamily.regular, fontSize: 13, color: colors.muted, marginBottom: 12 },
  canvas: {
    width: W,
    height: H,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  legendTitle: { fontFamily: fontFamily.bold, color: colors.text, marginTop: 16, marginBottom: 8 },
  legendLine: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.muted, marginBottom: 4 },
  more: { fontFamily: fontFamily.regular, fontSize: 12, color: colors.mutedDark, marginTop: 4 },
}));

