import React, { useEffect, useRef, useState, useMemo } from "react";
import { View, Text, StyleSheet, Pressable, Dimensions, ScrollView, Switch, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams } from "expo-router";
import { colors, fontFamily, radius, space, lazySheet, useTheme } from "@/constants/theme";
import LucideIcon from "@/components/common/LucideIcon";
import { ProgressOrbit } from "@/components/common/ProgressOrbit";
import { GlassCard } from "@/components/ui/GlassCard";
import { MMKV } from "react-native-mmkv";
import { useLang } from "@/lib/prefs";
import { useExtras, getExtras, patchExtras, migrateLegacyPomodoro } from "@/lib/extrasMirror";
import { readableRecords, makeRecord, addRecord, bumpDaily } from "@/lib/pomoRecords";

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

function webChime() {
  try {
    const AC = (globalThis as any).AudioContext || (globalThis as any).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.25);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.25 + 0.02);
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
      const want = endAt !== null && mode !== null && endAt - Date.now() > 2000;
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

function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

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
    if (!late) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      if (Platform.OS === "web" && soundOn) {
        webChime();
        webNotify(m === "focus" ? L("Focus done", "انتهى التركيز") : L("Break done", "انتهت الاستراحة"), L("Time for the next step.", "حان وقت الخطوة التالية."));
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
    setEndAt(null);
    setMode(m);
    setLeft(dur[m] * 60);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };

  const toggle = () => {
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
          <ProgressOrbit
            size={orbit}
            primaryPct={view === "stopwatch" ? Math.round(((swElapsed % 3600) / 3600) * 100) : pct}
            secondaryPct={view === "stopwatch" ? (swElapsed > 0 ? 100 : 0) : pct > 0 ? 100 : 0}
            accentColor={meta.color}
            label={view === "stopwatch" ? fmt(swElapsed) : fmt(left)}
            subLabel={view === "stopwatch" ? L("Stopwatch", "ساعة إيقاف") : ar ? meta.ar : meta.en}
          />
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
            <Pressable onPress={() => setShowSettings((v) => !v)} style={[styles.iconAction, showSettings && { borderColor: colors.primary }]} accessibilityLabel={L("Timer settings", "إعدادات المؤقت")}>
              <LucideIcon name="settings" size={24} color={showSettings ? colors.primary : colors.muted} />
            </Pressable>
          </View>

          {showSettings && (
            <GlassCard elevated style={styles.settingsCard}>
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
                <Switch value={soundOn} onValueChange={(v) => { setSoundOn(v); kv.set("sound", v); }} />
              </View>
            </GlassCard>
          )}
          </>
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
    </View>
  );
}

const styles = lazySheet(() => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  bg: { ...StyleSheet.absoluteFillObject },
  header: { paddingTop: 60, paddingHorizontal: 24, alignItems: "center" },
  headerTitle: { fontFamily: fontFamily.extrabold, fontSize: 24, color: colors.text, letterSpacing: -0.5 },
  taskBadge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.white05, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, marginTop: 12, maxWidth: "80%" },
  taskTitle: { fontFamily: fontFamily.medium, fontSize: 13, color: colors.muted },
  orbitWrap: { justifyContent: "center", alignItems: "center", marginVertical: 12 },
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
  tipCard: { marginHorizontal: 24, marginBottom: 16, flexDirection: "row", gap: 16, padding: 16, alignItems: "center" },
  tipTitle: { fontFamily: fontFamily.bold, color: colors.text, fontSize: 15 },
  tipDesc: { fontFamily: fontFamily.medium, color: colors.muted, fontSize: 12, marginTop: 2, lineHeight: 18 },
}));

