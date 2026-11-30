import React, { useEffect, useRef, useState, useMemo } from "react";
import { View, Text, TextInput, StyleSheet, Pressable, Dimensions, ScrollView, Switch, Platform, PanResponder, AppState, Animated } from "react-native";
import Svg, { Circle as SvgCircle, Rect, Polygon, Defs, LinearGradient as SvgLinearGradient, RadialGradient, Stop, ClipPath, G } from "react-native-svg";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useFocusEffect } from "expo-router";
import { colors, fontFamily, radius, space, lazySheet, useTheme, screenBg } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import { ProgressOrbit } from "@/components/common/ProgressOrbit";
import { GlassCard } from "@/components/ui/GlassCard";
import { MMKV } from "react-native-mmkv";
import { useLang } from "@/lib/prefs";
import { shouldNotify } from "@stride/shared";
import { getMobileSettings } from "@/lib/useMobileSettings";
import { useExtras, getExtras, patchExtras, migrateLegacyPomodoro } from "@/lib/extrasMirror";
import { readableRecords, makeRecord, addRecord, bumpDaily, utcDayKey } from "@/lib/pomoRecords";

const { width } = Dimensions.get("window");

// Timer settings, the running timer and the stopwatch stay on this device. Session history lives in the extras layer
// (focusRecords / focusDailyLog, desktop shape) and syncs with the account.
const kv = new MMKV({ id: "stride-pomodoro" });

type ModeKey = "focus" | "short" | "long";
type Durations = { focus: number; short: number; long: number }; // minutes
const DEFAULT_DUR: Durations = { focus: 25, short: 5, long: 15 };


function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = kv.getString(key);
    return raw ? ({ ...(fallback as any), ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}

const MODE_META: Record<ModeKey, { en: string; ar: string; color: string; icon: string }> = {
  focus: { en: "Deep Work", ar: "تركيز عميق", get color() { return colors.primary; }, icon: "brain" },
  short: { en: "Short Break", ar: "استراحة قصيرة", get color() { return colors.accent; }, icon: "coffee" },
  long: { en: "Long Break", ar: "استراحة طويلة", get color() { return colors.secondary; }, icon: "battery-charging" },
};
const TAB_LABEL: Record<ModeKey, { en: string; ar: string }> = {
  focus: { en: "Focus", ar: "تركيز" },
  short: { en: "Short", ar: "قصيرة" },
  long: { en: "Long", ar: "طويلة" },
};

// Completion alerts. Native: a local notification scheduled for the end time (fires even if the app is in the
// background). Web: a short chime plus a browser notification when permission was granted.
// expo-notifications is loaded lazily so a build without the native module cannot crash this screen.
function loadNotifications(): any | null {
  if (Platform.OS === "web") return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require("expo-notifications");
  } catch {
    return null;
  }
}

function webChime(volume = 1) {
  try {
    const AC = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const peak = 0.25 * Math.max(0, Math.min(1, volume));
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.25);
      g.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + i * 0.25 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.25 + 0.22);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.25);
      o.stop(ctx.currentTime + i * 0.25 + 0.24);
    });
    setTimeout(() => ctx.close?.(), 900);
  } catch {}
}

function webNotify(title: string, body: string) {
  try {
    const N = (globalThis as any).Notification;
    if (N && N.permission === "granted") new N(title, { body, silent: true });
  } catch {}
}

// Completion sound options. "chime" is the original synthesized two-tone (web); on native, where WebAudio does
// not exist, it maps to the bundled "soft" chime through expo-av. The four bundled mp3s ship with the app, so
// every option plays offline. expo-av is loaded lazily so a build without the native module cannot crash.
const SOUND_ASSETS: Record<string, unknown> = {
  tick: require("@/assets/sounds/tick.mp3"),
  soft: require("@/assets/sounds/soft.mp3"),
  focus: require("@/assets/sounds/focus.mp3"),
  urgent: require("@/assets/sounds/urgent.mp3"),
};
const SOUND_OPTIONS: { id: string; en: string; ar: string }[] = [
  { id: "chime", en: "Classic Chime", ar: "جرس كلاسيكي" },
  { id: "tick", en: "Modern Pulse", ar: "نبض عصري" },
  { id: "soft", en: "Crystal Chime", ar: "جرس كريستالي" },
  { id: "focus", en: "Professional Flow", ar: "انسياب احترافي" },
  { id: "urgent", en: "Emergency Alert", ar: "تنبيه طوارئ" },
];
let avModule: any;
function loadAV(): any | null {
  if (avModule !== undefined) return avModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    avModule = require("expo-av");
  } catch {
    avModule = null;
  }
  return avModule;
}
let activeSound: any = null;
async function playAlertSound(id: string, volume: number) {
  const vol = Math.max(0, Math.min(1, volume));
  if (Platform.OS === "web" && id === "chime") {
    webChime(vol);
    return;
  }
  const AV = loadAV();
  if (!AV) {
    if (id === "chime") webChime(vol);
    return;
  }
  const assetId = id === "chime" ? "soft" : id;
  try {
    if (activeSound) {
      try { await activeSound.unloadAsync(); } catch {}
      activeSound = null;
    }
    const { sound } = await AV.Audio.Sound.createAsync(SOUND_ASSETS[assetId] as never, { shouldPlay: true, volume: vol });
    activeSound = sound;
    sound.setOnPlaybackStatusUpdate((st: any) => {
      if (st && st.didJustFinish) {
        sound.unloadAsync().catch(() => {});
        if (activeSound === sound) activeSound = null;
      }
    });
  } catch {}
}

// Serialized so two quick state changes (or a remount) can never schedule two notifications.
let pomoChain: Promise<void> = Promise.resolve();
function syncPomoNotification(endAt: number | null, mode: ModeKey | null, text: { title: string; body: string }) {
  const N = loadNotifications();
  if (!N) return;
  pomoChain = pomoChain.then(async () => {
    try {
      let stored: { id?: string; endAt?: number } = {};
      try {
        stored = JSON.parse(kv.getString("notif") || "{}");
      } catch {}
      // The focus-end alert follows the mobile settings: master switch and the "Focus timer end" switch (quiet hours do not apply to focus end).
      const want = endAt !== null && mode !== null && endAt - Date.now() > 2000 && shouldNotify(getMobileSettings(), "focusEnd", Date.now());
      if (want && stored.id && stored.endAt === endAt) return; // already scheduled for this exact end time
      if (stored.id) {
        await N.cancelScheduledNotificationAsync(stored.id).catch(() => {});
        kv.delete("notif");
      }
      if (!want) return;
      let perm = await N.getPermissionsAsync();
      if (!perm.granted && perm.canAskAgain !== false) perm = await N.requestPermissionsAsync();
      if (!perm.granted) return;
      if (Platform.OS === "android") {
        await N.setNotificationChannelAsync("pomodoro", { name: "Pomodoro", importance: N.AndroidImportance?.HIGH ?? 4 }).catch(() => {});
      }
      const id = await N.scheduleNotificationAsync({
        content: { title: text.title, body: text.body },
        trigger: { date: new Date(endAt as number), channelId: "pomodoro" },
      });
      kv.set("notif", JSON.stringify({ id, endAt }));
    } catch {}
  });
}

