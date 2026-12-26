import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { countSubDeep, findNextUndoneDeep, flatSubsDeep, patchSubDeep } from "../utils/subtasks";
import { MoreIcon, LucideIcon } from "../components/icons/Icons";
import { TODAY } from "../config/appData";
import { DailyFocusOrbit } from "../components/DailyFocusOrbit";
import { useStorage } from "../hooks/useStorage";
import { DEFAULT_QUOTES_LIBRARY } from "../config/quotesLibrary";
import { useQuotePrefs } from "../utils/stores/quotesPrefsStore";
import { themeById, backgroundById, clampWidgetHeight, matchQuoteSource, quoteAttribution } from "../utils/stores/quotesWidgetModel";
import { hijriDate, hijriNote, holidaysOn } from "@stride/shared";
import { useHijriSettings } from "../hooks/hijriSettings";
import { weekDays, addDaysIso, parseIso } from "../utils/premiumTabs";
import { progressQuote, autoQuoteFontSize, toggleSavedQuote } from "../utils/motivationalQuote";

const LazyQuoteSettingsPanel = lazy(() =>
  import("../components/common/QuoteSettingsPanel").then((module) => ({ default: module.QuoteSettingsPanel }))
);

export function TodayView({
  gentleTaskNotice, setGentleTaskNotice,
  cs, isMobile, accent, settings, t, isRTL,
  visibleTodayHabits, focusDayHabits, todayH,
  todayPendingTasks, todayCompletedTasks,
  tasks, setTasks, folders, collectFolderScopeIds,
  todayOpen, setTodayOpen, selectedFolder,
  focusMonthLabel, todayFocusDate, setTodayFocusDate, todayDateKey,
  dayCenterTick, setDayCenterTick, dayStripRef,
  onDayStripMouseDown, onDayStripMouseMove, onDayStripMouseUp,
  onDayStripTouchStart, onDayStripTouchMove, onDayStripTouchEnd,
  dayDragRef, suppressDayClickRef, dayStrip,
  setSidebarSelection, dragTodayTaskId, setDragTodayTaskId,
  startTodayTaskPress, endTodayTaskPress, reorderTodayTasks,
  toggleTaskDone, expandedTodayTaskId, setExpandedTodayTaskId,
  openTaskCtxMenu, icons, habDone, toggleHab, getHabitIcon,
  todaySubtaskTasks, completeNextSubtaskForTask,
  visibleCoursesForFolder, allCourses, renderCourseCard,
  appIconBtnBase, toggleSubtask, addSubtaskToTask,
  openSubtaskId, setOpenSubtaskId,
  activeFolderId,
  progress, subProg,
  subtaskCtxMenu, setSubtaskCtxMenu,
  dragSubTaskKey, setDragSubTaskKey,
  reorderSubtasksInTask
}) {
  const updateTask = (id, patch) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, ...patch } : x));
  const patchSubtaskInTask = (taskId, subId, patch) => {
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      return { ...task, subtasks: patchSubDeep(task.subtasks || [], subId, patch) };
    }));
  };
  const isAr = settings.lang === "ar";
  const hijri = useHijriSettings();

  const [quotesLibrary, setQuotesLibrary] = useStorage("mlpv4_quotes_library", DEFAULT_QUOTES_LIBRARY);
  const [quotePrefs, setQuotePrefs] = useQuotePrefs();
  const [quoteState, setQuoteState] = useStorage("mlpv4_quotes_state", {
    todayKey: "",
    currentId: "",
    blockedIds: [],
    showCounts: {},
    lastShownAt: {},
    lastFetchAt: "",
  });
  const [quotePanelOpen, setQuotePanelOpen] = useState(false);
  const [quoteMenuOpen, setQuoteMenuOpen] = useState(false);
  const [statsSheetOpen, setStatsSheetOpen] = useState(false);

  useEffect(() => {
    if (!statsSheetOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setStatsSheetOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [statsSheetOpen]);
  const [pendingLimit, setPendingLimit] = useState(60);
  const [completedLimit, setCompletedLimit] = useState(40);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [manualQuoteDraft, setManualQuoteDraft] = useState({
    text: "",
    author: "",
    lang: isAr ? "ar" : "en",
    category: "motivational",
  });

  const quoteMap = useMemo(() => {
    const map = new Map();
    (Array.isArray(quotesLibrary) ? quotesLibrary : []).forEach((q) => {
      if (q?.id) map.set(q.id, q);
    });
    return map;
  }, [quotesLibrary]);

  const safeQuotesLibrary = useMemo(() => {
    const local = Array.isArray(quotesLibrary) ? quotesLibrary : [];
    const missingDefaults = DEFAULT_QUOTES_LIBRARY.filter((q) => !local.some((x) => x.id === q.id));
    return [...local, ...missingDefaults];
  }, [quotesLibrary]);

  useEffect(() => {
    if (!Array.isArray(quotesLibrary)) {
      setQuotesLibrary(DEFAULT_QUOTES_LIBRARY);
      return;
    }
    if (safeQuotesLibrary.length !== quotesLibrary.length) {
      setQuotesLibrary(safeQuotesLibrary);
    }
  }, [quotesLibrary, safeQuotesLibrary, setQuotesLibrary]);

  const daysDiff = (fromKey, toKey) => {
    if (!fromKey || !toKey) return 999;
    const a = new Date(`${fromKey}T00:00:00`);
    const b = new Date(`${toKey}T00:00:00`);
    const diff = Math.floor((b.getTime() - a.getTime()) / 86400000);
    return Number.isFinite(diff) ? diff : 999;
  };

  const matchQuoteMode = (q) => {
    if (!q) return false;
    if (!matchQuoteSource(q, quotePrefs?.source || "mixed")) return false;
    if (!quotePrefs?.categories?.[q.category]) return false;
    const mode = quotePrefs?.mode || "mixed";
    if (mode === "mixed") return true;
    if (mode === "en") return q.lang === "en" && q.category === "motivational";
    if (mode === "ar") return q.lang === "ar" && q.category === "motivational";
    if (mode === "islamic") return q.category === "islamic";
    if (mode === "quran") return q.category === "quran";
    return true;
  };

  const getEligibleQuotes = (state, force = false) => {
    const blocked = new Set((state?.blockedIds || []).map(String));
    const maxShows = Math.max(1, Number(quotePrefs?.maxShowsPerQuote) || 5);
    const cooldown = Math.max(0, Number(quotePrefs?.cooldownDays) || 0);

    const pool = safeQuotesLibrary.filter((q) => matchQuoteMode(q) && !blocked.has(String(q.id)));
    const relaxed = pool.filter((q) => (state?.showCounts?.[q.id] || 0) < maxShows);
    const strict = relaxed.filter((q) => force || daysDiff(state?.lastShownAt?.[q.id], todayFocusDate) >= cooldown);

    if (strict.length) return strict;
    if (relaxed.length) return relaxed;
    if (pool.length) return pool;
    return safeQuotesLibrary.filter((q) => matchQuoteMode(q));
  };

  const pickDailyQuote = (force = false) => {
    if (!quotePrefs?.enabled) return;
    setQuoteState((prev) => {
      const state = prev || {};
      const current = quoteMap.get(state.currentId) || safeQuotesLibrary.find((q) => String(q.id) === String(state.currentId));
      const currentBlocked = new Set((state?.blockedIds || []).map(String)).has(String(state.currentId || ""));
      const currentValid = !!current && matchQuoteMode(current) && !currentBlocked;
      if (!force && state.todayKey === todayFocusDate && currentValid) return state;

      const candidates = getEligibleQuotes(state, force);
      if (!candidates.length) return state;

      const currentId = String(state.currentId || "");
      const finalCandidates = candidates.length > 1
        ? candidates.filter((q) => String(q.id) !== currentId)
        : candidates;
      const chosen = finalCandidates[Math.floor(Math.random() * finalCandidates.length)] || finalCandidates[0];
      if (!chosen?.id) return state;

      const nextShowCounts = { ...(state.showCounts || {}) };
      const nextLastShown = { ...(state.lastShownAt || {}) };
      nextShowCounts[chosen.id] = (nextShowCounts[chosen.id] || 0) + 1;
      nextLastShown[chosen.id] = todayFocusDate;

      return {
        ...state,
        todayKey: todayFocusDate,
        currentId: chosen.id,
        showCounts: nextShowCounts,
        lastShownAt: nextLastShown,
      };
    });
  };

  useEffect(() => {
    pickDailyQuote(false);
  }, [todayFocusDate, quotePrefs?.enabled, quotePrefs?.mode, quotePrefs?.source, quotePrefs?.categories?.motivational, quotePrefs?.categories?.islamic, quotePrefs?.categories?.quran, quotePrefs?.maxShowsPerQuote, quotePrefs?.cooldownDays, safeQuotesLibrary.length]);

  useEffect(() => {
    if (!quotePrefs?.enabled) return;
    const minutes = Math.max(1, Number(quotePrefs?.rotateEveryMinutes) || 0);
    if (!minutes) return;
    const timer = setInterval(() => {
      pickDailyQuote(true);
    }, minutes * 60 * 1000);
    return () => clearInterval(timer);
  }, [quotePrefs?.enabled, quotePrefs?.rotateEveryMinutes, quotePrefs?.mode, quotePrefs?.source, quotePrefs?.categories?.motivational, quotePrefs?.categories?.islamic, quotePrefs?.categories?.quran, quotePrefs?.maxShowsPerQuote, quotePrefs?.cooldownDays, safeQuotesLibrary.length]);

  const mergeQuotes = (incoming) => {
    if (!Array.isArray(incoming) || !incoming.length) return 0;
    const normalize = (x) => String(x || "").trim().replace(/\s+/g, " ").toLowerCase();
    setQuotesLibrary((prev) => {
      const base = Array.isArray(prev) ? [...prev] : [...DEFAULT_QUOTES_LIBRARY];
      const known = new Set(base.map((q) => normalize(q.text)));
      let added = 0;
      incoming.forEach((q, idx) => {
        const text = String(q?.text || "").trim();
        if (!text) return;
        const key = normalize(text);
        if (known.has(key)) return;
        known.add(key);
        added += 1;
        base.push({
          id: q.id || `ext_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          text,
          author: String(q?.author || "Unknown"),
          lang: q?.lang || "en",
          category: q?.category || "motivational",
        });
      });
      return base;
    });
    return incoming.length;
  };

  const fetchExternalQuotes = async () => {
    const out = [];

    try {
      const r1 = await fetch("https://dummyjson.com/quotes?limit=60");
      if (r1.ok) {
        const j = await r1.json();
        const arr = Array.isArray(j?.quotes) ? j.quotes : [];
        arr.forEach((q) => out.push({
          id: `dq_${q.id}`,
          text: q.quote,
          author: q.author || "Unknown",
          lang: "en",
          category: "motivational",
        }));
      }
    } catch {}

    try {
      const r2 = await fetch("https://api.quotable.io/quotes?limit=30");
      if (r2.ok) {
        const j = await r2.json();
        const arr = Array.isArray(j?.results) ? j.results : [];
        arr.forEach((q, idx) => out.push({
          id: `qt_${q._id || idx}`,
          text: q.content,
          author: q.author || "Unknown",
          lang: "en",
          category: "motivational",
        }));
      }
    } catch {}

    mergeQuotes(out);
    setQuoteState((prev) => ({ ...(prev || {}), lastFetchAt: todayFocusDate }));
    return out.length;
  };

  useEffect(() => {
    if (!quotePrefs?.autoFetch) return;
    const every = Math.max(1, Number(quotePrefs?.autoFetchEveryDays) || 3);
    if (daysDiff(quoteState?.lastFetchAt, todayFocusDate) < every) return;
    let dead = false;
    (async () => {
      if (dead) return;
      setQuoteLoading(true);
      try { await fetchExternalQuotes(); } finally { if (!dead) setQuoteLoading(false); }
    })();
    return () => { dead = true; };
  }, [quotePrefs?.autoFetch, quotePrefs?.autoFetchEveryDays, quoteState?.lastFetchAt, todayFocusDate]);

  const activeQuote = useMemo(() => {
    const blocked = new Set((quoteState?.blockedIds || []).map(String));
    const current = quoteMap.get(quoteState?.currentId) || safeQuotesLibrary.find((q) => String(q.id) === String(quoteState?.currentId));
    if (current && matchQuoteMode(current) && !blocked.has(String(current.id))) return current;
    const eligible = getEligibleQuotes(quoteState || {}, true);
    return eligible[0] || null;
  }, [quoteState, quoteMap, safeQuotesLibrary, quotePrefs?.mode, quotePrefs?.source, quotePrefs?.categories?.motivational, quotePrefs?.categories?.islamic, quotePrefs?.categories?.quran, quotePrefs?.maxShowsPerQuote, quotePrefs?.cooldownDays, todayFocusDate]);

  const displayQuoteText = useMemo(() => {
    const raw = String(activeQuote?.text || "").trim();
    if (!raw) return "";
    const leadingPunct = raw.match(/^[\s]*([،,.·•۔]+)/u)?.[1] || "";
    const withoutPrefix = raw.replace(/^[\s•·●◦▪▸›»"'()\[\]{}\-–—،,.۔]+/u, "").trim();
    const trailingPunct = withoutPrefix.match(/[،,.·•۔]+$/u)?.[0] || "";
    const core = withoutPrefix.replace(/[،,.·•۔]+$/u, "").trim();
    if (!core) return "";
    if (isAr && leadingPunct) {
      const terminalPunct = trailingPunct || leadingPunct;
      return `${core}${terminalPunct}`;
    }
    return trailingPunct ? `${core}${trailingPunct}` : core;
  }, [activeQuote?.text, isAr]);

  const doneTodayCount = (todayCompletedTasks || []).length;
  const totalTodayCount = doneTodayCount + (todayPendingTasks || []).length;
  const progQuote = progressQuote(doneTodayCount, totalTodayCount, isAr ? "ar" : "en", todayFocusDate);
  const useProgressQuote = !quoteState?.manualId || quoteState.manualDate !== todayFocusDate;
  const shownQuote = useProgressQuote ? progQuote : activeQuote;
  const shownQuoteText = useProgressQuote ? progQuote.text : displayQuoteText;
  const savedQuoteIds = Array.isArray(quoteState?.savedIds) ? quoteState.savedIds.map(String) : [];
  const quoteSaved = !!shownQuote?.id && savedQuoteIds.includes(String(shownQuote.id));
  const toggleSaveQuote = () => { if (shownQuote?.id) setQuoteState((prev) => ({ ...(prev || {}), savedIds: toggleSavedQuote(prev?.savedIds, shownQuote.id) })); };

  const quoteFontFamily = useMemo(() => {
    const key = quotePrefs?.fontFamily || "ui";
    if (key === "serif") return "Georgia, 'Times New Roman', serif";
    if (key === "mono") return "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace";
    if (key === "display") return "'Trebuchet MS', 'Segoe UI', Tahoma, Arial, sans-serif";
    if (key === "arabic") return "'Noto Naskh Arabic', 'Amiri', 'Scheherazade New', serif";
    return "'Segoe UI', Tahoma, Arial, sans-serif";
  }, [quotePrefs?.fontFamily]);

  const quoteFontSize = Math.max(11, Math.min(24, Number(quotePrefs?.fontSize) || 15));
  const quoteAnimationStyle = quotePrefs?.animationStyle || "aurora";
  const quoteAnimationSpeed = Math.max(0.5, Math.min(3, Number(quotePrefs?.animationSpeed) || 1));
  const quoteAnimationOpacity = Math.max(0.15, Math.min(1, Number(quotePrefs?.animationOpacity) || 1));
  const quoteAnimationsEnabled = false;

  const quoteAnimationConfig = useMemo(() => {
    const variants = {
      aurora: {
        label: isAr ? "أورورا" : "Aurora",
        background: `
          radial-gradient(circle at 12% 22%, ${accent}34 0%, transparent 30%),
          radial-gradient(circle at 88% 18%, rgba(168, 85, 247, 0.26) 0%, transparent 24%),
          radial-gradient(circle at 50% 120%, rgba(59, 130, 246, 0.16) 0%, transparent 42%),
          linear-gradient(130deg, rgba(255,255,255,0.04), rgba(255,255,255,0.012))
        `,
        before: {
          background: `linear-gradient(120deg, transparent 0%, ${accent}00 30%, ${accent}55 50%, ${accent}00 70%, transparent 100%)`,
          animationName: "quoteGlowSweep",
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationDuration: `${5.2 / quoteAnimationSpeed}s`,
          opacity: 0.9 * quoteAnimationOpacity,
        },
        after: {
          background: `radial-gradient(circle, ${accent}20 0%, transparent 70%)`,
          animationName: "quotePulseBlob",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDuration: `${4.4 / quoteAnimationSpeed}s`,
          mixBlendMode: "screen",
          opacity: 0.95 * quoteAnimationOpacity,
        },
      },
      glow: {
        label: isAr ? "توهج" : "Glow",
        background: `
          radial-gradient(circle at 50% 50%, ${accent}26 0%, transparent 36%),
          radial-gradient(circle at 15% 85%, rgba(14, 165, 233, 0.16) 0%, transparent 28%),
          linear-gradient(135deg, rgba(255,255,255,0.03), rgba(255,255,255,0.01))
        `,
        before: {
          background: `radial-gradient(circle, rgba(255,255,255,0.14) 0%, transparent 62%)`,
          animationName: "quoteGlowBreathe",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDuration: `${3.8 / quoteAnimationSpeed}s`,
          opacity: 0.8 * quoteAnimationOpacity,
        },
        after: {
          background: `linear-gradient(135deg, transparent 0%, ${accent}44 50%, transparent 100%)`,
          animationName: "quoteGlowSweep",
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationDuration: `${4.8 / quoteAnimationSpeed}s`,
          opacity: 0.9 * quoteAnimationOpacity,
        },
      },
      prism: {
        label: isAr ? "بريزم" : "Prism",
        background: `
          linear-gradient(120deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01)),
          linear-gradient(90deg, ${accent}22 0%, rgba(168,85,247,0.18) 35%, rgba(14,165,233,0.16) 70%, ${accent}22 100%)
        `,
        before: {
          background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.18) 20%, ${accent}66 50%, rgba(255,255,255,0.18) 80%, transparent 100%)`,
          animationName: "quotePrismScan",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDuration: `${4.6 / quoteAnimationSpeed}s`,
          opacity: 0.85 * quoteAnimationOpacity,
        },
        after: {
          background: `conic-gradient(from 180deg at 50% 50%, ${accent}00, ${accent}22, rgba(168,85,247,0.22), rgba(14,165,233,0.2), ${accent}00)`,
          animationName: "quotePrismRotate",
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationDuration: `${9 / quoteAnimationSpeed}s`,
          opacity: 0.75 * quoteAnimationOpacity,
        },
      },
      midnight: {
        label: isAr ? "منتصف الليل" : "Midnight",
        background: `
          radial-gradient(circle at 18% 18%, rgba(255,255,255,0.08) 0%, transparent 20%),
          radial-gradient(circle at 82% 76%, rgba(59,130,246,0.16) 0%, transparent 26%),
          linear-gradient(135deg, rgba(12,18,38,0.92), rgba(22,27,44,0.82))
        `,
        before: {
          background: `linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 20%, rgba(96,165,250,0.34) 50%, rgba(255,255,255,0.1) 80%, transparent 100%)`,
          animationName: "quoteWaveSweep",
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationDuration: `${6.5 / quoteAnimationSpeed}s`,
          opacity: 0.7 * quoteAnimationOpacity,
        },
        after: {
          background: `radial-gradient(circle, rgba(96,165,250,0.24) 0%, transparent 68%)`,
          animationName: "quoteGlowBreathe",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDuration: `${4.4 / quoteAnimationSpeed}s`,
          opacity: 0.9 * quoteAnimationOpacity,
        },
      },
      nebula: {
        label: isAr ? "سديم" : "Nebula",
        background: `
          radial-gradient(circle at 22% 22%, rgba(168,85,247,0.24) 0%, transparent 20%),
          radial-gradient(circle at 78% 28%, rgba(14,165,233,0.22) 0%, transparent 18%),
          radial-gradient(circle at 62% 86%, rgba(255,255,255,0.06) 0%, transparent 24%),
          linear-gradient(135deg, rgba(18,12,32,0.92), rgba(10,16,28,0.86))
        `,
        before: {
          background: `conic-gradient(from 90deg, transparent, rgba(168,85,247,0.18), rgba(14,165,233,0.26), transparent)`,
          animationName: "quotePrismRotate",
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationDuration: `${11 / quoteAnimationSpeed}s`,
          opacity: 0.75 * quoteAnimationOpacity,
        },
        after: {
          background: `linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 100%)`,
          animationName: "quotePulseBlob",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDuration: `${5.2 / quoteAnimationSpeed}s`,
          opacity: 0.7 * quoteAnimationOpacity,
        },
      },
      pulse: {
        label: isAr ? "نبض" : "Pulse",
        background: `
          radial-gradient(circle at 50% 50%, rgba(255,255,255,0.08) 0%, transparent 36%),
          linear-gradient(145deg, rgba(255,255,255,0.04), rgba(255,255,255,0.01)),
          linear-gradient(90deg, ${accent}18 0%, rgba(255,255,255,0.02) 50%, ${accent}18 100%)
        `,
        before: {
          background: `linear-gradient(90deg, transparent 0%, ${accent}33 50%, transparent 100%)`,
          animationName: "quoteFlowLine",
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationDuration: `${4.2 / quoteAnimationSpeed}s`,
          opacity: 0.8 * quoteAnimationOpacity,
        },
        after: {
          background: `radial-gradient(circle, ${accent}22 0%, transparent 70%)`,
          animationName: "quotePulseBlob",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDuration: `${3.6 / quoteAnimationSpeed}s`,
          opacity: 0.9 * quoteAnimationOpacity,
        },
      },
      glass: {
        label: isAr ? "زجاج" : "Glass",
        background: `
          linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.015)),
          radial-gradient(circle at 18% 18%, rgba(255,255,255,0.12) 0%, transparent 18%),
          radial-gradient(circle at 82% 82%, ${accent}18 0%, transparent 22%)
        `,
        before: {
          background: `linear-gradient(120deg, transparent 0%, rgba(255,255,255,0.18) 18%, rgba(255,255,255,0.06) 55%, transparent 100%)`,
          animationName: "quoteGlowSweep",
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationDuration: `${5.4 / quoteAnimationSpeed}s`,
          opacity: 0.65 * quoteAnimationOpacity,
        },
        after: {
          background: `radial-gradient(circle, rgba(255,255,255,0.14) 0%, transparent 66%)`,
          animationName: "quoteGlowBreathe",
          animationTimingFunction: "ease-in-out",
          animationIterationCount: "infinite",
          animationDuration: `${4.2 / quoteAnimationSpeed}s`,
          opacity: 0.75 * quoteAnimationOpacity,
        },
      },
    };
    return variants[quoteAnimationStyle] || variants.aurora;
  }, [quoteAnimationStyle, accent, isAr, quoteAnimationSpeed, quoteAnimationOpacity]);

  const quoteWidgetTheme = themeById(quotePrefs?.widgetTheme);
  const quoteWidgetBackground = backgroundById(quotePrefs?.widgetBackground);
  const quoteWidgetHeight = clampWidgetHeight(quotePrefs?.widgetHeight);
  const quoteGripDragRef = useRef(null);
  const onQuoteGripPointerDown = (e) => {
    e.preventDefault();
    const startY = e.clientY;
    const startH = clampWidgetHeight(quotePrefs?.widgetHeight);
    quoteGripDragRef.current = { startY, startH };
    const onMove = (ev) => {
      const d = quoteGripDragRef.current;
      if (!d) return;
      setQuotePrefs((p) => ({ ...(p || {}), widgetHeight: clampWidgetHeight(d.startH + (ev.clientY - d.startY)) }));
    };
    const onUp = () => {
      quoteGripDragRef.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const quoteTextMotion = useMemo(() => {
    const variants = {
      aurora: { name: "aurora", reveal: 0.76, sweep: 4.2, glow: 1, lift: 12, blur: 8, skew: 0 },
      waves: { name: "waves", reveal: 0.68, sweep: 3.8, glow: 0.9, lift: 8, blur: 6, skew: -6 },
      glow: { name: "glow", reveal: 0.84, sweep: 5.0, glow: 1.15, lift: 10, blur: 7, skew: 0 },
      prism: { name: "prism", reveal: 0.58, sweep: 3.4, glow: 0.95, lift: 6, blur: 5, skew: 8 },
      midnight: { name: "midnight", reveal: 0.86, sweep: 4.9, glow: 1.05, lift: 11, blur: 7, skew: 0 },
      nebula: { name: "nebula", reveal: 0.64, sweep: 5.4, glow: 1.2, lift: 9, blur: 8, skew: -5 },
      pulse: { name: "pulse", reveal: 0.72, sweep: 3.2, glow: 1.08, lift: 7, blur: 6, skew: 4 },
      glass: { name: "glass", reveal: 0.8, sweep: 4.6, glow: 0.98, lift: 10, blur: 6, skew: 0 },
    };
    return variants[quoteAnimationStyle] || variants.aurora;
  }, [quoteAnimationStyle]);

  const addManualQuote = () => {
    const text = String(manualQuoteDraft.text || "").trim();
    if (!text) return;
    const author = String(manualQuoteDraft.author || (isAr ? "مستخدم" : "User")).trim();
    const lang = manualQuoteDraft.lang || "en";
    const category = manualQuoteDraft.category || "motivational";
    const id = `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    mergeQuotes([{ id, text, author, lang, category }]);
    setManualQuoteDraft((p) => ({ ...p, text: "", author: "" }));
    setTimeout(() => pickDailyQuote(true), 0);
  };

  const blockCurrentQuote = () => {
    if (!activeQuote?.id) return;
    setQuoteState((prev) => {
      const state = prev || {};
      const blocked = new Set((state.blockedIds || []).map(String));
      blocked.add(String(activeQuote.id));
      return {
        ...state,
        blockedIds: Array.from(blocked),
        currentId: "",
        todayKey: "",
      };
    });
    setTimeout(() => pickDailyQuote(true), 0);
  };

  const formatShortDateDetailed = (dateStr) => {
    if (!dateStr) return isAr ? "بدون تاريخ" : "No Date";
    const date = new Date(dateStr);
    return date.toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getHeaderStyle = (color, rgb) => ({
    "--strip-accent": color,
    "--strip-accent-rgb": rgb,
  });

  const pendingShown = useMemo(() => (todayPendingTasks || []).slice(0, pendingLimit), [todayPendingTasks, pendingLimit]);
  const completedShown = useMemo(() => (todayCompletedTasks || []).slice(0, completedLimit), [todayCompletedTasks, completedLimit]);
  const pendingSubtaskStats = useMemo(() => {
    const stats = new Map();
    (todayPendingTasks || []).forEach((task) => {
      if (Array.isArray(task?.subtasks) && task.subtasks.length) {
        stats.set(task.id, countSubDeep(task.subtasks));
      }
    });
    return stats;
  }, [todayPendingTasks]);

  const continueTaskSuggestion = useMemo(() => {
    if ((todayPendingTasks || []).length) return null;
    const coursesFolderId = (folders || []).find((f) =>
      ["OOP Python", "Mini RAG", "Gen AI"].some((name) =>
        (folders || []).some((ch) => ch.name === name && ch.parentId === f.id)
      )
    )?.id;
    if (!coursesFolderId || !collectFolderScopeIds) return null;
    const scope = collectFolderScopeIds(coursesFolderId);
    if (!scope) return null;
    const nextTask = (tasks || []).find((task) => !task.done && scope.has(task.folderId));
    if (!nextTask) return null;
    const taskFolder = (folders || []).find((f) => f.id === nextTask.folderId) || null;
    return { nextTask, taskFolder };
  }, [todayPendingTasks, folders, collectFolderScopeIds, tasks]);

  return (
    <div className="stride-today" style={{ padding: isMobile ? "0 0 80px" : "0 0 20px", ...(isMobile ? {} : { paddingInlineStart: 0, paddingInlineEnd: 10 }) }}>
      <style>{`
        @keyframes quoteFlowLine {
          0% { transform: translateX(-40%); }
          100% { transform: translateX(10%); }
        }
        @keyframes quoteSoftPulse {
          0%, 100% { opacity: 0.55; }
          50% { opacity: 0.9; }
        }
        @keyframes quoteTextReveal {
          0% {
            opacity: 0;
            transform: translateY(12px) scale(0.985);
            filter: blur(8px);
            clip-path: inset(0 0 100% 0);
          }
          45% { opacity: 0.92; clip-path: inset(0 0 18% 0); }
          100% {
            opacity: 1;
            transform: translateY(0) scale(1);
            filter: blur(0px);
            clip-path: inset(0 0 0 0);
          }
        }
        @keyframes quoteGlowSweep {
          0% { transform: translateX(-35%); opacity: 0.2; }
          50% { opacity: 1; }
          100% { transform: translateX(35%); opacity: 0.2; }
        }
        @keyframes quotePulseBlob {
          0%, 100% { transform: scale(0.95); opacity: 0.45; }
          50% { transform: scale(1.12); opacity: 0.95; }
        }
        @keyframes quoteWaveSweep {
          0% { transform: translateX(-28%) skewX(-12deg); opacity: 0.2; }
          50% { opacity: 0.9; }
          100% { transform: translateX(28%) skewX(-12deg); opacity: 0.2; }
        }
        @keyframes quoteWaveRise {
          0%, 100% { transform: translateY(6px) scaleY(0.92); opacity: 0.45; }
          50% { transform: translateY(0) scaleY(1); opacity: 0.95; }
        }
        @keyframes quoteGlowBreathe {
          0%, 100% { transform: scale(0.9); opacity: 0.35; }
          50% { transform: scale(1.08); opacity: 0.9; }
        }
        @keyframes quotePrismScan {
          0% { transform: translateX(-30%) scaleX(0.95); opacity: 0.15; }
          50% { opacity: 0.95; }
          100% { transform: translateX(30%) scaleX(1.02); opacity: 0.15; }
        }
        @keyframes quotePrismRotate {
          0% { transform: rotate(0deg) scale(0.9); opacity: 0.35; }
          50% { opacity: 0.8; }
          100% { transform: rotate(360deg) scale(1.02); opacity: 0.35; }
        }
        @keyframes quoteTextSweep {
          0% { transform: translateX(-120%) skewX(-10deg); opacity: 0; }
          18% { opacity: 0.8; }
          50% { opacity: 1; }
          100% { transform: translateX(220%) skewX(-10deg); opacity: 0; }
        }
        @keyframes quoteTextFloat {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-1px); }
        }
        @keyframes quoteCaretBlink {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0; }
        }
      `}</style>

      {/* Daily quote: two lines only. All its controls hide behind one
          icon sitting on the second line; tapping it opens a small menu. */}
      {quotePrefs?.enabled && shownQuoteText && (
        <div data-testid="motivational-quote" style={{ position: "relative", marginBottom: 10, padding: "6px 10px", border: `1px solid ${cs.border}`, borderRadius: 10, background: cs.card }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 6 }}>
            <span dir={isAr ? "rtl" : "ltr"} style={{ unicodeBidi: "plaintext", fontSize: autoQuoteFontSize(shownQuoteText, quoteFontSize), color: cs.text, fontWeight: 800, lineHeight: 1.25, textAlign: "center", flex: 1, minWidth: 0, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
              {shownQuoteText}
              {quotePrefs?.showSourceLine !== false && shownQuote && (
                <span data-testid="quote-attribution" style={{ color: cs.muted, opacity: 0.75 }}> — {quoteAttribution(shownQuote, isAr)}</span>
              )}
            </span>
            <button type="button" data-testid="quote-menu-btn" onClick={() => setQuoteMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={quoteMenuOpen} title={isAr ? "خيارات الجملة" : "Quote options"} aria-label={isAr ? "خيارات الجملة" : "Quote options"} style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0 }}><MoreIcon size={16} color={cs.muted} /></button>
          </div>
          {quoteMenuOpen && (
            <div role="menu" data-testid="quote-menu" style={{ position: "absolute", insetInlineEnd: 8, top: "calc(100% + 4px)", zIndex: 60, minWidth: 190, padding: 6, borderRadius: 12, border: `1px solid ${cs.border}`, background: cs.card, boxShadow: "0 12px 32px rgba(0,0,0,0.35)", display: "flex", flexDirection: "column", gap: 2 }}>
              <button type="button" role="menuitem" aria-pressed={quoteSaved} onClick={() => { toggleSaveQuote(); setQuoteMenuOpen(false); }} style={{ display: "flex", alignItems: "center", gap: 9, minHeight: 40, padding: "8px 10px", border: "none", borderRadius: 8, background: "transparent", color: cs.text, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700, textAlign: "start" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill={quoteSaved ? accent : "none"} stroke={quoteSaved ? accent : cs.muted} strokeWidth="2"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>
                {quoteSaved ? (isAr ? "محفوظة" : "Saved") : (isAr ? "احفظ الجملة" : "Save quote")}
              </button>
              <button type="button" role="menuitem" onClick={() => { setQuoteMenuOpen(false); setQuoteState((prev) => ({ ...(prev || {}), manualId: "1", manualDate: todayFocusDate })); pickDailyQuote(true); }} style={{ display: "flex", alignItems: "center", gap: 9, minHeight: 40, padding: "8px 10px", border: "none", borderRadius: 8, background: "transparent", color: cs.text, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700, textAlign: "start" }}>
                <LucideIcon name="shuffle" size={16} color={cs.muted} />{isAr ? "جملة تانية" : "Another quote"}
              </button>
              <button type="button" role="menuitem" disabled={!activeQuote?.id} onClick={() => { setQuoteMenuOpen(false); blockCurrentQuote(); }} style={{ display: "flex", alignItems: "center", gap: 9, minHeight: 40, padding: "8px 10px", border: "none", borderRadius: 8, background: "transparent", color: cs.text, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700, textAlign: "start", opacity: activeQuote?.id ? 1 : 0.45 }}>
                <LucideIcon name="eye-off" size={16} color={cs.muted} />{isAr ? "إخفاء الجملة دي" : "Hide this quote"}
              </button>
              <button type="button" role="menuitem" onClick={() => { setQuoteMenuOpen(false); setQuotePanelOpen((v) => !v); }} style={{ display: "flex", alignItems: "center", gap: 9, minHeight: 40, padding: "8px 10px", border: "none", borderRadius: 8, background: "transparent", color: cs.text, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 700, textAlign: "start" }}>
                <LucideIcon name="settings-2" size={16} color={cs.muted} />{isAr ? "إعدادات الجملة" : "Quote settings"}
              </button>
            </div>
          )}
          {quotePanelOpen && (
            <Suspense fallback={<div style={{ marginTop: 10, color: cs.muted, fontSize: 12 }}>{isAr ? "جار تحميل إعدادات المقولات..." : "Loading quote settings..."}</div>}>
              <LazyQuoteSettingsPanel
                isAr={isAr} isMobile={isMobile} cs={cs} accent={accent}
                quotePrefs={quotePrefs} setQuotePrefs={setQuotePrefs}
                quoteAnimationConfig={quoteAnimationConfig}
                quoteAnimationSpeed={quoteAnimationSpeed}
                quoteAnimationOpacity={quoteAnimationOpacity}
                quoteFontSize={quoteFontSize}
                quoteLoading={quoteLoading} setQuoteLoading={setQuoteLoading}
                fetchExternalQuotes={fetchExternalQuotes} setQuoteState={setQuoteState}
                manualQuoteDraft={manualQuoteDraft} setManualQuoteDraft={setManualQuoteDraft}
                addManualQuote={addManualQuote}
              />
            </Suspense>
          )}
        </div>
      )}

      {/* Mobile only: the two stat rings live behind this icon so the
          small screen stays for the day's work; tapping it opens a sheet
          with both rings (Daily Focus + Daily Habits). */}
      {isMobile && (
        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            data-testid="today-stats-btn"
            aria-haspopup="dialog"
            aria-expanded={statsSheetOpen}
            aria-label={isAr ? "إحصائيات اليوم: التركيز اليومي وعادات اليوم" : "Today's stats: Daily Focus and Daily Habits"}
            title={isAr ? "إحصائيات اليوم" : "Today's stats"}
            onClick={() => setStatsSheetOpen(true)}
            style={{ display: "inline-flex", alignItems: "center", gap: 7, minHeight: 40, padding: "7px 14px", borderRadius: 999, border: `1px solid ${cs.border}`, background: cs.card, color: cs.text, cursor: "pointer", fontFamily: "inherit", fontSize: 13, fontWeight: 800, WebkitTapHighlightColor: "transparent" }}
          >
            <LucideIcon name="donut" size={18} color={accent} />
            <span>{isAr ? "إحصائيات اليوم" : "Today's stats"}</span>
          </button>
        </div>
      )}

      {/* PENDING TASKS SECTION */}
      <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden" }}>
        <button 
          onClick={() => setTodayOpen(p => ({ ...p, timeline: !p.timeline }))} 
          className="classic-strip"
          style={getHeaderStyle("#4F8EF7", "79, 142, 247")}
        >
          <div className="strip-title" style={{ color: "#4F8EF7", display: "flex", alignItems: "center", gap: 10 }}>
            <span>{t.today}</span>
          </div>
          <div className="strip-count" style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span>{todayPendingTasks.length} {isAr ? "نشطة" : "pending"}</span>
            <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.timeline ? "open" : ""}`} color="#4F8EF7" />
          </div>
        </button>
        {todayOpen.timeline && <div style={{ padding: "12px", ...(isMobile ? {} : { paddingInlineStart: 0 }) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10, ...(isMobile ? {} : { paddingInlineStart: 8 }) }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 800, color: accent, letterSpacing: "0.02em" }}>{focusMonthLabel}</div>
              {hijri.enabled && todayFocusDate && (() => { const h = hijriDate(new Date(todayFocusDate + "T00:00:00"), hijri.adjust, isAr ? "ar" : "en"); return h ? <div data-testid="hijri-label" title={hijriNote(isAr ? "ar" : "en")} style={{ fontSize: 11, color: cs.muted, fontWeight: 700 }}>{h.label}</div> : null; })()}
            </div>
            {todayFocusDate !== todayDateKey && (
              <button data-testid="return-to-today" aria-label={isAr ? "العودة لليوم" : "Return to today"} title={isAr ? "العودة لليوم" : "Return to today"} onClick={() => { setTodayFocusDate(todayDateKey); setDayCenterTick(v => v + 1); }} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: isMobile ? "var(--mob-font-lg)" : 13, padding: "7px 14px", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontWeight: 700, boxShadow: "none", fontFamily: "inherit" }}>
                <LucideIcon name="rotate-ccw" size={14} color="#fff" /><span>{isAr ? "اليوم" : "Today"}</span>
              </button>
            )}
          </div>
          <div
            ref={dayStripRef}
            onMouseDown={onDayStripMouseDown}
            onMouseMove={onDayStripMouseMove}
            onMouseUp={onDayStripMouseUp}
            onMouseLeave={onDayStripMouseUp}
            onTouchStart={onDayStripTouchStart}
            onTouchMove={onDayStripTouchMove}
            onTouchEnd={onDayStripTouchEnd}
            className="calendar-strip"
            style={{ display: "grid", gridTemplateColumns: "28px repeat(7,1fr) 28px", gap: 6, paddingBottom: 8, userSelect: "none", alignItems: "stretch" }}
          >
            <button type="button" aria-label={isAr ? "الأسبوع اللي فات" : "Previous week"} title={isAr ? "الأسبوع اللي فات" : "Previous week"} onClick={() => setTodayFocusDate(addDaysIso(todayFocusDate || todayDateKey, -7))} style={{ borderRadius: 10, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name={isAr ? "chevron-right" : "chevron-left"} size={15} /></button>
            {weekDays(todayFocusDate || todayDateKey).map((iso, wi) => {
              const d = { iso, day: parseIso(iso)?.getDate(), isTodayDay: iso === todayDateKey, label: (isAr ? ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"] : ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"])[wi] };
              const isSelected = todayFocusDate === d.iso;
              return (
                <button key={d.iso} data-day-iso={d.iso} onClick={() => { if (suppressDayClickRef.current) return; setTodayFocusDate(d.iso); }} style={{ 
                  padding: "10px 4px", borderRadius: 14, cursor: "pointer", 
                  background: isSelected ? "var(--bg-hover)" : "transparent", 
                  border: isSelected ? "1px solid var(--accent-blue)55" : "1px solid var(--border)", 
                  color: isSelected ? "var(--accent-blue)" : "var(--text-muted)", textAlign: "center", position: "relative", transition: "all 0.2s" 
                }}>
                  <div style={{ fontSize: 13, fontWeight: "var(--font-weight-bold)", marginBottom: 4, opacity: 0.8 }}>{d.label}</div>
                  <div style={{ 
                    fontSize: 22, fontWeight: 800, 
                    display: "flex", alignItems: "center", justifyContent: "center",
                    margin: "0 auto", width: 40, height: 40, borderRadius: "50%",
                    background: d.isTodayDay ? accent : "transparent",
                    color: d.isTodayDay ? "white" : (isSelected ? "var(--accent-blue)" : "var(--text-primary)"),
                    border: "none"
                  }}>{d.day}</div>
                  {(() => { const hs = holidaysOn(new Date(d.iso + "T00:00:00"), hijri.adjust); return hs.length ? <div data-testid={"holiday-dot-" + d.iso} title={hs.map(h => (isAr ? h.ar : h.en) + (h.expected ? (isAr ? " (متوقع)" : " (expected)") : "")).join("، ")} style={{ position: "absolute", bottom: 6, insetInlineStart: "50%", transform: "translateX(-50%)", width: 6, height: 6, borderRadius: "50%", background: "#e8a33d" }} /> : null; })()}
                </button>
              );
            })}
            <button type="button" aria-label={isAr ? "الأسبوع الجاي" : "Next week"} title={isAr ? "الأسبوع الجاي" : "Next week"} onClick={() => setTodayFocusDate(addDaysIso(todayFocusDate || todayDateKey, 7))} style={{ borderRadius: 10, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><LucideIcon name={isAr ? "chevron-left" : "chevron-right"} size={15} /></button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14 }}>
            {/* QUICK ADD TASK FOR TODAY */}
            <div style={{ position: "relative", marginBottom: 6 }}>
              <input
                type="text"
                placeholder={isAr ? "خطط لشيء جديد لهذا اليوم..." : "Plan something for today..."}
                style={{
                  width: "100%", padding: "14px 16px", borderRadius: 12,
                  background: "var(--bg-card)", border: `1px solid var(--border)`,
                  color: "var(--text-primary)", fontSize: 14, outline: "none",
                  transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.05)"
                }}
                onFocus={e => { e.target.style.borderColor = accent; e.target.style.boxShadow = `0 4px 12px ${accent}22`; }}
                onBlur={e => { e.target.style.borderColor = "var(--border)"; e.target.style.boxShadow = "none"; }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && e.target.value.trim()) {
                    const title = e.target.value.trim();
                    const nextOrder = (todayPendingTasks.length > 0) ? (Math.max(...todayPendingTasks.map(t => t.order || 0)) + 1) : 1;
                    const newTask = {
                      id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
                      title,
                      dueDate: todayFocusDate,
                      done: false,
                      folderId: activeFolderId || "my_life",
                      order: nextOrder,
                      createdAt: Date.now(),
                      priority: "none",
                      subtasks: []
                    };
                    setTasks(p => [...(p || []), newTask]);
                    e.target.value = "";
                  }
                }}
              />
              <div style={{ position: "absolute", right: isRTL ? undefined : 14, left: isRTL ? 14 : undefined, top: "50%", transform: "translateY(-50%)", opacity: 0.3 }}>
                <LucideIcon name="plus" size={16} color={accent} />
              </div>
            </div>

            {!todayPendingTasks.length && (continueTaskSuggestion ? (
              <div style={{ background: accent + "08", border: `1px solid ${accent}33`, borderRadius: 14, padding: "20px", textAlign: "center", backdropFilter: "blur(4px)" }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 600, color: cs.text, marginBottom: 8 }}>{isAr ? `تابع من حيث توقفت → ${continueTaskSuggestion.nextTask.title}` : `Continue where you left off → ${continueTaskSuggestion.nextTask.title}`}</div>
                {continueTaskSuggestion.taskFolder && <div style={{ fontSize: 12, color: cs.muted, marginBottom: 12 }}>{continueTaskSuggestion.taskFolder.name}</div>}
                <button onClick={() => setSidebarSelection({ type: "task", id: continueTaskSuggestion.nextTask.id })} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "10px 24px", cursor: "pointer", fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, boxShadow: `0 4px 15px ${accent}44` }}>{isAr ? "ابدأ الآن" : "Start now"}</button>
              </div>
            ) : (
              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, textAlign: "center", padding: "24px 0" }}>{isAr ? "لا مهام — يوم هادئ" : "No pending tasks for this day"}</div>
            ))}
            {pendingShown.map(task => {
              const folder = (folders || []).find(f => f.id === task.folderId);
              const subStats = pendingSubtaskStats.get(task.id);
              const subPercent = subStats ? Math.round((subStats.done / Math.max(subStats.total, 1)) * 100) : 0;
              return (
                <div
                  key={task.id}
                  onClick={() => { setOpenSubtaskId(null); setSidebarSelection({ type: "task", id: task.id }); }}
                  onPointerDown={() => startTodayTaskPress(task.id)}
                  onPointerUp={() => { endTodayTaskPress(); setDragTodayTaskId(null); }}
                  onPointerCancel={() => { endTodayTaskPress(); setDragTodayTaskId(null); }}
                  onPointerEnter={() => { if (dragTodayTaskId && dragTodayTaskId !== task.id) reorderTodayTasks(dragTodayTaskId, task.id); }}
                  className={`today-task-card${expandedTodayTaskId === task.id ? " is-expanded" : ""}`}
                  style={{ 
                    display: "flex", flexDirection: "column", gap: 6, padding: "16px", 
                    background: dragTodayTaskId === task.id ? "var(--accent-blue)10" : "var(--bg-card)", 
                    border: `1px solid ${dragTodayTaskId === task.id ? "var(--accent-blue)" : "var(--border)"}`, 
                    borderRadius: 10, transition: "all 0.2s ease", cursor: dragTodayTaskId === task.id ? "grabbing" : "pointer", 
                    boxShadow: dragTodayTaskId === task.id ? `0 8px 24px rgba(0,0,0,0.2)` : "none" 
                  }}
                  onMouseEnter={e => { if (!dragTodayTaskId) e.currentTarget.style.background = "var(--bg-hover)"; }}
                  onMouseLeave={e => { if (!dragTodayTaskId) e.currentTarget.style.background = "var(--bg-card)"; }}
                >
                  <div className="today-task-head" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div className="today-task-grip" style={{ cursor: "grab", color: cs.muted, opacity: 0.4 }} title={isAr ? "سحب" : "Drag"}>
                      <LucideIcon name="grip-vertical" size={14} />
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: 8, border: `2px solid ${task.done ? "#10b981" : accent}`, background: task.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s", boxShadow: task.done ? "0 0 8px #10b98144" : "none" }}>{task.done ? "✓" : ""}</button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className="today-task-title" title={task.title} style={{ fontSize: 13, fontWeight: "var(--font-weight-semibold)", color: "var(--text-primary)" }}>{task.title}</div>
                        {task.subtasks?.length > 0 && (
                          <div style={{ fontSize: 10, fontWeight: 800, color: "var(--accent-green)", background: "var(--accent-green)15", padding: "1px 6px", borderRadius: 4 }}>
                            {subPercent}%
                          </div>
                        )}
                      </div>
                      <div className="today-task-meta" style={{ fontSize: 11, color: "var(--text-muted)", display: "flex", alignItems: "center", gap: 6, marginTop: 2 }}>
                        <span>{folder?.name || "Inbox"}</span>
                        <span style={{ opacity: 0.3 }}>•</span>
                        <span style={{ 
                          color: task.priority === "high" ? "#ef4444" : (task.priority === "medium" ? "var(--accent-orange)" : "var(--text-muted)"),
                          background: task.priority === "high" ? "#ef444415" : (task.priority === "medium" ? "var(--accent-orange)15" : "transparent"),
                          padding: "2px 8px", borderRadius: 20, fontWeight: 700, textTransform: "uppercase", fontSize: 9
                        }}>{t[task.taskType] || task.taskType}</span>
                      </div>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setExpandedTodayTaskId(x => x === task.id ? null : task.id); }} 
                      style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0, transition: "transform 0.2s ease" }}
                    >
                      <LucideIcon 
                        name={expandedTodayTaskId === task.id ? "chevron-up" : "chevron-down"} 
                        size={14} 
                        color={expandedTodayTaskId === task.id ? accent : cs.muted} 
                      />
                    </button>
                    <button onClick={e => openTaskCtxMenu(e, task.id)} style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0 }}><LucideIcon name="more-vertical" size={14} color={cs.muted} /></button>
                  </div>

                  {task.subtasks?.length > 0 && (
                    <div className="today-task-progress" style={{ height: 4, background: cs.surface, borderRadius: 99, overflow: "hidden", marginTop: 8, border: `1px solid ${cs.border}11` }}>
                      <div style={{ height: "100%", width: `${subPercent}%`, background: accent, borderRadius: 99, transition: "width 0.6s ease" }} />
                    </div>
                  )}

                  {expandedTodayTaskId === task.id && (
                    <div className="task-expanded-panel" style={{ marginTop: 8, background: cs.surface + "bb", borderRadius: 12, padding: "12px 14px", border: `1px solid ${cs.border}44` }}>
                      {(task.note || "").trim() && <div style={{ fontSize: 13, color: cs.muted, marginBottom: 12, lineHeight: 1.5, padding: "0 4px" }}>{task.note}</div>}
                      
                      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                        {[...flatSubsDeep(task.subtasks || [])].sort((a, b) => Number(a.done) - Number(b.done)).map((sub, i) => {
                          const depth = sub._depth || 0;
                          return (
                            <div key={sub.id || i} style={{ 
                              display: "flex", alignItems: "center", gap: 10, padding: "6px 8px", 
                              borderRadius: 8, marginLeft: depth * 18,
                              background: sub.done ? "transparent" : "rgba(255,255,255,0.02)",
                              borderLeft: depth > 0 ? `2px solid ${accent}22` : "none"
                            }}>
                                <div 
                                  style={{ 
                                    display: "flex", alignItems: "center", gap: 3, opacity: dragSubTaskKey === sub.id ? 1 : 0, 
                                    transition: "opacity 0.2s", marginLeft: -4, cursor: "grab"
                                  }}
                                  onPointerDown={(e) => {
                                    e.stopPropagation();
                                    const timer = setTimeout(() => setDragSubTaskKey(sub.id), 280);
                                    const cancel = () => { clearTimeout(timer); window.removeEventListener("pointerup", cancel); };
                                    window.addEventListener("pointerup", cancel);
                                  }}
                                  onPointerEnter={() => {
                                    if (dragSubTaskKey && dragSubTaskKey !== sub.id) {
                                      reorderSubtasksInTask(task.id, dragSubTaskKey, sub.id);
                                    }
                                  }}
                                  className="grip-handle"
                                >
                                  <LucideIcon name="grip-vertical" size={12} color={cs.muted} />
                                </div>
                                <button onClick={(e) => { e.stopPropagation(); toggleSubtask(task.id, sub.id); }} style={{ width: 18, height: 18, borderRadius: 6, border: `2px solid ${sub.done ? "#10b981" : cs.border}`, background: sub.done ? "#10b981" : "transparent", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s" }}>
                                  {sub.done && <LucideIcon name="check" size={12} strokeWidth={4} />}
                                </button>
                                <input 
                                  value={sub.title || ""} 
                                  onChange={(e) => patchSubtaskInTask(task.id, sub.id, { title: e.target.value })}
                                  placeholder={isAr ? "(بدون عنوان)" : "(Untitled)"}
                                  style={{ 
                                    background: "transparent", border: "none", outline: "none",
                                    fontSize: 13, color: sub.done ? cs.muted : cs.text, 
                                    textDecoration: sub.done ? "line-through" : "none", 
                                    cursor: "text", flex: 1,
                                    fontWeight: depth === 0 ? 600 : 400
                                  }}
                                  onClick={(e) => { e.stopPropagation(); setSidebarSelection({ type: "task", id: task.id, subId: sub.id }); setOpenSubtaskId(sub.id); }}
                                />
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    setSubtaskCtxMenu({ cid: null, si: null, subId: sub.id, x: rect.left, y: rect.top, taskId: task.id });
                                  }}
                                  style={{ ...appIconBtnBase, width: 22, height: 22, opacity: 0.4 }}
                                  className="more-options-btn"
                                >
                                  <LucideIcon name="more-horizontal" size={14} />
                                </button>
                            </div>
                          );
                        })}
                        
                        {/* INLINE SUBTASK ADD */}
                        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 8px", marginTop: 4 }}>
                          <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center", opacity: 0.3 }}><LucideIcon name="plus" size={12} /></div>
                          <input 
                            type="text" 
                            placeholder={isAr ? "إضافة خطوة..." : "Add a step..."}
                            style={{ background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: 13, width: "100%", padding: "2px 0" }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && e.target.value.trim()) {
                                addSubtaskToTask(task.id, e.target.value.trim());
                                e.target.value = "";
                              }
                            }}
                          />
                        </div>
                      </div>

                      {task.subtasks?.length > 0 && findNextUndoneDeep(task.subtasks) && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); completeNextSubtaskForTask(task.id); }} 
                          style={{ 
                            width: "100%", marginTop: 14, padding: "12px", background: `linear-gradient(135deg, ${accent}, ${accent}dd)`, border: "none", 
                            borderRadius: 12, color: "#fff", fontWeight: 800, fontSize: 13, cursor: "pointer", 
                            boxShadow: `0 4px 15px ${accent}44`, display: "flex", alignItems: "center", justifyContent: "center", gap: 8
                          }}
                        >
                          <LucideIcon name="play" size={12} fill="white" />
                          <span>{t.subTaskDone}</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {todayPendingTasks.length > pendingShown.length && (
              <div role="group" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap", padding: "10px 0", color: "var(--text-muted)", fontSize: 12 }}>
                <span>{isAr ? `عرض ${pendingShown.length} من ${todayPendingTasks.length}` : `Showing ${pendingShown.length} of ${todayPendingTasks.length}`}</span>
                <button type="button" onClick={() => setPendingLimit(c => Math.min(todayPendingTasks.length, c + 60))} style={{ padding: "6px 14px", borderRadius: 10, border: "1px solid var(--border)", background: "var(--bg-card)", color: "var(--text-primary)", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>{isAr ? "عرض المزيد" : "Load more"}</button>
                <button type="button" onClick={() => setPendingLimit(todayPendingTasks.length)} style={{ padding: "6px 14px", borderRadius: 10, border: `1px solid ${accent}66`, background: "transparent", color: accent, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>{isAr ? `عرض الكل (${todayPendingTasks.length})` : `Show all (${todayPendingTasks.length})`}</button>
              </div>
            )}
          </div>
        </div>}
      </div>

      {/* HABITS SECTION */}
      <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden" }}>
        <button 
          onClick={() => setTodayOpen(p => ({ ...p, habits: !p.habits }))} 
          className="classic-strip"
          style={getHeaderStyle("#b45309", "180, 83, 9")}
        >
          <div className="strip-title" style={{ color: "#b45309" }}>
            <span>{t.todayHabits}</span>
          </div>
          <div className="strip-count" style={{ color: visibleTodayHabits.length > 0 && habDone === visibleTodayHabits.length ? "#b45309" : "var(--text-muted)", display: "flex", alignItems: "center", gap: 8 }}>
            {visibleTodayHabits.length > 0 && <span>{habDone}/{visibleTodayHabits.length}</span>}
            <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.habits ? "open" : ""}`} color="#b45309" />
          </div>
        </button>
        {todayOpen.habits && <div style={{ padding: "14px", ...(isMobile ? {} : { paddingInlineStart: 0 }) }}>
          {visibleTodayHabits.length > 0 ? (
          <div style={{ height: 6, background: "var(--bg-primary)", borderRadius: 99, overflow: "hidden", marginBottom: 14, border: `1px solid var(--border)` }}>
            <div style={{ height: "100%", width: `${Math.round(habDone / visibleTodayHabits.length * 100)}%`, background: "#f59e0b", borderRadius: 99, transition: "width 0.6s ease" }} />
          </div>
          ) : (
          <div style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 600, padding: "2px 0 6px" }}>{settings?.lang === "ar" ? "لسه مفيش عادات — ضيف أول عادة من تبويب العادات" : "No habits yet — add your first habit in Habits"}</div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 10 }}>
            {visibleTodayHabits.map(h => (
                <div key={h.id} onClick={() => { setSidebarSelection({ type: "habit", id: h.id }); toggleHab(h.id, todayFocusDate); }} style={{ 
                  display: "flex", alignItems: "center", gap: 10, 
                  background: focusDayHabits[h.id] ? h.color + "18" : "var(--bg-card)", 
                  border: `1px solid ${focusDayHabits[h.id] ? h.color : "var(--border)"}`, 
                  borderRadius: 10, padding: "12px 14px", cursor: "pointer", transition: "all 0.2s" 
                }}>
                  <LucideIcon name={focusDayHabits[h.id] ? "check-circle" : getHabitIcon(h.iconKey)} size={18} color={focusDayHabits[h.id] ? "#f59e0b" : (h.color || accent)} />
                  <span style={{ fontSize: "var(--font-size-sm)", fontWeight: "var(--font-weight-semibold)", color: focusDayHabits[h.id] ? "var(--text-primary)" : "var(--text-secondary)" }}>{h.name}</span>
                </div>
            ))}
          </div>
        </div>}
      </div>


      {/* ACTIVE COURSES SECTION */}
      {(() => {
        const allAvailable = [...visibleCoursesForFolder];
        (allCourses || []).forEach(c => { if ((c.folderId === null || c.folderId === "global") && !allAvailable.some(x => x.id === c.id)) allAvailable.push(c); });
        const todayCourses = allAvailable.filter(c => {
          if (!c || c.locked) return false;
          const courseMatches = c.dueDate === todayFocusDate;
          const sessionMatches = (c.sessions || []).some(s => s && s.dueDate === todayFocusDate);
          const subtaskMatches = (c.sessions || []).some(s => s && (s.subtasks || s.subs || []).some(sub => sub && sub.dueDate === todayFocusDate));
          const hasAnyDates = !!c.dueDate || (c.sessions || []).some(s => s && !!s.dueDate);
          if (hasAnyDates) return courseMatches || sessionMatches || subtaskMatches;
          return true;
        });

        const activeCourses = todayCourses.filter(c => {
          const totalSessions = (c.sessions || []).filter(Boolean).length;
          const p = progress[c.id];
          const doneSessions = Array.isArray(p) ? p.length : (p || 0);
          return totalSessions === 0 || doneSessions < totalSessions;
        });

        const completedCourses = todayCourses.filter(c => {
          const totalSessions = (c.sessions || []).filter(Boolean).length;
          const p = progress[c.id];
          const doneSessions = Array.isArray(p) ? p.length : (p || 0);
          return totalSessions > 0 && doneSessions >= totalSessions;
        });

        if (activeCourses.length === 0 && completedCourses.length === 0) return null;
        return (
          <>
            {activeCourses.length > 0 && (
              <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden" }}>
                <button 
                  onClick={() => setTodayOpen(p => ({ ...p, courses: !p.courses }))} 
                  className="classic-strip"
                  style={getHeaderStyle("#2DD4BF", "45, 212, 191")}
                >
                  <div className="strip-title" style={{ color: "#2DD4BF" }}>
                    <span>{isAr ? "كورسات نشطة" : "Active Courses"}</span>
                  </div>
                  <div className="strip-count" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>{activeCourses.length} {isAr ? "كورسات" : "courses"}</span>
                    <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.courses !== false ? "open" : ""}`} color="#2DD4BF" />
                  </div>
                </button>
                {todayOpen.courses !== false && <div style={{ padding: "10px", ...(isMobile ? {} : { paddingInlineStart: 0 }) }}>{activeCourses.map(renderCourseCard)}</div>}
              </div>
            )}

            {completedCourses.length > 0 && (
              <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden", opacity: 0.8 }}>
                <button 
                  onClick={() => setTodayOpen(p => ({ ...p, completedCourses: !p.completedCourses }))} 
                  className="classic-strip"
                  style={getHeaderStyle("var(--accent-green)", "16, 185, 129")}
                >
                  <div className="strip-title" style={{ color: "var(--accent-green)" }}>
                    <span>{isAr ? "كورسات مكتملة" : "Completed Courses"}</span>
                  </div>
                  <div className="strip-count" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span>{completedCourses.length} {isAr ? "تم" : "done"}</span>
                    <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.completedCourses ? "open" : ""}`} color="var(--accent-green)" />
                  </div>
                </button>
                {todayOpen.completedCourses && <div style={{ padding: "10px", ...(isMobile ? {} : { paddingInlineStart: 0 }) }}>{completedCourses.map(renderCourseCard)}</div>}
              </div>
            )}
          </>
        );
      })()}

      {/* COMPLETED TASKS SECTION (Reordered to Bottom) */}
      {!!todayCompletedTasks.length && (
        <div style={{ background: "transparent", marginBottom: 24, overflow: "hidden", opacity: 0.8 }}>
          <button 
            onClick={() => setTodayOpen(p => ({ ...p, completed: !p.completed }))} 
            className="classic-strip"
            style={getHeaderStyle("var(--text-muted)", "100, 116, 139")}
          >
            <div className="strip-title" style={{ color: "var(--text-muted)" }}>
              <span>{isAr ? "المهام المكتملة" : `Completed Tasks`}</span>
            </div>
            <div className="strip-count" style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span>{todayCompletedTasks.length} {isAr ? "تم" : "done"}</span>
              <LucideIcon name="chevron-down" size={16} className={`chevron-icon ${todayOpen.completed ? "open" : ""}`} color="var(--text-muted)" />
            </div>
          </button>
          
          {todayOpen.completed && (
            <div style={{ padding: "12px", ...(isMobile ? {} : { paddingInlineStart: 0 }), display: "flex", flexDirection: "column", gap: 8 }}>
              {completedShown.map(task => {
                const folder = (folders || []).find(f => f.id === task.folderId);
                return (
                  <div key={`done_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ 
                    display: "flex", alignItems: "center", gap: 10, padding: "12px 16px", 
                    background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 10, 
                    opacity: 0.6, cursor: "pointer", transition: "all 0.2s" 
                  }} onMouseEnter={e => e.currentTarget.style.opacity = "1"} onMouseLeave={e => e.currentTarget.style.opacity = "0.6"}>
                    <button onClick={(e) => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: 8, border: "2px solid #10b981", background: "#10b981", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 0 8px #10b98144" }}>
                      <LucideIcon name="check" size={14} strokeWidth={4} />
                    </button>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "var(--font-size-base)", fontWeight: "var(--font-weight-semibold)", textDecoration: "line-through", color: "var(--text-muted)" }}>{task.title}</div>
                      <div style={{ fontSize: 11, color: "var(--text-muted)", marginTop: 2 }}>{folder?.name || "My Life"} • {t[task.taskType] || task.taskType}</div>
                    </div>
                  </div>
                );
              })}
            {todayCompletedTasks.length > completedShown.length && (
              <div role="group" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, flexWrap: "wrap", padding: "10px 0", color: "var(--text-muted)", fontSize: 12 }}>
                <span>{isAr ? `عرض ${completedShown.length} من ${todayCompletedTasks.length}` : `Showing ${completedShown.length} of ${todayCompletedTasks.length}`}</span>
                <button type="button" onClick={() => setCompletedLimit(c => Math.min(todayCompletedTasks.length, c + 40))} style={{ padding: "6px 14px", borderRadius: 10, border: "1px solid var(--border)", background: "var(--bg-card)", color: "var(--text-primary)", cursor: "pointer", fontSize: 12, fontWeight: 700 }}>{isAr ? "عرض المزيد" : "Load more"}</button>
                <button type="button" onClick={() => setCompletedLimit(todayCompletedTasks.length)} style={{ padding: "6px 14px", borderRadius: 10, border: `1px solid ${accent}66`, background: "transparent", color: accent, cursor: "pointer", fontSize: 12, fontWeight: 700 }}>{isAr ? `عرض الكل (${todayCompletedTasks.length})` : `Show all (${todayCompletedTasks.length})`}</button>
              </div>
            )}
            </div>
          )}
        </div>
      )}

      {/* Mobile only: today's two rings in a bottom sheet behind the stats
          icon above (on desktop these rings live in the side QuickPanel).
          Same components, same numbers: % inside, name below, empty = —. */}
      {isMobile && statsSheetOpen && createPortal(
        <div
          data-testid="today-stats-sheet"
          role="dialog"
          aria-modal="true"
          aria-label={isAr ? "إحصائيات اليوم" : "Today's stats"}
          onClick={() => setStatsSheetOpen(false)}
          style={{ position: "fixed", inset: 0, zIndex: 320, background: "rgba(2, 6, 17, 0.62)", display: "flex", alignItems: "flex-end", justifyContent: "center" }}
        >
          <div
            className="stride-stats-sheet"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "100%", maxWidth: 560, maxHeight: "86dvh", overflowY: "auto", background: cs.bg || cs.card, borderTop: `1px solid ${cs.border}`, borderRadius: "22px 22px 0 0", padding: "10px 14px calc(18px + env(safe-area-inset-bottom, 0px))", boxSizing: "border-box" }}
          >
            <div style={{ width: 44, height: 5, borderRadius: 99, background: cs.border, margin: "2px auto 10px" }} />
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
              <div style={{ fontSize: 16, fontWeight: 900, color: cs.text }}>{isAr ? "إحصائيات اليوم" : "Today's stats"}</div>
              <button
                type="button"
                data-testid="today-stats-close"
                aria-label={isAr ? "إغلاق" : "Close"}
                onClick={() => setStatsSheetOpen(false)}
                style={{ width: 40, height: 40, minWidth: 40, borderRadius: 12, border: `1px solid ${cs.border}`, background: cs.card, color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", WebkitTapHighlightColor: "transparent" }}
              >
                <LucideIcon name="x" size={18} />
              </button>
            </div>
            <div className="stride-today-stats" data-testid="today-mobile-stats">
          <DailyFocusOrbit
            tasks={(tasks || []).filter(x => x.dueDate === todayDateKey)}
            courses={visibleCoursesForFolder || []}
            progress={progress || {}}
            accent={accent}
            isAr={isAr}
            isLight={!!cs?.isLight}
            t={t}
          />
          {(() => {
            const total = (visibleTodayHabits || []).length;
            const done = habDone || 0;
            const pct = total > 0 ? Math.round((done / total) * 100) : null;
            const r = 52, c = 2 * Math.PI * r;
            const color = cs?.isLight ? "#b45309" : "#f59e0b";
            return (
              <div className="stride-ring-card" style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 16, padding: "16px 12px 12px", display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                <div className="stride-ring-wrap" style={{ position: "relative", width: 128, height: 128 }}>
                  <svg width="128" height="128" viewBox="0 0 128 128">
                    <circle cx="64" cy="64" r={r} fill="none" stroke={cs.border} strokeWidth="11" />
                    {pct !== null && (
                      <circle cx="64" cy="64" r={r} fill="none" stroke={color} strokeWidth="11" strokeLinecap="round"
                        strokeDasharray={c} strokeDashoffset={c - (c * pct) / 100}
                        transform="rotate(-90 64 64)" />
                    )}
                  </svg>
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 900, color: cs.text, fontVariantNumeric: "tabular-nums" }}>
                    {pct === null ? "—" : `${pct}%`}
                  </div>
                </div>
                <div style={{ fontSize: 13, fontWeight: 700, color: cs.muted }}>
                  {isAr ? "عادات اليوم" : "Daily Habits"}{total > 0 ? ` · ${done} / ${total}` : ""}
                </div>
              </div>
            );
          })()}
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

