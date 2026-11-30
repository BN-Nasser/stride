import React, { useMemo, useRef } from "react";
import { View, PanResponder } from "react-native";
import { colors, lazySheet, useTheme } from "@/constants/theme";

type Props = {
  onStart: () => void;
  onMove: (dy: number, moveY: number) => void;
  onEnd: (dy: number) => void;
  label: string;
};

/** Press-and-drag grip. Uses PanResponder (no extra native dependency) so it behaves the same on web and native. */
export function DragHandle({ onStart, onMove, onEnd, label }: Props) {
  useTheme();
  const cb = useRef({ onStart, onMove, onEnd });
  cb.current = { onStart, onMove, onEnd };
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => cb.current.onStart(),
        onPanResponderMove: (_e, g) => cb.current.onMove(g.dy, g.moveY),
        onPanResponderRelease: (_e, g) => cb.current.onEnd(g.dy),
        onPanResponderTerminate: (_e, g) => cb.current.onEnd(g.dy),
      }),
    []
  );
  return (
    <View accessibilityLabel={label} accessibilityRole="button" {...pan.panHandlers} style={styles.hit}>
      {[0, 1, 2].map((i) => (
        <View key={i} style={styles.bar} />
      ))}
    </View>
  );
}

const styles = lazySheet(() => ({
  hit: { width: 32, height: 40, alignItems: "center", justifyContent: "center", gap: 3, marginLeft: 4 },
  bar: { width: 14, height: 2, borderRadius: 1, backgroundColor: colors.muted },
}));