function fmt(sec: number): string {
  if (sec >= 3600) {
    const h = Math.floor(sec / 3600);
    const mm = Math.floor((sec % 3600) / 60);
    return `${h}:${mm.toString().padStart(2, "0")}:${(sec % 60).toString().padStart(2, "0")}`;
  }
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const chartW = Math.min(Dimensions.get("window").width - 64, 460);

function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// Compact premium volume slider: rounded track, accent fill and knob, drag anywhere on the track.

// Timer/stopwatch skins, ported from desktop (apps/desktop/src/features/pomodoro/Pomodoro.jsx).
// Same ids, labels, colors and shape modes; polygon modes use the desktop clip-path geometry.
type SkinMode = "ring" | "card" | "prism" | "hex" | "split" | "minimal" | "diamond";
const POMO_SKINS: { id: string; en: string; ar: string; mode: SkinMode; work: string | null; brk: string }[] = [
  { id: "midnight_ring", en: "Midnight Ring", ar: "حلقة منتصف الليل", mode: "ring", work: null, brk: "#22c55e" }, // work = theme accent
  { id: "glass_card", en: "Glass Card", ar: "بطاقة زجاجية", mode: "card", work: "#7c3aed", brk: "#06b6d4" },
  { id: "prism", en: "Prism", ar: "منشور", mode: "prism", work: "#f59e0b", brk: "#ec4899" },
  { id: "hex_core", en: "Hex Core", ar: "نواة سداسية", mode: "hex", work: "#10b981", brk: "#14b8a6" },
  { id: "split_dial", en: "Split Dial", ar: "قرص مقسوم", mode: "split", work: "#38bdf8", brk: "#f43f5e" },
  { id: "minimal_luxury", en: "Minimal Luxury", ar: "فخامة بسيطة", mode: "minimal", work: "#e5e7eb", brk: "#94a3b8" },
];
const SW_SKINS: { id: string; en: string; ar: string; mode: SkinMode; primary: string; secondary: string }[] = [
  { id: "nebula", en: "Nebula Ring", ar: "حلقة نيبولا", mode: "ring", primary: "#3b82f6", secondary: "#8b5cf6" },
  { id: "obsidian", en: "Obsidian Edge", ar: "أوبسيديان", mode: "card", primary: "#64748b", secondary: "#0f172a" },
  { id: "sunset", en: "Sunset Luxe", ar: "غروب لوكس", mode: "prism", primary: "#f59e0b", secondary: "#ec4899" },
  { id: "emerald", en: "Emerald Pro", ar: "زمرد برو", mode: "hex", primary: "#10b981", secondary: "#14b8a6" },
  { id: "diamond", en: "Diamond Cut", ar: "دايموند كت", mode: "diamond", primary: "#22d3ee", secondary: "#60a5fa" },
  { id: "minimal", en: "Minimal Mono", ar: "مينيمال", mode: "split", primary: "#e5e7eb", secondary: "#94a3b8" },
];

function hexA(hex: string, a: number): string {
  const h = (hex || "").replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return hex;
  return "#" + h + Math.round(a * 255).toString(16).padStart(2, "0");
}
function polyPoints(list: [number, number][], S: number): string {
  return list.map(([x, y]) => `${(x / 100) * S},${(y / 100) * S}`).join(" ");
}
const PRISM_PTS: [number, number][] = [[14, 0], [86, 0], [100, 22], [100, 78], [86, 100], [14, 100], [0, 78], [0, 22]];
const HEX_PTS: [number, number][] = [[25, 4], [75, 4], [96, 50], [75, 96], [25, 96], [4, 50]];
const DIAMOND_PTS: [number, number][] = [[50, 0], [90, 15], [100, 50], [90, 85], [50, 100], [10, 85], [0, 50], [10, 15]];

// Shell drawn behind the progress orbit; mirrors the desktop per-mode shell backgrounds.
function SkinShell({ size, mode, c1, c2 }: { size: number; mode: SkinMode; c1: string; c2: string }) {
  const S = size;
  const gid = `sh-${mode}`;
  if (mode === "ring") {
    return (
      <Svg width={S} height={S} style={StyleSheet.absoluteFill}>
        <Defs>
          <RadialGradient id={gid} cx="35%" cy="30%" rx="75%" ry="75%">
            <Stop offset="0" stopColor={c1} stopOpacity="0.11" />
            <Stop offset="0.62" stopColor={c1} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <SvgCircle cx={S / 2} cy={S / 2} r={S / 2} fill={`url(#${gid})`} />
      </Svg>
    );
  }
  if (mode === "split") {
    return (
      <Svg width={S} height={S} style={StyleSheet.absoluteFill}>
        <Defs>
          <ClipPath id={gid}><Rect x="0" y="0" width={S} height={S} rx="34" /></ClipPath>
        </Defs>
        <G clipPath={`url(#${gid})`}>
          <Rect x="0" y="0" width={S / 2} height={S} fill={c1} opacity="0.18" />
          <Rect x={S / 2} y="0" width={S / 2} height={S} fill={c2} opacity="0.18" />
        </G>
      </Svg>
    );
  }
  const lin = (
    <Defs>
      <SvgLinearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0" stopColor={c1} stopOpacity={mode === "prism" ? "0.24" : mode === "minimal" ? "0.05" : "0.20"} />
        <Stop offset="1" stopColor={c2} stopOpacity={mode === "minimal" ? "0.08" : "0.12"} />
      </SvgLinearGradient>
    </Defs>
  );
  if (mode === "prism") {
    return (<Svg width={S} height={S} style={StyleSheet.absoluteFill}>{lin}<Polygon points={polyPoints(PRISM_PTS, S)} fill={`url(#${gid})`} /></Svg>);
  }
  if (mode === "hex") {
    return (<Svg width={S} height={S} style={StyleSheet.absoluteFill}>{lin}<Polygon points={polyPoints(HEX_PTS, S)} fill={`url(#${gid})`} /></Svg>);
  }
  if (mode === "diamond") {
    return (<Svg width={S} height={S} style={StyleSheet.absoluteFill}>{lin}<Polygon points={polyPoints(DIAMOND_PTS, S)} fill={`url(#${gid})`} /></Svg>);
  }
  // card / minimal: rounded-rect shell
  return (
    <Svg width={S} height={S} style={StyleSheet.absoluteFill}>
      {lin}
      <Rect x="0" y="0" width={S} height={S} rx={mode === "minimal" ? 28 : 34} fill={`url(#${gid})`} />
    </Svg>
  );
}

function VolumeSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const latest = useRef(value);
  latest.current = value;
  const box = useRef<{ x: number; w: number }>({ x: 0, w: 0 });
  const wrapRef = useRef<View>(null);
  // Measure in window coordinates and compute from pageX: child targets make locationX unreliable, especially on web.
  const apply = (pageX: number) => {
    const el: any = wrapRef.current;
    if (!el || !el.measureInWindow) return;
    el.measureInWindow((x: number, _y: number, w: number) => {
      box.current = { x, w };
      if (!w) return;
      const v = Math.max(0, Math.min(1, (pageX - x) / w));
      if (Math.abs(v - latest.current) >= 0.01 || v === 0 || v === 1) onChange(Math.round(v * 100) / 100);
    });
  };
  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => apply(e.nativeEvent.pageX),
      onPanResponderMove: (e) => apply(e.nativeEvent.pageX),
    })
  ).current;
  return (
    <View ref={wrapRef} style={volStyles.wrap} {...pan.panHandlers} accessibilityLabel="Volume" accessibilityRole="adjustable">
      <View style={volStyles.track}>
        <View style={[volStyles.fill, { width: `${Math.round(value * 100)}%` }]} />
      </View>
      <View style={[volStyles.knob, { left: `${Math.round(value * 100)}%` }]} />
    </View>
  );
}
const volStyles = lazySheet(() => ({
  wrap: { width: 140, height: 28, justifyContent: "center" },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.white10, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3, backgroundColor: colors.primary },
  knob: { position: "absolute", width: 16, height: 16, borderRadius: 8, backgroundColor: colors.primary, marginLeft: -8, borderWidth: 2, borderColor: colors.text },
}));

