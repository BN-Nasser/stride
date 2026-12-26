import { clearSyncBaselines } from "@stride/shared";
import SyncScopeCard from "./SyncScopeCard";
import CloudSyncCard from "./CloudSyncCard";
import DriveSyncCard from "./DriveSyncCard";
import AiAssistantsCard from "./AiAssistantsCard";
import BackupTab from "./BackupTab";
import TaskDefaultsCard from "./TaskDefaultsCard";
import TagManager from "../../components/tags/TagManager";
import ImportCard from "./ImportCard";
import FocusPresetsCard from "./FocusPresetsCard";
import AmbientSoundsCard from "./AmbientSoundsCard";
import QuotesSettingsCard from "./QuotesSettingsCard";
import { setShareTargetEnabled } from "../../mobile/shareTarget";
import CalendarColorsCard from "./CalendarColorsCard";
import ModulesCard from "./ModulesCard";
import AccountDeletionCard from "./AccountDeletionCard";
import CaptureShortcutRow from "./CaptureShortcutRow";
import { freezeStorageForReset, drainPendingWrites } from "../../hooks/useStorage";
import OfflineEmojiDownload from "../../components/common/OfflineEmojiDownload";
import React, { useState, useEffect } from "react";
import { SettingsGlyph } from "../../components/icons/Icons";
import { BackgroundCropModal } from "../../components/BackgroundCropModal";
import { BackgroundPickerTabs } from "./BackgroundPickerTabs";
import { fmtDateTime } from "../../utils/timeDisplay";
import { useHijriSettings, setHijriSettings } from "../../hooks/hijriSettings";
import { useGcalLink, saveGcalLink, clearGcalLink } from "../../hooks/gcalLink";
import { getBackgroundPreviewStyle, SCENIC_BACKGROUND_STYLES, BACKGROUND_GROUPS, DEFAULT_SOUNDS } from "../../config/backgrounds";
import { THEMES, ACCENTS, FONTS, BG_STYLES } from "../../config/appData";
import { TabIcon, LucideIcon } from "../../components/icons/Icons";
import { readLocalFirebaseEnv, saveLocalFirebaseEnv } from "../../auth/firebaseKeys.js";
import { Glyph } from "../../components/common/Glyph";
import ReminderQuietRow from "./ReminderQuietRow";
import { ResizeHandle, usePanelWidth } from "../../components/common/ResizeHandle";
import ReviewNudgeRow from "./ReviewNudgeRow";
import OwnerPanel from "./OwnerPanel";
import { db } from "../../auth/firebase";
import { readOwnerClaim } from "../../utils/ownerClient";

// ═══════════════════════════════════════════════════════════════
// SETTINGS PANEL
// ═══════════════════════════════════════════════════════════════

// One title per tab: the tab header names the tab, so a section that repeats
// that same name renders no second header.
const PRIMARY_SECTION_TITLES = {
  smartlist: ["Smart Track", "المسارات الذكية"],
  backup: ["Backup", "النسخ الاحتياطي"],
  notifications: ["Notifications", "الإشعارات"],
  datetime: ["Date & Time", "التاريخ والوقت"],
  integrations: ["Integrations & Import", "الدمج والاستيراد"],
  collaborate: ["Collaborate", "التعاون"],
  shortcuts: ["Shortcuts", "الاختصارات"],
  about: ["About", "حول"],
  account: ["Account & Sync", "الحساب والمزامنة"],
  focus: ["Focus & Sounds", "التركيز والأصوات"],
  features: ["Tasks & Tracks", "المهام والمسارات"],
  owner: ["Owner", "المالك"],
};

export const Section = ({ title, children, group = "appearance", icon = "more", settingsTab, bg, accent, isMobile, wide = false }) => {
  if (settingsTab !== group) return null;
  const hideHeader = (PRIMARY_SECTION_TITLES[group] || []).includes(title);
  return (
    <section className="section-card" aria-label={title} style={{ background: bg.card, border: "none", borderRadius: 0, padding: 0, minWidth: 0, gridColumn: wide ? "1 / -1" : undefined }}>
      {!hideHeader && (
        <header style={{ display: "flex", alignItems: "center", gap: 8, padding: "12px 14px 10px" }}>
          <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", color: accent }}>
            <SettingsGlyph icon={icon} size={15} color={accent} />
          </span>
          <h3 style={{ margin: 0, fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.text }}>{title}</h3>
        </header>
      )}
      {children}
    </section>
  );
};