export default function PomodoroProScreen() { useTheme();
  const params = useLocalSearchParams();
  const ar = useLang() === "ar";
  const L = (en: string, a: string) => (ar ? a : en);
  const initialMode = (params.mode as ModeKey) in MODE_META ? (params.mode as ModeKey) : "focus";
  const taskTitle = params.taskTitle as string | undefined;

  const [dur, setDur] = useState<Durations>(() => readJson("dur", DEFAULT_DUR));
  const [autoBreak, setAutoBreak] = useState<boolean>(() => kv.getBoolean("autoBreak") ?? true);
  // Restore a running or paused timer after reload/remount. A timer that ended while away counts once, never as many sessions.
  const saved = useMemo(() => readJson<{ mode?: ModeKey; endAt?: number | null; left?: number }>("timer", {}), []);
  const hasSaved = !params.mode && saved.mode && saved.mode in MODE_META;
  const [mode, setMode] = useState<ModeKey>(hasSaved ? (saved.mode as ModeKey) : initialMode);
  const [left, setLeft] = useState(hasSaved && saved.left ? saved.left : dur[initialMode] * 60);
  const [endAt, setEndAt] = useState<number | null>(hasSaved && saved.endAt ? saved.endAt : null);
  const [soundOn, setSoundOn] = useState<boolean>(() => kv.getBoolean("sound") ?? true);
  const [soundId, setSoundId] = useState<string>(() => kv.getString("soundId") || "chime");
  const [volume, setVolume] = useState<number>(() => kv.getNumber("volume") ?? 1);
  const [repeatAlert, setRepeatAlert] = useState<boolean>(() => kv.getBoolean("repeatAlert") ?? false);
  const [pomoSkin, setPomoSkin] = useState<string>(() => kv.getString("pomoSkin") || "midnight_ring");
  const [swSkin, setSwSkin] = useState<string>(() => kv.getString("swSkin") || "nebula");
  const [swPrimary, setSwPrimaryOvr] = useState<string>(() => kv.getString("swPrimary") || "");
  const [swSecondary, setSwSecondaryOvr] = useState<string>(() => kv.getString("swSecondary") || "");
  const [swAnimated, setSwAnimated] = useState<boolean>(() => kv.getBoolean("swAnimated") ?? true);
  const soundIdRef = useRef(soundId); soundIdRef.current = soundId;
  const volumeRef = useRef(volume); volumeRef.current = volume;
  const repeatRef = useRef(repeatAlert); repeatRef.current = repeatAlert;
  const repeatTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stopRepeat = () => {
    if (repeatTimer.current) { clearInterval(repeatTimer.current); repeatTimer.current = null; }
  };
  useEffect(() => stopRepeat, []);
  // Leaving the screen (even when the mounted tab survives navigation) or backgrounding the app stops the
  // repeat loop; the scheduled local notification remains the background completion path.
  useFocusEffect(React.useCallback(() => () => stopRepeat(), []));
  useEffect(() => {
    const sub = AppState.addEventListener("change", (st) => { if (st !== "active") stopRepeat(); });
    return () => sub.remove();
  }, []);
  const [showSettings, setShowSettings] = useState(false);
  // Stopwatch (counts up). Same local-only storage as the timer; survives a remount because it keeps the start time.
  const savedSw = useMemo(() => readJson<{ base?: number; start?: number | null }>("sw", {}), []);
  const [view, setView] = useState<"timer" | "stopwatch">(() => (kv.getString("view") === "stopwatch" ? "stopwatch" : "timer"));
  const [swBase, setSwBase] = useState<number>(savedSw.base || 0);
  const [swStart, setSwStart] = useState<number | null>(savedSw.start || null);
  const [swNow, setSwNow] = useState(Date.now());
  const swElapsed = Math.max(0, Math.floor(swBase + (swStart ? (swNow - swStart) / 1000 : 0)));
  useEffect(() => {
    if (swStart === null) return;
    const id = setInterval(() => setSwNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [swStart]);
  useEffect(() => {
    kv.set("sw", JSON.stringify({ base: swBase, start: swStart }));
  }, [swBase, swStart]);
  const switchView = (v: "timer" | "stopwatch") => {
    stopRepeat();
    setView(v);
    kv.set("view", v);
  };
  const swToggle = () => {
    if (swStart) {
      setSwBase(swElapsed);
      setSwStart(null);
    } else {
      setSwNow(Date.now());
      setSwStart(Date.now());
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };
  const swReset = () => {
    setSwStart(null);
    setSwBase(0);
  };
  const swSave = () => {
    const secs = swElapsed;
    if (secs < 1) return;
    const now = Date.now();
    const r = addRecord(getExtras().focusRecords, makeRecord("stopwatch", now, secs, taskTitle || L("Focus session", "جلسة تركيز")));
    if (r.added) patchExtras({ focusRecords: r.list, focusDailyLog: bumpDaily(getExtras().focusDailyLog, now, secs) });
    swReset();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  };
  const extras = useExtras();
  useEffect(() => {
    migrateLegacyPomodoro();
  }, []);
  const recs = useMemo(() => readableRecords(extras.focusRecords), [extras.focusRecords]);
  const [showStats, setShowStats] = useState(false);
  const [statsPeriod, setStatsPeriod] = useState<"day" | "week" | "month">("week");
  // Real-data statistics. Sources: focusRecords (sessions) and focusDailyLog (UTC-day -> seconds),
  // the same desktop-shaped extras the timer already writes and syncs. No invented metrics.
  const stats = useMemo(() => {
    const log: Record<string, unknown> = (extras.focusDailyLog && typeof extras.focusDailyLog === "object" && !Array.isArray(extras.focusDailyLog)) ? extras.focusDailyLog as Record<string, unknown> : {};
    const days = Object.keys(log).filter((k) => Number(log[k]) > 0).sort();
    const daySecs = (k: string) => { const v = Number(log[k]); return Number.isFinite(v) ? v : 0; };
    const nowMs = Date.now();
    const utcDayMs = 86400000;
    const todayUtc = utcDayKey(nowMs);
    // period window: day = today, week = last 7 UTC days incl today, month = last 30
    const span = statsPeriod === "day" ? 1 : statsPeriod === "week" ? 7 : 30;
    const windowKeys: string[] = [];
    for (let i = 0; i < span; i++) windowKeys.push(utcDayKey(nowMs - i * utcDayMs));
    const keySet = new Set(windowKeys);
    const workRecs = recs.filter((r) => r.mode === "work");
    const inWindow = (r: { startedAt: number; durationSec: number }) => keySet.has(utcDayKey(Number(r.startedAt) + Number(r.durationSec) * 1000));
    const periodFocusSecs = workRecs.filter(inWindow).reduce((a, r) => a + Number(r.durationSec), 0);
    const periodSessions = workRecs.filter(inWindow).length;
    const periodSwSecs = recs.filter((r) => r.mode === "stopwatch" && inWindow(r)).reduce((a, r) => a + Number(r.durationSec), 0);
    const totalFocusSecs = workRecs.reduce((a, r) => a + Number(r.durationSec), 0);
    const totalSwSecs = recs.filter((r) => r.mode === "stopwatch").reduce((a, r) => a + Number(r.durationSec), 0);
    // streak: consecutive UTC days with any focus seconds, ending today or yesterday
    let streak = 0;
    let cursor = daySecs(todayUtc) > 0 ? nowMs : nowMs - utcDayMs;
    while (daySecs(utcDayKey(cursor)) > 0) { streak++; cursor -= utcDayMs; }
    // last 7 days chart (always 7 bars, real minutes, zeros shown as flat)
    const week: { key: string; mins: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const k = utcDayKey(nowMs - i * utcDayMs);
      week.push({ key: k, mins: Math.round(daySecs(k) / 60) });
    }
    const recent = recs.slice(0, 10);
    return {
      days: days.length, streak, week,
      periodFocusSecs, periodSessions, periodSwSecs,
      totalFocusSecs, totalSwSecs,
      totalSessions: workRecs.length,
      recent,
      todaySecs: daySecs(todayUtc),
    };
  }, [extras.focusDailyLog, recs, statsPeriod]);
  const fmtDur = (secs: number) => {
    const v = Math.max(0, Math.floor(Number(secs) || 0));
    const h = Math.floor(v / 3600), mnt = Math.floor((v % 3600) / 60);
    if (h > 0) return L(`${h}h ${mnt}m`, `${h}س ${mnt}د`);
    if (mnt > 0) return L(`${mnt}m`, `${mnt}د`);
    return L(`${v}s`, `${v}ث`);
  };
  const running = endAt !== null;

  const total = dur[mode] * 60;
  const pct = Math.max(0, Math.min(100, Math.round(((total - left) / total) * 100)));

  const today = dayKey();
  const todayRecs = recs.filter((r) => r.mode === "work" && dayKey(new Date(Number(r.startedAt))) === today);
  const todayCount = todayRecs.length;
  const todaySecs = todayRecs.reduce((a, r) => a + Number(r.durationSec), 0);
  const totalCount = recs.filter((r) => r.mode === "work").length;
  const swSecsToday = recs.filter((r) => r.mode === "stopwatch" && dayKey(new Date(Number(r.startedAt))) === today).reduce((a, r) => a + Number(r.durationSec), 0);

  const finish = (m: ModeKey, endedAt: number) => {
    const late = Date.now() - endedAt > 3000;
    // Foreground finish: the in-app sound is the alert, so cancel the scheduled OS notification for this
    // end time immediately (the sync effect below would only do so after this render). Background finish:
    // do NOT cancel here - the scheduled OS notification is the intended background alert, JS may still be
    // briefly alive on Android, and canceling before delivery would leave the user with no alert at all.
    // If JS was suspended, the notification already fired and the resume-time finish runs with late=true.
    const foreground = AppState.currentState === "active";
    if (Platform.OS !== "web" && foreground) syncPomoNotification(null, null, { title: "", body: "" });
    if (!late) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      // In-app sound and the 10s repeat only in the foreground: expo-av can otherwise play while the
      // app is backgrounded, doubling or replacing the OS notification.
      if (soundOn && (foreground || Platform.OS === "web")) {
        void playAlertSound(soundIdRef.current, volumeRef.current);
        stopRepeat();
        if (repeatRef.current) {
          repeatTimer.current = setInterval(() => void playAlertSound(soundIdRef.current, volumeRef.current), 10000);
        }
        if (Platform.OS === "web") {
          webNotify(m === "focus" ? L("Focus done", "انتهى التركيز") : L("Break done", "انتهت الاستراحة"), L("Time for the next step.", "حان وقت الخطوة التالية."));
        }
      }
    }
    // Always read the current stored list so a remount or a double call can never add the same session twice.
    let nextRecs: unknown = getExtras().focusRecords;
    if (m === "focus") {
      const r = addRecord(nextRecs, makeRecord("work", endedAt, dur.focus * 60, taskTitle || L("Focus session", "جلسة تركيز")));
      if (r.added) {
        patchExtras({ focusRecords: r.list, focusDailyLog: bumpDaily(getExtras().focusDailyLog, endedAt, dur.focus * 60) });
        nextRecs = r.list;
      }
    }
    const doneToday = readableRecords(nextRecs).filter((r) => r.mode === "work" && dayKey(new Date(Number(r.startedAt))) === dayKey()).length;
    const next: ModeKey = m === "focus" ? (doneToday % 4 === 0 ? "long" : "short") : "focus";
    setMode(next);
    setLeft(dur[next] * 60);
    if (autoBreak && m === "focus" && !late) setEndAt(Date.now() + dur[next] * 60000);
    else setEndAt(null);
  };

  useEffect(() => {
    if (endAt === null) return;
    const update = () => {
      const rem = Math.ceil((endAt - Date.now()) / 1000);
      if (rem <= 0) finish(mode, endAt);
      else setLeft(rem);
    };
    update();
    const id = setInterval(update, 500);
    return () => clearInterval(id);
  }, [endAt, mode]);

  // Native: exactly one local notification belongs to the running timer. Its id and end time are stored, so a remount,
  // reload or navigation away keeps it (no cleanup on unmount). It is cancelled or replaced only when the timer state
  // changes: pause, reset, finish, mode change, or sound turned off.
  useEffect(() => {
    syncPomoNotification(endAt, soundOn ? mode : null, {
      title: mode === "focus" ? L("Focus done", "انتهى التركيز") : L("Break done", "انتهت الاستراحة"),
      body: L("Time for the next step.", "حان وقت الخطوة التالية."),
    });
  }, [endAt, mode, soundOn]);

  useEffect(() => {
    kv.set("timer", JSON.stringify({ mode, endAt, left: endAt === null ? left : dur[mode] * 60 }));
  }, [mode, endAt, endAt === null ? left : 0, dur]);

  const reset = (m: ModeKey) => {
    stopRepeat();
    setEndAt(null);
    setMode(m);
    setLeft(dur[m] * 60);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };

  const toggle = () => {
    stopRepeat();
    if (running) {
      setEndAt(null); // pause: `left` already holds the remaining seconds
    } else {
      setEndAt(Date.now() + left * 1000);
      try {
        const WN = Platform.OS === "web" ? (globalThis as any).Notification : null;
        if (WN && WN.permission === "default" && soundOn) void WN.requestPermission();
      } catch {}
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const step = (k: ModeKey, delta: number) => {
    const v = Math.max(1, Math.min(180, dur[k] + delta));
    const next = { ...dur, [k]: v };
    setDur(next);
    kv.set("dur", JSON.stringify(next));
    if (k === mode && !running) setLeft(v * 60);
  };

  const meta = MODE_META[mode];
  const orbit = Math.min(width * 0.62, 280);

  const activePomoSkin = POMO_SKINS.find((sk) => sk.id === pomoSkin) || POMO_SKINS[0];
  const activeSwSkin = SW_SKINS.find((sk) => sk.id === swSkin) || SW_SKINS[0];
  const skinMode: SkinMode = view === "stopwatch" ? activeSwSkin.mode : activePomoSkin.mode;
  const pomoWork = activePomoSkin.work || colors.primary;
  const validHex = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);
  const swC1 = validHex(swPrimary) ? swPrimary : activeSwSkin.primary;
  const swC2 = validHex(swSecondary) ? swSecondary : activeSwSkin.secondary;
  const skinRing = view === "stopwatch" ? swC1 : mode === "focus" ? pomoWork : activePomoSkin.brk;
  const skinC1 = view === "stopwatch" ? swC1 : pomoWork;
  const skinC2 = view === "stopwatch" ? swC2 : activePomoSkin.brk;
  const skinTrack = activePomoSkin.id === "midnight_ring" && view !== "stopwatch" ? undefined : hexA(skinRing, 0.16);

  const shellPulse = useRef(new Animated.Value(1)).current;
  const swRunning = view === "stopwatch" && !!swStart;
  useEffect(() => {
    if (!(swRunning && swAnimated)) { shellPulse.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shellPulse, { toValue: 0.72, duration: 1300, useNativeDriver: true }),
        Animated.timing(shellPulse, { toValue: 1, duration: 1300, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => { loop.stop(); shellPulse.setValue(1); };
  }, [swRunning, swAnimated]);
  return (
    <View style={styles.screen}>
      <LinearGradient colors={[colors.bg, colors.surface]} style={styles.bg} />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{mode === "focus" ? L("Focus Mode", "وضع التركيز") : mode === "short" ? L("Short Break", "استراحة قصيرة") : L("Long Break", "استراحة طويلة")}</Text>
          {taskTitle && (
            <View style={styles.taskBadge}>
              <LucideIcon name="target" size={12} color={colors.primary} />
              <Text style={styles.taskTitle} numberOfLines={1}>{taskTitle}</Text>
            </View>
          )}
          <Text style={styles.statsLine}>
            {L(`Today: ${todayCount} sessions, ${Math.round(todaySecs / 60)} min  |  Total: ${totalCount}`, `اليوم: ${todayCount} جلسات، ${Math.round(todaySecs / 60)} دقيقة  |  الإجمالي: ${totalCount}`)}
          </Text>
          {swSecsToday > 0 ? (
            <Text style={styles.statsLine}>{L(`Stopwatch today: ${Math.round(swSecsToday / 60)} min`, `ساعة الإيقاف اليوم: ${Math.round(swSecsToday / 60)} د`)}</Text>
          ) : null}
          <Text style={styles.localNote}>{L("History syncs with your account when signed in. Timer settings stay on this device.", "السجل يتزامن مع حسابك عند تسجيل الدخول. إعدادات المؤقت تبقى على هذا الجهاز.")}</Text>
        </View>

        <View style={[styles.orbitWrap, { height: orbit + 24 }]}>
          <View style={{ width: orbit + 24, height: orbit + 24, justifyContent: "center", alignItems: "center", shadowColor: skinRing, shadowOpacity: (view === "stopwatch" ? !!swStart : running) ? 0.55 : 0, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } }}>
            <Animated.View style={[StyleSheet.absoluteFill, { opacity: shellPulse }]}>
              <SkinShell size={orbit + 24} mode={skinMode} c1={skinC1} c2={skinC2} />
            </Animated.View>
            <ProgressOrbit
              size={orbit}
              primaryPct={view === "stopwatch" ? Math.round(((swElapsed % 3600) / 3600) * 100) : pct}
              secondaryPct={view === "stopwatch" ? (swElapsed > 0 ? 100 : 0) : pct > 0 ? 100 : 0}
              accentColor={skinRing}
              trackColor={skinTrack}
              secondaryColor={view === "stopwatch" ? swC2 : undefined}
              label={view === "stopwatch" ? fmt(swElapsed) : fmt(left)}
              subLabel={view === "stopwatch" ? L("Stopwatch", "ساعة إيقاف") : ar ? meta.ar : meta.en}
            />
          </View>
        </View>

        <View style={styles.controls}>
          <View style={[styles.modeTabs, { marginBottom: 16 }]}>
            {(["timer", "stopwatch"] as const).map((v) => (
              <Pressable
                key={v}
                accessibilityLabel={v === "timer" ? L("Timer", "مؤقت") : L("Stopwatch", "ساعة إيقاف")}
                onPress={() => switchView(v)}
                style={[styles.modeTab, view === v && { backgroundColor: colors.primary + "22", borderColor: colors.primary }]}
              >
                <Text style={[styles.modeTabTxt, view === v && { color: colors.text, fontFamily: fontFamily.bold }]}>{v === "timer" ? L("Timer", "مؤقت") : L("Stopwatch", "ساعة إيقاف")}</Text>
              </Pressable>
            ))}
          </View>
          {view === "stopwatch" ? (
            <View style={styles.mainActions}>
              <Pressable onPress={swReset} style={styles.iconAction} accessibilityLabel={L("Reset stopwatch", "إعادة ضبط ساعة الإيقاف")}>
                <LucideIcon name="rotate-ccw" size={24} color={colors.muted} />
              </Pressable>
              <Pressable onPress={swToggle} style={[styles.playBtn, { backgroundColor: colors.primary }]} accessibilityLabel={swStart ? L("Pause stopwatch", "إيقاف مؤقت") : L("Start stopwatch", "ابدأ ساعة الإيقاف")}>
                <LucideIcon name={swStart ? "pause" : "play"} size={32} color="#fff" />
              </Pressable>
              <Pressable onPress={swSave} style={styles.iconAction} accessibilityLabel={L("Save stopwatch session", "حفظ الجلسة")}>
                <LucideIcon name="check" size={24} color={swElapsed > 0 ? colors.accent : colors.muted} />
              </Pressable>
              <Pressable onPress={() => setShowStats(true)} style={styles.iconAction} accessibilityLabel={L("Statistics", "الإحصائيات")}>
                <LucideIcon name="bar-chart-2" size={24} color={colors.muted} />
              </Pressable>
              <Pressable onPress={() => setShowSettings((v) => !v)} style={[styles.iconAction, showSettings && { borderColor: colors.primary }]} accessibilityLabel={L("Stopwatch settings", "إعدادات ساعة الإيقاف")}>
                <LucideIcon name="settings" size={24} color={showSettings ? colors.primary : colors.muted} />
              </Pressable>
            </View>
          ) : (
          <>
          <View style={styles.modeTabs}>
            {(Object.keys(MODE_META) as ModeKey[]).map((mk) => (
              <Pressable
                key={mk}
                onPress={() => reset(mk)}
                style={[styles.modeTab, mode === mk && { backgroundColor: MODE_META[mk].color + "22", borderColor: MODE_META[mk].color }]}
              >
                <LucideIcon name={MODE_META[mk].icon as any} size={18} color={mode === mk ? MODE_META[mk].color : colors.muted} />
                <Text style={[styles.modeTabTxt, mode === mk && { color: colors.text, fontFamily: fontFamily.bold }]}>
                  {ar ? TAB_LABEL[mk].ar : TAB_LABEL[mk].en}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.mainActions}>
            <Pressable onPress={() => reset(mode)} style={styles.iconAction} accessibilityLabel={L("Reset", "إعادة")}>
              <LucideIcon name="rotate-ccw" size={24} color={colors.muted} />
            </Pressable>
            <Pressable onPress={toggle} style={[styles.playBtn, { backgroundColor: meta.color }]} accessibilityLabel={running ? L("Pause", "إيقاف مؤقت") : L("Start", "ابدأ")}>
              <LucideIcon name={running ? "pause" : "play"} size={32} color="#fff" />
            </Pressable>
            <Pressable onPress={() => setShowStats(true)} style={styles.iconAction} accessibilityLabel={L("Statistics", "الإحصائيات")}>
              <LucideIcon name="bar-chart-2" size={24} color={colors.muted} />
            </Pressable>
            <Pressable onPress={() => setShowSettings((v) => !v)} style={[styles.iconAction, showSettings && { borderColor: colors.primary }]} accessibilityLabel={L("Timer settings", "إعدادات المؤقت")}>
              <LucideIcon name="settings" size={24} color={showSettings ? colors.primary : colors.muted} />
            </Pressable>
          </View>


          </>
          )}

          {showSettings && (
            <GlassCard elevated style={styles.settingsCard}>
              {view === "timer" && (
              <>
              {(["focus", "short", "long"] as ModeKey[]).map((k) => (
                <View key={k} style={styles.setRow}>
                  <Text style={styles.setLbl}>{ar ? MODE_META[k].ar : MODE_META[k].en}</Text>
                  <View style={styles.stepper}>
                    <Pressable onPress={() => step(k, -1)} style={styles.stepBtn} accessibilityLabel={L("Decrease", "إنقاص")}><Text style={styles.stepTxt}>-</Text></Pressable>
                    <Text style={styles.stepVal}>{dur[k]} {L("min", "د")}</Text>
                    <Pressable onPress={() => step(k, 1)} style={styles.stepBtn} accessibilityLabel={L("Increase", "زيادة")}><Text style={styles.stepTxt}>+</Text></Pressable>
                  </View>
                </View>
              ))}
              <View style={styles.setRow}>
                <Text style={styles.setLbl}>{L("Auto-start break", "بدء الاستراحة تلقائيا")}</Text>
                <Switch value={autoBreak} onValueChange={(v) => { setAutoBreak(v); kv.set("autoBreak", v); }} />
              </View>
              <View style={styles.setRow}>
                <Text style={styles.setLbl}>{L("Sound & notification", "الصوت والإشعار")}</Text>
                <Switch value={soundOn} onValueChange={(v) => { setSoundOn(v); kv.set("sound", v); if (!v) stopRepeat(); }} />
              </View>
              {soundOn && (
                <>
                  <View style={styles.sndGrid}>
                    {SOUND_OPTIONS.map((opt) => {
                      const active = soundId === opt.id;
                      return (
                        <Pressable
                          key={opt.id}
                          accessibilityLabel={(ar ? opt.ar : opt.en) + (active ? L(" (selected)", " (محدد)") : "")}
                          onPress={() => {
                            setSoundId(opt.id);
                            kv.set("soundId", opt.id);
                            stopRepeat();
                            void playAlertSound(opt.id, volumeRef.current);
                          }}
                          style={[styles.sndCell, active && { borderColor: colors.primary, backgroundColor: colors.primary + "15" }]}
                        >
                          <Text style={styles.sndTag}>{L("SOUND", "صوت")}</Text>
                          <Text style={[styles.sndName, active && { color: colors.primary }]}>{ar ? opt.ar : opt.en}</Text>
                          <View style={styles.sndIcon}>
                            <LucideIcon name={active ? "check-circle-2" : "play"} size={14} color={active ? colors.primary : colors.muted} />
                          </View>
                        </Pressable>
                      );
                    })}
                  </View>
                  {/* Volume applies to the in-app alert only; the OS notification uses the system volume. */}
                  <View style={styles.setRow}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <LucideIcon name={volume === 0 ? "volume-x" : volume < 0.5 ? "volume-1" : "volume-2"} size={16} color={colors.muted} />
                      <Text style={styles.setLbl}>{L("Volume", "مستوى الصوت")}</Text>
                    </View>
                    <VolumeSlider value={volume} onChange={(v) => { setVolume(v); kv.set("volume", v); }} />
                  </View>
                  <View style={styles.setRow}>
                    <Text style={styles.setLbl}>{L("Repeat alert every 10s", "تنبيه متكرر كل 10 ثوان")}</Text>
                    <Switch value={repeatAlert} onValueChange={(v) => { setRepeatAlert(v); kv.set("repeatAlert", v); if (!v) stopRepeat(); }} />
                  </View>
                </>
              )}
              </>
              )}
              <Text style={styles.skinSection}>{L("Timer skin", "مظهر المؤقت")}</Text>
              <View style={styles.sndGrid}>
                {POMO_SKINS.map((sk) => {
                  const active = pomoSkin === sk.id;
                  const dot = sk.work || colors.primary;
                  return (
                    <Pressable
                      key={sk.id}
                      accessibilityLabel={(ar ? sk.ar : sk.en) + (active ? L(" (selected)", " (محدد)") : "")}
                      onPress={() => { setPomoSkin(sk.id); kv.set("pomoSkin", sk.id); }}
                      style={[styles.sndCell, active && { borderColor: dot, backgroundColor: dot + "15" }]}
                    >
                      <View style={[styles.skinDot, { backgroundColor: dot }]} />
                      <Text style={[styles.sndName, active && { color: dot }]}>{ar ? sk.ar : sk.en}</Text>
                      <View style={styles.sndIcon}>
                        <LucideIcon name={active ? "check-circle-2" : "circle"} size={14} color={active ? dot : colors.muted} />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.skinSection}>{L("Stopwatch skin", "مظهر ساعة الإيقاف")}</Text>
              <View style={styles.sndGrid}>
                {SW_SKINS.map((sk) => {
                  const active = swSkin === sk.id;
                  return (
                    <Pressable
                      key={sk.id}
                      accessibilityLabel={(ar ? sk.ar : sk.en) + (active ? L(" (selected)", " (محدد)") : "")}
                      onPress={() => {
                        setSwSkin(sk.id); kv.set("swSkin", sk.id);
                        setSwPrimaryOvr(""); kv.set("swPrimary", "");
                        setSwSecondaryOvr(""); kv.set("swSecondary", "");
                      }}
                      style={[styles.sndCell, active && { borderColor: sk.primary, backgroundColor: sk.primary + "15" }]}
                    >
                      <View style={[styles.skinDot, { backgroundColor: sk.primary, borderColor: sk.secondary, borderWidth: 2 }]} />
                      <Text style={[styles.sndName, active && { color: sk.primary }]}>{ar ? sk.ar : sk.en}</Text>
                      <View style={styles.sndIcon}>
                        <LucideIcon name={active ? "check-circle-2" : "circle"} size={14} color={active ? sk.primary : colors.muted} />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.setRow}>
                <Text style={styles.setLbl}>{L("Random skin", "مظهر عشوائي")}</Text>
                <Pressable
                  accessibilityLabel={L("Random skin", "مظهر عشوائي")}
                  onPress={() => {
                    const rnd = SW_SKINS[Math.floor(Math.random() * SW_SKINS.length)];
                    if (!rnd) return;
                    setSwSkin(rnd.id); kv.set("swSkin", rnd.id);
                    setSwPrimaryOvr(""); kv.set("swPrimary", "");
                    setSwSecondaryOvr(""); kv.set("swSecondary", "");
                  }}
                  style={[styles.randBtn, { borderColor: colors.primary + "88", backgroundColor: colors.primary + "22" }]}
                >
                  <Text style={[styles.randBtnTxt, { color: colors.primary }]}>{L("Random", "عشوائي")}</Text>
                </Pressable>
              </View>
              <View style={styles.setRow}>
                <Text style={styles.setLbl}>{L("Animated while running", "الحركة أثناء التشغيل")}</Text>
                <Switch value={swAnimated} onValueChange={(v) => { setSwAnimated(v); kv.set("swAnimated", v); }} />
              </View>
              {([["Primary color", "اللون الأساسي", swPrimary, swC1, setSwPrimaryOvr, "swPrimary"], ["Secondary color", "اللون الثانوي", swSecondary, swC2, setSwSecondaryOvr, "swSecondary"]] as const).map(([en, arLbl, ovr, effective, setter, key]) => (
                <View key={key} style={styles.setRow}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <View style={[styles.skinDot, { backgroundColor: effective, marginBottom: 0 }]} />
                    <Text style={styles.setLbl}>{L(en as string, arLbl as string)}</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <TextInput
                      value={ovr as string}
                      placeholder={effective}
                      placeholderTextColor={colors.muted}
                      autoCapitalize="none"
                      autoCorrect={false}
                      accessibilityLabel={L((en as string) + " hex", "قيمة اللون الست عشرية")}
                      onChangeText={(t) => {
                        const v = t.trim();
                        if (v === "" || /^#[0-9a-fA-F]{6}$/.test(v)) { (setter as (x: string) => void)(v); kv.set(key as string, v); }
                        else (setter as (x: string) => void)(v); // keep typing; only valid/empty persists
                      }}
                      style={[styles.hexInput, { color: colors.text, borderColor: colors.muted + "55" }]}
                    />
                    <Pressable accessibilityLabel={L("Reset to skin default", "الافتراضي")} onPress={() => { (setter as (x: string) => void)(""); kv.set(key as string, ""); }} style={styles.defaultBtn}>
                      <Text style={styles.defaultBtnTxt}>{L("Default", "افتراضي")}</Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </GlassCard>
          )}
        </View>

        <GlassCard elevated style={styles.tipCard}>
          <LucideIcon name="zap" size={20} color={colors.warning} />
          <View style={{ flex: 1 }}>
            <Text style={styles.tipTitle}>{L("Deep Work Tip", "نصيحة للتركيز")}</Text>
            <Text style={styles.tipDesc}>{L("Put your phone face down and focus on a single task for maximum efficiency.", "ضع هاتفك مقلوبا وركز على مهمة واحدة لأفضل كفاءة.")}</Text>
          </View>
        </GlassCard>
      </ScrollView>

      {showStats && (
        <View style={styles.statsOverlay}>
          <View style={styles.statsHeader}>
            <Text style={styles.statsTitle}>{L("Statistics", "الإحصائيات")}</Text>
            <Pressable onPress={() => setShowStats(false)} style={styles.iconAction} accessibilityLabel={L("Close statistics", "إغلاق الإحصائيات")}>
              <LucideIcon name="x" size={22} color={colors.muted} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: 60 }}>
            <View style={[styles.modeTabs, { alignSelf: "center" }]}>
              {(["day", "week", "month"] as const).map((per) => (
                <Pressable key={per} onPress={() => setStatsPeriod(per)} style={[styles.modeTab, statsPeriod === per && { backgroundColor: colors.primary + "22", borderColor: colors.primary }]} accessibilityLabel={per === "day" ? L("Today", "اليوم") : per === "week" ? L("Last 7 days", "آخر 7 أيام") : L("Last 30 days", "آخر 30 يوم")}>
                  <Text style={[styles.modeTabTxt, statsPeriod === per && { color: colors.text, fontFamily: fontFamily.bold }]}>{per === "day" ? L("Today", "اليوم") : per === "week" ? L("7 days", "7 أيام") : L("30 days", "30 يوم")}</Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{stats.periodSessions}</Text>
                <Text style={styles.statLbl}>{L("Focus sessions", "جلسات التركيز")}</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{fmtDur(stats.periodFocusSecs)}</Text>
                <Text style={styles.statLbl}>{L("Focus time", "وقت التركيز")}</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{fmtDur(stats.periodSwSecs)}</Text>
                <Text style={styles.statLbl}>{L("Stopwatch", "ساعة الإيقاف")}</Text>
              </View>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{stats.totalSessions}</Text>
                <Text style={styles.statLbl}>{L("Total sessions", "إجمالي الجلسات")}</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{stats.days}</Text>
                <Text style={styles.statLbl}>{L("Active days", "أيام النشاط")}</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statVal}>{stats.streak}</Text>
                <Text style={styles.statLbl}>{L("Day streak", "أيام متتالية")}</Text>
              </View>
            </View>

            <Text style={styles.skinSection}>{L("Last 7 days (minutes)", "آخر 7 أيام (دقائق)")}</Text>
            <View style={styles.chartCard}>
              {stats.week.every((d) => d.mins === 0) ? (
                <Text style={styles.emptyTxt}>{L("Nothing recorded yet this week.", "لا يوجد نشاط مسجل هذا الأسبوع بعد.")}</Text>
              ) : (
                <Svg width={chartW} height={140}>
                  {stats.week.map((d, i) => {
                    const max = Math.max(...stats.week.map((x) => x.mins), 1);
                    const h = Math.max(2, (d.mins / max) * 110);
                    const bw = (chartW - 6 * 10) / 7;
                    return <Rect key={d.key} x={i * (bw + 10)} y={120 - h} width={bw} height={h} rx={4} fill={d.mins > 0 ? colors.primary : colors.white10} />;
                  })}
                </Svg>
              )}
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 6 }}>
                {stats.week.map((d) => (
                  <Text key={d.key} style={styles.chartDay}>{new Date(d.key + "T00:00:00Z").getUTCDate()}</Text>
                ))}
              </View>
            </View>

            <Text style={styles.skinSection}>{L("Recent sessions", "الجلسات الأخيرة")}</Text>
            {stats.recent.length === 0 ? (
              <Text style={styles.emptyTxt}>{L("No sessions yet. Finish a focus session or save a stopwatch run and it shows here.", "لا توجد جلسات بعد. أنهِ جلسة تركيز أو احفظ جلسة ساعة إيقاف وستظهر هنا.")}</Text>
            ) : (
              stats.recent.map((r) => (
                <View key={String(r.id)} style={styles.recRow}>
                  <View style={[styles.recIcon, { backgroundColor: (r.mode === "work" ? colors.primary : colors.accent) + "15", borderColor: (r.mode === "work" ? colors.primary : colors.accent) + "22" }]}>
                    <LucideIcon name={r.mode === "work" ? "book-open" : "check-circle"} size={18} color={r.mode === "work" ? colors.primary : colors.accent} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text numberOfLines={1} style={styles.recTitle}>{String(r.label || L("Focus session", "جلسة تركيز"))}</Text>
                    <Text style={styles.recSub}>{utcDayKey(Number(r.startedAt))} · {new Date(Number(r.startedAt)).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</Text>
                  </View>
                  <Text style={styles.recDur}>{fmtDur(Number(r.durationSec))}</Text>
                </View>
              ))
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: screenBg() },
  bg: { ...StyleSheet.absoluteFillObject },
  header: { paddingTop: 60, paddingHorizontal: 24, alignItems: "center" },
  headerTitle: { fontFamily: fontFamily.extrabold, fontSize: 24, color: colors.text, letterSpacing: -0.5 },
  taskBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.white05, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, marginTop: 12, maxWidth: "80%" },
  taskTitle: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.muted },
  orbitWrap: { justifyContent: "center", alignItems: "center", marginVertical: 12 },
  skinSection: { fontFamily: fontFamily.bold, fontSize: 13, color: colors.text, marginTop: 14, marginBottom: 8 },
  skinDot: { width: 18, height: 18, borderRadius: 9, alignSelf: "center", marginBottom: 6 },
  randBtn: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 7 },
  randBtnTxt: { fontFamily: fontFamily.extrabold, fontSize: 11 },
  hexInput: { width: 92, borderWidth: 1, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5, fontFamily: fontFamily.medium, fontSize: 12 },
  defaultBtn: { borderWidth: 1, borderColor: "#ffffff22", borderRadius: 8, paddingHorizontal: 9, paddingVertical: 5 },
  defaultBtnTxt: { fontFamily: fontFamily.bold, fontSize: 10, color: colors.muted },
  statsLine: { fontFamily: fontFamily.semibold, fontSize: 12, color: colors.text, marginTop: 10 },
  localNote: { fontFamily: fontFamily.medium, fontSize: 11, color: colors.muted, marginTop: 2 },
  settingsCard: { marginTop: 20, padding: 14, gap: 10 },
  setRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  setLbl: { fontFamily: fontFamily.semibold, fontSize: 13, color: colors.text },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.white05, borderWidth: 1, borderColor: colors.white10, alignItems: "center", justifyContent: "center" },
  stepTxt: { color: colors.text, fontSize: 18, fontFamily: fontFamily.bold },
  stepVal: { minWidth: 56, textAlign: "center", color: colors.text, fontFamily: fontFamily.semibold, fontSize: 13 },
  controls: { paddingHorizontal: 24, paddingBottom: 24 },
  modeTabs: { flexDirection: "row", gap: 10, marginBottom: 32 },
  modeTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 12, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.white10, backgroundColor: colors.white05 },
  modeTabTxt: { fontFamily: fontFamily.semibold, fontSize: 13, color: colors.muted },
  mainActions: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20 },
  playBtn: { 
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    alignItems: "center", 
    justifyContent: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  iconAction: { width: 50, height: 50, borderRadius: 25, backgroundColor: colors.white05, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.white10 },
  sndGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sndCell: { width: "48%", padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.white10, backgroundColor: colors.white05, minHeight: 62 },
  sndTag: { fontFamily: fontFamily.bold, fontSize: 9, color: colors.muted, letterSpacing: 1.2, marginBottom: 4 },
  sndName: { fontFamily: fontFamily.bold, fontSize: 12, color: colors.text },
  sndIcon: { position: "absolute", right: 10, bottom: 10 },
  tipCard: { marginHorizontal: 24, marginBottom: 16, flexDirection: "row", gap: 16, padding: 16, alignItems: "center" },
  tipTitle: { fontFamily: fontFamily.bold, color: colors.text, fontSize: 15 },
  tipDesc: { fontFamily: fontFamily.medium, color: colors.muted, fontSize: 12, marginTop: 2, lineHeight: 18 },
  statsOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.bg, zIndex: 40 },
  statsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 60, paddingHorizontal: 24, paddingBottom: 12 },
  statsTitle: { fontFamily: fontFamily.extrabold, fontSize: 24, color: colors.text, letterSpacing: -0.5 },
  statsRow: { flexDirection: "row", gap: 10, paddingHorizontal: 20, marginTop: 12 },
  statCard: { flex: 1, backgroundColor: colors.white05, borderRadius: 16, paddingVertical: 16, alignItems: "center", borderWidth: 1, borderColor: colors.white10 },
  statVal: { fontFamily: fontFamily.extrabold, fontSize: 22, color: colors.text },
  statLbl: { fontFamily: fontFamily.semibold, fontSize: 10, color: colors.muted, marginTop: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  chartCard: { marginHorizontal: 20, backgroundColor: colors.white05, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: colors.white10 },
  chartDay: { flex: 1, textAlign: "center", fontFamily: fontFamily.medium, fontSize: 10, color: colors.muted },
  emptyTxt: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.muted, textAlign: "center", paddingVertical: 24, paddingHorizontal: 24 },
  recRow: { flexDirection: "row", alignItems: "center", gap: 12, marginHorizontal: 20, backgroundColor: colors.white05, borderRadius: 14, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: colors.white10 },
  recIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  recTitle: { fontFamily: fontFamily.bold, fontSize: 14, color: colors.text },
  recSub: { fontFamily: fontFamily.medium, fontSize: 11, color: colors.muted, marginTop: 2 },
  recDur: { fontFamily: fontFamily.extrabold, fontSize: 13, color: colors.primary },
}));