// Compact label/value row + stat tiles used to fill low-content tabs with
// real counts and status (no explanatory sentences).
const InfoRow = ({ label, value, bg, accent }) => (
  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, minHeight: 38, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 10px" }}>
    <span style={{ fontSize: 13, color: bg.text, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
    <span style={{ fontSize: 13, fontWeight: 800, color: accent || bg.text, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{value}</span>
  </div>
);
const StatTiles = ({ items, bg, accent, cols = 4 }) => (
  <div style={{ display: "grid", gridTemplateColumns: `repeat(auto-fit,minmax(120px,1fr))`, gap: 8 }}>
    {items.map(item => (
      <div key={item.label} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px 11px" }}>
        <div style={{ fontSize: 10, color: bg.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>{item.label}</div>
        <div style={{ fontSize: 19, fontWeight: 900, color: accent, fontVariantNumeric: "tabular-nums", lineHeight: 1.25 }}>{item.value}</div>
      </div>
    ))}
  </div>
);

const MiniAppPreview = ({ th }) => {
  return (
    <div style={{ width: "100%", height: "100%", background: th.bg, display: "flex", borderRadius: 8, overflow: "hidden", border: `1px solid ${th.border}55` }}>
      {/* Mini Sidebar */}
      <div style={{ width: "20%", height: "100%", background: th.surface, borderRight: `1px solid ${th.border}55`, padding: "4px" }}>
        <div style={{ width: "100%", height: 3, background: th.accent, borderRadius: 2, marginBottom: 4, opacity: 0.6 }} />
        <div style={{ width: "60%", height: 2, background: th.muted, borderRadius: 1, marginBottom: 2, opacity: 0.3 }} />
        <div style={{ width: "80%", height: 2, background: th.muted, borderRadius: 1, marginBottom: 2, opacity: 0.3 }} />
        <div style={{ width: "70%", height: 2, background: th.muted, borderRadius: 1, marginBottom: 2, opacity: 0.3 }} />
      </div>
      {/* Mini Content */}
      <div style={{ flex: 1, height: "100%", padding: "4px", display: "flex", flexDirection: "column", gap: 3 }}>
        <div style={{ width: "30%", height: 3, background: th.text, borderRadius: 2, opacity: 0.4 }} />
        <div style={{ width: "100%", height: 14, background: th.card, borderRadius: 3, border: `1px solid ${th.border}44` }} />
        <div style={{ display: "flex", gap: 3 }}>
           <div style={{ flex: 1, height: 18, background: th.card, borderRadius: 3, border: `1px solid ${th.border}44` }} />
           <div style={{ flex: 1, height: 18, background: th.card, borderRadius: 3, border: `1px solid ${th.border}44` }} />
        </div>
        <div style={{ width: "100%", height: 8, background: th.card, borderRadius: 3, border: `1px solid ${th.border}44` }} />
      </div>
    </div>
  );
};

export function SettingsPanel({
  onExportBackup,
  onParseBackup,
  onApplyBackup,
  onBuildBackupText,
  tasks,
  setTasks,
  isMobile = typeof window !== "undefined" && window.innerWidth < 900,
  settings,
  setSettings,
  icons,
  setIcons,
  iconLibrary,
  setIconLibrary,
  courses,
  notes,
  habits,
  folders,
  onAddFolder,
  onRenameFolder,
  onDeleteFolder,
  graphSettings,
  setGraphSettings,
  t,
  bg,
  accent,
  user,
  configured,
  authError,
  onSignIn,
  onSignInGithub,
  onEmailAuth,
  onResetPassword,
  onLogout,
  cloudSync,
  isDemoMode,
  navCatalog,
  bottomNavOrder,
  bottomNavVisible,
  sideNavOrder,
  sideNavVisible,
  sideNavPosition,
  railCatalog,
  railOrder,
  railVisible,
  notificationLog,
  onClearNotificationLog,
  onOpenNotificationCenter,
  preferredTab,
  onExitSettings,
  iconTarget,
  setIconTarget,
  GRAPH_SETTINGS_DEFAULT,
}) {
  const viewportW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const hijri = useHijriSettings();
  const gcal = useGcalLink();
  const [gcalDraft, setGcalDraft] = useState("");
  const [gcalBusy, setGcalBusy] = useState(false);
  const compactSettingsLayout = viewportW < 980;
  const [settingsRailW, setSettingsRailW] = usePanelWidth(settings, setSettings, "settingsRail");
  const extraWideSettingsLayout = viewportW >= 1600;
  const [backupMsg, setBackupMsg] = useState("");
  const [resetConfirm, setResetConfirm] = useState(false);
  const [newIcon, setNewIcon] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [showSetupHint, setShowSetupHint] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailMode, setEmailMode] = useState("signin");
  const [emailVal, setEmailVal] = useState("");
  const [emailPw, setEmailPw] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);
  const [emailNote, setEmailNote] = useState({ ok: false, text: "" });
  const submitEmail = async (e) => {
    e?.preventDefault?.();
    if (emailBusy || !onEmailAuth) return;
    setEmailBusy(true);
    setEmailNote({ ok: false, text: "" });
    const r = await onEmailAuth(emailMode, emailVal, emailPw);
    setEmailBusy(false);
    if (!r.ok) setEmailNote({ ok: false, text: r.message });
    else setEmailPw("");
  };
  const submitReset = async () => {
    if (emailBusy || !onResetPassword) return;
    setEmailBusy(true);
    const r = await onResetPassword(emailVal);
    setEmailBusy(false);
    setEmailNote({ ok: r.ok, text: r.message });
  };
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [fbLocal, setFbLocal] = useState(() => readLocalFirebaseEnv());
  const [showFirebaseKeyForm, setShowFirebaseKeyForm] = useState(false);
  const [settingsTab, setSettingsTab] = useState("appearance");
  const [isOwner, setIsOwner] = useState(false);
  useEffect(() => {
    let alive = true;
    if (!user) { setIsOwner(false); return undefined; }
    readOwnerClaim(user).then((owner) => { if (alive) setIsOwner(owner); }).catch(() => { if (alive) setIsOwner(false); });
    return () => { alive = false; };
  }, [user?.uid]);
  useEffect(() => {
    if (settingsTab === "owner" && !isOwner) setSettingsTab("account");
  }, [settingsTab, isOwner]);
  const [bgQuery, setBgQuery] = useState("");
  const [cropSource, setCropSource] = useState("");
  const [bgDragId, setBgDragId] = useState(null);
  const [appVersion, setAppVersion] = useState("desktop");
  const graphPrefs = { ...GRAPH_SETTINGS_DEFAULT, ...graphSettings };
  const customBackgrounds = Array.isArray(settings.customBackgrounds) ? settings.customBackgrounds.filter(Boolean) : [];
  const customBackgroundMap = new Map(customBackgrounds.map(item => [item.id, item]));
  const backgroundLookup = new Map([...BG_STYLES, ...SCENIC_BACKGROUND_STYLES, ...customBackgrounds].map(s => [s.id, s]));

  useEffect(() => {
    let cancelled = false;
    const loadVersion = async () => {
      try {
        const v = await window?.strideDesktop?.getVersion?.();
        if (!cancelled && typeof v === "string" && v.trim()) {
          setAppVersion(v.trim());
        }
      } catch {
        // Keep fallback value when Electron bridge is unavailable.
      }
    };
    loadVersion();
    return () => {
      cancelled = true;
    };
  }, []);

  const moveNavItem = (list, id, dir) => {
    const idx = list.indexOf(id);
    if (idx < 0) return list;
    const nextIdx = dir === "up" ? Math.max(0, idx - 1) : Math.min(list.length - 1, idx + 1);
    if (nextIdx === idx) return list;
    const next = [...list];
    [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
    return next;
  };

  const toggleNavItem = (key, ids, id) => {
    const exists = ids.includes(id);
    if (exists && ids.length <= 1) return;
    const next = exists ? ids.filter(x => x !== id) : [...ids, id];
    setSettings(p => ({ ...p, [key]: next }));
  };

  const [dragNavKey, setDragNavKey] = useState(null);
  const [dragNavId, setDragNavId] = useState(null);

  useEffect(() => {
    const onUp = () => { setDragNavKey(null); setDragNavId(null); };
    window.addEventListener("pointerup", onUp);
    return () => window.removeEventListener("pointerup", onUp);
  }, []);

  const handleNavPointerEnter = (key, hoveredId) => {
    if (dragNavKey === key && dragNavId && dragNavId !== hoveredId) {
      setSettings(p => {
        const arr = [...(p[key] || [])];
        const fi = arr.indexOf(dragNavId);
        const ti = arr.indexOf(hoveredId);
        if (fi < 0 || ti < 0) return p;
        const [m] = arr.splice(fi, 1);
        arr.splice(ti, 0, m);
        return { ...p, [key]: arr };
      });
    }
  };

  const orderedBottom = (bottomNavOrder || []).map(id => navCatalog.find(x => x.id === id)).filter(Boolean);
  const orderedSide = (sideNavOrder || []).map(id => navCatalog.find(x => x.id === id)).filter(Boolean);
  const orderedRail = (railOrder || []).map(id => (railCatalog || []).find(x => x.id === id)).filter(Boolean);

  useEffect(() => {
    if (preferredTab && preferredTab !== settingsTab) setSettingsTab(preferredTab);
  }, [preferredTab]);

  const handleCopyEnvTemplate = async () => {
    const text = [
      "VITE_FIREBASE_API_KEY=your_api_key",
      "VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com",
      "VITE_FIREBASE_PROJECT_ID=your_project_id",
      "VITE_FIREBASE_APP_ID=your_app_id",
    ].join("\n");
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 1400);
    } catch { }
  };

  const handleProfileFileChange = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = ev => {
      const src = String(ev.target?.result || "");
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const sw = img.width;
        const sh = img.height;
        const side = Math.min(sw, sh);
        const sx = Math.floor((sw - side) / 2);
        const sy = Math.floor((sh - side) / 2);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        const data = canvas.toDataURL("image/jpeg", 0.9);
        setSettings(p => ({ ...p, profileAvatarUrl: data }));
      };
      img.src = src;
    };
    rd.readAsDataURL(f);
  };

  const handleBackgroundUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !String(file.type || "").startsWith("image/")) return;
    const rd = new FileReader();
    rd.onload = ev => {
      const src = String(ev.target?.result || "");
      if (src) setCropSource(src);
    };
    rd.readAsDataURL(file);
  };

  const handleSoundUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !String(file.type || "").startsWith("audio/")) return;
    const rd = new FileReader();
    rd.onload = ev => {
      const src = String(ev.target?.result || "");
      if (src) {
        const nextId = `custom_sound_${Date.now()}`;
        setSettings(prev => {
          const existing = Array.isArray(prev.customSounds) ? prev.customSounds : [];
          const idx = existing.length + 1;
          const nextLabel = settings.lang === "ar" ? `صوت ${idx}` : `Sound ${idx}`;
          const nextItem = { id: nextId, label: file.name.slice(0, 16) || nextLabel, labelAr: settings.lang === "ar" ? `صوت ${idx}` : nextLabel, src };
          return { ...prev, customSounds: [...existing, nextItem].slice(-20) };
        });
      }
    };
    rd.readAsDataURL(file);
  };

  const removeCustomSound = (id) => {
    setSettings(prev => {
      const existing = Array.isArray(prev.customSounds) ? prev.customSounds : [];
      return { ...prev, customSounds: existing.filter(s => s.id !== id) };
    });
  };

  const playPreview = (src) => {
    if (!src) return;
    const a = new Audio(src);
    a.play().catch(()=>{});
  };

  const saveCroppedBackground = (dataUrl) => {
    const nextId = `custom_bg_${Date.now()}`;
    setSettings(prev => {
      const existing = Array.isArray(prev.customBackgrounds) ? prev.customBackgrounds : [];
      const idx = existing.length + 1;
      const nextLabel = settings.lang === "ar" ? `خلفية ${idx}` : `Custom ${idx}`;
      const nextItem = {
        id: nextId,
        label: nextLabel,
        labelAr: settings.lang === "ar" ? `خلفية ${idx}` : nextLabel,
        image: dataUrl,
        isCustom: true,
      };
      return {
        ...prev,
        customBackgrounds: [...existing, nextItem].slice(-16),
        bgStyle: nextId,
      };
    });
    setCropSource("");
  };

  const removeCustomBackground = (id) => {
    setSettings(prev => {
      const current = Array.isArray(prev.customBackgrounds) ? prev.customBackgrounds : [];
      const next = current.filter(item => item?.id !== id);
      const nextStyle = prev.bgStyle === id ? (next[0]?.id || "circuit") : prev.bgStyle;
      return { ...prev, customBackgrounds: next, bgStyle: nextStyle };
    });
  };

  const moveCustomBackground = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    setSettings(prev => {
      const current = Array.isArray(prev.customBackgrounds) ? prev.customBackgrounds : [];
      return { ...prev, customBackgrounds: reorderByIds(current, fromId, toId) };
    });
  };


  const settingsTabs = [
    { id: "account", icon: "account", label: settings.lang === "ar" ? "الحساب والمزامنة" : "Account & Sync" },
    { id: "notifications", icon: "notifications", label: settings.lang === "ar" ? "الإشعارات" : "Notifications" },
    { id: "focus", icon: "datetime", label: settings.lang === "ar" ? "التركيز والأصوات" : "Focus & Sounds" },
    { id: "appearance", icon: "appearance", label: settings.lang === "ar" ? "المظهر" : "Appearance" },
    { id: "datetime", icon: "datetime", label: settings.lang === "ar" ? "التاريخ والوقت" : "Date & Time" },
    { id: "features", icon: "features", label: settings.lang === "ar" ? "المهام والمسارات" : "Tasks & Tracks" },
    { id: "smartlist", icon: "smartlist", label: settings.lang === "ar" ? "المسارات الذكية" : "Smart Tracks" },
    { id: "backup", icon: "cloud", label: settings.lang === "ar" ? "النسخ الاحتياطي" : "Backup" },
    { id: "integrations", icon: "integrations", label: settings.lang === "ar" ? "الدمج والاستيراد" : "Integrations & Import" },
    { id: "collaborate", icon: "collaborate", label: settings.lang === "ar" ? "التعاون" : "Collaborate" },
    { id: "shortcuts", icon: "shortcuts", label: settings.lang === "ar" ? "الاختصارات" : "Shortcuts" },
    { id: "more", icon: "more", label: settings.lang === "ar" ? "المزيد" : "More" },
    ...(isOwner ? [{ id: "owner", icon: "shield", label: settings.lang === "ar" ? "المالك" : "Owner" }] : []),
    { id: "about", icon: "about", label: settings.lang === "ar" ? "حول" : "About" },
  ];
  const tabMeta = settingsTabs.find(tb => tb.id === settingsTab);
  // Rail counts = the named setting groups rendered in each tab below.
  const tabGroups = {
    account: ["cloud-sync", "sign-in", "sync-scope", "capture-shortcut", "profile", "account-deletion"],
    notifications: ["quiet-hours", "review-nudge", "alerts", "times", "channels", "sound-library"],
    focus: ["presets", "ambient-sounds"],
    appearance: ["language", "navigation", "theme", "accent", "background", "font", "quotes", "share-to-reading"],
    datetime: ["date-time", "hijri", "preview", "calendar-colours"],
    features: ["task-defaults", "tags", "modules", "icon-mode", "icon-style", "task-behaviour", "folders", "icon-library", "custom-icons"],
    smartlist: ["today", "next-7-days", "due-soon", "high-priority", "pinned", "repeating", "smart-quick-add"],
    backup: ["backup", "copies", "data"],
    integrations: ["calendar-providers", "google-calendar-link", "integrate-providers", "ai-assistants", "import"],
    collaborate: ["account", "sharing-members", "activities-history", "lists", "activity"],
    shortcuts: ["palette", "undo", "sync", "quick-add", "capture", "redo", "print", "move-subtask", "enter", "escape"],
    more: ["graph-settings", "data-summary", "danger-zone"],
    about: ["product", "version", "status", "data", "links", "licences", "offline-emoji"],
    owner: ["users", "quota", "announcement", "feature-flags", "blocked", "audit-log"],
  };
  const tabCount = (id) => (tabGroups[id] || []).length;
  const isAr = settings.lang === "ar";
  const syncText = !user
    ? (isAr ? "محلي على هذا الجهاز" : "Local on this device")
    : cloudSync?.status === "saving" ? (isAr ? "جارٍ المزامنة…" : "Syncing…")
    : cloudSync?.status === "error" ? (isAr ? "لم تتم المزامنة" : "Not synced")
    : cloudSync?.status === "conflict" ? (isAr ? "المزامنة متوقفة" : "Sync paused")
    : (isAr ? "متزامن" : "Synced");
  const syncColor = !user ? bg.muted : cloudSync?.status === "error" ? "#dc2626" : cloudSync?.status === "conflict" ? "#d97706" : "#16a34a";
  const plusFeatureList = [
    "Subscribe Calendar",
    "Calendar",
    "Mini Calendar",
    "More Tracks & Tasks",
    "Filters",
    "Reminder for Check Items",
    "Multiple Reminders (up to 5)",
    "Upload more and larger attachments",
    "More Sharing Members",
    "List & Task Activities",
    "Advanced Search",
  ];
  const calendarProviders = [
    { id: "google_calendar", icon: "calendar", name: "Google Calendar" },
    { id: "outlook_calendar", icon: "calendar", name: "Outlook Calendar" },
    { id: "exchange_calendar", icon: "integrations", name: "Exchange Calendar" },
    { id: "icloud_calendar", icon: "cloud", name: "iCloud Calendar" },
    { id: "caldav", icon: "integrations", name: "CalDAV" },
    { id: "holidays", icon: "calendar", name: "Holidays" },
    { id: "url_calendar", icon: "link", name: "URL" },
  ];
  const integrateProviders = [
    { id: "integrate_google", icon: "calendar", name: "Google Calendar" },
    { id: "integrate_notion", icon: "features", name: "Notion" },
    { id: "integrate_zapier", icon: "plus", name: "Zapier" },
    { id: "integrate_ifttt", icon: "integrations", name: "IFTTT" },
  ];
  const connectedServices = settings.connectedServices || {};
  const activeBgStyle = backgroundLookup.get(settings.bgStyle) || BG_STYLES[0];
  const normalizedBgQuery = bgQuery.trim().toLowerCase();
  const groupedBackgrounds = [
    ...(customBackgrounds.length ? [{ id: "custom", title: "My Uploads", titleAr: "خلفياتي", ids: customBackgrounds.map(item => item.id) }] : []),
    ...BACKGROUND_GROUPS,
  ];
  const filteredBackgroundGroups = groupedBackgrounds.map(group => {
    const entries = group.ids
      .map(id => backgroundLookup.get(id))
      .filter(Boolean)
      .filter(item => {
        if (!normalizedBgQuery) return true;
        const hay = `${item.id} ${item.label || ""} ${item.labelAr || ""}`.toLowerCase();
        return hay.includes(normalizedBgQuery);
      });
    return { ...group, entries };
  }).filter(group => group.entries.length > 0);

  // Real data for the low-content tabs (counts equal the rows behind them).
  const noteList = Array.isArray(notes) ? notes : (notes?.notes || []);
  const openTasksList = (tasks || []).filter(x => !x.done);
  const dataCounts = [
    { label: isAr ? "مهام" : "Tasks", value: (tasks || []).length },
    { label: isAr ? "مفتوحة" : "Open", value: openTasksList.length },
    { label: isAr ? "كورسات" : "Courses", value: (courses || []).length },
    { label: isAr ? "عادات" : "Habits", value: (habits || []).length },
    { label: isAr ? "ملاحظات" : "Notes", value: noteList.length },
    { label: isAr ? "مسارات" : "Tracks", value: (folders || []).length },
    { label: isAr ? "إشعارات" : "Notices", value: (notificationLog || []).length },
    { label: isAr ? "أيقونات" : "Icons", value: (iconLibrary || []).length },
  ];
  const [globalShortcuts, setGlobalShortcuts] = useState({ capture: null, quickAdd: null });
  useEffect(() => {
    let on = true;
    const read = async (api) => { try { return api?.getStatus ? await api.getStatus() : null; } catch { return null; } };
    (async () => {
      const capture = await read(typeof window !== "undefined" ? window.strideCapture : null);
      const quickAdd = await read(typeof window !== "undefined" ? window.strideQuickAdd : null);
      if (on) setGlobalShortcuts({ capture, quickAdd });
    })();
    return () => { on = false; };
  }, [settingsTab]);

  return (
    <div className="settings-plus-root" style={{ paddingBottom: 0, display: "grid", gridTemplateColumns: compactSettingsLayout ? "1fr" : (sideNavPosition === "right" ? `minmax(0,1fr) ${settingsRailW}px` : `${settingsRailW}px minmax(0,1fr)`), gap: 0, alignItems: "start", width: "100%" }}>
      <style>{`
        .settings-plus-root button {
          transition: all 180ms ease;
        }
        .settings-plus-root input,
        .settings-plus-root select,
        .settings-plus-root textarea {
          box-shadow: 0 1px 0 rgba(255,255,255,0.03) inset;
          border-radius: 10px;
          min-height: 36px;
        }
        .settings-plus-root input[type="checkbox"] {
          width: 16px;
          height: 16px;
          accent-color: ${accent};
        }
        /* Flush level: inner cards sit on the same plane as the section,
           rail and window edge - square, no inset margin. */
        .settings-plus-root .section-card {
          padding: 0 !important;
        }
        .settings-plus-root .section-card div {
          border-radius: 0 !important;
        }
        /* Card-like rows are often <button>s; square them too. Colour
           swatches (50% radius) stay round. */
        .settings-plus-root .section-card button:not([style*="border-radius: 50%"]),
        .settings-plus-root .section-card input,
        .settings-plus-root .section-card select,
        .settings-plus-root .section-card textarea,
        .settings-plus-root .section-card label {
          border-radius: 0 !important;
        }
        .settings-plus-root .section-card > div {
          margin-inline: 0 !important;
          margin-top: 0 !important;
          margin-bottom: 0 !important;
        }
        .settings-plus-root .section-card > div:not([style*="background"]):not([style*="display: grid"]):not([style*="display: flex"]) {
          padding-inline: 14px;
        }
      `}</style>
      {/* SettingsPanel content continues below, IconPicker moved to global level */}
      {cropSource && <BackgroundCropModal src={cropSource} bg={bg} accent={accent} lang={settings.lang} onCancel={() => setCropSource("")} onSave={saveCroppedBackground} isMobile={isMobile} />}

      <nav className="settings-nav" aria-label={isAr ? "تبويبات الإعدادات" : "Settings tabs"} style={{ position: compactSettingsLayout ? "static" : "sticky", top: 0, gridColumn: compactSettingsLayout ? undefined : (sideNavPosition === "right" ? 2 : 1), display: "flex", flexDirection: "column", background: bg.surface, border: "none", borderInlineEnd: `1px solid ${bg.border}`, borderRadius: 0, padding: 0, height: compactSettingsLayout ? "auto" : "calc(100dvh - 57px)", overflowY: "auto" }}>
        {!compactSettingsLayout && <ResizeHandle name="settingsRail" width={settingsRailW} onWidthChange={setSettingsRailW} edge={sideNavPosition === "right" ? "inline-start" : "inline-end"} isAr={isAr} color={bg.border} accent={accent} inset={0} />}
        <button type="button" data-testid="settings-exit" onClick={() => onExitSettings && onExitSettings()}
          aria-label={isAr ? "عودة إلى الرئيسية" : "Back to Home"}
          style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 36, padding: "7px 12px", borderRadius: 0, border: "none", borderBottom: `1px solid ${bg.border}`, background: "transparent", color: bg.text, cursor: "pointer", fontSize: 13, fontWeight: 700, fontFamily: "inherit", textAlign: "start" }}>
          <LucideIcon name={isAr ? "arrow-right" : "arrow-left"} size={16} color={accent} />
          <LucideIcon name="home" size={16} color={accent} />
          <span>{isAr ? "الرئيسية" : "Home"}</span>
        </button>
        <div style={{ fontSize: 11, color: bg.muted, padding: "10px 12px 6px", fontWeight: 700, letterSpacing: 1, textTransform: "uppercase" }}>{settings.lang === "ar" ? "الإعدادات" : "Settings"}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "7px 12px", background: bg.surface, borderBottom: `1px solid ${bg.border}cc`, borderRadius: 0 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, overflow: "hidden", border: `1px solid ${bg.border}`, background: bg.card, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: bg.muted }}>
            {(settings.profileAvatarUrl || user?.photoURL) ? <img src={(settings.profileAvatarUrl || user?.photoURL)} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : ((settings.profileDisplayName || user?.displayName || "U").slice(0, 1).toUpperCase())}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{settings.profileDisplayName || user?.displayName || "Stride User"}</div>
            <div style={{ fontSize: 9, color: bg.muted }}>{settings.lang === "ar" ? "تخصيص سريع" : "Quick profile"}</div>
          </div>
        </div>
        <div className="settings-tabs-list" style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          {settingsTabs.map(tab => {
            const active = settingsTab === tab.id;
            return (
              <button key={`settab_${tab.id}`} type="button" aria-current={active ? "page" : undefined} onClick={() => setSettingsTab(tab.id)} style={{ textAlign: "start", padding: "6px 12px", borderRadius: 0, minHeight: 34, border: "none", background: active ? accent + "1c" : "transparent", color: active ? bg.text : bg.muted, cursor: "pointer", fontFamily: "inherit" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", color: active ? accent : bg.muted, flexShrink: 0 }}>
                    <SettingsGlyph icon={tab.icon} size={15} color={active ? accent : bg.muted} />
                  </span>
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: active ? 700 : 600 }}>{tab.label}</span>
                  <span style={{ fontSize: 11, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{tabCount(tab.id)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </nav>

      <div data-testid="settings-content" style={{ gridColumn: compactSettingsLayout ? undefined : (sideNavPosition === "right" ? 1 : 2), display: "grid", gridTemplateColumns: viewportW > 1200 ? "repeat(2,minmax(0,1fr))" : "minmax(0,1fr)", gap: 1, alignItems: "start", alignContent: "start", background: bg.border, border: "none", borderRadius: 0, padding: 0, minWidth: 0 }}>

        <div style={{ gridColumn: "1 / -1", display: "flex", alignItems: "baseline", gap: 8, background: bg.card, padding: "10px 14px" }}>
          <span style={{ fontSize: 17, fontWeight: 800, color: bg.text }}>{tabMeta ? tabMeta.label : ""}</span>
          <span style={{ fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{tabCount(settingsTab)}</span>
        </div>

        {isOwner && (
          <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "المالك" : "Owner"} group="owner" wide icon="shield">
            <OwnerPanel db={db} user={user} isOwner={isOwner} ar={isAr} bg={bg} accent={accent} />
          </Section>
        )}

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "المسارات الذكية" : "Smart Track"} group="smartlist" wide icon="smartlist">
          {(() => {
            const dayKey = (offset) => { const d = new Date(); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
            const todayKey = dayKey(0);
            const tracks = [
              { key: "Today", label: isAr ? "اليوم" : "Today", rows: openTasksList.filter(x => x.dueDate === todayKey) },
              { key: "Next 7 days", label: isAr ? "الأيام السبعة القادمة" : "Next 7 days", rows: openTasksList.filter(x => x.dueDate && x.dueDate >= todayKey && x.dueDate <= dayKey(7)) },
              { key: "Due soon", label: isAr ? "قريبًا" : "Due soon", rows: openTasksList.filter(x => x.dueDate && x.dueDate > todayKey && x.dueDate <= dayKey(3)) },
              { key: "High priority", label: isAr ? "أولوية عالية" : "High priority", rows: openTasksList.filter(x => x.priority === "high") },
              { key: "Pinned", label: isAr ? "مثبتة" : "Pinned", rows: openTasksList.filter(x => x.pinned) },
              { key: "Repeating", label: isAr ? "متكررة" : "Repeating", rows: openTasksList.filter(x => x.repeat && x.repeat !== "none") },
            ];
            return (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: viewportW > 1200 ? "repeat(3,minmax(0,1fr))" : "repeat(auto-fit,minmax(220px,1fr))", gap: 8, alignItems: "start" }}>
                  {tracks.map(list => (
                    <div key={list.key} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px 10px" }}>
                      <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, cursor: "pointer", minHeight: 30 }}>
                        <span style={{ fontSize: 13, fontWeight: 700, color: bg.text }}>{list.label}</span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontSize: 12, fontWeight: 800, color: accent, fontVariantNumeric: "tabular-nums" }}>{list.rows.length}</span>
                          <input type="checkbox" checked={Boolean((settings.smartListConfig || {})[list.key])} onChange={e => setSettings(p => ({ ...p, smartListConfig: { ...(p.smartListConfig || {}), [list.key]: e.target.checked } }))} />
                        </span>
                      </label>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
                        {list.rows.length === 0 && <div style={{ fontSize: 12, color: bg.muted, minHeight: 28, display: "flex", alignItems: "center" }}>{isAr ? "لا مهام" : "No tasks"}</div>}
                        {list.rows.slice(0, 5).map(task => (
                          <div key={task.id} style={{ display: "flex", alignItems: "center", gap: 8, minHeight: 30, padding: "4px 8px", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 7 }}>
                            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 12, color: bg.text }}>{task.title}</span>
                            {task.dueDate && <span style={{ fontSize: 11, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{task.dueDate}</span>}
                          </div>
                        ))}
                        {list.rows.length > 5 && <div style={{ fontSize: 12, color: bg.muted, padding: "2px 8px", fontVariantNumeric: "tabular-nums" }}>+{list.rows.length - 5}</div>}
                      </div>
                    </div>
                  ))}
                </div>
                <label style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 9px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>
                  <span style={{ color: bg.text }}>{settings.lang === "ar" ? "إضافة سريعة ذكية" : "Smart quick add"}</span>
                  <input type="checkbox" checked={Boolean(settings.smartQuickAdd)} onChange={e => setSettings(p => ({ ...p, smartQuickAdd: e.target.checked }))} />
                </label>
              </div>
            );
          })()}
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "النسخ الاحتياطي" : "Backup"} group="backup" wide icon="cloud">
          <BackupTab lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} user={user} dataCounts={dataCounts} onBuildBackupText={onBuildBackupText} onParseBackup={onParseBackup} onApplyBackup={onApplyBackup} />
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "الإشعارات" : "Notifications"} group="notifications" wide icon="notifications">
          <div style={{ display: "grid", gap: 10 }}>
            <ReminderQuietRow bg={bg} isRTL={settings.lang === "ar"} settings={settings} setSettings={setSettings} />
            <ReviewNudgeRow bg={bg} accent={accent} isRTL={settings.lang === "ar"} settings={settings} setSettings={setSettings} isMobile={isMobile} />
            <div style={{ display: "grid", gridTemplateColumns: viewportW > 1200 ? "repeat(3,minmax(0,1fr))" : "repeat(auto-fit,minmax(200px,1fr))", gap: 8 }}>
              {[
                { id: "enableOsNotifications", label: settings.lang === "ar" ? "تفعيل إشعارات النظام" : "Enable OS notifications" },
                { id: "overdueTaskAlerts", label: settings.lang === "ar" ? "تنبيهات المهام المتأخرة" : "Overdue task alerts" },
                { id: "syncNotificationsEnabled", label: settings.lang === "ar" ? "إشعارات المزامنة" : "Sync notifications" },
                { id: "morningReminderEnabled", label: settings.lang === "ar" ? "تذكير الصباح" : "Daily morning reminder" },
                { id: "habitReminderEnabled", label: settings.lang === "ar" ? "تذكير العادات المسائي" : "Habit evening reminder" },
                { id: "dailySummaryEnabled", label: settings.lang === "ar" ? "الملخص اليومي" : "Daily summary" },
              ].map(item => (
                <label key={item.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, minHeight: 38, boxSizing: "border-box", padding: "7px 10px", fontSize: isMobile ? "var(--mob-font-lg)" : 13, cursor: "pointer" }}>
                  <span>{item.label}</span>
                  <input type="checkbox" checked={Boolean(settings[item.id])} onChange={e => setSettings(p => ({ ...p, [item.id]: e.target.checked }))} />
                </label>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 8 }}>
              <label style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted }}>
                {settings.lang === "ar" ? "وقت التذكير الصباحي" : "Morning reminder time"}
                <input
                  type="time"
                  value={settings.morningReminderTime || "09:00"}
                  onChange={e => setSettings(p => ({ ...p, morningReminderTime: e.target.value }))}
                  style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}
                />
              </label>
              <label style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted }}>
                {settings.lang === "ar" ? "وقت تذكير العادات" : "Habit reminder time"}
                <input
                  type="time"
                  value={settings.habitReminderTime || "20:00"}
                  onChange={e => setSettings(p => ({ ...p, habitReminderTime: e.target.value }))}
                  style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}
                />
              </label>
              <label style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted }}>
                {settings.lang === "ar" ? "وقت الملخص اليومي" : "Daily summary time"}
                <input
                  type="time"
                  value={settings.dailySummaryTime || "22:00"}
                  onChange={e => setSettings(p => ({ ...p, dailySummaryTime: e.target.value }))}
                  style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}
                />
              </label>
            </div>

            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button onClick={onOpenNotificationCenter} style={{ background: accent + "1f", border: `1px solid ${accent}`, borderRadius: 9, color: accent, padding: "9px 12px", fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, cursor: "pointer" }}>{settings.lang === "ar" ? "فتح مركز الإشعارات" : "Open notifications center"}</button>
              <button onClick={onClearNotificationLog} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.muted, padding: "9px 12px", fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, cursor: "pointer" }}>{settings.lang === "ar" ? "مسح السجل" : "Clear log"}</button>
              <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted, padding: "7px 2px" }}>{settings.lang === "ar" ? `إجمالي السجل: ${(notificationLog || []).length}` : `Log entries: ${(notificationLog || []).length}`}</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: viewportW > 1200 ? "repeat(3,minmax(0,1fr))" : "repeat(auto-fit,minmax(200px,1fr))", gap: 8 }}>
              {[
                { id: "notifyCheckItems", label: "Reminder for check items" },
                { id: "multiReminder", label: "Multiple reminders (up to 5)" },
                { id: "pushDesktop", label: "Desktop push reminders" },
                { id: "mobileStyle", label: "Mobile-style compact alerts" },
              ].map(item => (
                <label key={item.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, minHeight: 38, boxSizing: "border-box", padding: "7px 10px", fontSize: isMobile ? "var(--mob-font-lg)" : 13, cursor: "pointer" }}>
                  <span>{item.label}</span>
                  <input type="checkbox" checked={Boolean(settings[item.id])} onChange={e => setSettings(p => ({ ...p, [item.id]: e.target.checked }))} />
                </label>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8 }}>
              <label style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted }}>
                {settings.lang === "ar" ? "قناة الإشعار الافتراضية" : "Default notification channel"}
                <select value={settings.notifyChannel || "notification"} onChange={e => setSettings(p => ({ ...p, notifyChannel: e.target.value }))} style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
                  <option value="notification">In-app notification</option>
                  <option value="voice">Voice alert</option>
                  <option value="silent">Silent badge</option>
                </select>
              </label>
              <label style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted }}>
                {settings.lang === "ar" ? "صوت الإشعار" : "Notification sound"}
                <select value={settings.notifySound || "tick"} onChange={e => setSettings(p => ({ ...p, notifySound: e.target.value }))} style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
                  <option value="silent">{settings.lang === "ar" ? "صامت" : "Silent"}</option>
                  {[...DEFAULT_SOUNDS, ...(settings.customSounds || [])].map(s => <option key={`n_${s.id}`} value={s.id}>{settings.lang === "ar" && s.labelAr ? s.labelAr : s.label}</option>)}
                </select>
              </label>
              <label style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted }}>
                {settings.lang === "ar" ? "صوت البومودورو" : "Pomodoro sound"}
                <select value={settings.pomodoroSound || "focus"} onChange={e => setSettings(p => ({ ...p, pomodoroSound: e.target.value }))} style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
                  <option value="silent">{settings.lang === "ar" ? "صامت" : "Silent"}</option>
                  {[...DEFAULT_SOUNDS, ...(settings.customSounds || [])].map(s => <option key={`p_${s.id}`} value={s.id}>{settings.lang === "ar" && s.labelAr ? s.labelAr : s.label}</option>)}
                </select>
              </label>
            </div>

            <div style={{ marginTop: 12, borderTop: `1px solid ${bg.border}`, paddingTop: 14 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 800, color: bg.text }}>
                  {settings.lang === "ar" ? "مكتبة الأصوات" : "Sound Library"}
                </div>
                <label style={{ fontSize: 11, padding: "6px 10px", borderRadius: 9, border: `1px solid ${accent}`, background: accent + "18", color: accent, cursor: "pointer", fontWeight: 700 }}>
                  {settings.lang === "ar" ? "رفع صوت مخصص" : "Upload Custom Sound"}
                  <input type="file" accept="audio/*" style={{ display: "none" }} onChange={handleSoundUpload} />
                </label>
              </div>
              
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 8 }}>
                {[...DEFAULT_SOUNDS, ...(settings.customSounds || [])].map((s, idx) => (
                  <div key={s.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "8px 10px", boxShadow: "0 2px 4px rgba(0,0,0,0.02)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      <button onClick={() => playPreview(s.src)} style={{ width: 30, height: 30, flexShrink: 0, borderRadius: "50%", border: "none", background: accent + "22", color: accent, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "transform 0.15s" }} onMouseEnter={e => e.currentTarget.style.transform="scale(1.1)"} onMouseLeave={e => e.currentTarget.style.transform="scale(1)"}>
                         <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                      </button>
                      <div style={{ fontSize: 12, fontWeight: 700, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{settings.lang === "ar" && s.labelAr ? s.labelAr : s.label}</div>
                    </div>
                    {idx >= DEFAULT_SOUNDS.length && (
                      <button onClick={() => removeCustomSound(s.id)} style={{ padding: "4px 8px", fontSize: 10, background: "#ef444415", color: "#ef4444", border: "1px solid #ef444444", borderRadius: 6, cursor: "pointer", fontWeight: 700 }}>{settings.lang === "ar" ? "حذف" : "Del"}</button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "التاريخ والوقت" : "Date & Time"} group="datetime" icon="datetime">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8 }}>
            <label style={{ fontSize: 11, color: bg.muted }}>
              Week starts on
              <select value={settings.weekStart || "saturday"} onChange={e => setSettings(p => ({ ...p, weekStart: e.target.value }))} style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px", color: bg.text }}>
                <option value="sunday">Sunday</option>
                <option value="monday">Monday</option>
                <option value="saturday">Saturday</option>
              </select>
            </label>
            <label style={{ fontSize: 11, color: bg.muted }}>
              Time format
              <select value={settings.timeFormat || "24h"} onChange={e => setSettings(p => ({ ...p, timeFormat: e.target.value }))} style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px", color: bg.text }}>
                <option value="24h">24h</option>
                <option value="12h">12h</option>
              </select>
            </label>
            <label style={{ fontSize: 11, color: bg.muted }}>
              Timezone
              <input value={settings.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone} onChange={e => setSettings(p => ({ ...p, timezone: e.target.value }))} style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px", color: bg.text, outline: "none" }} />
            </label>
          </div>
          <div data-testid="hijri-card" style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 12px", borderRadius: 12, border: `1px solid ${bg.border}`, background: bg.surface }}>
            <div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, color: bg.text }}>{settings.lang === "ar" ? "التاريخ الهجري" : "Hijri date"}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {hijri.enabled && (
                <select data-testid="hijri-adjust" value={hijri.adjust} onChange={e => setHijriSettings({ adjust: Number(e.target.value) })} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "6px 8px", color: bg.text }}>
                  <option value={-1}>{settings.lang === "ar" ? "−1 يوم" : "-1 day"}</option>
                  <option value={0}>{settings.lang === "ar" ? "بدون تعديل" : "No adjust"}</option>
                  <option value={1}>{settings.lang === "ar" ? "+1 يوم" : "+1 day"}</option>
                </select>
              )}
              <button data-testid="hijri-toggle" onClick={() => setHijriSettings({ enabled: !hijri.enabled })} style={{ padding: "7px 14px", borderRadius: 99, border: `1px solid ${hijri.enabled ? accent : bg.border}`, background: hijri.enabled ? accent + "22" : "transparent", color: hijri.enabled ? accent : bg.muted, fontWeight: 800, cursor: "pointer", fontSize: 12 }}>{hijri.enabled ? (settings.lang === "ar" ? "مفعّل" : "On") : (settings.lang === "ar" ? "متوقف" : "Off")}</button>
            </div>
          </div>
          {(() => {
            const now = new Date();
            const locale = isAr ? "ar-EG" : "en-US";
            const hijriDate = new Date(now); hijriDate.setDate(hijriDate.getDate() + (hijri.adjust || 0));
            let hijriText = "";
            try { hijriText = new Intl.DateTimeFormat(isAr ? "ar-SA-u-ca-islamic" : "en-u-ca-islamic", { day: "numeric", month: "long", year: "numeric" }).format(hijriDate); } catch { hijriText = ""; }
            const weekStartDay = settings.weekStart === "monday" ? 1 : settings.weekStart === "sunday" ? 0 : 6;
            const start = new Date(now); start.setDate(now.getDate() - ((now.getDay() - weekStartDay + 7) % 7));
            const keyOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            const dueCount = (d) => openTasksList.filter(x => x.dueDate === keyOf(d)).length;
            const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d; });
            const next14 = Array.from({ length: 14 }, (_, i) => { const d = new Date(now); d.setDate(now.getDate() + i); return d; });
            return (
              <div style={{ marginTop: 10, display: "grid", gap: 8 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 8 }}>
                  {[
                    { label: isAr ? "اليوم" : "Today", value: now.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) },
                    { label: isAr ? "الهجري" : "Hijri", value: hijriText },
                    { label: isAr ? "الوقت الآن" : "Time now", value: now.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit", hour12: settings.timeFormat === "12h" }) },
                    { label: isAr ? "مهام اليوم" : "Due today", value: dueCount(now) },
                  ].map(item => (
                    <div key={item.label} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px 11px", minWidth: 0 }}>
                      <div style={{ fontSize: 10, color: bg.muted, textTransform: "uppercase", letterSpacing: 0.6 }}>{item.label}</div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: accent, fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.value}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6 }}>
                  {week.map(d => (
                    <div key={keyOf(d)} style={{ background: keyOf(d) === keyOf(now) ? accent + "22" : bg.surface, border: `1px solid ${keyOf(d) === keyOf(now) ? accent : bg.border}`, borderRadius: 9, padding: "8px 4px", textAlign: "center" }}>
                      <div style={{ fontSize: 10, color: bg.muted }}>{d.toLocaleDateString(locale, { weekday: "short" })}</div>
                      <div style={{ fontSize: 16, fontWeight: 900, color: bg.text, fontVariantNumeric: "tabular-nums" }}>{d.getDate()}</div>
                      <div style={{ fontSize: 11, color: accent, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{dueCount(d)}</div>
                    </div>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6 }}>
                  {next14.map(d => (
                    <div key={keyOf(d)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px" }}>
                      <span style={{ fontSize: 11, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{d.toLocaleDateString(locale, { day: "numeric", month: "short" })}</span>
                      <span style={{ fontSize: 12, fontWeight: 800, color: accent, fontVariantNumeric: "tabular-nums" }}>{dueCount(d)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "الدمج والاستيراد" : "Integrations & Import"} group="integrations" wide icon="integrations">
          <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, marginBottom: 8 }}>Calendar</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 8, marginBottom: 12 }}>
            {calendarProviders.map(item => {
              const connected = Boolean(connectedServices[item.id]);
              return (
                <button key={item.id} onClick={() => setSettings(p => ({ ...p, connectedServices: { ...(p.connectedServices || {}), [item.id]: !connected } }))} style={{ textAlign: "start", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${connected ? accent : bg.border}`, borderRadius: 10, padding: "10px", cursor: "pointer", color: bg.text }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 24, height: 24, borderRadius: 8, border: `1px solid ${connected ? accent : bg.border}`, display: "inline-flex", alignItems: "center", justifyContent: "center", background: connected ? accent + "22" : bg.card, color: connected ? accent : bg.muted }}><SettingsGlyph icon={item.icon} size={12} color={connected ? accent : bg.muted} /></span>
                    <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>{item.name}</span>
                  </div>
                  <span style={{ fontSize: 10, color: connected ? accent : bg.muted }}>{connected ? "Connected" : "Connect"}</span>
                </button>
              );
            })}
          </div>
          <div data-testid="gcal-link-card" style={{ margin: "0 0 12px", padding: "10px 12px", borderRadius: 12, border: `1px solid ${bg.border}`, background: bg.surface }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, color: bg.text }}>{settings.lang === "ar" ? "رابط Google Calendar (قراءة فقط)" : "Google Calendar link (read-only)"}</div>
            <div style={{ fontSize: 11, color: bg.muted, marginTop: 2 }}>{settings.lang === "ar" ? "رابط ICS السري يُحفظ على هذا الجهاز فقط ولا يُزامَن أبداً" : "Your secret ICS URL stays on this device only; it is never synced or backed up"}</div>
            {gcal.url ? (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 8 }}>
                <span style={{ fontSize: 12, color: gcal.status === "error" ? "#e07a7a" : accent, fontWeight: 700 }}>{gcal.status === "loading" ? (settings.lang === "ar" ? "جارٍ التحديث..." : "Refreshing...") : gcal.status === "ok" ? (settings.lang === "ar" ? `مرتبط، ${gcal.events.length} حدث` : `Linked - ${gcal.events.length} events`) : gcal.status === "error" ? (gcal.reason === "link-invalid" ? (settings.lang === "ar" ? "الرابط لم يعد صالحاً" : "Link no longer valid") : (settings.lang === "ar" ? "تعذّر الجلب" : "Fetch failed")) : (settings.lang === "ar" ? "مرتبط" : "Linked")}</span>
                <button data-testid="gcal-clear" onClick={() => clearGcalLink()} style={{ padding: "6px 12px", borderRadius: 99, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, fontWeight: 700, cursor: "pointer", fontSize: 11 }}>{settings.lang === "ar" ? "إزالة" : "Remove"}</button>
              </div>
            ) : (
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <input data-testid="gcal-url-input" type="password" autoComplete="off" value={gcalDraft} onChange={e => setGcalDraft(e.target.value)} placeholder={settings.lang === "ar" ? "الصق رابط ICS السري هنا" : "Paste the secret ICS URL"} style={{ flex: 1, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px", color: bg.text, outline: "none" }} />
                <button data-testid="gcal-save" disabled={gcalBusy} onClick={async () => { setGcalBusy(true); await saveGcalLink(gcalDraft); setGcalDraft(""); setGcalBusy(false); }} style={{ padding: "8px 14px", borderRadius: 9, border: "none", background: accent, color: "#fff", fontWeight: 800, cursor: "pointer", fontSize: 12 }}>{settings.lang === "ar" ? "حفظ" : "Save"}</button>
              </div>
            )}
          </div>
          <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, marginBottom: 8 }}>Integrate</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 8 }}>
            {integrateProviders.map(item => {
              const connected = Boolean(connectedServices[item.id]);
              return (
                <button key={item.id} onClick={() => setSettings(p => ({ ...p, connectedServices: { ...(p.connectedServices || {}), [item.id]: !connected } }))} style={{ textAlign: "start", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${connected ? accent : bg.border}`, borderRadius: 10, padding: "10px", cursor: "pointer", color: bg.text }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 24, height: 24, borderRadius: 8, border: `1px solid ${connected ? accent : bg.border}`, display: "inline-flex", alignItems: "center", justifyContent: "center", background: connected ? accent + "22" : bg.card, color: connected ? accent : bg.muted }}><SettingsGlyph icon={item.icon} size={12} color={connected ? accent : bg.muted} /></span>
                    <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>{item.name}</span>
                  </div>
                  <span style={{ fontSize: 10, color: connected ? accent : bg.muted }}>{connected ? "Active" : "Add"}</span>
                </button>
              );
            })}
          </div>
                  <AiAssistantsCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} />
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "التعاون" : "Collaborate"} group="collaborate" wide icon="collaborate">
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: viewportW > 1200 ? "repeat(2,minmax(0,1fr))" : "minmax(0,1fr)", gap: 8 }}>
              <InfoRow bg={bg} accent={accent} label={isAr ? "الحساب" : "Account"} value={user?.email || user?.displayName || (isAr ? "محلي على هذا الجهاز" : "Local on this device")} />
              <InfoRow bg={bg} accent={accent} label={isAr ? "أعضاء المشاركة" : "Sharing members"} value="0 / 29" />
              <InfoRow bg={bg} accent={accent} label={isAr ? "سجل الأنشطة" : "Activities history"} value={isAr ? "مفعّل" : "Enabled"} />
              <InfoRow bg={bg} accent={accent} label={isAr ? "حالة المزامنة" : "Sync status"} value={syncText} />
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: bg.text }}>{isAr ? "مساراتك" : "Your tracks"}</span>
                <span style={{ fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{(folders || []).length}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 8 }}>
                {(folders || []).map(folder => {
                  const inFolder = (list) => (list || []).filter(x => (x.folderId || "my_life") === folder.id).length;
                  return (
                    <div key={folder.id} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px 11px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 3, background: folder.color || accent, flexShrink: 0 }} />
                        <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, fontWeight: 700, color: bg.text }}>{folder.name}</span>
                      </div>
                      <div style={{ display: "flex", gap: 12, fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>
                        <span>{isAr ? "مهام" : "Tasks"} {inFolder(tasks)}</span>
                        <span>{isAr ? "كورسات" : "Courses"} {inFolder(courses)}</span>
                        <span>{isAr ? "عادات" : "Habits"} {inFolder(habits)}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span style={{ fontSize: 13, fontWeight: 800, color: bg.text }}>{isAr ? "النشاط الأخير" : "Recent activity"}</span>
                <span style={{ fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{(notificationLog || []).length}</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {(notificationLog || []).length === 0 && <div style={{ display: "flex", alignItems: "center", minHeight: 38, padding: "7px 10px", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, fontSize: 13, color: bg.muted }}>{isAr ? "لا نشاط بعد" : "No activity yet"}</div>}
                {(notificationLog || []).slice(0, 8).map(n => (
                  <div key={n.id} style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 38, padding: "7px 10px", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9 }}>
                    <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: 13, color: bg.text }}>{n.title}</span>
                    <span style={{ fontSize: 11, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>{new Date(n.timestamp || n.createdAt || Date.now()).toLocaleDateString(isAr ? "ar-EG" : "en-US")}</span>
                  </div>
                ))}
                {(notificationLog || []).length > 8 && <div style={{ fontSize: 12, color: bg.muted, fontVariantNumeric: "tabular-nums" }}>+{(notificationLog || []).length - 8}</div>}
              </div>
            </div>
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "الاختصارات" : "Shortcuts"} group="shortcuts" wide icon="shortcuts">
          {(() => {
            const acc = (st, fallback) => st?.registered && st?.accelerator ? st.accelerator.replace(/Control/g, "Ctrl").replace(/Command/g, "Cmd") : fallback;
            const rows = [
              { k: "Ctrl + K", d: isAr ? "لوحة الأوامر والبحث" : "Command palette and search" },
              { k: "Ctrl + Z", d: isAr ? "تراجع" : "Undo" },
              { k: "Ctrl + S", d: isAr ? "المزامنة الآن" : "Sync now" },
              { k: acc(globalShortcuts.quickAdd, "Ctrl + Alt + A"), d: isAr ? "إضافة سريعة (عام)" : "Quick add (global)" },
              { k: acc(globalShortcuts.capture, "Ctrl + Alt + N"), d: isAr ? "التقاط سريع (عام)" : "Quick capture (global)" },
              { k: "Ctrl + M", d: isAr ? "إعادة في الملاحظات" : "Redo in notes" },
              { k: "Ctrl + P", d: isAr ? "طباعة الملاحظة PDF" : "Print note as PDF" },
              { k: "Ctrl + ↑ / ↓", d: isAr ? "نقل مهمة فرعية" : "Move subtask" },
              { k: "Enter", d: isAr ? "إضافة / تأكيد" : "Add / confirm" },
              { k: "Esc", d: isAr ? "إغلاق" : "Close" },
            ];
            return (
              <div style={{ display: "grid", gap: 10 }}>
                <div style={{ display: "grid", gridTemplateColumns: viewportW > 900 ? "repeat(2,minmax(0,1fr))" : "minmax(0,1fr)", gap: 8 }}>
                  {rows.map(item => (
                    <div key={item.d} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, minHeight: 42, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 10px" }}>
                      <span style={{ fontSize: 13, color: bg.text }}>{item.d}</span>
                      <kbd style={{ fontSize: 11, fontWeight: 700, padding: "3px 8px", border: `1px solid ${bg.border}`, borderRadius: 6, background: bg.card, color: bg.text, whiteSpace: "nowrap" }}>{item.k}</kbd>
                    </div>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: viewportW > 900 ? "repeat(2,minmax(0,1fr))" : "minmax(0,1fr)", gap: 8 }}>
                  <InfoRow bg={bg} accent={accent} label={isAr ? "اختصار الإضافة السريعة" : "Quick add shortcut"} value={globalShortcuts.quickAdd?.registered ? acc(globalShortcuts.quickAdd, "") : (isAr ? "غير مسجل" : "Not registered")} />
                  <InfoRow bg={bg} accent={accent} label={isAr ? "اختصار الالتقاط السريع" : "Quick capture shortcut"} value={globalShortcuts.capture?.registered ? acc(globalShortcuts.capture, "") : (isAr ? "غير مسجل" : "Not registered")} />
                </div>
              </div>
            );
          })()}
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "حول" : "About"} group="about" wide icon="about">
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <img src="./icon.svg" alt="" width={48} height={48} style={{ borderRadius: 11 }} />
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 14, fontWeight: 800 }}>Stride</div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 8 }}>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>Product</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>STRIDE</div>
            </div>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>Version</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>{appVersion}</div>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: viewportW > 1200 ? "repeat(2,minmax(0,1fr))" : "minmax(0,1fr)", gap: 8, marginTop: 10 }}>
            <InfoRow bg={bg} accent={accent} label={isAr ? "الحساب" : "Account"} value={user?.email || user?.displayName || (isAr ? "محلي على هذا الجهاز" : "Local on this device")} />
            <InfoRow bg={bg} accent={accent} label={isAr ? "حالة المزامنة" : "Sync status"} value={syncText} />
            <InfoRow bg={bg} accent={accent} label={isAr ? "اللغة" : "Language"} value={isAr ? "العربية" : "English"} />
            <InfoRow bg={bg} accent={accent} label={isAr ? "المنطقة الزمنية" : "Timezone"} value={settings.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone} />
          </div>
          <div style={{ marginTop: 10 }}>
            <StatTiles items={dataCounts} bg={bg} accent={accent} />
          </div>
          <div style={{ marginTop: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px", fontSize: isMobile ? "var(--mob-font-base)" : 11, color: bg.muted, lineHeight: 1.6 }}>
            <div style={{ fontSize: 10, marginBottom: 2 }}>{settings.lang === "ar" ? "تراخيص الأطراف الثالثة" : "Third-party licences"}</div>
            {settings.lang === "ar"
              ? <>رسومات الإيموجي: <bdi>Twemoji</bdi> (<bdi>Twitter</bdi> و<bdi>Jason Sofonia</bdi> و<bdi>Justine De Caires</bdi> ومساهمون آخرون، مشروع <bdi>jdecked/twemoji</bdi>)، ترخيص <bdi>CC BY 4.0</bdi> (<bdi>creativecommons.org/licenses/by/4.0</bdi>). الرسومات بدون تعديل. نص الترخيص الكامل في الملف <bdi>THIRD_PARTY_LICENSES.md</bdi>.</>
              : <>Emoji graphics: Twemoji by Twitter, Jason Sofonia, Justine De Caires and other contributors (jdecked/twemoji), licensed under CC BY 4.0 (creativecommons.org/licenses/by/4.0). Graphics are used unmodified. Full licence text: THIRD_PARTY_LICENSES.md, included with the app.</>}
          </div>
          <OfflineEmojiDownload bg={bg} accent={accent} isMobile={isMobile} isAr={settings.lang === "ar"} />
        </Section>

        {/* Language */}
        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={t.language} group="appearance" icon="language">
          <div style={{ display: "flex", background: bg.surface, borderRadius: 12, padding: 4, border: `1px solid ${bg.border}` }}>
            {[{ id: "en", label: "English" }, { id: "ar", label: "العربية" }].map(l => (
              <button key={l.id} onClick={() => setSettings(p => ({ ...p, lang: l.id }))} style={{
                flex: 1, padding: "8px 20px", borderRadius: 8, fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer",
                background: settings.lang === l.id ? accent : "transparent",
                border: "none",
                color: settings.lang === l.id ? "#fff" : bg.muted, transition: "all 0.2s",
              }}>{l.label}</button>
            ))}
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "تخطيط التنقل" : "Navigation Layout"} group="appearance" icon="features">
          <div style={{ fontSize: 11, color: bg.muted, marginBottom: 8 }}>{settings.lang === "ar" ? "مكان الشريط الجانبي" : "Side strip position"}</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {[{ id: "left", label: settings.lang === "ar" ? "يسار" : "Left" }, { id: "right", label: settings.lang === "ar" ? "يمين" : "Right" }].map(pos => (
              <button key={pos.id} onClick={() => setSettings(p => ({ ...p, sideNavPosition: pos.id }))} style={{ flex: 1, padding: "9px", borderRadius: 10, fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", background: sideNavPosition === pos.id ? accent + "22" : "transparent", border: `1px solid ${sideNavPosition === pos.id ? accent : bg.border}`, color: sideNavPosition === pos.id ? accent : bg.muted }}>{pos.label}</button>
            ))}
          </div>

          {/* Desktop uses the one labelled side navigation, so the bottom-bar
              and thin-rail editors below no longer change anything there and
              are shown only in the mobile layout, where the bottom bar is
              still used. The settings themselves are kept as they are. */}
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "1fr", gap: 10 }}>
            {isMobile && (
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: 10 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text, marginBottom: 8 }}>{settings.lang === "ar" ? "الشريط السفلي" : "Bottom bar"}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, touchAction: "none" }}>
                {orderedBottom.map(item => {
                  const enabled = (bottomNavVisible || []).includes(item.id);
                  const isDragging = dragNavKey === "bottomNavOrder" && dragNavId === item.id;
                  return (
                    <div key={`b_${item.id}`} 
                      onPointerDown={(e) => {
                        if(e.target.tagName.toLowerCase() === 'button' || e.target.closest('button')) return;
                        setDragNavKey("bottomNavOrder"); setDragNavId(item.id);
                      }}
                      onPointerEnter={() => handleNavPointerEnter("bottomNavOrder", item.id)}
                      style={{ 
                        display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 6, 
                        background: bg.card, border: `1px solid ${isDragging ? accent : bg.border}`, borderRadius: 8, padding: "6px 7px",
                        opacity: isDragging ? 0.7 : 1, transform: isDragging ? "scale(1.02)" : "scale(1)", transition: "all 0.1s ease",
                        zIndex: isDragging ? 10 : 1, position: isDragging ? "relative" : "static"
                      }}>
                      <button onClick={() => toggleNavItem("bottomNavVisible", bottomNavVisible || [], item.id)} style={{ width: 18, height: 18, borderRadius: 5, border: `1px solid ${enabled ? accent : bg.border}`, background: enabled ? accent + "22" : "transparent", color: enabled ? accent : bg.muted, cursor: "pointer", fontSize: 11, padding: 0, display: "flex", alignItems: "center", justifyItems: "center" }}><div style={{ width: "100%", textAlign: "center"}}>{enabled ? <Glyph name="check" size={11} /> : null}</div></button>
                      <div style={{ fontSize: 11, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</div>
                      <div style={{ display: "flex", alignItems: "center", cursor: "grab", color: bg.muted }}>
                        <LucideIcon name="grip-vertical" size={14} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            )}

            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: 10 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text, marginBottom: 8 }}>{settings.lang === "ar" ? "الشريط الجانبي" : "Side bar"}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, touchAction: "none" }}>
                {orderedSide.map(item => {
                  const enabled = (sideNavVisible || []).includes(item.id);
                  const isDragging = dragNavKey === "sideNavOrder" && dragNavId === item.id;
                  return (
                    <div key={`s_${item.id}`} 
                      onPointerDown={(e) => {
                        if(e.target.tagName.toLowerCase() === 'button' || e.target.closest('button')) return;
                        setDragNavKey("sideNavOrder"); setDragNavId(item.id);
                      }}
                      onPointerEnter={() => handleNavPointerEnter("sideNavOrder", item.id)}
                      style={{ 
                        display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 6, 
                        background: bg.card, border: `1px solid ${isDragging ? accent : bg.border}`, borderRadius: 8, padding: "6px 7px",
                        opacity: isDragging ? 0.7 : 1, transform: isDragging ? "scale(1.02)" : "scale(1)", transition: "all 0.1s ease",
                        zIndex: isDragging ? 10 : 1, position: isDragging ? "relative" : "static"
                      }}>
                      <button onClick={() => toggleNavItem("sideNavVisible", sideNavVisible || [], item.id)} style={{ width: 18, height: 18, borderRadius: 5, border: `1px solid ${enabled ? accent : bg.border}`, background: enabled ? accent + "22" : "transparent", color: enabled ? accent : bg.muted, cursor: "pointer", fontSize: 11, padding: 0, display: "flex", alignItems: "center", justifyItems: "center" }}><div style={{ width: "100%", textAlign: "center"}}>{enabled ? <Glyph name="check" size={11} /> : null}</div></button>
                      <div style={{ fontSize: 11, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</div>
                      <div style={{ display: "flex", alignItems: "center", cursor: "grab", color: bg.muted }}>
                        <LucideIcon name="grip-vertical" size={14} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {isMobile && (
          <div style={{ marginTop: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: 10 }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text, marginBottom: 8 }}>{settings.lang === "ar" ? "الشريط الرفيع" : "Thin sidebar"}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, touchAction: "none" }}>
              {orderedRail.map(item => {
                const enabled = (railVisible || []).includes(item.id);
                const isDragging = dragNavKey === "railOrder" && dragNavId === item.id;
                return (
                  <div key={`r_${item.id}`} 
                    onPointerDown={(e) => {
                      if(e.target.tagName.toLowerCase() === 'button' || e.target.closest('button')) return;
                      setDragNavKey("railOrder"); setDragNavId(item.id);
                    }}
                    onPointerEnter={() => handleNavPointerEnter("railOrder", item.id)}
                    style={{ 
                      display: "grid", gridTemplateColumns: "auto auto 1fr auto", alignItems: "center", gap: 6, 
                      background: bg.card, border: `1px solid ${isDragging ? accent : bg.border}`, borderRadius: 8, padding: "6px 7px",
                      opacity: isDragging ? 0.7 : 1, transform: isDragging ? "scale(1.02)" : "scale(1)", transition: "all 0.1s ease",
                      zIndex: isDragging ? 10 : 1, position: isDragging ? "relative" : "static"
                    }}>
                    <button onClick={() => toggleNavItem("railVisible", railVisible || [], item.id)} style={{ width: 18, height: 18, borderRadius: 5, border: `1px solid ${enabled ? accent : bg.border}`, background: enabled ? accent + "22" : "transparent", color: enabled ? accent : bg.muted, cursor: "pointer", fontSize: 11, padding: 0, display: "flex", alignItems: "center", justifyItems: "center" }}><div style={{ width: "100%", textAlign: "center"}}>{enabled ? <Glyph name="check" size={11} /> : null}</div></button>
                    <span style={{ width: 20, height: 20, borderRadius: 6, display: "inline-flex", alignItems: "center", justifyContent: "center", border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted }}><SettingsGlyph icon={item.icon || "more"} size={11} color={bg.muted} /></span>
                    <div style={{ fontSize: 11, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</div>
                    <div style={{ display: "flex", alignItems: "center", cursor: "grab", color: bg.muted }}>
                      <LucideIcon name="grip-vertical" size={14} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 10, color: bg.muted, marginTop: 8 }}>{settings.lang === "ar" ? "يمكن إعادة ترتيب الأيقونات بالسحب والإفلات." : "You can reorder components using drag and drop handles."}</div>
          </div>
          )}
        </Section>

        {/* Theme */}
        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={t.theme} group="appearance" wide icon="appearance">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: 14, padding: "8px 0" }}>
            {Object.entries(THEMES).map(([id, th]) => {
              const isActive = settings.theme === id;
              const themeAccent = th.accent || accent;
              return (
                <div key={id} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                  <button
                    onClick={() => setSettings(p => ({ ...p, theme: id, accentColor: th.accent }))}
                    className="plus-theme-card"
                    style={{
                      width: 120,
                      height: 80,
                      borderRadius: 12,
                      padding: 6,
                      background: th.surface,
                      cursor: "pointer",
                      border: isActive ? `2px solid ${themeAccent}` : `1px solid ${bg.border}`,
                      boxShadow: isActive ? `0 0 12px ${themeAccent}66` : "0 4px 10px rgba(0,0,0,0.1)",
                      transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                      position: "relative",
                      overflow: "hidden",
                      transform: "scale(1)"
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.transform = "scale(1.04)";
                      if (!isActive) e.currentTarget.style.borderColor = themeAccent;
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.transform = "scale(1)";
                      if (!isActive) e.currentTarget.style.borderColor = bg.border;
                    }}
                  >
                    <MiniAppPreview th={th} />
                    {isActive && (
                      <div style={{ position: "absolute", top: 4, right: 4, background: themeAccent, color: "#fff", borderRadius: "50%", width: 14, height: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, fontWeight: 900 }}>
                        <Glyph name="check" size={9} />
                      </div>
                    )}
                  </button>
                  <div style={{ fontSize: 11, fontWeight: isActive ? 800 : 500, color: isActive ? themeAccent : bg.muted, transition: "color 0.2s" }}>
                    {settings.lang === "ar" ? th.nameAr : th.name}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>

        {/* Accent */}
        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={t.accent} group="appearance" icon="appearance">
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {ACCENTS.map(a => (
              <button key={a.id} onClick={() => setSettings(p => ({ ...p, accent: a.id }))} style={{
                width: 36, height: 36, borderRadius: "50%", background: a.color, cursor: "pointer",
                border: `3px solid ${settings.accent === a.id ? "#fff" : "transparent"}`,
                boxShadow: settings.accent === a.id ? `0 0 0 2px ${a.color}` : "none",
                transition: "all 0.2s",
              }} title={settings.lang === "ar" ? a.nameAr : a.name} />
            ))}
          </div>
        </Section>

        {/* Background */}
        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={t.background} group="appearance" wide icon="appearance">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10, padding: "0 14px", flexWrap: "wrap" }}>
            <div style={{ fontSize: 11, color: bg.muted }}>{settings.lang === "ar" ? "مكتبة الخلفيات" : "Background gallery"}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <label style={{ fontSize: 11, padding: "7px 10px", borderRadius: 9, border: `1px solid ${accent}`, background: accent + "18", color: accent, cursor: "pointer", fontWeight: 700 }}>
                {settings.lang === "ar" ? "رفع خلفية" : "Upload background"}
                <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleBackgroundUpload} />
              </label>
              <input
                value={bgQuery}
                onChange={e => setBgQuery(e.target.value)}
                placeholder={settings.lang === "ar" ? "ابحث عن الخلفية..." : "Search background..."}
                style={{ width: "min(240px,100%)", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 9px", color: bg.text, fontSize: 11, outline: "none" }}
              />
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 14, maxHeight: 420, overflowY: "auto", paddingRight: 2 }}>
            {filteredBackgroundGroups.map(group => (
              <div key={`bg_group_${group.id}`}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, marginBottom: 8, color: bg.text }}>{settings.lang === "ar" ? group.titleAr : group.title}</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(120px,1fr))", gap: 8 }}>
                  {group.entries.map(s => {
                    const active = settings.bgStyle === s.id;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setSettings(p => ({ ...p, bgStyle: s.id }))}
                        draggable={Boolean(s.isCustom)}
                        onDragStart={() => { if (s.isCustom) setBgDragId(s.id); }}
                        onDragOver={e => { if (s.isCustom && bgDragId) { e.preventDefault(); } }}
                        onDrop={e => { e.preventDefault(); if (s.isCustom && bgDragId) moveCustomBackground(bgDragId, s.id); setBgDragId(null); }}
                        onDragEnd={() => setBgDragId(null)}
                        style={{ textAlign: "start", padding: 5, borderRadius: 10, cursor: "pointer", background: active ? accent + "22" : "transparent", border: `1px solid ${active ? accent : bg.border}`, color: bg.text, transition: "all 0.2s" }}
                      >
                        <div style={{ height: 52, borderRadius: 8, border: `1px solid ${bg.border}`, ...getBackgroundPreviewStyle(s.id, bg, customBackgroundMap), position: "relative", overflow: "hidden" }}>
                          {active && <div style={{ position: "absolute", top: 5, right: 5, fontSize: 10, background: accent, color: "#fff", borderRadius: 999, padding: "1px 6px", fontWeight: 800, display: "inline-flex", alignItems: "center" }}><Glyph name="check" size={10} /></div>}
                          {s.isCustom && (
                            <span
                              onClick={(e) => { e.stopPropagation(); removeCustomBackground(s.id); }}
                              style={{ position: "absolute", bottom: 5, right: 5, width: 18, height: 18, borderRadius: 999, background: "#000a", color: "#fff", fontSize: isMobile ? "var(--mob-font-base)" : 12, lineHeight: "18px", cursor: "pointer", textAlign: "center" }}
                              title={settings.lang === "ar" ? "حذف الخلفية" : "Delete background"}
                            >
                              ×
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: 11, fontWeight: 700, marginTop: 5, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{settings.lang === "ar" ? s.labelAr : s.label}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {!filteredBackgroundGroups.length && <div style={{ fontSize: 11, color: bg.muted, textAlign: "center", padding: "10px 0" }}>{settings.lang === "ar" ? "لا توجد نتائج مطابقة" : "No matching backgrounds"}</div>}
          </div>
          <BackgroundPickerTabs bg={bg} accent={accent} lang={settings.lang} isMobile={isMobile} />
        </Section>

        {/* Font */}
        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={t.font} group="appearance" icon="features">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
            {FONTS.map(f => (
              <button key={f.id} onClick={() => setSettings(p => ({ ...p, font: f.id }))} style={{
                padding: "10px", borderRadius: 10, fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer", fontFamily: f.style,
                background: settings.font === f.id ? accent + "22" : "transparent",
                border: `1px solid ${settings.font === f.id ? accent : bg.border}`,
                color: settings.font === f.id ? accent : bg.muted, transition: "all 0.2s",
              }}>{f.label} — Abc</button>
            ))}
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "الحساب والمزامنة" : "Account & Sync"} group="account" wide icon="account">
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px" }}>
            <label title={settings.lang === "ar" ? "رفع صورة شخصية" : "Upload photo"} style={{ width: 56, height: 56, borderRadius: "50%", overflow: "hidden", border: `2px solid ${accent}55`, background: bg.surface, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0, fontSize: 22, fontWeight: 800, color: accent }}>
              {(settings.profileAvatarUrl && !settings.profileAvatarUrl.startsWith("stride-drive-ref:")) || user?.photoURL ? <img src={(settings.profileAvatarUrl && !settings.profileAvatarUrl.startsWith("stride-drive-ref:")) ? settings.profileAvatarUrl : user.photoURL} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : ((settings.profileDisplayName || user?.displayName || "S").slice(0, 1).toUpperCase())}
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleProfileFileChange} />
            </label>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 800, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{settings.profileDisplayName || user?.displayName || (settings.lang === "ar" ? "حساب Stride" : "Stride account")}</div>
              <div style={{ fontSize: 12, color: bg.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user?.email || syncText}</div>
            </div>
            <label style={{ fontSize: 12, fontWeight: 700, color: accent, cursor: "pointer", border: `1px solid ${accent}`, padding: "7px 10px" }}>
              {settings.lang === "ar" ? "تغيير الصورة" : "Change photo"}
              <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleProfileFileChange} />
            </label>
          </div>
          {/* Stage 2: cloud switch + auto-sync status chip replace the legacy Auto Sync
              checkbox. The legacy checkbox maps to DEFAULT_AUTO_SYNC.enabled=false and
              auto sync stays OFF until the real-host sync gate closes. */}

          {/* Stage 2: scheduled backup card (keepLast 2, 03:00, json). Startup overdue
              badge via isBackupOverdue; restore is planned via planRestore only until
              Stage 7 storage lands. Renders signed-in and signed-out (ownerId local-device). */}

          {/* Stage 7 Batch A: task defaults + tag manager cards. Both store
              device-local only via their single adapter modules. */}

          {/* Stage 7 Batch C: account deletion plan preview. No delete call is
              wired anywhere; the card is clearly labeled as not executing. */}

          {!user ? (
            /* ─── NOT SIGNED IN: Welcome + Sign-in Cards ─── */
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Sign-in Methods */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {/* Google Sign-in Card */}
                <button
                  onClick={() => { if (configured) onSignIn?.(); else setShowSetupHint(true); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10,
                    background: bg.surface, border: `1px solid ${bg.border}`,
                    cursor: "pointer", transition: "all 0.2s", position: "relative", overflow: "hidden", textAlign: "start"
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = "#4285f4"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(66,133,244,0.15)"; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = bg.border; e.currentTarget.style.boxShadow = "none"; }}
                >
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}>
                    <svg width="22" height="22" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: bg.text, marginBottom: 3 }}>
                      {settings.lang === "ar" ? "تسجيل الدخول بـ Google" : "Continue with Google"}
                    </div>
                    <div style={{ fontSize: 11, color: bg.muted }}>
                      {settings.lang === "ar" ? "تسجيل دخول سريع وآمن" : "Quick and secure sign-in"}
                    </div>
                  </div>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={bg.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>

                <button type="button" onClick={() => { if (configured) onSignInGithub?.(); else setShowSetupHint(true); }} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", background: bg.surface, border: `1px solid ${bg.border}`, cursor: "pointer", textAlign: "start" }}>
                  <div style={{ width: 44, height: 44, background: "#111", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="24" height="24" viewBox="0 0 16 16" fill="#fff"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 4 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: bg.text }}>{settings.lang === "ar" ? "تسجيل الدخول بـ GitHub" : "Continue with GitHub"}</div>
                    <div style={{ fontSize: 11, color: bg.muted }}>{settings.lang === "ar" ? "بحساب GitHub بتاعك" : "Use your GitHub account"}</div>
                  </div>
                </button>

                {/* Email Sign-in Card (email + password; runs only when the user submits) */}
                <button
                  type="button"
                  onClick={() => { if (configured) setEmailOpen((v) => !v); else setShowSetupHint(true); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 10,
                    background: bg.surface, border: `1px solid ${emailOpen ? accent : bg.border}`,
                    cursor: "pointer", transition: "all 0.2s", textAlign: "start"
                  }}
                >
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="2" y="4" width="20" height="16" rx="2"/>
                      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                    </svg>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: bg.text, marginBottom: 3 }}>
                      {settings.lang === "ar" ? "تسجيل الدخول بالبريد" : "Continue with Email"}
                    </div>
                    <div style={{ fontSize: 11, color: bg.muted }}>
                      {settings.lang === "ar" ? "استخدم بريدك الإلكتروني وكلمة المرور" : "Use your email and password"}
                    </div>
                  </div>
                </button>
                {emailOpen && configured && (
                  <form onSubmit={submitEmail} style={{ display: "flex", flexDirection: "column", gap: 10, padding: "14px 16px", borderRadius: 14, background: bg.surface, border: `1px solid ${bg.border}` }}>
                    <div style={{ display: "flex", gap: 6 }}>
                      {["signin", "signup"].map((m) => (
                        <button key={m} type="button" onClick={() => { setEmailMode(m); setEmailNote({ ok: false, text: "" }); }}
                          style={{ flex: 1, padding: "8px 10px", borderRadius: 9, cursor: "pointer", fontWeight: 700, fontSize: 12, border: `1px solid ${emailMode === m ? accent : bg.border}`, background: emailMode === m ? `${accent}22` : "transparent", color: emailMode === m ? accent : bg.muted }}>
                          {m === "signin" ? (settings.lang === "ar" ? "دخول" : "Sign in") : (settings.lang === "ar" ? "حساب جديد" : "Create account")}
                        </button>
                      ))}
                    </div>
                    <input type="email" autoComplete="email" required value={emailVal} onChange={(e) => setEmailVal(e.target.value)} placeholder={(settings.lang === "ar" ? "البريد الإلكتروني" : "Email")}
                      style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${bg.border}`, background: bg.card, color: bg.text, fontSize: 13, outline: "none" }} />
                    <input type="password" autoComplete={emailMode === "signup" ? "new-password" : "current-password"} required minLength={6} value={emailPw} onChange={(e) => setEmailPw(e.target.value)} placeholder={(settings.lang === "ar" ? "كلمة المرور" : "Password")}
                      style={{ padding: "10px 12px", borderRadius: 10, border: `1px solid ${bg.border}`, background: bg.card, color: bg.text, fontSize: 13, outline: "none" }} />
                    <button type="submit" disabled={emailBusy}
                      style={{ padding: "11px 14px", borderRadius: 10, border: "none", cursor: emailBusy ? "default" : "pointer", background: accent, color: "#fff", fontWeight: 800, fontSize: 13, opacity: emailBusy ? 0.7 : 1 }}>
                      {emailBusy ? (settings.lang === "ar" ? "جارٍ المعالجة..." : "Please wait...") : emailMode === "signup" ? (settings.lang === "ar" ? "إنشاء حساب" : "Create account") : (settings.lang === "ar" ? "تسجيل الدخول" : "Sign in")}
                    </button>
                    {emailMode === "signin" && (
                      <button type="button" onClick={submitReset} disabled={emailBusy}
                        style={{ alignSelf: "flex-start", background: "transparent", border: "none", color: accent, fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0, textDecoration: "underline", textUnderlineOffset: 3 }}>
                        {settings.lang === "ar" ? "نسيت كلمة المرور؟" : "Forgot password?"}
                      </button>
                    )}
                    {emailNote.text && <div role="status" style={{ fontSize: 11, color: emailNote.ok ? "#22c55e" : "#fca5a5" }}>{emailNote.text}</div>}
                  </form>
                )}
              </div>

              {/* Info Banner */}
              <div style={{ display: "flex", alignItems: "flex-start", gap: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12, padding: "12px 14px" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>
                <div style={{ fontSize: 11, color: bg.muted, lineHeight: 1.6 }}>
                  {settings.lang === "ar"
                    ? "بياناتك محفوظة محليًا دائمًا. تسجيل الدخول يتيح المزامنة السحابية فقط."
                    : "Your data is always saved locally. Signing in only enables cloud sync across devices."}
                </div>
              </div>

              {configured && (
                <button
                  type="button"
                  onClick={() => setShowFirebaseKeyForm((v) => !v)}
                  style={{
                    alignSelf: "flex-start",
                    background: "transparent",
                    border: "none",
                    color: accent,
                    padding: "4px 0",
                    fontSize: isMobile ? "var(--mob-font-base)" : 12,
                    fontWeight: 600,
                    cursor: "pointer",
                    textDecoration: "underline",
                    textUnderlineOffset: 3,
                  }}
                >
                  {showFirebaseKeyForm
                    ? settings.lang === "ar"
                      ? "إخفاء مفاتيح Firebase"
                      : "Hide Firebase keys"
                    : settings.lang === "ar"
                      ? "تعديل مفاتيح Firebase"
                      : "Edit Firebase keys"}
                </button>
              )}

              {/* Local backup file (export / import) */}
              <div data-testid="backup-block" style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 12 }}>
                <button type="button" onClick={() => onExportBackup?.()} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.text, padding: "8px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, cursor: "pointer" }}>
                  {settings.lang === "ar" ? "تصدير نسخة احتياطية" : "Export backup"}
                </button>
                <label style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.text, padding: "8px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, cursor: "pointer" }}>
                  {settings.lang === "ar" ? "استيراد نسخة احتياطية" : "Import backup"}
                  <input data-testid="backup-import-input" type="file" accept="application/json,.json" style={{ display: "none" }} onChange={async (e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (!f) return;
                    const parsed = await onParseBackup?.(f);
                    if (!parsed?.ok) { setBackupMsg(parsed?.error || "Import failed"); return; }
                    const list = parsed.categories.map((c) => `${c.key} (${c.count})`).join(", ");
                    const ok = window.confirm(settings.lang === "ar"
                      ? `سيتم استبدال هذه الأقسام فقط على هذا الجهاز بمحتوى الملف:\n${list}\n\nأي أقسام أخرى لن تتغير. سيتم حفظ نسخة من بيانات الجهاز الحالية كملف قبل الاستبدال. متابعة؟`
                      : `Only these categories on this device will be replaced with the file's contents:\n${list}\n\nAll other categories stay as they are. A copy of the current device data is saved to a file first. Continue?`);
                    if (!ok) { setBackupMsg(settings.lang === "ar" ? "تم الإلغاء" : "Cancelled, nothing changed"); return; }
                    const r = await onApplyBackup?.(parsed);
                    setBackupMsg(r?.ok ? (settings.lang === "ar" ? "تم الاستيراد" : `Imported: ${r.restored.join(", ")}`) : (r?.error || "Import failed"));
                  }} />
                </label>
                {backupMsg && <span data-testid="backup-msg" style={{ fontSize: 12, color: bg.muted }}>{backupMsg}</span>}
              </div>


              {/* Setup hint for unconfigured Firebase */}
              {!configured && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button onClick={() => setShowSetupHint(v => !v)} style={{ background: accent + "22", border: `1px solid ${accent}`, borderRadius: 9, color: accent, padding: "8px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, cursor: "pointer" }}>
                    {settings.lang === "ar" ? "إعداد Firebase" : "Setup Firebase"}
                  </button>
                  <button onClick={handleCopyEnvTemplate} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.text, padding: "8px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, cursor: "pointer" }}>
                    {copiedEnv ? <>Copied <Glyph name="check" size={12} /></> : "Copy .env template"}
                  </button>
                </div>
              )}

              {/* Installed .deb: no .env — paste web app keys here */}
              {(showFirebaseKeyForm || (showSetupHint && !configured)) && (
                <div style={{ marginTop: 12, padding: "12px 14px", borderRadius: 12, border: `1px solid ${bg.border}`, background: bg.surface }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: bg.text, marginBottom: 6 }}>
                    {settings.lang === "ar" ? "مفاتيح Firebase (التطبيق المثبت)" : "Firebase keys (installed app)"}
                  </div>
                  <div style={{ fontSize: 10, color: bg.muted, lineHeight: 1.5, marginBottom: 10 }}>
                    {settings.lang === "ar"
                      ? "من Firebase → إعدادات المشروع → تطبيقاتك → Web. احفظ ثم أعد التشغيل. أضف 127.0.0.1 في Authentication → Authorized domains."
                      : "From Firebase → Project settings → Your apps → Web. Save & restart. Add 127.0.0.1 under Authentication → Authorized domains."}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {[
                      ["apiKey", settings.lang === "ar" ? "API Key" : "API key"],
                      ["authDomain", "authDomain"],
                      ["projectId", "projectId"],
                      ["appId", "App ID"],
                    ].map(([key, label]) => (
                      <input
                        key={key}
                        value={fbLocal[key] || ""}
                        onChange={(e) => setFbLocal((p) => ({ ...p, [key]: e.target.value }))}
                        placeholder={label}
                        autoComplete="off"
                        spellCheck={false}
                        style={{
                          width: "100%",
                          boxSizing: "border-box",
                          padding: "9px 11px",
                          borderRadius: 9,
                          border: `1px solid ${bg.border}`,
                          background: bg.bg,
                          color: bg.text,
                          fontSize: 12,
                        }}
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        saveLocalFirebaseEnv({
                          apiKey: fbLocal.apiKey || "",
                          authDomain: fbLocal.authDomain || "",
                          projectId: fbLocal.projectId || "",
                          appId: fbLocal.appId || "",
                        });
                        window.location.reload();
                      }}
                      style={{
                        marginTop: 4,
                        padding: "10px 14px",
                        borderRadius: 10,
                        border: "none",
                        cursor: "pointer",
                        fontWeight: 800,
                        fontSize: 13,
                        background: accent,
                        color: "#fff",
                      }}
                    >
                      {settings.lang === "ar" ? "حفظ وإعادة تشغيل التطبيق" : "Save & restart app"}
                    </button>
                  </div>
                </div>
              )}

              {showSetupHint && isDemoMode && !configured && (
                <div style={{ fontSize: 10, color: bg.muted, background: bg.surface, border: `1px dashed ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px", lineHeight: 1.6 }}>
                  {settings.lang === "ar"
                    ? "للتطوير: أنشئ ملف `.env` في مجلد التطبيق بنفس المفاتيح (VITE_FIREBASE_…) ثم `pnpm run build`."
                    : "For dev builds: add `.env` in the desktop app folder with `VITE_FIREBASE_*` keys, then rebuild."}
                </div>
              )}

              {authError && <div style={{ fontSize: 11, color: "#fca5a5", background: "#7f1d1d22", border: "1px solid #7f1d1d44", borderRadius: 10, padding: "10px 14px" }}>{authError}</div>}
            </div>
          ) : (
            /* ─── SIGNED IN: User Profile + Sync Status ─── */
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* User Card */}
              <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "12px", display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 56, height: 56, borderRadius: 16, overflow: "hidden", border: `2px solid ${accent}55`, flexShrink: 0, background: bg.surface, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: `0 4px 16px ${accent}22` }}>
                  {user?.photoURL
                    ? <img src={user.photoURL} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <span style={{ fontSize: 22, fontWeight: 800, color: accent }}>{(user?.displayName || user?.email || "U").slice(0, 1).toUpperCase()}</span>
                  }
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: bg.text, marginBottom: 3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user?.displayName || user?.email?.split("@")[0] || "User"}
                  </div>
                  <div style={{ fontSize: 12, color: bg.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user?.email || ""}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 6 }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#22c55e", boxShadow: "0 0 6px #22c55e66" }} />
                    <span style={{ fontSize: 10, color: "#22c55e", fontWeight: 600 }}>{settings.lang === "ar" ? "متصل" : "Connected"}</span>
                  </div>
                </div>
              </div>

              {/* Sync Status Card */}
              <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: cloudSync?.status === "error" ? "#7f1d1d22" : `${accent}15`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {cloudSync?.status === "saving" ? <Glyph name="sync" size={16} /> : cloudSync?.status === "pulling" ? <Glyph name="cloud" size={16} /> : cloudSync?.status === "error" ? <Glyph name="warn" size={16} /> : <Glyph name="checkCircle" size={16} />}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: bg.text }}>
                      {settings.lang === "ar" ? "المزامنة السحابية" : "Cloud Sync"}
                    </div>
                    <div style={{ fontSize: 11, color: cloudSync?.status === "error" ? "#fca5a5" : bg.muted }}>
                      {cloudSync?.status === "saving" ? (settings.lang === "ar" ? "جاري الحفظ..." : "Saving...") :
                       cloudSync?.status === "pulling" ? (settings.lang === "ar" ? "جاري التحميل..." : "Pulling...") :
                       cloudSync?.status === "error" ? (cloudSync?.error || "Error") :
                       cloudSync?.lastSync ? `${settings.lang === "ar" ? "آخر مزامنة" : "Last sync"}: ${fmtDateTime(cloudSync.lastSync, settings)}` :
                       (settings.lang === "ar" ? "جاهز" : "Idle")}
                    </div>
                  </div>
                </div>
              </div>

              <SyncScopeCard lang={settings.lang} bg={bg} accent={accent} folders={folders} notes={notes} courses={courses} />
              <CaptureShortcutRow lang={settings.lang} bg={bg} accent={accent} />

              {/* Sign Out Button */}
              <button
                onClick={onLogout}
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
                  background: "#7f1d1d11", border: "1px solid #7f1d1d44", borderRadius: 12,
                  color: "#ef4444", padding: "12px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer",
                  transition: "all 0.2s"
                }}
                onMouseEnter={e => { e.currentTarget.style.background = "#7f1d1d33"; e.currentTarget.style.borderColor = "#ef4444"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "#7f1d1d11"; e.currentTarget.style.borderColor = "#7f1d1d44"; }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                {settings.lang === "ar" ? "تسجيل الخروج" : "Sign out"}
              </button>

              {authError && <div style={{ fontSize: 11, color: "#fca5a5", background: "#7f1d1d22", border: "1px solid #7f1d1d44", borderRadius: 10, padding: "10px 14px" }}>{authError}</div>}
            </div>
          )}
          <CloudSyncCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} />
          <DriveSyncCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} />
          <AccountDeletionCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} configured={configured} />
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "التركيز والأصوات" : "Focus & Sounds"} group="focus" wide icon="datetime">
          <FocusPresetsCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} />
          <AmbientSoundsCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} settings={settings} setSettings={setSettings} />
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "المقولات" : "Quotes"} group="appearance" icon="appearance">
          <QuotesSettingsCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} />
        </Section>

        {isMobile && (
        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "المشاركة إلى القراءة" : "Share to Reading"} group="appearance" icon="reading">
          <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "4px 2px" }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: 700, color: bg.text }}>{settings.lang === "ar" ? "شارك لينك إلى Stride" : "Share links to Stride"}</div>
              <div style={{ fontSize: 12.5, color: bg.muted, marginTop: 2 }}>{settings.lang === "ar" ? "Stride يظهر في تطبيقات المشاركة، واللينك يتحفظ في Reading في الـfolder اللي تختاره أو folder جديد." : "Stride appears in share sheets; the link saves to Reading in the folder you pick, or a new one."}</div>
            </div>
            <button type="button" role="switch" aria-checked={settings.shareToReadingEnabled !== false}
              aria-label={settings.lang === "ar" ? "المشاركة إلى القراءة" : "Share to Reading"}
              onClick={() => { const next = settings.shareToReadingEnabled === false; setSettings((prev) => ({ ...prev, shareToReadingEnabled: next })); setShareTargetEnabled(next); }}
              style={{ width: 52, height: 30, borderRadius: 999, border: "none", cursor: "pointer", flexShrink: 0, background: settings.shareToReadingEnabled !== false ? accent : bg.border, position: "relative", transition: "background .2s" }}>
              <span style={{ position: "absolute", top: 3, insetInlineStart: settings.shareToReadingEnabled !== false ? 25 : 3, width: 24, height: 24, borderRadius: "50%", background: "#fff", transition: "inset-inline-start .2s" }} />
            </button>
          </div>
        </Section>
        )}

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "المهام والمسارات" : "Tasks & Tracks"} group="features" icon="features">
          <TaskDefaultsCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} folders={folders} />
          <TagManager lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} tasks={tasks} setTasks={setTasks} />
          <ModulesCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} />
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "الاستيراد" : "Import"} group="integrations" icon="integrations">
          <ImportCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} folders={folders} tasks={tasks} setTasks={setTasks} />
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "ألوان التقويم" : "Calendar colours"} group="datetime" icon="datetime">
          <CalendarColorsCard lang={settings.lang} bg={bg} accent={accent} isMobile={isMobile} folders={folders} />
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "الملف الشخصي" : "Profile"} group="account" icon="account">
          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, overflow: "hidden", border: `1px solid ${bg.border}`, background: bg.surface, display: "flex", alignItems: "center", justifyContent: "center", color: bg.muted, fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>
                {(settings.profileAvatarUrl || user?.photoURL) ? <img src={(settings.profileAvatarUrl || user?.photoURL)} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : ((settings.profileDisplayName || user?.displayName || "U").slice(0, 1).toUpperCase())}
              </div>
              <label style={{ fontSize: 11, color: bg.muted, cursor: "pointer", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 10px" }}>
                {settings.lang === "ar" ? "رفع صورة" : "Upload photo"}
                <input
                  type="file"
                  accept="image/*"
                  style={{ display: "none" }}
                  onChange={handleProfileFileChange}
                />
              </label>
              <button onClick={() => setSettings(p => ({ ...p, profileAvatarUrl: "" }))} style={{ fontSize: 11, background: "transparent", border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.muted, padding: "7px 10px", cursor: "pointer" }}>{settings.lang === "ar" ? "مسح الصورة" : "Clear"}</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 8 }}>
              <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 9px" }}>
                <div style={{ fontSize: 10, color: bg.muted, marginBottom: 3 }}>{settings.lang === "ar" ? "حالة الحساب" : "Account state"}</div>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text }}>{isDemoMode ? "Local" : "Connected"}</div>
              </div>
              <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 9px" }}>
                <div style={{ fontSize: 10, color: bg.muted, marginBottom: 3 }}>{settings.lang === "ar" ? "النسق" : "Profile mode"}</div>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text }}>{settings.profileDisplayName ? "Custom" : "Default"}</div>
              </div>
            </div>
            <label style={{ fontSize: 11, color: bg.muted }}>
              {settings.lang === "ar" ? "الاسم الظاهر" : "Display name"}
              <input
                value={settings.profileDisplayName || ""}
                onChange={e => setSettings(p => ({ ...p, profileDisplayName: e.target.value }))}
                placeholder={user?.displayName || "Your name"}
                style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px 9px", color: bg.text, outline: "none" }}
              />
            </label>
            <label style={{ fontSize: 11, color: bg.muted }}>
              {settings.lang === "ar" ? "رابط الصورة" : "Avatar URL"}
              <input
                value={settings.profileAvatarUrl || ""}
                onChange={e => setSettings(p => ({ ...p, profileAvatarUrl: e.target.value }))}
                placeholder="https://..."
                style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px 9px", color: bg.text, outline: "none" }}
              />
            </label>
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "وضع الأيقونات" : "Icon Mode"} group="features" icon="features">
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            {[{ id: "specific", label: "Specific per item" }, { id: "generic", label: "General icons" }].map(m => (
              <button key={m.id} onClick={() => setSettings(p => ({ ...p, iconMode: m.id }))} style={{
                flex: 1, padding: "10px", borderRadius: 10, fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer",
                background: (settings.iconMode || "specific") === m.id ? accent + "22" : "transparent",
                border: `1px solid ${(settings.iconMode || "specific") === m.id ? accent : bg.border}`,
                color: (settings.iconMode || "specific") === m.id ? accent : bg.muted,
              }}>{m.label}</button>
            ))}
          </div>
          <div style={{ fontSize: 11, color: bg.muted }}>Use `General icons` if your courses/habits are different from defaults.</div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "نمط الأيقونات" : "Icon Style"} group="features" icon="features">
          <div style={{ display: "flex", gap: 8 }}>
            {[{ id: "modern", label: "Modern (TickTick-style)" }, { id: "emoji", label: "Emoji" }].map(m => (
              <button key={m.id} onClick={() => setSettings(p => ({ ...p, iconStyle: m.id }))} style={{
                flex: 1, padding: "10px", borderRadius: 10, fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer",
                background: (settings.iconStyle || "modern") === m.id ? accent + "22" : "transparent",
                border: `1px solid ${(settings.iconStyle || "modern") === m.id ? accent : bg.border}`,
                color: (settings.iconStyle || "modern") === m.id ? accent : bg.muted,
              }}>{m.label}</button>
            ))}
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "سلوك المهام والمهام الفرعية" : "Task & Subtask Behavior"} group="features" icon="features">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {[
              { key: "showSubtaskDetails", label: settings.lang === "ar" ? "فتح تفاصيل المهمة الفرعية عند الضغط" : "Open subtask detail panel on click", desc: settings.lang === "ar" ? "اضغط على أي مهمة فرعية لعرض الوصف والتاريخ والأولوية" : "Click any subtask to view description, date and priority" },
              { key: "showDatePickerIcon", label: settings.lang === "ar" ? "أيقونة التاريخ على المهام" : "Date picker icon on tasks", desc: settings.lang === "ar" ? "عرض أيقونة التقويم بجانب كل مهمة" : "Show calendar icon next to each task" },
              { key: "ctxStartFocus", label: settings.lang === "ar" ? "بدء التركيز في القائمة" : "Start Focus in context menu", desc: settings.lang === "ar" ? "إضافة خيار بدء التركيز (بومودورو) في القائمة" : "Add Start Focus (Pomodoro) option to context menu" },
              { key: "ctxConvertNote", label: settings.lang === "ar" ? "تحويل إلى ملاحظة في القائمة" : "Convert to Note in context menu", desc: settings.lang === "ar" ? "إضافة خيار تحويل المهمة إلى ملاحظة" : "Add Convert to Note option to context menu" },
              { key: "ctxCopyInfo", label: settings.lang === "ar" ? "نسخ المعلومات في القائمة" : "Copy Info in context menu", desc: settings.lang === "ar" ? "إضافة خيار نسخ معلومات المهمة" : "Add Copy Task Info option to context menu" },
            ].map(opt => (
              <div key={opt.key} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "6px 0", borderBottom: `1px solid ${bg.border}22` }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: bg.text }}>{opt.label}</div>
                  <div style={{ fontSize: 10, color: bg.muted }}>{opt.desc}</div>
                </div>
                <button onClick={() => setSettings(p => ({ ...p, [opt.key]: !(p[opt.key] !== false) }))} style={{ width: 40, height: 22, borderRadius: 11, border: "none", background: settings[opt.key] !== false ? accent : "#4a536733", cursor: "pointer", position: "relative", transition: "background 0.2s", flexShrink: 0 }}>
                  <div style={{ position: "absolute", top: 2, left: settings[opt.key] !== false ? 20 : 2, width: 18, height: 18, borderRadius: "50%", background: "#fff", transition: "left 0.2s", boxShadow: "0 1px 3px #0003" }} />
                </button>
              </div>
            ))}
          </div>
        </Section>



        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={t.folders} group="features" icon="smartlist">
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder={t.addFolder} style={{ flex: 1, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 9px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }} />
            <button onClick={() => { const v = (newFolderName || "").trim(); if (!v) return; onAddFolder(v); setNewFolderName(""); }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "7px 11px", cursor: "pointer", fontWeight: 700 }}>Add</button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(folders || []).map(f => (
              <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${editingFolderId === f.id ? accent + "55" : bg.border}`, borderRadius: 9, padding: "7px 9px" }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color, display: "inline-block", flexShrink: 0 }} />
                {editingFolderId === f.id ? (
                  <input autoFocus value={editingFolderName} onChange={e => setEditingFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingFolderName.trim(); if (v) onRenameFolder(f.id, v); setEditingFolderId(null); setEditingFolderName(""); } if (e.key === "Escape") { setEditingFolderId(null); setEditingFolderName(""); } }} onBlur={() => { const v = editingFolderName.trim(); if (v) onRenameFolder(f.id, v); setEditingFolderId(null); setEditingFolderName(""); }} style={{ flex: 1, background: bg.card, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }} />
                ) : (
                  <span style={{ flex: 1, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text }}>{f.name}</span>
                )}
                <button onClick={() => { if (editingFolderId === f.id) { const v = editingFolderName.trim(); if (v) onRenameFolder(f.id, v); setEditingFolderId(null); setEditingFolderName(""); } else { setEditingFolderId(f.id); setEditingFolderName(f.name); } }} style={{ background: "transparent", border: `1px solid ${bg.border}`, color: bg.muted, borderRadius: 7, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}>{editingFolderId === f.id ? <Glyph name="check" size={12} /> : "Edit"}</button>
                <button onClick={() => onDeleteFolder(f.id)} style={{ background: "#7f1d1d22", border: "1px solid #7f1d1d", color: "#ef4444", borderRadius: 7, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}>Delete</button>
              </div>
            ))}
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={t.graphSettings} group="more" icon="more">
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <label style={{ fontSize: 11, color: bg.muted }}>{t.linkDistance}: {graphPrefs.linkDistance}
              <input type="range" min="70" max="190" value={graphPrefs.linkDistance} onChange={e => setGraphSettings(p => ({ ...p, linkDistance: Number(e.target.value) }))} style={{ width: "100%" }} />
            </label>
            <label style={{ fontSize: 11, color: bg.muted }}>{t.nodeCharge}: {graphPrefs.nodeCharge}
              <input type="range" min="-520" max="-120" step="10" value={graphPrefs.nodeCharge} onChange={e => setGraphSettings(p => ({ ...p, nodeCharge: Number(e.target.value) }))} style={{ width: "100%" }} />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, cursor: "pointer" }}>
              <input type="checkbox" checked={Boolean(graphPrefs.showLocked)} onChange={e => setGraphSettings(p => ({ ...p, showLocked: e.target.checked }))} />
              {t.showLocked}
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, cursor: "pointer" }}>
              <input type="checkbox" checked={Boolean(graphPrefs.showHabits)} onChange={e => setGraphSettings(p => ({ ...p, showHabits: e.target.checked }))} />
              Show habits on graph
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, cursor: "pointer" }}>
              <input type="checkbox" checked={Boolean(graphPrefs.showCourses)} onChange={e => setGraphSettings(p => ({ ...p, showCourses: e.target.checked }))} />
              Show courses on graph
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, cursor: "pointer" }}>
              <input type="checkbox" checked={Boolean(graphPrefs.showTaskStages)} onChange={e => setGraphSettings(p => ({ ...p, showTaskStages: e.target.checked }))} />
              Show task stages
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, cursor: "pointer" }}>
              <input type="checkbox" checked={Boolean(graphPrefs.showCompletionPanel)} onChange={e => setGraphSettings(p => ({ ...p, showCompletionPanel: e.target.checked }))} />
              Show completion summary
            </label>
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "مكتبة الأيقونات" : "Icon Library"} group="features" wide icon="features">
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <input value={newIcon} onChange={e => setNewIcon(e.target.value)} placeholder="Add icon name or emoji" style={{ flex: 1, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 9px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }} />
            <button onClick={() => {
              const v = (newIcon || "").trim();
              if (!v) return;
              setIconLibrary(p => p.includes(v) ? p : [v, ...p]);
              setNewIcon("");
            }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "7px 11px", cursor: "pointer", fontWeight: 700 }}>+</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {(iconLibrary || []).map((ic, idx) => (
              <button
                key={`${ic}_${idx}`}
                onClick={() => setIconLibrary(p => p.filter((_, i) => i !== idx))}
                title="Remove icon"
                style={{
                  display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44,
                  background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12,
                  cursor: "pointer", transition: "all 0.2s"
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = "#ef4444"; e.currentTarget.style.background = "#ef444411"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = bg.border; e.currentTarget.style.background = bg.surface; }}
              >
                <LucideIcon name={ic} size={20} />
              </button>
            ))}
          </div>
        </Section>

        {/* Custom Icons */}
        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={t.customIcons} group="features" icon="appearance">
          <div style={{ fontSize: 11, color: bg.muted, marginBottom: 10 }}>{t.iconPicker}</div>
          <div style={{ fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, marginBottom: 7 }}>Habits</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
            {(habits || []).map(h => (
              <div key={h.id} onClick={() => setIconTarget(h.iconKey)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", background: bg.surface, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px", border: `1px solid ${bg.border}`, minWidth: 52 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 22, height: 22 }}><LucideIcon name={(settings.iconMode || "specific") === "generic" ? (icons.habit_generic || "check-circle") : (icons[h.iconKey] || icons.habit_generic || "check-circle")} size={22} /></div>
                <span style={{ fontSize: 9, color: bg.muted, textAlign: "center" }}>{(settings.lang === "ar" ? (h.nameAr || h.nameEn || h.name) : (h.nameEn || h.nameAr || h.name) || "").slice(0, 8)}</span>
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, marginBottom: 7 }}>Courses</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
            {(courses || []).map(c => (
              <div key={c.id} onClick={() => setIconTarget(c.iconKey)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", background: bg.surface, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px", border: `1px solid ${bg.border}`, minWidth: 52 }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 22, height: 22 }}><LucideIcon name={(settings.iconMode || "specific") === "generic" ? (icons.course_generic || "book") : (icons[c.iconKey] || icons.course_generic || "book")} size={22} /></div>
                <span style={{ fontSize: 9, color: bg.muted, textAlign: "center" }}>{c.name.slice(0, 6)}</span>
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, marginBottom: 7 }}>Navigation</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {["today", "tasks", "courses", "habits", "graph", "notes", "stats", "settings"].map(k => (
              <div key={k} onClick={() => setIconTarget(`tab_${k}`)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", background: bg.surface, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px", border: `1px solid ${bg.border}`, minWidth: 52 }}>
                <span style={{ fontSize: 22 }}>{icons[`tab_${k}`]}</span>
                <span style={{ fontSize: 9, color: bg.muted }}>{k}</span>
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, margin: "12px 0 7px" }}>General</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {["course_generic", "habit_generic", "hub", "session_node", "remaining"].map(k => (
              <div key={k} onClick={() => setIconTarget(k)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", background: bg.surface, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px", border: `1px solid ${bg.border}`, minWidth: 52 }}>
                <span style={{ fontSize: 22 }}>{icons[k]}</span>
                <span style={{ fontSize: 9, color: bg.muted }}>{k.replace("_", " ")}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={isAr ? "بياناتك" : "Your data"} group="more" icon="more">
          <StatTiles items={dataCounts} bg={bg} accent={accent} />
          <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
            <InfoRow bg={bg} accent={accent} label={isAr ? "حالة المزامنة" : "Sync status"} value={syncText} />
            <InfoRow bg={bg} accent={accent} label={isAr ? "الإصدار" : "Version"} value={appVersion} />
          </div>
        </Section>

        {/* Danger Zone */}
        <Section settingsTab={settingsTab} bg={bg} accent={accent} isMobile={isMobile} title={settings.lang === "ar" ? "منطقة الخطر" : "Danger Zone"} group="more" icon="more">
          {!resetConfirm ? (
            <button onClick={() => setResetConfirm(true)} style={{ width: "100%", background: "#7f1d1d22", border: "1px solid #7f1d1d", borderRadius: 10, color: "#ef4444", padding: "10px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{t.resetData}</button>
          ) : (
            <div style={{ background: "#7f1d1d22", borderRadius: 10, padding: "12px", border: "1px solid #7f1d1d" }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: "#fca5a5", marginBottom: 10 }}>{t.resetConfirm}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={async () => {
                  // Fence in-flight sync cycles and forget baselines BEFORE any data is removed, so a cycle that
                  // finishes after this cannot push the emptied state or re-persist an old baseline. Cloud is untouched.
                  try { freezeStorageForReset(); } catch { }
                  try { clearSyncBaselines(); } catch { }
                  let drained = false;
                  try { drained = await drainPendingWrites(); } catch { }
                  let failed = !drained; // a write that never settled could still land after deletion: do not delete
                  try {
                    const artifactStore = typeof window !== "undefined" && window.storage && typeof window.storage.list === "function" && typeof window.storage.delete === "function" ? window.storage : null;
                    if (artifactStore && drained) {
                      const res = await artifactStore.list();
                      if (!res || res.error) failed = true;
                      for (const k of ((res && res.keys) || [])) {
                        if (!/^mlpv\d+_/.test(k)) continue; // only the app's own key families (data and unresolved markers)
                        const ok = await artifactStore.delete(k);
                        if (ok === false) failed = true;
                      }
                    }
                    if (drained) Object.keys(window.localStorage)
                      .filter((k) => /^mlpv\d+_/.test(k))
                      .forEach((k) => window.localStorage.removeItem(k));
                  } catch { failed = true; }
                  if (failed) {
                    try { window.alert(settings.lang === "ar" ? "تعذّر مسح كل البيانات. تم إيقاف الحفظ مؤقتًا. أعد تحميل التطبيق ثم حاول إعادة الضبط مرة أخرى." : "Reset could not clear all saved data. Saving is paused. Reload the app, then try Reset again."); } catch { }
                    return;
                  }
                  // Only after every data key is gone: drop the two app-owned migration flags so boot takes the fresh-install path.
                  try { ["folder_pages_refactored_v22", "independent_progress_v24"].forEach((k) => window.localStorage.removeItem(k)); } catch { }
                  window.location.reload();
                }} style={{ flex: 1, background: "#ef4444", border: "none", borderRadius: 8, color: "#fff", padding: "8px", cursor: "pointer", fontWeight: 700 }}>Reset</button>
                <button onClick={() => setResetConfirm(false)} style={{ flex: 1, background: "#1a2235", border: "none", borderRadius: 8, color: "#94a3b8", padding: "8px", cursor: "pointer" }}>{t.cancel}</button>
              </div>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// GRAPH VIEW
// ═══════════════════════════════════════════════════════════════

