import React, { useState, useEffect, useRef, useMemo } from "react";
import * as d3 from "d3";
import { useStorage } from "./hooks/useStorage";
import { flattenSubtasks } from "./utils/subtasks";
import { useGoogleAuth } from "./auth/useGoogleAuth";
import AuthGate from "./auth/AuthGate";
import { useCloudSync } from "./hooks/useCloudSync";
import ProfessionalNotes from "./components/ProfessionalNotes";
import {
  T,
  THEMES,
  ACCENTS,
  FONTS,
  BG_STYLES,
  DEFAULT_ICONS,
  ICON_POOL,
  COURSES_BASE,
  HABITS_BASE,
  TODAY,
} from "./config/appData";

const ROOT_MY_LIFE_ID = "my_life";
const ROOT_MY_LIFE_NAME = "My Life";
const ROOT_CONTENT_FOLDER_ID = "folder_content";
const ROOT_CONTENT_FOLDER_NAME = "Content";
const GRAPH_SETTINGS_DEFAULT = {
  showLocked: true,
  linkDistance: 120,
  nodeCharge: -280,
  showHabits: true,
  showCourses: true,
  showTaskStages: true,
  showCompletionPanel: true,
};
const CORE_FOLDER_PAGES_DEFAULT = {};

const toDateKey = (value = new Date()) => {
  const d = value instanceof Date ? value : new Date(value);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const reorderByIds = (list, fromId, toId) => {
  const arr = Array.isArray(list) ? [...list] : [];
  const fromIndex = arr.indexOf(fromId);
  const toIndex = arr.indexOf(toId);
  if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return arr;
  const [item] = arr.splice(fromIndex, 1);
  arr.splice(toIndex, 0, item);
  return arr;
};

const SOUND_ASSET_MAP = {
  tick: "/sounds/tick.mp3",
  soft: "/sounds/soft.mp3",
  focus: "/sounds/focus.mp3",
  urgent: "/sounds/urgent.mp3",
};

function TrashIcon({ size = 12, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 7H20" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M9 7V5.8C9 5.35817 9.35817 5 9.8 5H14.2C14.6418 5 15 5.35817 15 5.8V7" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M7.5 9L8.1 18.2C8.13531 18.7413 8.58471 19.16 9.12721 19.16H14.8728C15.4153 19.16 15.8647 18.7413 15.9 18.2L16.5 9" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M10.5 11.2V16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13.5 11.2V16" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function EditIcon({ size = 12, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M4 20H8L18.2 9.8C18.6418 9.35817 18.6418 8.64183 18.2 8.2L15.8 5.8C15.3582 5.35817 14.6418 5.35817 14.2 5.8L4 16V20Z" stroke={color} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M13 7L17 11" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function MoreIcon({ size = 14, color = "currentColor" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="6" cy="12" r="1.8" fill={color} />
      <circle cx="12" cy="12" r="1.8" fill={color} />
      <circle cx="18" cy="12" r="1.8" fill={color} />
    </svg>
  );
}

function SettingsGlyph({ icon, size = 14, color = "currentColor" }) {
  const common = { stroke: color, strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round", fill: "none" };
  switch (icon) {
    case "account":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="8" r="3.2" {...common} /><path d="M5 19C5 15.8 7.8 14 12 14C16.2 14 19 15.8 19 19" {...common} /></svg>;
    case "premium":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M4 8L8.5 12L12 6L15.5 12L20 8L18.5 18H5.5L4 8Z" {...common} /></svg>;
    case "features":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M9 4H4V9H9V4Z" {...common} /><path d="M20 4H15V9H20V4Z" {...common} /><path d="M9 15H4V20H9V15Z" {...common} /><path d="M20 15H15V20H20V15Z" {...common} /></svg>;
    case "smartlist":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 6H20" {...common} /><path d="M8 12H20" {...common} /><path d="M8 18H20" {...common} /><circle cx="4.5" cy="6" r="1" fill={color} /><circle cx="4.5" cy="12" r="1" fill={color} /><circle cx="4.5" cy="18" r="1" fill={color} /></svg>;
    case "notifications":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M6 16H18L16.8 14V10.2C16.8 7.45 14.75 5.2 12 5.2C9.25 5.2 7.2 7.45 7.2 10.2V14L6 16Z" {...common} /><path d="M10 18C10.4 19.1 11.1 19.7 12 19.7C12.9 19.7 13.6 19.1 14 18" {...common} /></svg>;
    case "datetime":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="7" {...common} /><path d="M12 8V12L14.8 13.8" {...common} /></svg>;
    case "appearance":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M12 4C7.6 4 4 7.6 4 12C4 16.4 7.6 20 12 20C13.7 20 15 18.7 15 17C15 16.2 14.7 15.5 14.3 14.9C13.9 14.4 13.6 13.9 13.6 13.2C13.6 11.8 14.7 10.7 16.1 10.7H18.1C19.6 10.7 20.8 9.5 20.8 8C20.8 5.8 16.6 4 12 4Z" {...common} /><circle cx="8" cy="10" r="1" fill={color} /><circle cx="10" cy="7.5" r="1" fill={color} /></svg>;
    case "more":
      return <MoreIcon size={size} color={color} />;
    case "integrations":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7.5 9.5L4.5 12L7.5 14.5" {...common} /><path d="M16.5 9.5L19.5 12L16.5 14.5" {...common} /><path d="M10.2 17L13.8 7" {...common} /></svg>;
    case "collaborate":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="8" cy="8" r="2.5" {...common} /><circle cx="16" cy="9.5" r="2.5" {...common} /><path d="M3.8 18C4.5 15.8 6.2 14.6 8.5 14.6C10.8 14.6 12.4 15.8 13.1 18" {...common} /><path d="M12.5 18C13.1 16.5 14.3 15.6 16 15.6C17.7 15.6 18.9 16.5 19.5 18" {...common} /></svg>;
    case "shortcuts":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="3.8" y="6" width="16.4" height="12" rx="2.2" {...common} /><path d="M7 10H9" {...common} /><path d="M11 10H13" {...common} /><path d="M15 10H17" {...common} /><path d="M7 14H14" {...common} /></svg>;
    case "about":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="8" {...common} /><path d="M12 10V16" {...common} /><circle cx="12" cy="7.4" r="1" fill={color} /></svg>;
    case "calendar":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="4" y="6" width="16" height="14" rx="2" {...common} /><path d="M8 4V8" {...common} /><path d="M16 4V8" {...common} /><path d="M4 10H20" {...common} /></svg>;
    case "today":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2" {...common} /><path d="M8 3V7" {...common} /><path d="M16 3V7" {...common} /><path d="M4 10H20" {...common} /></svg>;
    case "tasks":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M8 7H20" {...common} /><path d="M8 12H20" {...common} /><path d="M8 17H20" {...common} /><path d="M4 7L5.4 8.4L7 6.8" {...common} /><path d="M4 12L5.4 13.4L7 11.8" {...common} /></svg>;
    case "notes":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7 4H15L19 8V20H7Z" {...common} /><path d="M15 4V8H19" {...common} /><path d="M10 12H16" {...common} /><path d="M10 15H16" {...common} /></svg>;
    case "settings":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="3" {...common} /><path d="M19 12C19 11.5 18.9 11 18.8 10.6L20.4 9.4L18.8 6.6L16.9 7.2C16.2 6.6 15.4 6.2 14.5 6L14.2 4H9.8L9.5 6C8.6 6.2 7.8 6.6 7.1 7.2L5.2 6.6L3.6 9.4L5.2 10.6C5.1 11 5 11.5 5 12C5 12.5 5.1 13 5.2 13.4L3.6 14.6L5.2 17.4L7.1 16.8C7.8 17.4 8.6 17.8 9.5 18L9.8 20H14.2L14.5 18C15.4 17.8 16.2 17.4 16.9 16.8L18.8 17.4L20.4 14.6L18.8 13.4C18.9 13 19 12.5 19 12Z" {...common} /></svg>;
    case "cloud":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M7.5 18H16.5C18.4 18 20 16.4 20 14.5C20 12.8 18.8 11.3 17.2 10.9C16.7 8.7 14.8 7 12.5 7C10.4 7 8.6 8.4 8 10.4C6.1 10.5 4.6 12 4.6 13.9C4.6 16.1 5.8 18 7.5 18Z" {...common} /></svg>;
    case "link":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M10 13L14 9" {...common} /><path d="M8.2 15.2L6.5 16.9C5.1 18.3 2.9 18.3 1.5 16.9C0.1 15.5 0.1 13.3 1.5 11.9L4.7 8.7C6.1 7.3 8.3 7.3 9.7 8.7" {...common} /><path d="M14.3 15.3C15.7 16.7 17.9 16.7 19.3 15.3L22.5 12.1C23.9 10.7 23.9 8.5 22.5 7.1C21.1 5.7 18.9 5.7 17.5 7.1L15.8 8.8" {...common} /></svg>;
    case "language":
      return <svg width={size} height={size} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="12" cy="12" r="8" {...common} /><path d="M4 12H20" {...common} /><path d="M12 4C14.5 6.2 16 9 16 12C16 15 14.5 17.8 12 20" {...common} /><path d="M12 4C9.5 6.2 8 9 8 12C8 15 9.5 17.8 12 20" {...common} /></svg>;
    default:
      return <MoreIcon size={size} color={color} />;
  }
}

const svgDataUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
const SCENIC_BACKGROUNDS = {
  tick_sunrise_statue: {
    label: "Sunrise Statue",
    labelAr: "شروق التمثال",
    image: svgDataUri("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 1400'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='%23f7c3a5'/><stop offset='0.5' stop-color='%23f0d5bc'/><stop offset='1' stop-color='%23e8d8c7'/></linearGradient><linearGradient id='h' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='%23d78f5f' stop-opacity='.3'/><stop offset='1' stop-color='%23d8a67a' stop-opacity='.12'/></linearGradient></defs><rect width='800' height='1400' fill='url(%23g)'/><path d='M0 1060h800v340H0z' fill='%23dfc2ad' opacity='.52'/><path d='M-50 210 240 120 520 240 820 150v210H-50z' fill='url(%23h)'/><path d='M130 1350c15-210 30-480 85-650 20-62 45-110 85-130l32 15-12 165 30 0 10-140 54 30-10 230 28 6 18-190 58 40-28 265 34 12 10-180 40 26-20 182 50 18 12 301z' fill='%23edd9c6' opacity='.94'/><path d='M340 365l78-24 72 38-26 22-95 9z' fill='%23d7b998' opacity='.88'/><circle cx='84' cy='84' r='34' fill='%23fbead4' opacity='.65'/></svg>")
  },
  tick_evening_hills: {
    label: "Evening Hills",
    labelAr: "تلال المساء",
    image: svgDataUri("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 1400'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='%23ffd8be'/><stop offset='0.45' stop-color='%23f2cfb6'/><stop offset='1' stop-color='%23d5dfe9'/></linearGradient></defs><rect width='800' height='1400' fill='url(%23g)'/><circle cx='540' cy='260' r='120' fill='%23f4a97f' opacity='.35'/><path d='M0 770c100-120 260-140 380-50 150 110 255 85 420-20v700H0z' fill='%23dcbca8' opacity='.5'/><path d='M0 880c125-95 245-90 380-5 150 95 250 80 420-50v575H0z' fill='%23c7b9ca' opacity='.46'/><path d='M0 1020c120-88 230-75 370-20 175 68 295 50 430-25v425H0z' fill='%23a3a4c1' opacity='.42'/></svg>")
  },
  tick_mint_breeze: {
    label: "Mint Breeze",
    labelAr: "نسيم النعناع",
    image: svgDataUri("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 800 1400'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='%2382d5c2'/><stop offset='0.55' stop-color='%23d7f5eb'/><stop offset='1' stop-color='%23fdf3ce'/></linearGradient></defs><rect width='800' height='1400' fill='url(%23g)'/><path d='M0 1160c80-80 170-125 280-135 135-12 220 22 340 96 65 40 120 60 180 70v209H0z' fill='%23d4f1e7' opacity='.7'/><path d='M0 980c130-90 225-110 360-78 128 30 248 88 440 39v230H0z' fill='%23bae5dc' opacity='.48'/><path d='M20 222c120 30 220 36 340-8 110-40 184-38 320 12' stroke='%23ffffff' stroke-width='24' stroke-linecap='round' opacity='.25' fill='none'/><path d='M80 302c120 30 220 36 340-8 110-40 184-38 320 12' stroke='%23ffffff' stroke-width='18' stroke-linecap='round' opacity='.2' fill='none'/></svg>")
  },
};
const SCENIC_BACKGROUND_STYLES = Object.entries(SCENIC_BACKGROUNDS).map(([id, item]) => ({ id, label: item.label, labelAr: item.labelAr, isScenic: true }));

const ATMOSPHERE_BACKGROUNDS = {
  city_cairo: "linear-gradient(135deg, #f97316 0%, #ef4444 55%, #d97706 100%)",
  city_london: "linear-gradient(135deg, #9333ea 0%, #6366f1 55%, #ec4899 100%)",
  city_losangeles: "linear-gradient(135deg, #7c3aed 0%, #f97316 60%, #db2777 100%)",
  city_moscow: "linear-gradient(135deg, #0891b2 0%, #2563eb 55%, #0ea5e9 100%)",
  city_newyork: "linear-gradient(135deg, #f59e0b 0%, #f97316 55%, #fb7185 100%)",
  city_sanfrancisco: "linear-gradient(135deg, #f97316 0%, #fb7185 55%, #f59e0b 100%)",
  city_seoul: "linear-gradient(135deg, #14b8a6 0%, #67e8f9 55%, #fde68a 100%)",
  city_shanghai: "linear-gradient(135deg, #2563eb 0%, #4f46e5 55%, #22d3ee 100%)",
  city_sydney: "linear-gradient(135deg, #1d4ed8 0%, #312e81 55%, #0ea5e9 100%)",
  city_tokyo: "linear-gradient(135deg, #f472b6 0%, #a78bfa 55%, #38bdf8 100%)",
  season_spring: "linear-gradient(135deg, #84cc16 0%, #22c55e 55%, #facc15 100%)",
  season_summer: "linear-gradient(135deg, #38bdf8 0%, #06b6d4 45%, #fde047 100%)",
  season_autumn: "linear-gradient(135deg, #f59e0b 0%, #fb7185 45%, #f97316 100%)",
  season_winter: "linear-gradient(135deg, #93c5fd 0%, #60a5fa 45%, #c4b5fd 100%)",
  photo_architecture: "linear-gradient(135deg, #475569 0%, #1e293b 100%)",
  photo_bw: "linear-gradient(135deg, #6b7280 0%, #111827 100%)",
  photo_desert: "linear-gradient(135deg, #f59e0b 0%, #b45309 100%)",
  photo_greenery: "linear-gradient(135deg, #16a34a 0%, #065f46 100%)",
  photo_swallow: "linear-gradient(135deg, #0284c7 0%, #312e81 100%)",
  photo_dawn: "linear-gradient(135deg, #be123c 0%, #7c2d12 100%)",
  photo_blossom: "linear-gradient(135deg, #9d174d 0%, #312e81 100%)",
  photo_frozen: "linear-gradient(135deg, #0c4a6e 0%, #1e293b 100%)",
  photo_meadow: "linear-gradient(135deg, #166534 0%, #1f2937 100%)",
  photo_silence: "linear-gradient(135deg, #334155 0%, #020617 100%)",
};

const BACKGROUND_GROUPS = [
  { id: "basic", title: "Basic", titleAr: "أساسي", ids: ["solid", "grid", "dots", "circuit", "noise"] },
  { id: "tick", title: "TickTick-style", titleAr: "ستايل TickTick", ids: SCENIC_BACKGROUND_STYLES.map(s => s.id) },
  { id: "city", title: "City Series", titleAr: "سلسلة المدن", ids: BG_STYLES.filter(s => s.id.startsWith("city_")).map(s => s.id) },
  { id: "season", title: "Season Series", titleAr: "سلسلة الفصول", ids: BG_STYLES.filter(s => s.id.startsWith("season_")).map(s => s.id) },
  { id: "photo", title: "Photograph", titleAr: "تصوير", ids: BG_STYLES.filter(s => s.id.startsWith("photo_")).map(s => s.id) },
];

const PAGE_TYPES = [
  { id: 'tasks', icon: '📋', nameEn: 'Tasks', nameAr: 'مهام', descEn: 'Regular list.', descAr: 'قائمة مهام.', color: '#94a3b8' },
  { id: 'notebook', icon: '📓', nameEn: 'Notebook', nameAr: 'ملاحظات', descEn: 'Rich notes.', descAr: 'ملاحظات نصية.', color: '#38bdf8' },
  { id: 'habits', icon: '🔁', nameEn: 'Habits', nameAr: 'عادات', descEn: 'Daily habits.', descAr: 'عادات يومية.', color: '#22c55e' },
  { id: 'courses', icon: '🎓', nameEn: 'Courses', nameAr: 'كورسات', descEn: 'Study tracking.', descAr: 'متابعة المواد.', color: '#ec4899' },
  { id: 'goal', icon: '🎯', nameEn: 'Goal', nameAr: 'My Goal', descAr: 'هدفي.', descEn: 'Track progress.', color: '#f97316' },
  { id: 'review', icon: '📖', nameEn: 'Review', nameAr: 'مراجعة', descEn: 'Flashcards.', descAr: 'بطاقات تعليمية.', color: '#8b5cf6' },
];

function getBackgroundPreviewStyle(styleId, bg, customBackgroundMap) {
  if (customBackgroundMap?.has(styleId)) {
    const custom = customBackgroundMap.get(styleId);
    return {
      backgroundColor: bg.surface,
      backgroundImage: `url(${custom?.image || custom?.dataUrl || custom?.url || ""})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  if (SCENIC_BACKGROUNDS[styleId]) {
    return {
      backgroundColor: bg.surface,
      backgroundImage: `url(${SCENIC_BACKGROUNDS[styleId].image})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  if (styleId === "solid") return { background: `linear-gradient(135deg, ${bg.surface}, ${bg.card})` };
  if (styleId === "grid") return { backgroundColor: bg.surface, backgroundImage: `linear-gradient(${bg.border}66 1px,transparent 1px),linear-gradient(90deg,${bg.border}66 1px,transparent 1px)`, backgroundSize: "20px 20px" };
  if (styleId === "dots") return { backgroundColor: bg.surface, backgroundImage: `radial-gradient(circle,${bg.border}99 1.4px,transparent 1.6px)`, backgroundSize: "14px 14px" };
  if (styleId === "circuit") return { backgroundColor: bg.surface, backgroundImage: `linear-gradient(90deg, transparent 46%, ${bg.border}88 46%, ${bg.border}88 54%, transparent 54%),linear-gradient(transparent 46%, ${bg.border}88 46%, ${bg.border}88 54%, transparent 54%)`, backgroundSize: "24px 24px" };
  if (styleId === "noise") return { background: `radial-gradient(circle at 20% 25%, ${bg.border} 0 2px, transparent 3px),radial-gradient(circle at 80% 70%, ${bg.border} 0 1px, transparent 2px),radial-gradient(circle at 50% 55%, ${bg.border}99 0 1px, transparent 2px),linear-gradient(135deg, ${bg.surface}, ${bg.card})`, backgroundSize: "18px 18px,22px 22px,14px 14px,auto" };
  return { background: ATMOSPHERE_BACKGROUNDS[styleId] || `linear-gradient(135deg, ${bg.surface}, ${bg.card})` };
}

// ═══════════════════════════════════════════════════════════════
// BG PATTERN
// ═══════════════════════════════════════════════════════════════
function BgPattern({ style, bg, customBackgrounds, parallaxOffset = 0 }) {
  const customItem = (customBackgrounds || []).find(item => item?.id === style);
  const scenicItem = SCENIC_BACKGROUNDS[style];
  const scenicSrc = customItem?.image || customItem?.dataUrl || customItem?.url || scenicItem?.image;
  if (scenicSrc) {
    const layer = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0 };
    return (
      <>
        <div style={{ ...layer, opacity: 0.96, backgroundImage: `url(${scenicSrc})`, backgroundSize: "cover", backgroundPosition: "center", transform: `translateY(${Math.round(parallaxOffset)}px) scale(1.045)`, transformOrigin: "center top", transition: "transform 120ms linear" }} />
        <div style={{ ...layer, opacity: 0.26, background: `linear-gradient(180deg, ${bg.bg}44 0%, ${bg.bg}cc 82%)` }} />
      </>
    );
  }
  if (style === "solid") return null;
  const s = { position: "fixed", top: 0, left: 0, right: 0, bottom: 0, pointerEvents: "none", zIndex: 0, opacity: 0.4 };
  if (style === "grid") return <div style={{ ...s, backgroundImage: `linear-gradient(${bg.border} 1px,transparent 1px),linear-gradient(90deg,${bg.border} 1px,transparent 1px)`, backgroundSize: "40px 40px" }} />;
  if (style === "dots") return <div style={{ ...s, backgroundImage: `radial-gradient(circle,${bg.border} 1px,transparent 1px)`, backgroundSize: "24px 24px" }} />;
  if (style === "circuit") return (
    <svg style={{ ...s, width: "100%", height: "100%" }} xmlns="http://www.w3.org/2000/svg">
      <defs><pattern id="circ" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
        <path d="M10 40 H30 M50 40 H70 M40 10 V30 M40 50 V70" stroke={bg.border} strokeWidth="1" fill="none" />
        <circle cx="40" cy="40" r="3" fill={bg.border} />
        <circle cx="10" cy="40" r="2" fill={bg.border} />
        <circle cx="70" cy="40" r="2" fill={bg.border} />
        <circle cx="40" cy="10" r="2" fill={bg.border} />
        <circle cx="40" cy="70" r="2" fill={bg.border} />
      </pattern></defs>
      <rect width="100%" height="100%" fill="url(#circ)" />
    </svg>
  );
  if (style === "noise") return <div style={{ ...s, backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.15'/%3E%3C/svg%3E\")", backgroundSize: "256px 256px" }} />;
  const atmosphere = {
    city_cairo: "radial-gradient(circle at 10% 0%, #f59e0b66 0%, transparent 48%), linear-gradient(135deg, #1f2937 0%, #0f172a 100%)",
    city_london: "radial-gradient(circle at 70% 10%, #94a3b866 0%, transparent 52%), linear-gradient(135deg, #334155 0%, #0f172a 100%)",
    city_losangeles: "radial-gradient(circle at 85% 5%, #fb718566 0%, transparent 50%), linear-gradient(135deg, #7c2d12 0%, #1f2937 100%)",
    city_moscow: "radial-gradient(circle at 20% 8%, #93c5fd55 0%, transparent 48%), linear-gradient(135deg, #1e293b 0%, #111827 100%)",
    city_newyork: "radial-gradient(circle at 50% 0%, #60a5fa55 0%, transparent 45%), linear-gradient(135deg, #0f172a 0%, #1e293b 100%)",
    city_sanfrancisco: "radial-gradient(circle at 15% 0%, #22d3ee55 0%, transparent 46%), linear-gradient(135deg, #0f172a 0%, #0f766e 100%)",
    city_seoul: "radial-gradient(circle at 80% 0%, #f472b655 0%, transparent 45%), linear-gradient(135deg, #312e81 0%, #1f2937 100%)",
    city_shanghai: "radial-gradient(circle at 25% 5%, #a78bfa55 0%, transparent 48%), linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%)",
    city_sydney: "radial-gradient(circle at 60% 0%, #38bdf855 0%, transparent 48%), linear-gradient(135deg, #0c4a6e 0%, #082f49 100%)",
    city_tokyo: "radial-gradient(circle at 90% 0%, #fb718555 0%, transparent 48%), linear-gradient(135deg, #4c1d95 0%, #111827 100%)",
    season_spring: "radial-gradient(circle at 30% 0%, #86efac55 0%, transparent 55%), linear-gradient(135deg, #14532d 0%, #0f172a 100%)",
    season_summer: "radial-gradient(circle at 70% 0%, #fbbf2455 0%, transparent 55%), linear-gradient(135deg, #7c2d12 0%, #0f172a 100%)",
    season_autumn: "radial-gradient(circle at 40% 0%, #fb923c55 0%, transparent 52%), linear-gradient(135deg, #7c2d12 0%, #1f2937 100%)",
    season_winter: "radial-gradient(circle at 50% 0%, #bae6fd55 0%, transparent 52%), linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)",
    photo_architecture: "linear-gradient(135deg, #111827 0%, #374151 100%)",
    photo_bw: "linear-gradient(135deg, #111111 0%, #3f3f46 100%)",
    photo_desert: "linear-gradient(135deg, #92400e 0%, #1f2937 100%)",
    photo_greenery: "linear-gradient(135deg, #14532d 0%, #052e16 100%)",
    photo_swallow: "linear-gradient(135deg, #1d4ed8 0%, #0f172a 100%)",
    photo_dawn: "linear-gradient(135deg, #be123c 0%, #7c2d12 100%)",
    photo_blossom: "linear-gradient(135deg, #9d174d 0%, #312e81 100%)",
    photo_frozen: "linear-gradient(135deg, #0c4a6e 0%, #1e293b 100%)",
    photo_meadow: "linear-gradient(135deg, #166534 0%, #1f2937 100%)",
    photo_silence: "linear-gradient(135deg, #334155 0%, #020617 100%)",
  };
  if (atmosphere[style]) return <div style={{ ...s, opacity: 0.55, background: atmosphere[style] }} />;
  return null;
}

// ═══════════════════════════════════════════════════════════════
// ICON PICKER MODAL
// ═══════════════════════════════════════════════════════════════
function IconPicker({ current, onSelect, onClose, t, iconLibrary }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "#000a", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#0d1525", border: "1px solid #1a2235", borderRadius: 20, padding: 20, width: "min(400px,100%)", maxHeight: "80vh", overflow: "auto" }}>
        <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>{t.iconPicker}</div>
        <div style={{ fontSize: 11, color: "#64748b", marginBottom: 14 }}>Current: {current}</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(8,1fr)", gap: 6 }}>
          {(iconLibrary || []).map((ic, idx) => (
            <button key={`${ic}_${idx}`} onClick={() => onSelect(ic)} style={{
              fontSize: 22, background: ic === current ? "#1e3a5f" : "transparent",
              border: `1px solid ${ic === current ? "#3b82f6" : "transparent"}`,
              borderRadius: 8, padding: "6px", cursor: "pointer", transition: "all 0.15s",
            }}>{ic}</button>
          ))}
        </div>
        <button onClick={onClose} style={{ marginTop: 14, width: "100%", background: "#1a2235", border: "none", borderRadius: 10, color: "#94a3b8", padding: 10, cursor: "pointer", fontWeight: 600 }}>{t.cancel}</button>
      </div>
    </div>
  );
}

function BackgroundCropModal({ src, bg, accent, lang, onCancel, onSave, isMobile }) {
  const presets = [
    { id: "9:16", ratio: 9 / 16, outW: 1080, outH: 1920 },
    { id: "16:9", ratio: 16 / 9, outW: 1920, outH: 1080 },
    { id: "1:1", ratio: 1, outW: 1200, outH: 1200 },
  ];
  const [preset, setPreset] = useState("9:16");
  const activePreset = presets.find(p => p.id === preset) || presets[0];
  const frameW = 320;
  const frameH = Math.round(frameW / activePreset.ratio);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);
  const [imgMeta, setImgMeta] = useState(null);

  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => setImgMeta({ w: img.width, h: img.height });
    img.src = src;
  }, [src]);

  const saveCrop = () => {
    if (!src || !imgMeta?.w || !imgMeta?.h) return;
    const img = new Image();
    img.onload = () => {
      const coverScale = Math.max(frameW / img.width, frameH / img.height);
      const scale = coverScale * zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      const drawX = (frameW - drawW) / 2 + offsetX;
      const drawY = (frameH - drawH) / 2 + offsetY;
      const outW = activePreset.outW;
      const outH = activePreset.outH;
      const outScale = outW / frameW;
      const canvas = document.createElement("canvas");
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.scale(outScale, outScale);
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
      onSave(canvas.toDataURL("image/jpeg", 0.9));
    };
    img.src = src;
  };

  const coverScale = imgMeta ? Math.max(frameW / imgMeta.w, frameH / imgMeta.h) : 1;
  const drawW = imgMeta ? (imgMeta.w * coverScale * zoom) : 0;
  const drawH = imgMeta ? (imgMeta.h * coverScale * zoom) : 0;
  const drawX = (frameW - drawW) / 2 + offsetX;
  const drawY = (frameH - drawH) / 2 + offsetY;

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000a", zIndex: 220, display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
      <div style={{ width: "min(760px,100%)", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 14, padding: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 8 }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 800, color: bg.text }}>{lang === "ar" ? "قص الخلفية" : "Crop Background"}</div>
          <button onClick={onCancel} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>×</button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "minmax(250px,320px) 1fr", gap: 12, alignItems: "start" }}>
          <div style={{ width: frameW, height: frameH, borderRadius: 12, overflow: "hidden", border: `1px solid ${bg.border}`, background: bg.surface, position: "relative" }}>
            {src && (
              <img
                src={src}
                alt="crop"
                style={{ position: "absolute", left: drawX, top: drawY, width: drawW, height: drawH, objectFit: "cover", userSelect: "none", pointerEvents: "none" }}
              />
            )}
            <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 0 1px #ffffff66", pointerEvents: "none" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {presets.map(item => {
                const active = item.id === preset;
                return (
                  <button key={item.id} onClick={() => { setPreset(item.id); setOffsetX(0); setOffsetY(0); setZoom(1); }} style={{ padding: "5px 9px", borderRadius: 999, border: `1px solid ${active ? accent : bg.border}`, background: active ? accent + "20" : bg.surface, color: active ? accent : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{item.id}</button>
                );
              })}
            </div>
            <label style={{ fontSize: 11, color: bg.muted }}>
              {lang === "ar" ? "تكبير" : "Zoom"}
              <input type="range" min="1" max="2.4" step="0.01" value={zoom} onChange={e => setZoom(Number(e.target.value))} style={{ width: "100%" }} />
            </label>
            <label style={{ fontSize: 11, color: bg.muted }}>
              {lang === "ar" ? "إزاحة أفقي" : "Horizontal"}
              <input type="range" min="-220" max="220" step="1" value={offsetX} onChange={e => setOffsetX(Number(e.target.value))} style={{ width: "100%" }} />
            </label>
            <label style={{ fontSize: 11, color: bg.muted }}>
              {lang === "ar" ? "إزاحة عمودي" : "Vertical"}
              <input type="range" min="-260" max="260" step="1" value={offsetY} onChange={e => setOffsetY(Number(e.target.value))} style={{ width: "100%" }} />
            </label>
            <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
              <button onClick={() => { setZoom(1); setOffsetX(0); setOffsetY(0); }} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.muted, padding: "8px 12px", cursor: "pointer", fontWeight: 700 }}>{lang === "ar" ? "إعادة ضبط" : "Reset"}</button>
              <button onClick={saveCrop} style={{ background: accent, border: `1px solid ${accent}`, borderRadius: 9, color: "#fff", padding: "8px 12px", cursor: "pointer", fontWeight: 800 }}>{lang === "ar" ? "حفظ الخلفية" : "Save background"}</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SETTINGS PANEL
// ═══════════════════════════════════════════════════════════════
function SettingsPanel({
  isMobile = typeof window !== "undefined" && window.innerWidth < 900,
  settings,
  setSettings,
  icons,
  setIcons,
  iconLibrary,
  setIconLibrary,
  courses,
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
  iconTarget,
  setIconTarget,
}) {
  const compactSettingsLayout = typeof window !== "undefined" && window.innerWidth < 980;
  const [resetConfirm, setResetConfirm] = useState(false);
  const [newIcon, setNewIcon] = useState("");
  const [newFolderName, setNewFolderName] = useState("");
  const [showSetupHint, setShowSetupHint] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);
  const [settingsTab, setSettingsTab] = useState("appearance");
  const [bgQuery, setBgQuery] = useState("");
  const [cropSource, setCropSource] = useState("");
  const [bgDragId, setBgDragId] = useState(null);
  const graphPrefs = { ...GRAPH_SETTINGS_DEFAULT, ...graphSettings };
  const customBackgrounds = Array.isArray(settings.customBackgrounds) ? settings.customBackgrounds.filter(Boolean) : [];
  const customBackgroundMap = new Map(customBackgrounds.map(item => [item.id, item]));
  const backgroundLookup = new Map([...BG_STYLES, ...SCENIC_BACKGROUND_STYLES, ...customBackgrounds].map(s => [s.id, s]));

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

  const Section = ({ title, children, group = "appearance", icon = "more" }) => {
    if (settingsTab !== group) return null;
    return (
      <div className="section-card" style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 14, padding: "16px", marginBottom: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <span style={{ width: 24, height: 24, borderRadius: 8, display: "inline-flex", alignItems: "center", justifyContent: "center", border: `1px solid ${accent}66`, background: accent + "1a", color: accent }}>
            <SettingsGlyph icon={icon} size={13} color={accent} />
          </span>
          <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 13, color: accent, textTransform: "uppercase", letterSpacing: 1 }}>{title}</div>
        </div>
        {children}
      </div>
    );
  };

  const settingsTabs = [
    { id: "account", icon: "account", label: settings.lang === "ar" ? "الحساب" : "Account", desc: settings.lang === "ar" ? "الهوية والمزامنة" : "Identity and sync" },
    { id: "features", icon: "features", label: settings.lang === "ar" ? "الميزات" : "Features", desc: settings.lang === "ar" ? "القوائم والمهام" : "Lists and task capacity" },
    { id: "smartlist", icon: "smartlist", label: settings.lang === "ar" ? "القوائم الذكية" : "Smart List", desc: settings.lang === "ar" ? "فلاتر وعرض ذكي" : "Filters and smart views" },
    { id: "notifications", icon: "notifications", label: settings.lang === "ar" ? "الإشعارات" : "Notifications", desc: settings.lang === "ar" ? "تذكيرات متعددة" : "Reminder behavior" },
    { id: "datetime", icon: "datetime", label: settings.lang === "ar" ? "التاريخ والوقت" : "Date & Time", desc: settings.lang === "ar" ? "منطقة زمنية وبدء الأسبوع" : "Timezone and calendar rules" },
    { id: "appearance", icon: "appearance", label: settings.lang === "ar" ? "المظهر" : "Appearance", desc: settings.lang === "ar" ? "السمة والخلفيات" : "Theme and backgrounds" },
    { id: "more", icon: "more", label: settings.lang === "ar" ? "المزيد" : "More", desc: settings.lang === "ar" ? "إعدادات متقدمة" : "Advanced and danger zone" },
    { id: "integrations", icon: "integrations", label: settings.lang === "ar" ? "الدمج والاستيراد" : "Integrations & Import", desc: settings.lang === "ar" ? "Calendar و APIs" : "Calendar providers" },
    { id: "collaborate", icon: "collaborate", label: settings.lang === "ar" ? "التعاون" : "Collaborate", desc: settings.lang === "ar" ? "مشاركة القوائم" : "Sharing members" },
    { id: "shortcuts", icon: "shortcuts", label: settings.lang === "ar" ? "الاختصارات" : "Shortcuts", desc: settings.lang === "ar" ? "أوامر سريعة" : "Keyboard commands" },
    { id: "about", icon: "about", label: settings.lang === "ar" ? "حول" : "About", desc: settings.lang === "ar" ? "النُسخة والحالة" : "Version and status" },
  ];
  const premiumFeatureList = [
    "Subscribe Calendar",
    "Calendar",
    "Mini Calendar",
    "More Lists & Tasks",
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
    { id: "integrate_zapier", icon: "premium", name: "Zapier" },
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

  return (
    <div style={{ paddingBottom: 20, display: "grid", gridTemplateColumns: compactSettingsLayout ? "1fr" : "minmax(170px,230px) 1fr", gap: 12, alignItems: "start" }}>
      {/* SettingsPanel content continues below, IconPicker moved to global level */}
      {cropSource && <BackgroundCropModal src={cropSource} bg={bg} accent={accent} lang={settings.lang} onCancel={() => setCropSource("")} onSave={saveCroppedBackground} isMobile={isMobile} />}

      <div style={{ position: compactSettingsLayout ? "static" : "sticky", top: 8, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 14, padding: 10 }}>
        <div style={{ fontSize: 11, color: bg.muted, marginBottom: 8, fontWeight: 700 }}>{settings.lang === "ar" ? "لوحة التحكم" : "Settings Hub"}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, padding: "8px", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, overflow: "hidden", border: `1px solid ${bg.border}`, background: bg.card, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 800, color: bg.muted }}>
            {(settings.profileAvatarUrl || user?.photoURL) ? <img src={(settings.profileAvatarUrl || user?.photoURL)} alt="avatar" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : ((settings.profileDisplayName || user?.displayName || "U").slice(0, 1).toUpperCase())}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{settings.profileDisplayName || user?.displayName || "Stride User"}</div>
            <div style={{ fontSize: 9, color: bg.muted }}>{settings.lang === "ar" ? "تخصيص سريع" : "Quick profile"}</div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {settingsTabs.map(tab => {
            const active = settingsTab === tab.id;
            return (
              <button key={`settab_${tab.id}`} onClick={() => setSettingsTab(tab.id)} style={{ textAlign: "left", padding: isMobile ? "12px 14px" : "8px 10px", borderRadius: 10, border: `1px solid ${active ? accent : bg.border}`, background: active ? accent + "22" : "transparent", color: active ? accent : bg.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ width: 24, height: 24, borderRadius: 8, border: `1px solid ${active ? accent : bg.border}`, display: "inline-flex", alignItems: "center", justifyContent: "center", background: active ? accent + "1d" : bg.surface, color: active ? accent : bg.muted, flexShrink: 0 }}>
                    <SettingsGlyph icon={tab.icon} size={12} color={active ? accent : bg.muted} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>{tab.label}</div>
                    <div style={{ fontSize: 9, color: active ? accent : bg.muted, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{tab.desc}</div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div>

        {settingsTab === "appearance" && (
          <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 14, padding: "10px 12px", marginBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 11, color: bg.muted }}>{settings.lang === "ar" ? "لوحة المظهر" : "Appearance Studio"}</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 800, color: bg.text }}>{settings.lang === "ar" ? "اختر نمطك البصري" : "Tune your visual identity"}</div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <span style={{ fontSize: 10, padding: "4px 8px", borderRadius: 999, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted }}>{settings.lang === "ar" ? "السمة" : "Theme"}: {THEMES[settings.theme]?.name || settings.theme}</span>
              <span style={{ fontSize: 10, padding: "4px 8px", borderRadius: 999, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted }}>{settings.lang === "ar" ? "التمييز" : "Accent"}: {ACCENTS.find(a => a.id === settings.accent)?.name || settings.accent}</span>
              <span style={{ fontSize: 10, padding: "4px 8px", borderRadius: 999, border: `1px solid ${accent}`, background: accent + "22", color: accent }}>{settings.lang === "ar" ? "الخلفية" : "Background"}: {(settings.lang === "ar" ? activeBgStyle?.labelAr : activeBgStyle?.label) || activeBgStyle?.id || settings.bgStyle}</span>
            </div>
          </div>
        )}

        <Section title="Smart List" group="smartlist" icon="smartlist">
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 8 }}>
              {["Today", "Next 7 days", "Due soon", "High priority", "Pinned", "Repeating"].map(key => (
                <label key={`smart_${key}`} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 9px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>
                  <span>{key}</span>
                  <input type="checkbox" checked={Boolean((settings.smartListConfig || {})[key])} onChange={e => setSettings(p => ({ ...p, smartListConfig: { ...(p.smartListConfig || {}), [key]: e.target.checked } }))} />
                </label>
              ))}
            </div>
            <div style={{ fontSize: 11, color: bg.muted }}>Enable filters to manage tasks based on your need and create fast smart views.</div>
          </div>
        </Section>

        <Section title="Notifications" group="notifications" icon="notifications">
          <div style={{ display: "grid", gap: 10 }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button onClick={onOpenNotificationCenter} style={{ background: accent + "1f", border: `1px solid ${accent}`, borderRadius: 9, color: accent, padding: "9px 12px", fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, cursor: "pointer" }}>{settings.lang === "ar" ? "فتح مركز الإشعارات" : "Open notifications center"}</button>
              <button onClick={onClearNotificationLog} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.muted, padding: "9px 12px", fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, cursor: "pointer" }}>{settings.lang === "ar" ? "مسح السجل" : "Clear log"}</button>
              <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted, padding: "7px 2px" }}>{settings.lang === "ar" ? `إجمالي السجل: ${(notificationLog || []).length}` : `Log entries: ${(notificationLog || []).length}`}</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 8 }}>
              {[
                { id: "notifyCheckItems", label: "Reminder for check items" },
                { id: "multiReminder", label: "Multiple reminders (up to 5)" },
                { id: "pushDesktop", label: "Desktop push reminders" },
                { id: "mobileStyle", label: "Mobile-style compact alerts" },
              ].map(item => (
                <label key={item.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "10px 12px", fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: "pointer" }}>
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
                  <option value="tick">Tick</option>
                  <option value="soft">Soft Bell</option>
                  <option value="focus">Focus Ping</option>
                  <option value="urgent">Urgent Beep</option>
                  <option value="silent">Silent</option>
                </select>
              </label>
              <label style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted }}>
                {settings.lang === "ar" ? "صوت البومودورو" : "Pomodoro sound"}
                <select value={settings.pomodoroSound || "focus"} onChange={e => setSettings(p => ({ ...p, pomodoroSound: e.target.value }))} style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "9px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
                  <option value="focus">Focus Ping</option>
                  <option value="tick">Tick</option>
                  <option value="soft">Soft Bell</option>
                  <option value="urgent">Urgent Beep</option>
                  <option value="silent">Silent</option>
                </select>
              </label>
            </div>
          </div>
        </Section>

        <Section title="Date & Time" group="datetime" icon="datetime">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8 }}>
            <label style={{ fontSize: 11, color: bg.muted }}>
              Week starts on
              <select value={settings.weekStart || "monday"} onChange={e => setSettings(p => ({ ...p, weekStart: e.target.value }))} style={{ width: "100%", marginTop: 4, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "8px", color: bg.text }}>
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
        </Section>

        <Section title="Integrations & Import" group="integrations" icon="integrations">
          <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, marginBottom: 8 }}>Calendar</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 8, marginBottom: 12 }}>
            {calendarProviders.map(item => {
              const connected = Boolean(connectedServices[item.id]);
              return (
                <button key={item.id} onClick={() => setSettings(p => ({ ...p, connectedServices: { ...(p.connectedServices || {}), [item.id]: !connected } }))} style={{ textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${connected ? accent : bg.border}`, borderRadius: 10, padding: "10px", cursor: "pointer", color: bg.text }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 24, height: 24, borderRadius: 8, border: `1px solid ${connected ? accent : bg.border}`, display: "inline-flex", alignItems: "center", justifyContent: "center", background: connected ? accent + "22" : bg.card, color: connected ? accent : bg.muted }}><SettingsGlyph icon={item.icon} size={12} color={connected ? accent : bg.muted} /></span>
                    <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>{item.name}</span>
                  </div>
                  <span style={{ fontSize: 10, color: connected ? accent : bg.muted }}>{connected ? "Connected" : "Connect"}</span>
                </button>
              );
            })}
          </div>
          <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, marginBottom: 8 }}>Integrate</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 8 }}>
            {integrateProviders.map(item => {
              const connected = Boolean(connectedServices[item.id]);
              return (
                <button key={item.id} onClick={() => setSettings(p => ({ ...p, connectedServices: { ...(p.connectedServices || {}), [item.id]: !connected } }))} style={{ textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, background: bg.surface, border: `1px solid ${connected ? accent : bg.border}`, borderRadius: 10, padding: "10px", cursor: "pointer", color: bg.text }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 24, height: 24, borderRadius: 8, border: `1px solid ${connected ? accent : bg.border}`, display: "inline-flex", alignItems: "center", justifyContent: "center", background: connected ? accent + "22" : bg.card, color: connected ? accent : bg.muted }}><SettingsGlyph icon={item.icon} size={12} color={connected ? accent : bg.muted} /></span>
                    <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>{item.name}</span>
                  </div>
                  <span style={{ fontSize: 10, color: connected ? accent : bg.muted }}>{connected ? "Active" : "Add"}</span>
                </button>
              );
            })}
          </div>
        </Section>

        <Section title="Collaborate" group="collaborate" icon="collaborate">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 8 }}>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: isMobile ? "14px 16px" : "9px 10px" }}>
              <div style={{ fontSize: 11, color: bg.muted }}>Max sharing members</div>
              <div style={{ fontSize: 18, fontWeight: 800, color: accent }}>29</div>
            </div>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: isMobile ? "14px 16px" : "9px 10px" }}>
              <div style={{ fontSize: 11, color: bg.muted }}>Activities history</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>Enabled</div>
            </div>
          </div>
        </Section>

        <Section title="Shortcuts" group="shortcuts" icon="shortcuts">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 8 }}>
            {[
              { k: "A", d: "Quick add task" },
              { k: "F", d: "Focus search" },
              { k: "C", d: "Open calendar" },
              { k: "S", d: "Open settings" },
            ].map(item => (
              <div key={item.k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 10px" }}>
                <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12 }}>{item.d}</span>
                <kbd style={{ fontSize: 11, padding: "2px 7px", border: `1px solid ${bg.border}`, borderRadius: 6, background: bg.card }}>{item.k}</kbd>
              </div>
            ))}
          </div>
        </Section>

        <Section title="About" group="about" icon="about">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 8 }}>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>Product</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>STRIDE</div>
            </div>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>Build</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>2026.03</div>
            </div>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>Status</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700 }}>Pro</div>
            </div>
          </div>
        </Section>

        {/* Language */}
        <Section title={t.language} group="appearance" icon="language">
          <div style={{ display: "flex", gap: 8 }}>
            {[{ id: "en", label: "English 🇬🇧" }, { id: "ar", label: "العربية 🇪🇬" }].map(l => (
              <button key={l.id} onClick={() => setSettings(p => ({ ...p, lang: l.id }))} style={{
                flex: 1, padding: "10px", borderRadius: 10, fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer",
                background: settings.lang === l.id ? accent + "22" : "transparent",
                border: `1px solid ${settings.lang === l.id ? accent : bg.border}`,
                color: settings.lang === l.id ? accent : bg.muted, transition: "all 0.2s",
              }}>{l.label}</button>
            ))}
          </div>
        </Section>

        <Section title="Navigation Layout" group="appearance" icon="features">
          <div style={{ fontSize: 11, color: bg.muted, marginBottom: 8 }}>{settings.lang === "ar" ? "مكان الشريط الجانبي" : "Side strip position"}</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
            {[{ id: "left", label: settings.lang === "ar" ? "يسار" : "Left" }, { id: "right", label: settings.lang === "ar" ? "يمين" : "Right" }].map(pos => (
              <button key={pos.id} onClick={() => setSettings(p => ({ ...p, sideNavPosition: pos.id }))} style={{ flex: 1, padding: "9px", borderRadius: 10, fontWeight: 700, fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", background: sideNavPosition === pos.id ? accent + "22" : "transparent", border: `1px solid ${sideNavPosition === pos.id ? accent : bg.border}`, color: sideNavPosition === pos.id ? accent : bg.muted }}>{pos.label}</button>
            ))}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: 10 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text, marginBottom: 8 }}>{settings.lang === "ar" ? "الشريط السفلي" : "Bottom bar"}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {orderedBottom.map(item => {
                  const enabled = (bottomNavVisible || []).includes(item.id);
                  return (
                    <div key={`b_${item.id}`} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto", alignItems: "center", gap: 6, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 7px" }}>
                      <button onClick={() => toggleNavItem("bottomNavVisible", bottomNavVisible || [], item.id)} style={{ width: 18, height: 18, borderRadius: 5, border: `1px solid ${enabled ? accent : bg.border}`, background: enabled ? accent + "22" : "transparent", color: enabled ? accent : bg.muted, cursor: "pointer", fontSize: 11, padding: 0 }}>{enabled ? "✓" : ""}</button>
                      <div style={{ fontSize: 11, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</div>
                      <button onClick={() => setSettings(p => ({ ...p, bottomNavOrder: moveNavItem(bottomNavOrder || [], item.id, "up") }))} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer" }}>↑</button>
                      <button onClick={() => setSettings(p => ({ ...p, bottomNavOrder: moveNavItem(bottomNavOrder || [], item.id, "down") }))} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer" }}>↓</button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: 10 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text, marginBottom: 8 }}>{settings.lang === "ar" ? "الشريط الجانبي" : "Side bar"}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {orderedSide.map(item => {
                  const enabled = (sideNavVisible || []).includes(item.id);
                  return (
                    <div key={`s_${item.id}`} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto", alignItems: "center", gap: 6, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 7px" }}>
                      <button onClick={() => toggleNavItem("sideNavVisible", sideNavVisible || [], item.id)} style={{ width: 18, height: 18, borderRadius: 5, border: `1px solid ${enabled ? accent : bg.border}`, background: enabled ? accent + "22" : "transparent", color: enabled ? accent : bg.muted, cursor: "pointer", fontSize: 11, padding: 0 }}>{enabled ? "✓" : ""}</button>
                      <div style={{ fontSize: 11, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</div>
                      <button onClick={() => setSettings(p => ({ ...p, sideNavOrder: moveNavItem(sideNavOrder || [], item.id, "up") }))} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer" }}>↑</button>
                      <button onClick={() => setSettings(p => ({ ...p, sideNavOrder: moveNavItem(sideNavOrder || [], item.id, "down") }))} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer" }}>↓</button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div style={{ marginTop: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: 10 }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text, marginBottom: 8 }}>{settings.lang === "ar" ? "الشريط الرفيع" : "Thin sidebar"}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {orderedRail.map(item => {
                const enabled = (railVisible || []).includes(item.id);
                return (
                  <div key={`r_${item.id}`} style={{ display: "grid", gridTemplateColumns: "auto auto 1fr auto auto", alignItems: "center", gap: 6, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 7px" }}>
                    <button onClick={() => toggleNavItem("railVisible", railVisible || [], item.id)} style={{ width: 18, height: 18, borderRadius: 5, border: `1px solid ${enabled ? accent : bg.border}`, background: enabled ? accent + "22" : "transparent", color: enabled ? accent : bg.muted, cursor: "pointer", fontSize: 11, padding: 0 }}>{enabled ? "✓" : ""}</button>
                    <span style={{ width: 20, height: 20, borderRadius: 6, display: "inline-flex", alignItems: "center", justifyContent: "center", border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted }}><SettingsGlyph icon={item.icon || "more"} size={11} color={bg.muted} /></span>
                    <div style={{ fontSize: 11, color: bg.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</div>
                    <button onClick={() => setSettings(p => ({ ...p, railOrder: moveNavItem(railOrder || [], item.id, "up") }))} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer" }}>↑</button>
                    <button onClick={() => setSettings(p => ({ ...p, railOrder: moveNavItem(railOrder || [], item.id, "down") }))} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${bg.border}`, background: "transparent", color: bg.muted, cursor: "pointer" }}>↓</button>
                  </div>
                );
              })}
            </div>
            <div style={{ fontSize: 10, color: bg.muted, marginTop: 8 }}>{settings.lang === "ar" ? "يمكن أيضًا إعادة ترتيب الأيقونات بالضغط المستمر والسحب مباشرةً على الشريط الرفيع." : "You can also long-press and drag icons directly on the thin sidebar."}</div>
          </div>
        </Section>

        {/* Theme */}
        <Section title={t.theme} group="appearance" icon="appearance">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(100px,1fr))", gap: 8 }}>
            {Object.entries(THEMES).map(([id, th]) => (
              <button key={id} onClick={() => setSettings(p => ({ ...p, theme: id }))} style={{
                padding: "10px 8px", borderRadius: 12, cursor: "pointer",
                background: settings.theme === id ? accent + "22" : "transparent",
                border: `2px solid ${settings.theme === id ? accent : bg.border}`,
                transition: "all 0.2s",
              }}>
                <div style={{ display: "flex", gap: 3, justifyContent: "center", marginBottom: 6 }}>
                  {th.preview.map((c, i) => <div key={i} style={{ width: 14, height: 14, borderRadius: "50%", background: c, border: "1px solid #ffffff22" }} />)}
                </div>
                <div style={{ fontSize: 11, fontWeight: settings.theme === id ? 700 : 400, color: settings.theme === id ? accent : bg.muted }}>
                  {settings.lang === "ar" ? th.nameAr : th.name}
                </div>
              </button>
            ))}
          </div>
        </Section>

        {/* Accent */}
        <Section title={t.accent} group="appearance" icon="appearance">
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
        <Section title={t.background} group="appearance" icon="appearance">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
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
          <div style={{ fontSize: 10, color: bg.muted, marginBottom: 8 }}>{settings.lang === "ar" ? "يمكن سحب خلفياتك المرفوعة لإعادة ترتيبها." : "Drag your uploaded backgrounds to reorder them."}</div>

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
                        style={{ textAlign: "left", padding: 5, borderRadius: 10, cursor: "pointer", background: active ? accent + "22" : "transparent", border: `1px solid ${active ? accent : bg.border}`, color: bg.text, transition: "all 0.2s" }}
                      >
                        <div style={{ height: 52, borderRadius: 8, border: `1px solid ${bg.border}`, ...getBackgroundPreviewStyle(s.id, bg, customBackgroundMap), position: "relative", overflow: "hidden" }}>
                          {active && <div style={{ position: "absolute", top: 5, right: 5, fontSize: 10, background: accent, color: "#fff", borderRadius: 999, padding: "1px 6px", fontWeight: 800 }}>✓</div>}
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
        </Section>

        {/* Font */}
        <Section title={t.font} group="appearance" icon="features">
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

        <Section title={settings.lang === "ar" ? "الحساب والمزامنة" : "Account & Sync"} group="account" icon="account">
          {!user ? (
            /* ─── NOT SIGNED IN: Premium Welcome + Sign-in Cards ─── */
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Welcome Banner */}
              <div style={{ background: `linear-gradient(135deg, ${accent}18, ${accent}08)`, border: `1px solid ${accent}33`, borderRadius: 16, padding: "24px 20px", textAlign: "center" }}>
                <div style={{ width: 64, height: 64, borderRadius: 20, background: `linear-gradient(135deg, ${accent}33, ${accent}11)`, border: `2px solid ${accent}44`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", fontSize: 28 }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <div style={{ fontSize: 18, fontWeight: 800, color: bg.text, marginBottom: 6, letterSpacing: "-0.02em" }}>
                  {settings.lang === "ar" ? "مرحبًا بك في Stride" : "Welcome to Stride"}
                </div>
                <div style={{ fontSize: 12, color: bg.muted, lineHeight: 1.6, maxWidth: 320, margin: "0 auto" }}>
                  {settings.lang === "ar" ? "سجّل الدخول لمزامنة بياناتك عبر جميع أجهزتك بأمان" : "Sign in to sync your data securely across all your devices"}
                </div>
              </div>

              {/* Sign-in Methods */}
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {/* Google Sign-in Card */}
                <button
                  onClick={() => { if (configured) onSignIn?.(); else setShowSetupHint(true); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderRadius: 14,
                    background: bg.surface, border: `1px solid ${bg.border}`,
                    cursor: "pointer", transition: "all 0.2s", position: "relative", overflow: "hidden", textAlign: "left"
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

                {/* Email Sign-in Card */}
                <button
                  onClick={() => { if (configured) onSignIn?.(); else setShowSetupHint(true); }}
                  style={{
                    display: "flex", alignItems: "center", gap: 14, padding: "16px 18px", borderRadius: 14,
                    background: bg.surface, border: `1px solid ${bg.border}`,
                    cursor: "pointer", transition: "all 0.2s", position: "relative", overflow: "hidden", textAlign: "left"
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = accent; e.currentTarget.style.boxShadow = `0 4px 20px ${accent}22`; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = bg.border; e.currentTarget.style.boxShadow = "none"; }}
                >
                  <div style={{ width: 44, height: 44, borderRadius: 12, background: `linear-gradient(135deg, ${accent}, ${accent}cc)`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, boxShadow: `0 4px 12px ${accent}33` }}>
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
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={bg.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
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

              {/* Setup hint for unconfigured Firebase */}
              {!configured && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button onClick={() => setShowSetupHint(v => !v)} style={{ background: accent + "22", border: `1px solid ${accent}`, borderRadius: 9, color: accent, padding: "8px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, cursor: "pointer" }}>
                    {settings.lang === "ar" ? "إعداد Firebase" : "Setup Firebase"}
                  </button>
                  <button onClick={handleCopyEnvTemplate} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, color: bg.text, padding: "8px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, cursor: "pointer" }}>
                    {copiedEnv ? "Copied ✓" : "Copy .env template"}
                  </button>
                </div>
              )}

              {showSetupHint && isDemoMode && !configured && (
                <div style={{ fontSize: 10, color: bg.muted, background: bg.surface, border: `1px dashed ${bg.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px", lineHeight: 1.6 }}>
                  Add these keys in `.env` then restart app: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
                </div>
              )}

              {authError && <div style={{ fontSize: 11, color: "#fca5a5", background: "#7f1d1d22", border: "1px solid #7f1d1d44", borderRadius: 10, padding: "10px 14px" }}>{authError}</div>}
            </div>
          ) : (
            /* ─── SIGNED IN: User Profile + Sync Status ─── */
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* User Card */}
              <div style={{ background: `linear-gradient(135deg, ${accent}12, ${accent}06)`, border: `1px solid ${accent}33`, borderRadius: 16, padding: "20px", display: "flex", alignItems: "center", gap: 16 }}>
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
              <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 14, padding: "16px 18px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: cloudSync?.status === "error" ? "#7f1d1d22" : `${accent}15`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {cloudSync?.status === "saving" ? "🔄" : cloudSync?.status === "pulling" ? "☁️" : cloudSync?.status === "error" ? "⚠️" : "✅"}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: bg.text }}>
                      {settings.lang === "ar" ? "المزامنة السحابية" : "Cloud Sync"}
                    </div>
                    <div style={{ fontSize: 11, color: cloudSync?.status === "error" ? "#fca5a5" : bg.muted }}>
                      {cloudSync?.status === "saving" ? (settings.lang === "ar" ? "جاري الحفظ..." : "Saving...") :
                       cloudSync?.status === "pulling" ? (settings.lang === "ar" ? "جاري التحميل..." : "Pulling...") :
                       cloudSync?.status === "error" ? (cloudSync?.error || "Error") :
                       cloudSync?.lastSync ? `${settings.lang === "ar" ? "آخر مزامنة" : "Last sync"}: ${new Date(cloudSync.lastSync).toLocaleTimeString()}` :
                       (settings.lang === "ar" ? "جاهز" : "Idle")}
                    </div>
                  </div>
                </div>
              </div>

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
        </Section>

        <Section title={settings.lang === "ar" ? "الملف الشخصي" : "Profile"} group="account" icon="account">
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

        <Section title="Icon Mode" group="features" icon="features">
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

        <Section title="Icon Style" group="features" icon="features">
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

        <Section title={settings.lang === "ar" ? "سلوك المهام والمهام الفرعية" : "Task & Subtask Behavior"} group="features" icon="features">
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



        <Section title={t.folders} group="features" icon="smartlist">
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <input value={newFolderName} onChange={e => setNewFolderName(e.target.value)} placeholder={t.addFolder} style={{ flex: 1, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 9px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }} />
            <button onClick={() => { const v = (newFolderName || "").trim(); if (!v) return; onAddFolder(v); setNewFolderName(""); }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "7px 11px", cursor: "pointer", fontWeight: 700 }}>Add</button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(folders || []).map(f => (
              <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "7px 9px" }}>
                <span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color, display: "inline-block", flexShrink: 0 }} />
                <span style={{ flex: 1, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text }}>{f.name}</span>
                <button onClick={() => { const v = window.prompt("Rename folder", f.name); if (v && v.trim()) onRenameFolder(f.id, v.trim()); }} style={{ background: "transparent", border: `1px solid ${bg.border}`, color: bg.muted, borderRadius: 7, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}>Edit</button>
                <button onClick={() => onDeleteFolder(f.id)} style={{ background: "#7f1d1d22", border: "1px solid #7f1d1d", color: "#ef4444", borderRadius: 7, padding: "3px 8px", fontSize: 11, cursor: "pointer" }}>Delete</button>
              </div>
            ))}
          </div>
        </Section>

        <Section title={t.graphSettings} group="more" icon="more">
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

        <Section title="Icon Library" group="features" icon="features">
          <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
            <input value={newIcon} onChange={e => setNewIcon(e.target.value)} placeholder="Add emoji icon" style={{ flex: 1, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 9px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }} />
            <button onClick={() => {
              const v = (newIcon || "").trim();
              if (!v) return;
              setIconLibrary(p => p.includes(v) ? p : [v, ...p]);
              setNewIcon("");
            }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "7px 11px", cursor: "pointer", fontWeight: 700 }}>+</button>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {(iconLibrary || []).map((ic, idx) => (
              <button key={`${ic}_${idx}`} onClick={() => setIconLibrary(p => p.filter((_, i) => i !== idx))} title="Remove icon" style={{ fontSize: 18, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "4px 7px", cursor: "pointer" }}>{ic}</button>
            ))}
          </div>
        </Section>

        {/* Custom Icons */}
        <Section title={t.customIcons} group="features" icon="appearance">
          <div style={{ fontSize: 11, color: bg.muted, marginBottom: 10 }}>{t.iconPicker}</div>
          <div style={{ fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, marginBottom: 7 }}>Habits</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
            {(habits || []).map(h => (
              <div key={h.id} onClick={() => setIconTarget(h.iconKey)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", background: bg.surface, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px", border: `1px solid ${bg.border}`, minWidth: 52 }}>
                <span style={{ fontSize: 22 }}>{(settings.iconMode || "specific") === "generic" ? (icons.habit_generic || "✅") : (icons[h.iconKey] || icons.habit_generic || "✅")}</span>
                <span style={{ fontSize: 9, color: bg.muted, textAlign: "center" }}>{(settings.lang === "ar" ? (h.nameAr || h.nameEn || h.name) : (h.nameEn || h.nameAr || h.name) || "").slice(0, 8)}</span>
              </div>
            ))}
          </div>
          <div style={{ fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, marginBottom: 7 }}>Courses</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7, marginBottom: 12 }}>
            {(courses || []).map(c => (
              <div key={c.id} onClick={() => setIconTarget(c.iconKey)} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, cursor: "pointer", background: bg.surface, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px", border: `1px solid ${bg.border}`, minWidth: 52 }}>
                <span style={{ fontSize: 22 }}>{(settings.iconMode || "specific") === "generic" ? (icons.course_generic || "📘") : (icons[c.iconKey] || icons.course_generic || "📘")}</span>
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

        {/* Danger Zone */}
        <Section title="Danger Zone" group="more" icon="more">
          {!resetConfirm ? (
            <button onClick={() => setResetConfirm(true)} style={{ width: "100%", background: "#7f1d1d22", border: "1px solid #7f1d1d", borderRadius: 10, color: "#ef4444", padding: "10px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{t.resetData}</button>
          ) : (
            <div style={{ background: "#7f1d1d22", borderRadius: 10, padding: "12px", border: "1px solid #7f1d1d" }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: "#fca5a5", marginBottom: 10 }}>{t.resetConfirm}</div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={async () => {
                  try {
                    const artifactStore = typeof window !== "undefined" && window.storage && typeof window.storage.list === "function" ? window.storage : null;
                    if (artifactStore) {
                      const keys = await artifactStore.list();
                      for (const k of (keys.keys || [])) {
                        await artifactStore.delete(k);
                      }
                    } else if (typeof window !== "undefined") {
                      Object.keys(window.localStorage)
                        .filter((k) => k.startsWith("mlpv4_"))
                        .forEach((k) => window.localStorage.removeItem(k));
                    }
                  } catch { }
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
function GraphView({ isMobile = typeof window !== "undefined" && window.innerWidth < 900, progress, icons, bg, accent, iconMode, courses, habits, todayHabits, tasks, graphSettings, t, isRTL, coursesLabel, habitsLabel }) {
  const svgRef = useRef(), wrapRef = useRef();
  const [nodeScale, setNodeScale] = useState(1);
  const [graphH, setGraphH] = useState(750);
  const [isResizing, setIsResizing] = useState(false);
  const prefs = { ...GRAPH_SETTINGS_DEFAULT, ...graphSettings };
  
  const visibleCourses = (courses || []).filter(c => prefs.showCourses && (prefs.showLocked ? true : !c.locked));
  const visibleHabits = (habits || []).filter(() => prefs.showHabits);
  const completedCourses = visibleCourses.filter(c => (progress[c.id] || 0) >= c.sessions.length).length;
  const completedHabits = visibleHabits.filter(h => Boolean(todayHabits?.[h.id])).length;
  const stageStats = {
    overdue: (tasks || []).filter(x => !x.done && x.dueDate && x.dueDate < TODAY).length,
    today: (tasks || []).filter(x => !x.done && x.dueDate === TODAY).length,
    upcoming: (tasks || []).filter(x => !x.done && x.dueDate && x.dueDate > TODAY).length,
    done: (tasks || []).filter(x => x.done).length,
  };

  const simulationRef = useRef(null);

  useEffect(() => {
    if (!wrapRef.current) return;
    const W = wrapRef.current.clientWidth || 700;
    const H = graphH;

    const svg = d3.select(svgRef.current).attr("width", W).attr("height", H);
    svg.selectAll("*").remove();

    const defs = svg.append("defs");
    const glow = defs.append("filter").attr("id", "graphGlow");
    glow.append("feGaussianBlur").attr("stdDeviation", "3.5").attr("result", "cb");
    const merge = glow.append("feMerge");
    merge.append("feMergeNode").attr("in", "cb");
    merge.append("feMergeNode").attr("in", "SourceGraphic");
    
    defs.append("pattern").attr("id", "graphGrid").attr("width", 60).attr("height", 60).attr("patternUnits", "userSpaceOnUse")
      .append("path").attr("d", "M 60 0 L 0 0 0 60").attr("fill", "none").attr("stroke", bg.border).attr("stroke-width", "0.8");

    svg.append("rect").attr("width", "100%").attr("height", "100%").attr("fill", bg.bg).attr("rx", 16);
    svg.append("rect").attr("width", "100%").attr("height", "100%").attr("fill", "url(#graphGrid)").attr("rx", 16).attr("opacity", 0.5);

    const container = svg.append("g");

    const zoom = d3.zoom()
      .scaleExtent([0.1, 5])
      .on("zoom", (e) => container.attr("transform", e.transform));
    svg.call(zoom);

    const treeData = {
      id: "hub",
      label: "My Life",
      emoji: icons.hub || "🏠",
      color: accent,
      type: "hub",
      children: [],
    };

    if (prefs.showCourses) {
      const coursesNode = {
        id: "courses_cat",
        label: coursesLabel || (isRTL ? "الكورسات" : "Courses"),
        emoji: icons.tab_courses || "📚",
        color: "#a78bfa",
        type: "cat",
        children: [],
      };
      visibleCourses.slice(0, 15).forEach(c => {
        const done = progress[c.id] || 0;
        const pct = Math.round(done / Math.max(c.sessions.length, 1) * 100);
        const courseEmoji = iconMode === "generic" ? (icons.course_generic || "📘") : (icons[c.iconKey] || icons.course_generic || "📘");
        const courseNode = {
          id: c.id,
          label: c.name,
          emoji: courseEmoji,
          color: c.locked ? "#64748b" : (c.color || accent),
          type: "course",
          locked: c.locked,
          pct,
          complete: pct >= 100,
          children: [],
        };
        if (!c.locked && pct < 100 && c.sessions[done]) {
          courseNode.children.push({
            id: `${c.id}_next`,
            label: c.sessions[done].name,
            emoji: icons.session_node || "▸",
            color: c.color || "#8b5cf6",
            type: "session",
          });
        }
        coursesNode.children.push(courseNode);
      });
      if (coursesNode.children.length) treeData.children.push(coursesNode);
    }

    if (prefs.showHabits) {
      const habitsNode = {
        id: "habits_cat",
        label: habitsLabel || (isRTL ? "العادات" : "Habits"),
        emoji: icons.tab_habits || "✅",
        color: "#34d399",
        type: "cat",
        children: [],
      };
      visibleHabits.slice(0, 12).forEach(h => {
        const done = Boolean(todayHabits?.[h.id]);
        habitsNode.children.push({
          id: `habit_${h.id}`,
          label: h.name,
          emoji: done ? "✓" : (icons[h.iconKey] || icons.habit_generic || "✅"),
          color: h.color || "#10b981",
          type: "habit",
          complete: done,
        });
      });
      if (habitsNode.children.length) treeData.children.push(habitsNode);
    }

    if (prefs.showTaskStages) {
      const stagesNode = {
        id: "task_cat",
        label: isRTL ? "مراحل المهام" : "Task stages",
        emoji: icons.tab_tasks || "☰",
        color: "#38bdf8",
        type: "cat",
        children: [
          { id: "stage_overdue", label: `${isRTL ? "متأخر" : "Overdue"} (${stageStats.overdue})`, emoji: stageStats.overdue ? "●" : "○", color: "#f87171", type: "stage" },
          { id: "stage_today", label: `${isRTL ? "اليوم" : "Today"} (${stageStats.today})`, emoji: stageStats.today ? "●" : "○", color: "#fbbf24", type: "stage" },
          { id: "stage_upcoming", label: `${isRTL ? "قادم" : "Upcoming"} (${stageStats.upcoming})`, emoji: stageStats.upcoming ? "●" : "○", color: "#60a5fa", type: "stage" },
          { id: "stage_done", label: `${isRTL ? "منجز" : "Done"} (${stageStats.done})`, emoji: stageStats.done ? "●" : "○", color: "#34d399", type: "stage", complete: stageStats.done > 0 },
        ],
      };
      treeData.children.push(stagesNode);
    }

    const root = d3.hierarchy(treeData);
    const nodes = root.descendants();
    const links = root.links();

    const getRadius = (d) => {
      let r = 18;
      if (d.data.type === "hub") r = 65;
      else if (d.data.type === "cat") r = 48;
      else if (d.data.type === "course" || d.data.type === "habit") r = 36;
      return r * nodeScale;
    };

    const simulation = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id(d => d.id).distance(d => (d.source.data.type === "hub" ? 220 : 140) * nodeScale).strength(0.8))
      .force("charge", d3.forceManyBody().strength(-2500 * nodeScale))
      .force("center", d3.forceCenter(W / 2, H / 2))
      .force("collide", d3.forceCollide().radius(d => getRadius(d) + (80 * nodeScale)));

    simulationRef.current = simulation;

    const linkSel = container.append("g").selectAll("line").data(links).join("line")
      .attr("stroke", d => `${(d.target.data.color || accent)}88`)
      .attr("stroke-width", 3.2 * nodeScale)
      .attr("stroke-dasharray", d => d.target.data.locked ? "6,6" : "none")
      .attr("stroke-linecap", "round");

    const nodeSel = container.append("g").selectAll("g").data(nodes).join("g")
      .style("cursor", "grab")
      .call(d3.drag()
        .on("start", (e, d) => {
          if (!e.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x; d.fy = d.y;
          d3.select(wrapRef.current).style("cursor", "grabbing");
        })
        .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; })
        .on("end", (e, d) => {
          if (!e.active) simulation.alphaTarget(0);
          // Persistent pinning: do NOT set d.fx = null
          d3.select(wrapRef.current).style("cursor", "default");
        }));

    nodeSel.filter(d => Boolean(d.data.complete)).append("circle")
      .attr("r", d => getRadius(d) + (8 * nodeScale))
      .attr("fill", "none")
      .attr("stroke", "#10b981")
      .attr("stroke-width", 3.5 * nodeScale)
      .attr("stroke-dasharray", "6,6")
      .style("filter", "url(#graphGlow)");

    nodeSel.filter(d => d.data.type === "course" && !d.data.locked).each(function (d) {
      const g = d3.select(this);
      const r = getRadius(d) + (4 * nodeScale);
      const pct = d.data.pct || 0;
      const circ = 2 * Math.PI * r;
      g.append("circle").attr("r", r).attr("fill", "none").attr("stroke", bg.border).attr("stroke-width", 3.5 * nodeScale).attr("opacity", 0.4);
      g.append("circle")
        .attr("r", r)
        .attr("fill", "none")
        .attr("stroke", d.data.color || accent)
        .attr("stroke-width", 3.5 * nodeScale)
        .attr("stroke-dasharray", circ)
        .attr("stroke-dashoffset", circ * (1 - pct / 100))
        .attr("transform", "rotate(-90)")
        .attr("stroke-linecap", "round")
        .style("filter", "url(#graphGlow)");
    });

    nodeSel.append("circle")
      .attr("r", d => getRadius(d))
      .attr("fill", d => d.data.type === "hub" ? bg.surface : `${(d.data.color || accent)}28`)
      .attr("stroke", d => d.data.color || accent)
      .attr("stroke-width", d => (d.data.type === "hub" ? 4.5 : 3) * nodeScale)
      .style("filter", "url(#graphGlow)");

    nodeSel.append("text")
      .attr("text-anchor", "middle")
      .attr("dominant-baseline", "central")
      .attr("font-size", d => (d.data.type === "hub" ? 38 : (d.data.type === "cat" ? 28 : (d.data.type === "session" ? 16 : 22))) * nodeScale)
      .attr("fill", bg.text)
      .text(d => d.data.complete ? "✓" : (d.data.emoji || "●"));

    nodeSel.append("text")
      .attr("text-anchor", "middle")
      .attr("y", d => getRadius(d) + (22 * nodeScale))
      .attr("font-weight", 700)
      .attr("font-size", d => (d.data.type === "hub" ? 16 : 14) * nodeScale)
      .attr("fill", bg.text)
      .text(d => {
        const s = String(d.data.label || "").trim();
        return s.length > 25 ? `${s.slice(0, 23)}...` : s;
      });

    simulation.on("tick", () => {
      linkSel
        .attr("x1", d => d.source.x).attr("y1", d => d.source.y)
        .attr("x2", d => d.target.x).attr("y2", d => d.target.y);
      nodeSel.attr("transform", d => `translate(${d.x},${d.y})`);
    });

    svg.transition().duration(1000).call(zoom.transform, d3.zoomIdentity.translate(0, 0).scale(0.95));

  }, [progress, icons, bg, accent, iconMode, courses, habits, todayHabits, tasks, prefs.showCourses, prefs.showHabits, prefs.showLocked, prefs.showTaskStages, isRTL, stageStats.done, stageStats.overdue, stageStats.today, stageStats.upcoming, nodeScale, graphH]);

  const handleResetPositions = () => {
    if (simulationRef.current) {
      simulationRef.current.nodes().forEach(n => { n.fx = null; n.fy = null; });
      simulationRef.current.alpha(0.3).restart();
    }
  };

  const onStartResize = (e) => {
    e.preventDefault();
    setIsResizing(true);
    const startY = e.clientY;
    const startH = graphH;
    const onMove = (ev) => {
      const delta = ev.clientY - startY;
      setGraphH(Math.max(400, Math.min(1200, startH + delta)));
    };
    const onUp = () => {
      setIsResizing(false);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return (
    <div ref={wrapRef} style={{ width: "100%", position: "relative" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, background: bg.surface, borderRadius: 12, padding: "8px 14px", border: `1px solid ${bg.border}` }}>
          <span style={{ fontSize: 11, color: bg.muted, fontWeight: 700 }}>{isRTL ? "حجم الأيقونات" : "Icon Size"}</span>
          <input type="range" min="0.5" max="2.5" step="0.1" value={nodeScale} onChange={e => setNodeScale(Number(e.target.value))} style={{ flex: 1, cursor: "pointer", accentColor: accent }} />
          <span style={{ fontSize: 11, color: accent, fontWeight: 800, width: 30 }}>{nodeScale}x</span>
        </div>
        <button onClick={handleResetPositions} style={{ background: bg.surface, border: `1px solid ${bg.border}`, color: bg.text, borderRadius: 10, padding: "8px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>
          {isRTL ? "إعادة تعيين المواقع" : "Reset Positions"}
        </button>
      </div>

      {prefs.showCompletionPanel && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 8, marginBottom: 10 }}>
          <div style={{ background: bg.card, border: `1px solid #10b98166`, borderRadius: 12, padding: "10px 12px", boxShadow: "0 0 20px #10b9811f" }}>
            <div style={{ fontSize: 11, color: bg.muted, marginBottom: 4 }}>{isRTL ? "إنجاز الكورسات" : "Courses completed"}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#10b981" }}>{completedCourses}/{visibleCourses.length}</div>
          </div>
          <div style={{ background: bg.card, border: `1px solid #3b82f666`, borderRadius: 12, padding: "10px 12px", boxShadow: "0 0 20px #3b82f61f" }}>
            <div style={{ fontSize: 11, color: bg.muted, marginBottom: 4 }}>{isRTL ? "عادات اليوم المكتملة" : "Habits done today"}</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#3b82f6" }}>{completedHabits}/{visibleHabits.length}</div>
          </div>
          {prefs.showTaskStages && (
            <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: "10px 12px" }}>
              <div style={{ fontSize: 11, color: bg.muted, marginBottom: 4 }}>{isRTL ? "مراحل المهام" : "Task stages"}</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text }}>{stageStats.overdue} overdue · {stageStats.today} today · {stageStats.upcoming} upcoming · {stageStats.done} done</div>
            </div>
          )}
        </div>
      )}
      
      <div style={{ position: "relative", marginBottom: 20 }}>
        <svg ref={svgRef} style={{ width: "100%", height: graphH, borderRadius: 14, display: "block" }} />
        <div 
          onMouseDown={onStartResize}
          style={{ 
            position: "absolute", bottom: -8, left: "50%", transform: "translateX(-50%)", 
            width: 80, height: 6, borderRadius: 3, background: isResizing ? accent : bg.border, 
            cursor: "ns-resize", transition: "background 0.2s" 
          }} 
        />
      </div>

      <div style={{ fontSize: 11, color: bg.muted, textAlign: "center", marginTop: 8 }}>{isRTL ? "اسحب الأيقونة لتثبيت موقعها، استخدم الشريط العلوي للحجم" : "Drag icons to pin them, use top slider for size, drag bottom handle to resize area"}</div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// POMODORO
// ═══════════════════════════════════════════════════════════════
function Pomodoro({ t, accent, bg, soundProfile = "focus", channel = "notification", isRTL = false, isMobile = false, tasks = [], habitDefs = [], habits = {}, icons = {}, settings = {}, getHabitIcon }) {
  const [viewMode, setViewMode] = useState("pomo");
  const [sessionMode, setSessionMode] = useState("work");
  const [workMinutes, setWorkMinutes] = useState(40);
  const [breakMinutes, setBreakMinutes] = useState(10);
  const [isRunning, setIsRunning] = useState(false);
  const [remainingSecs, setRemainingSecs] = useState(40 * 60);
  const [stopwatchSecs, setStopwatchSecs] = useState(0);
  const [autoStartBreak, setAutoStartBreak] = useState(true);
  const [autoStartWork, setAutoStartWork] = useState(false);
  const [todayPomo, setTodayPomo] = useState(0);
  const [todayFocusSecs, setTodayFocusSecs] = useState(0);
  const [totalPomo, setTotalPomo] = useState(0);
  const [totalFocusSecs, setTotalFocusSecs] = useState(0);
  const [records, setRecords] = useState([]);
  const timerRef = useRef(null);

  // --- Task/Habit picker ---
  const [pickerTab, setPickerTab] = useState("task");
  const [pickerSearch, setPickerSearch] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const [showPicker, setShowPicker] = useState(false);

  // --- Click-to-edit timer ---
  const [editingTimer, setEditingTimer] = useState(false);
  const [editTimerValue, setEditTimerValue] = useState("");
  const editTimerRef = useRef(null);

  // --- Resizable panels ---
  const [leftFlex, setLeftFlex] = useState(1.25);
  const resizingRef = useRef(false);
  const startXRef = useRef(0);
  const startFlexRef = useRef(1.25);
  const containerRef = useRef(null);

  const formatClock = (total) => {
    const safe = Math.max(0, Math.floor(Number(total) || 0));
    const hh = Math.floor(safe / 3600);
    const mm = Math.floor((safe % 3600) / 60);
    const ss = safe % 60;
    if (hh > 0) return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
    return `${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  };

  const formatFocus = (secs) => {
    const safe = Math.max(0, Math.floor(Number(secs) || 0));
    const h = Math.floor(safe / 3600);
    const m = Math.floor((safe % 3600) / 60);
    if (h <= 0) return `${m}m`;
    return `${h}h ${m}m`;
  };

  const playTone = (profile) => {
    if (profile === "silent") return;
    const src = SOUND_ASSET_MAP[profile] || SOUND_ASSET_MAP.tick;
    if (!src) return;
    const audio = new Audio(src);
    audio.volume = profile === "urgent" ? 1 : 0.75;
    audio.play().catch(() => { });
  };

  const emitPomodoroAlert = (mode) => {
    const doneText = mode === "work"
      ? (isRTL ? "انتهت جلسة التركيز" : "Focus session completed")
      : (isRTL ? "انتهت الاستراحة" : "Break completed");
    if (channel === "voice" && typeof window !== "undefined" && "speechSynthesis" in window) {
      const utter = new SpeechSynthesisUtterance(doneText);
      utter.rate = 0.96;
      utter.pitch = 1;
      window.speechSynthesis.speak(utter);
      return;
    }
    playTone(soundProfile);
  };

  useEffect(() => {
    if (viewMode !== "pomo" || isRunning) return;
    setRemainingSecs((sessionMode === "work" ? workMinutes : breakMinutes) * 60);
  }, [viewMode, sessionMode, workMinutes, breakMinutes, isRunning]);

  useEffect(() => {
    if (!isRunning) return undefined;
    timerRef.current = setInterval(() => {
      if (viewMode === "stopwatch") {
        setStopwatchSecs((s) => s + 1);
        return;
      }

      setRemainingSecs((prev) => {
        if (prev > 1) return prev - 1;

        const finishedMode = sessionMode;
        emitPomodoroAlert(finishedMode);
        setIsRunning(false);

        if (finishedMode === "work") {
          const focusSec = workMinutes * 60;
          setTodayPomo((v) => v + 1);
          setTotalPomo((v) => v + 1);
          setTodayFocusSecs((v) => v + focusSec);
          setTotalFocusSecs((v) => v + focusSec);
          setRecords((prevRecords) => [
            {
              id: `pomo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              mode: "work",
              label: selectedItem ? `${selectedItem.icon} ${selectedItem.label}` : (isRTL ? "جلسة تركيز" : "Focus session"),
              startedAt: Date.now(),
              durationSec: focusSec,
            },
            ...prevRecords,
          ].slice(0, 60));
        }

        const nextMode = finishedMode === "work" ? "break" : "work";
        setSessionMode(nextMode);
        const nextSeconds = (nextMode === "work" ? workMinutes : breakMinutes) * 60;
        const shouldAutoStart = (finishedMode === "work" && autoStartBreak) || (finishedMode === "break" && autoStartWork);
        if (shouldAutoStart) setTimeout(() => setIsRunning(true), 120);
        return nextSeconds;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [isRunning, viewMode, sessionMode, workMinutes, breakMinutes, autoStartBreak, autoStartWork, soundProfile, channel, isRTL]);

  const currentTargetSecs = (sessionMode === "work" ? workMinutes : breakMinutes) * 60;
  const elapsedSecs = Math.max(0, currentTargetSecs - remainingSecs);
  const progress = currentTargetSecs > 0 ? Math.min(1, elapsedSecs / currentTargetSecs) : 0;
  const ringSize = 290;
  const ringStroke = 6;
  const ringRadius = (ringSize / 2) - ringStroke - 8;
  const ringCirc = 2 * Math.PI * ringRadius;

  const applyPreset = (work, rest) => {
    setWorkMinutes(work);
    setBreakMinutes(rest);
    if (!isRunning && viewMode === "pomo") {
      if (sessionMode === "work") setRemainingSecs(work * 60);
      if (sessionMode === "break") setRemainingSecs(rest * 60);
    }
  };

  // --- Timer click-to-edit handlers ---
  const handleTimerClick = () => {
    if (isRunning || viewMode !== "pomo") return;
    const mins = sessionMode === "work" ? workMinutes : breakMinutes;
    setEditTimerValue(String(mins));
    setEditingTimer(true);
    setTimeout(() => editTimerRef.current?.select(), 30);
  };
  const handleTimerEditDone = () => {
    const v = Math.max(1, Math.min(180, Number(editTimerValue) || 1));
    if (sessionMode === "work") { setWorkMinutes(v); setRemainingSecs(v * 60); }
    else { setBreakMinutes(v); setRemainingSecs(v * 60); }
    setEditingTimer(false);
  };

  // --- Resize handlers ---
  const onResizeStart = (e) => {
    e.preventDefault();
    resizingRef.current = true;
    startXRef.current = e.clientX;
    startFlexRef.current = leftFlex;
    const onMove = (ev) => {
      if (!resizingRef.current || !containerRef.current) return;
      const totalW = containerRef.current.offsetWidth;
      const dx = ev.clientX - startXRef.current;
      const ratio = dx / totalW * 2.1;
      setLeftFlex(Math.max(0.5, Math.min(2.2, startFlexRef.current + (isRTL ? -ratio : ratio))));
    };
    const onUp = () => { resizingRef.current = false; document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
    document.addEventListener("mousemove", onMove);
    document.addEventListener("mouseup", onUp);
  };

  // --- Task/Habit picker data ---
  const TODAY_KEY = new Date().toISOString().slice(0, 10);
  const todayH = habits[TODAY_KEY] || {};
  const HABITS_LIST = (habitDefs || []).filter(h => h.id !== "recovery").map(h => ({ ...h, name: settings.lang === "ar" ? h.nameAr : h.nameEn }));
  const openTasks = (tasks || []).filter(x => x.status === "open" && !x.done);
  const filteredTasks = pickerSearch ? openTasks.filter(x => (x.title || "").toLowerCase().includes(pickerSearch.toLowerCase())) : openTasks;
  const filteredHabits = pickerSearch ? HABITS_LIST.filter(h => (h.name || "").toLowerCase().includes(pickerSearch.toLowerCase())) : HABITS_LIST;

  return (
    <div ref={containerRef} style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : `minmax(0,${leftFlex}fr) 6px minmax(280px,0.85fr)`, gap: 0, alignItems: "stretch" }}>
      <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? "var(--mob-p)" : "16px 18px", display: "flex", flexDirection: "column", minHeight: isMobile ? "auto" : 560 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 10 }}>
          <div style={{ fontSize: 19, fontWeight: 800 }}>{t.pomodoroTitle}</div>
          <div style={{ display: "inline-flex", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 999, padding: 3, gap: 3 }}>
            <button onClick={() => { setViewMode("pomo"); setIsRunning(false); }} style={{ border: "none", borderRadius: 999, padding: "6px 14px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, background: viewMode === "pomo" ? accent + "22" : "transparent", color: viewMode === "pomo" ? accent : bg.muted }}>Pomo</button>
            <button onClick={() => { setViewMode("stopwatch"); setIsRunning(false); }} style={{ border: "none", borderRadius: 999, padding: "6px 14px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, background: viewMode === "stopwatch" ? accent + "22" : "transparent", color: viewMode === "stopwatch" ? accent : bg.muted }}>Stopwatch</button>
          </div>
        </div>

        {viewMode === "pomo" && (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", marginTop: 8, marginBottom: 10 }}>
              <div style={{ position: "relative", width: ringSize, height: ringSize }}>
                <svg width={ringSize} height={ringSize} style={{ transform: "rotate(-90deg)" }}>
                  <circle cx={ringSize / 2} cy={ringSize / 2} r={ringRadius} fill="none" stroke={bg.border} strokeWidth={ringStroke} />
                  <circle cx={ringSize / 2} cy={ringSize / 2} r={ringRadius} fill="none" stroke={sessionMode === "work" ? accent : "#22c55e"} strokeWidth={ringStroke} strokeDasharray={ringCirc} strokeDashoffset={ringCirc * (1 - progress)} strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.45s linear" }} />
                </svg>
                <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
                  {editingTimer ? (
                    <input ref={editTimerRef} type="number" min={1} max={180} value={editTimerValue} onChange={e => setEditTimerValue(e.target.value)} onBlur={handleTimerEditDone} onKeyDown={e => { if (e.key === "Enter") handleTimerEditDone(); if (e.key === "Escape") setEditingTimer(false); }} style={{ fontSize: 52, fontWeight: 500, lineHeight: 1, fontVariantNumeric: "tabular-nums", letterSpacing: 1.2, textAlign: "center", background: "transparent", border: `2px solid ${accent}`, borderRadius: 12, color: bg.text, width: 160, outline: "none", padding: "4px 0" }} />
                  ) : (
                    <div onClick={handleTimerClick} title={isRTL ? "اضغط لتعديل الوقت" : "Click to edit time"} style={{ fontSize: 56, fontWeight: 500, lineHeight: 1, fontVariantNumeric: "tabular-nums", letterSpacing: 1.2, cursor: isRunning ? "default" : "pointer", userSelect: "none" }}>{formatClock(remainingSecs)}</div>
                  )}
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, marginTop: 8 }}>{sessionMode === "work" ? (isRTL ? "تركيز" : "Focus") : (isRTL ? "استراحة" : "Break")}</div>
                  {selectedItem && <div style={{ fontSize: 11, color: accent, marginTop: 4, maxWidth: 200, textAlign: "center", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selectedItem.icon} {selectedItem.label}</div>}
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 8, marginBottom: 10 }}>
              {[{ id: "work", label: isRTL ? "تركيز" : "Focus" }, { id: "break", label: isRTL ? "استراحة" : "Break" }].map(item => (
                <button key={item.id} onClick={() => { setSessionMode(item.id); setIsRunning(false); setRemainingSecs((item.id === "work" ? workMinutes : breakMinutes) * 60); }} style={{ padding: "7px 14px", borderRadius: 999, border: `1px solid ${sessionMode === item.id ? accent : bg.border}`, background: sessionMode === item.id ? accent + "22" : "transparent", color: sessionMode === item.id ? accent : bg.muted, fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", fontWeight: 700 }}>{item.label}</button>
              ))}
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 7, marginBottom: 10, flexWrap: "wrap" }}>
              {[{ w: 25, b: 5, label: "25/5" }, { w: 40, b: 10, label: "40/10" }, { w: 50, b: 10, label: "50/10" }].map(p => (
                <button key={`preset_${p.label}`} onClick={() => applyPreset(p.w, p.b)} style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.text, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{p.label}</button>
              ))}
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,180px))", gap: 8, justifyContent: "center", marginBottom: 12 }}>
              <label style={{ fontSize: 11, color: bg.muted, display: "flex", flexDirection: "column", gap: 4 }}>
                {isRTL ? "دقائق التركيز" : "Focus minutes"}
                <input type="number" min={5} max={120} value={workMinutes} onChange={e => setWorkMinutes(Math.max(5, Math.min(120, Number(e.target.value) || 25)))} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 9px", color: bg.text }} />
              </label>
              <label style={{ fontSize: 11, color: bg.muted, display: "flex", flexDirection: "column", gap: 4 }}>
                {isRTL ? "دقائق الاستراحة" : "Break minutes"}
                <input type="number" min={3} max={45} value={breakMinutes} onChange={e => setBreakMinutes(Math.max(3, Math.min(45, Number(e.target.value) || 5)))} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px 9px", color: bg.text }} />
              </label>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 10, marginBottom: 10 }}>
              <button onClick={() => setIsRunning(v => !v)} style={{ minWidth: 120, background: accent, border: "none", borderRadius: 999, color: "#fff", padding: "11px 20px", fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800, cursor: "pointer" }}>{isRunning ? (isRTL ? "إيقاف" : "Pause") : (isRTL ? "ابدأ" : "Start")}</button>
              <button onClick={() => { setIsRunning(false); if (viewMode === "stopwatch") setStopwatchSecs(0); if (viewMode === "pomo") setRemainingSecs((sessionMode === "work" ? workMinutes : breakMinutes) * 60); }} style={{ minWidth: 90, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 999, color: bg.text, padding: "11px 16px", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, cursor: "pointer" }}>{isRTL ? "إعادة ضبط" : "Reset"}</button>
            </div>

            <div style={{ display: "flex", justifyContent: "center", gap: 14, flexWrap: "wrap", marginBottom: 10 }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, color: bg.muted, cursor: "pointer" }}>
                <input type="checkbox" checked={autoStartBreak} onChange={e => setAutoStartBreak(e.target.checked)} />
                {isRTL ? "تشغيل الاستراحة تلقائيا" : "Auto-start break"}
              </label>
              <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, color: bg.muted, cursor: "pointer" }}>
                <input type="checkbox" checked={autoStartWork} onChange={e => setAutoStartWork(e.target.checked)} />
                {isRTL ? "تشغيل التركيز تلقائيا" : "Auto-start focus"}
              </label>
            </div>

            {/* --- Task / Habit Picker --- */}
            <div style={{ borderTop: `1px solid ${bg.border}`, paddingTop: 10 }}>
              <div onClick={() => setShowPicker(v => !v)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", marginBottom: showPicker ? 8 : 0 }}>
                <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: bg.text }}>{isRTL ? "اختر تاسك أو عادة" : "Pick Task or Habit"}</span>
                <span style={{ fontSize: 10, color: bg.muted, transform: showPicker ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s" }}>▼</span>
              </div>
              {showPicker && (
                <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10, maxHeight: 220, display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ display: "inline-flex", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 999, padding: 2, gap: 2, alignSelf: "center" }}>
                    <button onClick={() => setPickerTab("task")} style={{ border: "none", borderRadius: 999, padding: "5px 14px", cursor: "pointer", fontSize: 11, fontWeight: 700, background: pickerTab === "task" ? accent + "22" : "transparent", color: pickerTab === "task" ? accent : bg.muted }}>{isRTL ? "تاسك" : "Task"}</button>
                    <button onClick={() => setPickerTab("habit")} style={{ border: "none", borderRadius: 999, padding: "5px 14px", cursor: "pointer", fontSize: 11, fontWeight: 700, background: pickerTab === "habit" ? accent + "22" : "transparent", color: pickerTab === "habit" ? accent : bg.muted }}>{isRTL ? "عادة" : "Habit"}</button>
                  </div>
                  <input placeholder={isRTL ? "بحث..." : "Search..."} value={pickerSearch} onChange={e => setPickerSearch(e.target.value)} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "6px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, outline: "none" }} />
                  <div style={{ overflowY: "auto", maxHeight: 140, display: "flex", flexDirection: "column", gap: 3 }}>
                    {pickerTab === "task" && filteredTasks.map(task => {
                      const isActive = selectedItem?.type === "task" && selectedItem?.id === task.id;
                      return (
                        <div key={task.id} onClick={() => setSelectedItem(isActive ? null : { type: "task", id: task.id, label: task.title, icon: "📋" })} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 7px", borderRadius: 8, cursor: "pointer", background: isActive ? accent + "18" : "transparent", border: isActive ? `1px solid ${accent}` : `1px solid transparent` }}>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>📋</span>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.title}</span>
                        </div>
                      );
                    })}
                    {pickerTab === "habit" && filteredHabits.map(hab => {
                      const icon = getHabitIcon ? getHabitIcon(hab.id) : icons[hab.id] || "✅";
                      const isActive = selectedItem?.type === "habit" && selectedItem?.id === hab.id;
                      return (
                        <div key={hab.id} onClick={() => setSelectedItem(isActive ? null : { type: "habit", id: hab.id, label: hab.name, icon })} style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 7px", borderRadius: 8, cursor: "pointer", background: isActive ? accent + "18" : "transparent", border: isActive ? `1px solid ${accent}` : `1px solid transparent` }}>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{icon}</span>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.text, flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hab.name}</span>
                        </div>
                      );
                    })}
                    {pickerTab === "task" && !filteredTasks.length && <div style={{ fontSize: 11, color: bg.muted, padding: 4 }}>{isRTL ? "لا توجد مهام" : "No tasks"}</div>}
                    {pickerTab === "habit" && !filteredHabits.length && <div style={{ fontSize: 11, color: bg.muted, padding: 4 }}>{isRTL ? "لا توجد عادات" : "No habits"}</div>}
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {viewMode === "stopwatch" && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
            <div style={{ fontSize: 58, fontWeight: 500, fontVariantNumeric: "tabular-nums" }}>{formatClock(stopwatchSecs)}</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setIsRunning(v => !v)} style={{ minWidth: 120, background: accent, border: "none", borderRadius: 999, color: "#fff", padding: "11px 20px", fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800, cursor: "pointer" }}>{isRunning ? (isRTL ? "إيقاف" : "Pause") : (isRTL ? "ابدأ" : "Start")}</button>
              <button onClick={() => { setIsRunning(false); setStopwatchSecs(0); }} style={{ minWidth: 90, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 999, color: bg.text, padding: "11px 16px", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, cursor: "pointer" }}>{isRTL ? "إعادة ضبط" : "Reset"}</button>
            </div>
          </div>
        )}
      </div>

      {/* --- Resize handle --- */}
      {!isMobile && <div onMouseDown={onResizeStart} style={{ width: 6, cursor: "col-resize", display: "flex", alignItems: "center", justifyContent: "center", userSelect: "none", zIndex: 2 }}><div style={{ width: 3, height: 36, borderRadius: 3, background: bg.border }} /></div>}

      <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: isMobile ? "var(--mob-p)" : "14px 14px", display: "flex", flexDirection: "column", minHeight: isMobile ? "auto" : 560 }}>
        <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 10 }}>{isRTL ? "نظرة عامة" : "Overview"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
          {[{ label: isRTL ? "جلسات اليوم" : "Today's Pomo", value: String(todayPomo) }, { label: isRTL ? "تركيز اليوم" : "Today's Focus", value: formatFocus(todayFocusSecs) }, { label: isRTL ? "إجمالي الجلسات" : "Total Pomo", value: String(totalPomo) }, { label: isRTL ? "إجمالي التركيز" : "Total Focus", value: formatFocus(totalFocusSecs) }].map(card => (
            <div key={card.label} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "10px 9px" }}>
              <div style={{ fontSize: 10, color: bg.muted, marginBottom: 6 }}>{card.label}</div>
              <div style={{ fontSize: 30, fontWeight: 800, lineHeight: 1.05 }}>{card.value}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <div style={{ fontSize: 28, fontWeight: 800, lineHeight: 1 }}>{isRTL ? "سجل التركيز" : "Focus Record"}</div>
          <button onClick={() => setRecords([])} style={{ background: "transparent", border: `1px solid ${bg.border}`, borderRadius: 8, color: bg.muted, padding: "4px 8px", fontSize: 10, cursor: "pointer" }}>{isRTL ? "مسح" : "Clear"}</button>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 8, overflowY: "auto", maxHeight: 330, paddingRight: 2 }}>
          {records.map(rec => (
            <div key={rec.id} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto", alignItems: "center", gap: 8, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: "8px 9px" }}>
              <div style={{ width: 8, height: 8, borderRadius: 999, background: accent }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{rec.label}</div>
                <div style={{ fontSize: 10, color: bg.muted }}>{new Date(rec.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</div>
              </div>
              <div style={{ fontSize: 11, color: bg.muted }}>{formatFocus(rec.durationSec)}</div>
            </div>
          ))}
          {!records.length && <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, padding: "6px 2px" }}>{isRTL ? "لا توجد جلسات حتى الآن" : "No focus records yet."}</div>}
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// NOTES
// ═══════════════════════════════════════════════════════════════

function TabIcon({ id, size = 18, color = "currentColor", icons }) {

  const stroke = { stroke: color === "currentColor" ? "currentColor" : color, strokeWidth: 2, fill: "none", strokeLinecap: "round", strokeLinejoin: "round" };
  const w = size, h = size;
  
  switch (id) {
    case "today":
      return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" {...stroke} /><line x1="16" y1="2" x2="16" y2="6" {...stroke} /><line x1="8" y1="2" x2="8" y2="6" {...stroke} /><line x1="3" y1="10" x2="21" y2="10" {...stroke} /><circle cx="12" cy="16" r="1.5" fill={color} stroke="none" /></svg>;
    case "calendar":
      return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" {...stroke} /><line x1="16" y1="2" x2="16" y2="6" {...stroke} /><line x1="8" y1="2" x2="8" y2="6" {...stroke} /><line x1="3" y1="10" x2="21" y2="10" {...stroke} /></svg>;
    case "next7":
      return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" {...stroke} /><line x1="16" y1="2" x2="16" y2="6" {...stroke} /><line x1="8" y1="2" x2="8" y2="6" {...stroke} /><line x1="3" y1="10" x2="21" y2="10" {...stroke} /><polyline points="10 16 12 18 16 13" {...stroke} /></svg>;
    case "tasks":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M3 6h.01M3 12h.01M3 18h.01" {...stroke} strokeWidth={2.5} /></svg>;
    case "habits":
      return <svg width={w} height={h} viewBox="0 0 24 24"><polyline points="17 1 21 5 17 9" {...stroke} /><path d="M3 11V9a4 4 0 0 1 4-4h14" {...stroke} /><polyline points="7 23 3 19 7 15" {...stroke} /><path d="M21 13v2a4 4 0 0 1-4 4H3" {...stroke} /></svg>;
    case "courses":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M22 10v6M2 10l10-5 10 5-10 5z" {...stroke} /><path d="M6 12v5c3 3 9 3 12 0v-5" {...stroke} /></svg>;
    case "notes":
    case "notebook":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" {...stroke} /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" {...stroke} /></svg>;
    case "stats":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M18 20V10M12 20V4M6 20v-6" {...stroke} /></svg>;
    case "graph":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="18" cy="5" r="3" {...stroke} /><circle cx="6" cy="12" r="3" {...stroke} /><circle cx="18" cy="19" r="3" {...stroke} /><line x1="8.59" y1="13.51" x2="15.42" y2="17.49" {...stroke} /><line x1="15.41" y1="6.51" x2="8.59" y2="10.49" {...stroke} /></svg>;
    case "settings":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="3" {...stroke} /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" {...stroke} /></svg>;
    case "pomodoro":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" {...stroke} /><polyline points="12 7 12 12 15 15" {...stroke} /></svg>;
    case "goal":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" {...stroke} /><circle cx="12" cy="12" r="6" {...stroke} /><circle cx="12" cy="12" r="2" fill={color} stroke="none" /></svg>;
    case "review":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M9 11l3 3L22 4" {...stroke} /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" {...stroke} /></svg>;
    case "all":
      return <svg width={w} height={h} viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" {...stroke} /><rect x="14" y="3" width="7" height="7" {...stroke} /><rect x="14" y="14" width="7" height="7" {...stroke} /><rect x="3" y="14" width="7" height="7" {...stroke} /></svg>;
    case "inbox":
      return <svg width={w} height={h} viewBox="0 0 24 24"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" {...stroke} /><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" {...stroke} /></svg>;
    case "summary":
      return <svg width={w} height={h} viewBox="0 0 24 24"><path d="M21.21 15.89A10 10 0 1 1 8 2.83" {...stroke} /><path d="M22 12A10 10 0 0 0 12 2v10z" {...stroke} /></svg>;
    case "more":
      return <svg width={w} height={h} viewBox="0 0 24 24"><circle cx="12" cy="12" r="2" fill={color} stroke="none" /><circle cx="19" cy="12" r="2" fill={color} stroke="none" /><circle cx="5" cy="12" r="2" fill={color} stroke="none" /></svg>;
    default:
      return <span style={{ fontSize: size, color: color }}>•</span>;
  }
}

function TaskBoard({ isMobile = typeof window !== "undefined" && window.innerWidth < 900, tasks, setTasks, folders, t, bg, accent, isRTL, activeFolderId, onActiveFolderChange, onSelectTask, externalPreset, onNotificationEvent, defaultNotifyChannel = "notification", defaultNotifySound = "tick" }) {
  const iconBtnBase = {
    width: 34, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center",
    borderRadius: 8, border: "none", background: "transparent", color: bg.muted,
    cursor: "pointer", fontSize: 16, flexShrink: 0, transition: "all 0.15s",
  };
  const fieldStyle = { background: bg.surface, border: `1px solid ${bg.border}33`, borderRadius: 8, padding: "9px 12px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none" };
  const pillStyle = (active) => ({ padding: "6px 14px", borderRadius: 99, border: "none", background: active ? accent + "22" : "transparent", color: active ? accent : bg.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: active ? 600 : 400, transition: "all 0.15s" });
  const [title, setTitle] = useState("");
  const [folderId, setFolderId] = useState(ROOT_MY_LIFE_ID);
  const [priority, setPriority] = useState("medium");
  const [taskType, setTaskType] = useState("personal");
  const [startDate, setStartDate] = useState(TODAY);
  const [dueDate, setDueDate] = useState(TODAY);
  const [dueTime, setDueTime] = useState("");
  const [repeat, setRepeat] = useState("none");
  const [reminder, setReminder] = useState("none");
  const [reminder2, setReminder2] = useState("none");
  const [constantReminder, setConstantReminder] = useState(false);
  const [reminderChannel, setReminderChannel] = useState(defaultNotifyChannel || "notification");
  const [reminderSound, setReminderSound] = useState(defaultNotifySound || "tick");
  const [estimateMin, setEstimateMin] = useState(25);
  const [tagsInput, setTagsInput] = useState("");
  const [subtaskInput, setSubtaskInput] = useState("");
  const [note, setNote] = useState("");
  const [location, setLocation] = useState("");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [uiMode, setUiMode] = useState("simple");
  const [statusFilter, setStatusFilter] = useState("open");
  const [smartFilter, setSmartFilter] = useState("all");
  const [dueFilter, setDueFilter] = useState("all");
  const [folderFilter, setFolderFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created_desc");
  const [viewMode, setViewMode] = useState("list");
  const [editingId, setEditingId] = useState(null);
  const [listExpandedIds, setListExpandedIds] = useState(new Set());
  const [listDragTaskId, setListDragTaskId] = useState(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickFolderId, setQuickFolderId] = useState(ROOT_MY_LIFE_ID);
  const [quickPriority, setQuickPriority] = useState("medium");
  const [quickTaskType, setQuickTaskType] = useState("personal");
  const [quickDate, setQuickDate] = useState(TODAY);
  const [quickDateMenuOpen, setQuickDateMenuOpen] = useState(false);
  const [quickMetaMenuOpen, setQuickMetaMenuOpen] = useState(false);
  const [taskTypeFilter, setTaskTypeFilter] = useState("all");
  const [calendarMode, setCalendarMode] = useState("month");
  const [calendarSpanDays, setCalendarSpanDays] = useState(3);
  const [calendarSlotMinutes, setCalendarSlotMinutes] = useState(30);
  const [overlapDensityMode, setOverlapDensityMode] = useState("auto");
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(`${TODAY}T00:00:00`));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(TODAY);
  const [calendarDragTaskId, setCalendarDragTaskId] = useState(null);
  const [calendarResizeTaskId, setCalendarResizeTaskId] = useState(null);
  const [nowMarkerTs, setNowMarkerTs] = useState(Date.now());
  const remindedRef = useRef(new Set());
  const listLongPressRef = useRef(null);

  const myLifeFolderId = useMemo(() => {
    if ((folders || []).some((f) => f.id === ROOT_MY_LIFE_ID)) return ROOT_MY_LIFE_ID;
    return (folders || [])[0]?.id || ROOT_MY_LIFE_ID;
  }, [folders]);

  useEffect(() => {
    if ((folders || []).some(f => f.id === folderId)) return;
    setFolderId(myLifeFolderId);
  }, [folders, folderId, myLifeFolderId]);

  useEffect(() => {
    if ((folders || []).some(f => f.id === quickFolderId)) return;
    setQuickFolderId(myLifeFolderId);
  }, [folders, quickFolderId, myLifeFolderId]);

  useEffect(() => {
    setReminderChannel(defaultNotifyChannel || "notification");
  }, [defaultNotifyChannel]);

  useEffect(() => {
    setReminderSound(defaultNotifySound || "tick");
  }, [defaultNotifySound]);

  useEffect(() => {
    if (quickAddOpen) return;
    setQuickDateMenuOpen(false);
    setQuickMetaMenuOpen(false);
  }, [quickAddOpen]);

  useEffect(() => {
    if (!activeFolderId || activeFolderId === "all") {
      setFolderFilter("all");
      return;
    }
    setFolderFilter(activeFolderId);
    if ((folders || []).some(f => f.id === activeFolderId)) {
      setFolderId(activeFolderId);
      setQuickFolderId(activeFolderId);
    }
  }, [activeFolderId, folders]);

  const folderScopeSet = useMemo(() => {
    if (folderFilter === "all") return null;
    const childrenByParent = new Map();
    (folders || []).forEach((folder) => {
      const pid = folder.parentId ?? null;
      if (!childrenByParent.has(pid)) childrenByParent.set(pid, []);
      childrenByParent.get(pid).push(folder.id);
    });
    const stack = [folderFilter];
    const seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      (childrenByParent.get(id) || []).forEach((childId) => stack.push(childId));
    }
    return seen;
  }, [folders, folderFilter]);

  const playReminderTone = (profile) => {
    if (profile === "silent") return;
    const src = SOUND_ASSET_MAP[profile] || SOUND_ASSET_MAP.tick;
    if (!src) return;
    const audio = new Audio(src);
    audio.volume = profile === "urgent" ? 1 : 0.75;
    audio.play().catch(() => { });
  };

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const timer = setInterval(() => {
      if (Notification.permission !== "granted") return;
      const now = Date.now();
      (tasks || []).forEach(task => {
        const st = task.status || (task.done ? "done" : "open");
        const hasAnyReminder = ((task.reminder && task.reminder !== "none") || ((task.reminderList || []).some(code => code && code !== "none")) || task.constantReminder);
        if (st !== "open" || !task.dueDate || !hasAnyReminder) return;
        const dueAt = new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`).getTime();
        if (Number.isNaN(dueAt)) return;
        const reminderCodes = Array.from(new Set([
          ...((task.reminderList && task.reminderList.length) ? task.reminderList : []),
          task.reminder,
        ].filter(Boolean).filter(code => code !== "none")));
        const emitAlert = (title, body) => {
          const channel = task.reminderChannel || "notification";
          const sound = task.reminderSound || defaultNotifySound || "tick";
          if (channel === "notification") {
            new Notification(title, { body });
            playReminderTone(sound);
          }
          if (channel === "voice" && typeof window !== "undefined" && "speechSynthesis" in window) {
            const utter = new SpeechSynthesisUtterance(`${title}. ${body}`);
            utter.rate = sound === "urgent" ? 1.1 : 0.95;
            utter.pitch = sound === "soft" ? 0.9 : 1;
            utter.volume = sound === "silent" ? 0 : 1;
            window.speechSynthesis.speak(utter);
          }
          if (channel === "silent") document.title = `(${title}) Stride`;
          onNotificationEvent?.({
            id: `notice_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            title,
            body,
            channel,
            taskId: task.id,
            createdAt: Date.now(),
          });
        };
        const codeOffset = (code) => {
          if (code === "at_time") return 0;
          if (code === "15m") return 15 * 60 * 1000;
          if (code === "60m") return 60 * 60 * 1000;
          if (code === "1d") return 24 * 60 * 60 * 1000;
          return 0;
        };
        reminderCodes.forEach(code => {
          const remindAt = dueAt - codeOffset(code);
          if (now < remindAt || now > dueAt) return;
          const key = `${task.id}_${task.dueDate}_${task.dueTime || ""}_${code}`;
          if (remindedRef.current.has(key)) return;
          remindedRef.current.add(key);
          const body = [task.dueDate, task.dueTime || "", task.location || ""].filter(Boolean).join(" • ");
          emitAlert(task.title, body);
        });
        if (task.constantReminder) {
          const intervalMs = 10 * 60 * 1000;
          if (now < dueAt && now >= dueAt - (24 * 60 * 60 * 1000)) {
            const bucket = Math.floor(now / intervalMs);
            const cKey = `${task.id}_${task.dueDate}_${task.dueTime || ""}_const_${bucket}`;
            if (!remindedRef.current.has(cKey)) {
              remindedRef.current.add(cKey);
              const body = ["Constant reminder", task.dueDate, task.dueTime || ""].filter(Boolean).join(" • ");
              emitAlert(task.title, body);
            }
          }
        }
      });
    }, 30000);
    return () => clearInterval(timer);
  }, [tasks, onNotificationEvent, defaultNotifySound]);

  const nextDateFromRepeat = (dateStr, repeatRule) => {
    if (!dateStr || repeatRule === "none") return dateStr;
    const d = new Date(dateStr + "T00:00:00");
    if (Number.isNaN(d.getTime())) return dateStr;
    if (repeatRule === "daily") d.setDate(d.getDate() + 1);
    if (repeatRule === "weekdays") {
      d.setDate(d.getDate() + 1);
      while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1);
    }
    if (repeatRule === "weekly") d.setDate(d.getDate() + 7);
    if (repeatRule === "monthly") d.setMonth(d.getMonth() + 1);
    return toDateKey(d);
  };

  const addTask = () => {
    const clean = (title || "").trim();
    if (!clean) return;
    const parsedTags = (tagsInput || "")
      .split(",")
      .map(x => x.trim())
      .filter(Boolean)
      .slice(0, 8);
    const parsedSubtasks = (subtaskInput || "")
      .split(",")
      .map(x => x.trim())
      .filter(Boolean)
      .slice(0, 20)
      .map((txt, i) => ({ id: makeSubId(), title: txt, done: false, subtasks: [], note: "", dueDate: "", priority: "none" }));
    const task = {
      id: `task_${Date.now()}`,
      title: clean,
      folderId: folderId || myLifeFolderId,
      priority,
      taskType,
      startDate: startDate || TODAY,
      dueDate: dueDate || TODAY,
      dueTime: dueTime || "",
      repeat,
      reminder,
      reminderList: [reminder, reminder2].filter(r => r && r !== "none"),
      constantReminder,
      reminderChannel,
      reminderSound,
      estimateMin: Number(estimateMin) || 0,
      tags: parsedTags,
      subtasks: parsedSubtasks,
      note: (note || "").trim(),
      location: (location || "").trim(),
      pinned: false,
      status: "open",
      done: false,
      createdAt: Date.now(),
    };
    setTasks(p => [task, ...(p || [])]);
    setTitle("");
    setNote("");
    setLocation("");
    setTagsInput("");
    setSubtaskInput("");
    setDueTime("");
    setRepeat("none");
    setReminder("none");
    setReminder2("none");
    setConstantReminder(false);
    setReminderChannel(defaultNotifyChannel || "notification");
    setReminderSound(defaultNotifySound || "tick");
    setEstimateMin(25);
  };

  const getTaskStatus = (task) => task?.status || (task?.done ? "done" : "open");
  const isTaskDone = (task) => getTaskStatus(task) === "done";
  const isTaskOpen = (task) => getTaskStatus(task) === "open";

  const setTaskStatus = (id, status) => setTasks(p => (p || []).map(x => {
    if (x.id !== id) return x;
    const done = status === "done";
    return {
      ...x,
      status,
      done,
      completedOn: done ? TODAY : null,
      completedAt: done ? Date.now() : null,
    };
  }));

  const toggleTask = (id) => setTasks(p => {
    let generated = null;
    const next = (p || []).map(x => {
      if (x.id !== id) return x;
      const wasDone = isTaskDone(x);
      const willDone = !wasDone;
      if (willDone && x.repeat && x.repeat !== "none") {
        generated = {
          ...x,
          id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          dueDate: nextDateFromRepeat(x.dueDate, x.repeat),
          dueTime: x.dueTime || "",
          status: "open",
          done: false,
          createdAt: Date.now(),
        };
      }
      return {
        ...x,
        status: willDone ? "done" : "open",
        done: willDone,
        completedOn: willDone ? TODAY : null,
        completedAt: willDone ? Date.now() : null,
      };
    });
    return generated ? [generated, ...next] : next;
  });
  const deleteTask = (id) => setTasks(p => (p || []).filter(x => x.id !== id));
  const duplicateTask = (task) => setTasks(p => [{ ...task, id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, status: "open", done: false, completedOn: null, completedAt: null, createdAt: Date.now() }, ...(p || [])]);
  const pinTask = (id) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, pinned: !x.pinned } : x));
  const toggleSubtask = (taskId, subId) => setTasks(p => (p || []).map(x => x.id !== taskId ? x : { ...x, subtasks: toggleSubDeep(x.subtasks, subId) }));
  const addSubtaskToTask = (taskId, titleText, parentSubId) => {
    const clean = (titleText || "").trim();
    if (!clean) return;
    const newSub = { id: makeSubId(), title: clean, done: false, subtasks: [], note: "", dueDate: "", priority: "none" };
    setTasks(p => (p || []).map(x => x.id !== taskId ? x : { ...x, subtasks: addSubDeep(x.subtasks, parentSubId || null, newSub) }));
  };
  const deleteSubtaskFromTask = (taskId, subId) => setTasks(p => (p || []).map(x => x.id !== taskId ? x : { ...x, subtasks: removeSubDeep(x.subtasks, subId) }));
  const renameSubtaskInTask = (taskId, subId, newTitle) => { if (!newTitle || !newTitle.trim()) return; setTasks(p => (p || []).map(x => x.id !== taskId ? x : { ...x, subtasks: patchSubDeep(x.subtasks, subId, { title: newTitle.trim() }) })); };
  const [editingSubId, setEditingSubId] = useState(null);
  const [editingSubTitle, setEditingSubTitle] = useState("");
  const updateTask = (id, patch) => setTasks(p => (p || []).map(x => x.id === id ? { ...x, ...patch } : x));
  const renameTask = (id, oldTitle) => {
    const v = window.prompt(t.taskTitle, oldTitle);
    if (!v || !v.trim()) return;
    setTasks(p => (p || []).map(x => x.id === id ? { ...x, title: v.trim() } : x));
  };
  const moveTaskDays = (id, delta) => setTasks(p => (p || []).map(task => {
    if (task.id !== id) return task;
    const baseDue = new Date(`${(task.dueDate || TODAY)}T00:00:00`);
    if (Number.isNaN(baseDue.getTime())) return task;
    baseDue.setDate(baseDue.getDate() + delta);
    const nextDue = toDateKey(baseDue);
    let nextStart = task.startDate || task.dueDate || TODAY;
    const baseStart = new Date(`${nextStart}T00:00:00`);
    if (!Number.isNaN(baseStart.getTime())) {
      baseStart.setDate(baseStart.getDate() + delta);
      nextStart = toDateKey(baseStart);
    }
    return { ...task, startDate: nextStart, dueDate: nextDue };
  }));
  const resizeTaskDays = (id, delta) => setTasks(p => (p || []).map(task => {
    if (task.id !== id) return task;
    const s = task.startDate || task.dueDate || TODAY;
    const e = task.dueDate || s;
    const sTs = new Date(`${s}T00:00:00`).getTime();
    const eDate = new Date(`${e}T00:00:00`);
    if (Number.isNaN(sTs) || Number.isNaN(eDate.getTime())) return task;
    eDate.setDate(eDate.getDate() + delta);
    if (eDate.getTime() < sTs) eDate.setTime(sTs);
    return { ...task, dueDate: toDateKey(eDate) };
  }));
  const moveTaskToDate = (id, dateKey) => setTasks(p => (p || []).map(task => {
    if (task.id !== id) return task;
    const oldDue = task.dueDate || TODAY;
    const oldStart = task.startDate || oldDue;
    const oldDueDate = new Date(`${oldDue}T00:00:00`);
    const oldStartDate = new Date(`${oldStart}T00:00:00`);
    const nextDueDate = new Date(`${dateKey}T00:00:00`);
    if (Number.isNaN(oldDueDate.getTime()) || Number.isNaN(nextDueDate.getTime())) return task;
    const diffDays = Math.round((nextDueDate.getTime() - oldDueDate.getTime()) / 86400000);
    const nextStartDate = new Date(oldStartDate);
    if (!Number.isNaN(nextStartDate.getTime())) nextStartDate.setDate(nextStartDate.getDate() + diffDays);
    return { ...task, dueDate: dateKey, startDate: toDateKey(nextStartDate) };
  }));
  const moveTaskToDateTime = (id, dateKey, minuteOfDay) => setTasks(p => (p || []).map(task => {
    if (task.id !== id) return task;
    const oldDue = task.dueDate || TODAY;
    const oldStart = task.startDate || oldDue;
    const oldDueDate = new Date(`${oldDue}T00:00:00`);
    const oldStartDate = new Date(`${oldStart}T00:00:00`);
    const nextDueDate = new Date(`${dateKey}T00:00:00`);
    if (Number.isNaN(oldDueDate.getTime()) || Number.isNaN(nextDueDate.getTime())) return task;
    const diffDays = Math.round((nextDueDate.getTime() - oldDueDate.getTime()) / 86400000);
    const nextStartDate = new Date(oldStartDate);
    if (!Number.isNaN(nextStartDate.getTime())) nextStartDate.setDate(nextStartDate.getDate() + diffDays);
    const safeMinutes = Math.max(0, Math.min((24 * 60) - 1, Math.round(Number(minuteOfDay) || 0)));
    const hh = String(Math.floor(safeMinutes / 60)).padStart(2, "0");
    const mm = String(safeMinutes % 60).padStart(2, "0");
    return { ...task, dueDate: dateKey, startDate: toDateKey(nextStartDate), dueTime: `${hh}:${mm}` };
  }));
  const resizeTaskEstimate = (id, nextMin) => setTasks(p => (p || []).map(task => task.id === id ? { ...task, estimateMin: nextMin } : task));

  const isToday = (d) => d === TODAY;
  const isUpcoming = (d) => d > TODAY;
  const isOverdue = (d) => d < TODAY;
  const next7DateKey = toDateKey(new Date(Date.now() + 7 * 86400000));
  const isWithinNext7 = (d) => Boolean(d) && d >= TODAY && d <= next7DateKey;
  const isDueSoon = (task) => {
    if (!task?.dueDate || !isTaskOpen(task)) return false;
    const dueAt = new Date(`${task.dueDate}T${task.dueTime || "23:59"}:00`).getTime();
    const now = Date.now();
    return dueAt >= now && dueAt - now <= 24 * 60 * 60 * 1000;
  };

  useEffect(() => {
    if (!externalPreset?.ts || !externalPreset?.key) return;
    if (externalPreset.key === "all") {
      setViewMode("list");
      setSearch("");
      setSmartFilter("all");
      setStatusFilter("open");
      setDueFilter("all");
      setFolderFilter("all");
      return;
    }
    if (externalPreset.key === "today") {
      setViewMode("list");
      setSearch("");
      setSmartFilter("today");
      setStatusFilter("open");
      setDueFilter("today");
      return;
    }
    if (externalPreset.key === "next7") {
      setViewMode("list");
      setSearch("");
      setSmartFilter("next7");
      setStatusFilter("open");
      setDueFilter("all");
      setFolderFilter("all");
      return;
    }
    if (externalPreset.key === "daily_focus") {
      setViewMode("list");
      setSearch("");
      setSmartFilter("daily_focus");
      setStatusFilter("open");
      setDueFilter("all");
      return;
    }
    if (externalPreset.key === "completed") {
      setViewMode("list");
      setSearch("");
      setSmartFilter("all");
      setStatusFilter("done");
      setDueFilter("all");
      return;
    }
    if (externalPreset.key === "high_priority") {
      setViewMode("list");
      setSearch("");
      setSmartFilter("high_priority");
      setStatusFilter("open");
      setDueFilter("all");
      return;
    }
    if (externalPreset.key === "no_date") {
      setViewMode("list");
      setSearch("");
      setSmartFilter("no_date");
      setStatusFilter("open");
      setDueFilter("all");
      return;
    }
    if (externalPreset.key === "folder") {
      setViewMode("list");
      setSearch("");
      setSmartFilter("all");
      setStatusFilter("open");
      setDueFilter("all");
      setFolderFilter(externalPreset.value || "all");
      return;
    }
    if (externalPreset.key === "tag") {
      setViewMode("list");
      setSmartFilter("all");
      setStatusFilter("open");
      setDueFilter("all");
      setSearch(externalPreset.value || "");
    }
    if (externalPreset.key === "calendar") {
      setViewMode("calendar");
      setCalendarMode("week");
      setStatusFilter("open");
      setDueFilter("all");
      setSearch("");
      setSelectedCalendarDate(TODAY);
    }
  }, [externalPreset]);

  const filtered = (tasks || []).filter(task => {
    if (search) {
      const hay = [task.title, task.note, (task.tags || []).join(" "), task.location].join(" ").toLowerCase();
      if (!hay.includes(search.toLowerCase())) return false;
    }
    if (smartFilter === "high" && task.priority !== "high") return false;
    if (smartFilter === "repeating" && (!task.repeat || task.repeat === "none")) return false;
    if (smartFilter === "pinned" && !task.pinned) return false;
    if (smartFilter === "due_soon" && !isDueSoon(task)) return false;
    if (smartFilter === "next7" && !isWithinNext7(task.dueDate)) return false;
    if (smartFilter === "daily_focus") {
      const isDailyRepeat = task.repeat === "daily" || task.repeat === "weekdays";
      const isTodayTask = isToday(task.dueDate);
      if (!isTaskOpen(task) || (!isDailyRepeat && !isTodayTask)) return false;
    }
    if (smartFilter === "high_priority" && task.priority !== "high") return false;
    if (smartFilter === "no_date" && task.dueDate) return false;
    if (statusFilter === "open" && !isTaskOpen(task)) return false;
    if (statusFilter === "done" && !isTaskDone(task)) return false;
    if (statusFilter === "wontdo" && getTaskStatus(task) !== "wontdo") return false;
    if (statusFilter === "trash" && getTaskStatus(task) !== "trash") return false;
    if (folderScopeSet && !folderScopeSet.has(task.folderId)) return false;
    if (priorityFilter !== "all" && task.priority !== priorityFilter) return false;
    if (taskTypeFilter !== "all" && task.taskType !== taskTypeFilter) return false;
    if (dueFilter === "today" && !isToday(task.dueDate)) return false;
    if (dueFilter === "upcoming" && !isUpcoming(task.dueDate)) return false;
    if (dueFilter === "overdue" && !isOverdue(task.dueDate)) return false;
    return true;
  }).sort((a, b) => {
    if ((a.pinned ? 1 : 0) !== (b.pinned ? 1 : 0)) return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0);
    if (sortBy === "created_desc" && (typeof a.order === "number" || typeof b.order === "number")) {
      if (typeof a.order !== "number") return 1;
      if (typeof b.order !== "number") return -1;
      if (a.order !== b.order) return a.order - b.order;
    }
    if (sortBy === "due_asc") return String(a.dueDate || "").localeCompare(String(b.dueDate || ""));
    if (sortBy === "title_asc") return String(a.title || "").localeCompare(String(b.title || ""));
    if (sortBy === "priority_desc") {
      const rank = { high: 3, medium: 2, low: 1 };
      return (rank[b.priority] || 0) - (rank[a.priority] || 0);
    }
    return (b.createdAt || 0) - (a.createdAt || 0);
  });

  const priorityColor = { low: "#64748b", medium: "#f59e0b", high: "#ef4444" };
  const grouped = filtered.reduce((acc, task) => {
    const k = task.dueDate || t.noDate;
    if (!acc[k]) acc[k] = [];
    acc[k].push(task);
    return acc;
  }, {});

  const weekLabels = isRTL ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
  const monthTitle = calendarMonth.toLocaleDateString(isRTL ? "ar-EG" : "en-US", { month: "long", year: "numeric" });
  const calendarAnchorDate = selectedCalendarDate || TODAY;
  const getRangeDays = (mode) => {
    if (mode === "day") return 1;
    if (mode === "week") return 7;
    if (mode === "multi-day") return Math.max(2, Math.min(10, calendarSpanDays || 3));
    if (mode === "multi-week") return 14;
    if (mode === "agenda") return 21;
    return 0;
  };
  const rangeDays = getRangeDays(calendarMode);
  const showTimeGrid = ["day", "week", "multi-day"].includes(calendarMode);
  const slotMinutes = [15, 30, 60].includes(calendarSlotMinutes) ? calendarSlotMinutes : 30;
  const slotsPerHour = Math.max(1, Math.round(60 / slotMinutes));
  const totalSlots = 24 * slotsPerHour;
  const minuteSlots = Array.from({ length: totalSlots + 1 }, (_, idx) => Math.min(24 * 60, idx * slotMinutes));
  const gridHeight = Math.max(560, totalSlots * 16);
  const parseTimeToMinutes = (timeStr) => {
    if (!timeStr || typeof timeStr !== "string" || !timeStr.includes(":")) return null;
    const [h, m] = timeStr.split(":").map(x => Number(x));
    if (Number.isNaN(h) || Number.isNaN(m)) return null;
    return Math.max(0, Math.min(23, h)) * 60 + Math.max(0, Math.min(59, m));
  };
  const minutesToTime = (mins) => {
    const safe = Math.max(0, Math.min((24 * 60) - 1, Math.round(mins || 0)));
    const h = String(Math.floor(safe / 60)).padStart(2, "0");
    const m = String(safe % 60).padStart(2, "0");
    return `${h}:${m}`;
  };
  const snapMinutes = (mins) => {
    const safe = Math.max(0, Math.min((24 * 60) - 1, Math.round(mins || 0)));
    const snapped = Math.round(safe / slotMinutes) * slotMinutes;
    return Math.max(0, Math.min((24 * 60) - slotMinutes, snapped));
  };
  const startResizeTimedTask = (e, taskId, currentEstimate) => {
    e.preventDefault();
    e.stopPropagation();
    const startY = (e.touches?.[0]?.clientY ?? e.clientY);
    if (startY == null) return;
    const startDuration = Math.max(slotMinutes, Math.min(Number(currentEstimate) || 45, 8 * 60));
    const pxPerMinute = gridHeight / (24 * 60);
    setCalendarResizeTaskId(taskId);
    const onMove = (mv) => {
      if (mv.cancelable) mv.preventDefault();
      const y = (mv.touches?.[0]?.clientY ?? mv.clientY);
      if (y == null) return;
      const deltaMin = Math.round((y - startY) / Math.max(pxPerMinute, 0.1) / slotMinutes) * slotMinutes;
      const nextDuration = Math.max(slotMinutes, Math.min(8 * 60, startDuration + deltaMin));
      resizeTaskEstimate(taskId, nextDuration);
    };
    const onEnd = () => {
      setCalendarResizeTaskId(null);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onEnd);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onEnd);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onEnd);
    window.addEventListener("touchmove", onMove, { passive: false });
    window.addEventListener("touchend", onEnd);
  };
  const layoutTimedTasks = (items) => {
    const normalized = (items || [])
      .map(task => {
        const startMin = parseTimeToMinutes(task.dueTime);
        if (startMin == null) return null;
        const durationMin = Math.max(slotMinutes, Math.min(Number(task.estimateMin) || 45, 8 * 60));
        const endMin = Math.max(startMin + slotMinutes, Math.min(24 * 60, startMin + durationMin));
        return { ...task, _startMin: startMin, _endMin: endMin };
      })
      .filter(Boolean)
      .sort((a, b) => a._startMin - b._startMin || a._endMin - b._endMin);
    const groups = [];
    let group = [];
    let groupEnd = -1;
    normalized.forEach(item => {
      if (!group.length || item._startMin < groupEnd) {
        group.push(item);
        groupEnd = Math.max(groupEnd, item._endMin);
      } else {
        groups.push(group);
        group = [item];
        groupEnd = item._endMin;
      }
    });
    if (group.length) groups.push(group);

    return groups.flatMap(g => {
      const active = [];
      let maxCols = 1;
      const placed = g.map(item => {
        for (let i = active.length - 1; i >= 0; i--) {
          if (active[i]._endMin <= item._startMin) active.splice(i, 1);
        }
        const used = new Set(active.map(x => x._col));
        let col = 0;
        while (used.has(col)) col++;
        const placedItem = { ...item, _col: col };
        active.push(placedItem);
        if (col + 1 > maxCols) maxCols = col + 1;
        return placedItem;
      });
      return placed.map(item => ({ ...item, _cols: maxCols }));
    });
  };
  const timelineDates = rangeDays ? Array.from({ length: rangeDays }, (_, i) => {
    const d = new Date(`${calendarAnchorDate}T00:00:00`);
    d.setDate(d.getDate() + i);
    const iso = toDateKey(d);
    return {
      iso,
      label: d.toLocaleDateString(isRTL ? "ar-EG" : "en-US", { weekday: "short", month: "short", day: "numeric" }),
      day: d.getDate(),
      isWeekend: [0, 6].includes(d.getDay()),
    };
  }) : [];
  useEffect(() => {
    if (!showTimeGrid) return;
    setNowMarkerTs(Date.now());
    const tick = setInterval(() => setNowMarkerTs(Date.now()), 60000);
    return () => clearInterval(tick);
  }, [showTimeGrid, calendarMode]);
  const timedRangeMaxOverlap = showTimeGrid
    ? Math.max(
      1,
      ...timelineDates.map(day => {
        const dayTasks = (tasks || [])
          .filter(task => task.dueDate === day.iso)
          .filter(task => statusFilter === "all" ? true : statusFilter === "open" ? isTaskOpen(task) : statusFilter === "done" ? isTaskDone(task) : getTaskStatus(task) === statusFilter);
        const laid = layoutTimedTasks(dayTasks);
        return laid.reduce((mx, item) => Math.max(mx, item._cols || 1), 1);
      }),
    )
    : 1;
  const dynamicCalendarColumnMin = showTimeGrid
    ? overlapDensityMode === "tight"
      ? 160
      : overlapDensityMode === "expanded"
        ? Math.min(360, 180 + Math.max(0, timedRangeMaxOverlap - 1) * 42)
        : Math.min(330, 160 + Math.max(0, timedRangeMaxOverlap - 2) * 34)
    : 160;
  const monthPrefix = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, "0")}`;
  const rangeDateSet = new Set((timelineDates || []).map(d => d.iso));
  const calendarHeaderTitle = calendarMode === "month"
    ? monthTitle
    : timelineDates.length
      ? `${timelineDates[0].label}${timelineDates.length > 1 ? ` - ${timelineDates[timelineDates.length - 1].label}` : ""}`
      : monthTitle;
  const calendarVisibleOpen = calendarMode === "month"
    ? (filtered || []).filter(task => isTaskOpen(task) && task.dueDate && task.dueDate.startsWith(monthPrefix)).length
    : (filtered || []).filter(task => isTaskOpen(task) && rangeDateSet.has(task.dueDate)).length;
  const calendarVisibleDone = calendarMode === "month"
    ? (filtered || []).filter(task => isTaskDone(task) && task.dueDate && task.dueDate.startsWith(monthPrefix)).length
    : (filtered || []).filter(task => isTaskDone(task) && rangeDateSet.has(task.dueDate)).length;
  const monthStart = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
  const monthEnd = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0);
  const startOffset = monthStart.getDay();
  const daysInMonth = monthEnd.getDate();
  const calendarCells = [];
  for (let i = 0; i < startOffset; i++)calendarCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = toDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), d));
    calendarCells.push(dt);
  }
  while (calendarCells.length % 7 !== 0) calendarCells.push(null);
  const byDate = filtered.reduce((acc, task) => {
    const key = task.dueDate || t.noDate;
    if (!acc[key]) acc[key] = [];
    acc[key].push(task);
    return acc;
  }, {});
  const kanbanColumns = [
    { id: "overdue", label: t.overdue, color: "#ef4444", items: filtered.filter(task => isTaskOpen(task) && task.dueDate && task.dueDate < TODAY) },
    { id: "today", label: t.todayOnly, color: accent, items: filtered.filter(task => isTaskOpen(task) && task.dueDate === TODAY) },
    { id: "upcoming", label: t.upcoming, color: "#3b82f6", items: filtered.filter(task => isTaskOpen(task) && task.dueDate && task.dueDate > TODAY) },
    { id: "done", label: t.done, color: "#10b981", items: filtered.filter(task => isTaskDone(task)) },
  ];
  const timelineItems = filtered
    .filter(task => isTaskOpen(task) && task.dueDate)
    .map(task => {
      const start = task.startDate || task.dueDate;
      const startTs = new Date(`${start}T00:00:00`).getTime();
      const endTs = new Date(`${task.dueDate}T00:00:00`).getTime();
      const safeEnd = Math.max(startTs, endTs);
      return { ...task, _startTs: startTs, _endTs: safeEnd };
    })
    .sort((a, b) => a._startTs - b._startTs)
    .slice(0, 80);
  const timelineMin = timelineItems.length ? Math.min(...timelineItems.map(x => x._startTs)) : Date.now();
  const timelineMax = timelineItems.length ? Math.max(...timelineItems.map(x => x._endTs)) : Date.now() + 86400000;
  const timelineRange = Math.max(1, timelineMax - timelineMin);
  const selectedDateTasks = byDate[selectedCalendarDate] || [];
  const prevMonth = () => {
    if (calendarMode === "month") {
      setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
      return;
    }
    const step = Math.max(1, rangeDays || 1);
    const d = new Date(`${selectedCalendarDate || TODAY}T00:00:00`);
    d.setDate(d.getDate() - step);
    setSelectedCalendarDate(toDateKey(d));
  };
  const nextMonth = () => {
    if (calendarMode === "month") {
      setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
      return;
    }
    const step = Math.max(1, rangeDays || 1);
    const d = new Date(`${selectedCalendarDate || TODAY}T00:00:00`);
    d.setDate(d.getDate() + step);
    setSelectedCalendarDate(toDateKey(d));
  };
  const goToday = () => {
    const now = new Date(`${TODAY}T00:00:00`);
    setCalendarMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedCalendarDate(TODAY);
  };

  useEffect(() => {
    if (calendarMode !== "month") return;
    const anchor = new Date(`${selectedCalendarDate || TODAY}T00:00:00`);
    if (Number.isNaN(anchor.getTime())) return;
    setCalendarMonth(new Date(anchor.getFullYear(), anchor.getMonth(), 1));
  }, [calendarMode, selectedCalendarDate]);

  const doneCount = (tasks || []).filter(x => isTaskDone(x)).length;
  const openCount = (tasks || []).filter(x => isTaskOpen(x)).length;
  const requestNotificationPermission = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") await Notification.requestPermission();
  };
  const completeFiltered = () => {
    const ids = new Set(filtered.map(x => x.id));
    setTasks(p => (p || []).map(x => ids.has(x.id) ? { ...x, status: "done", done: true, completedOn: TODAY, completedAt: Date.now() } : x));
  };
  const clearCompleted = () => setTasks(p => (p || []).filter(x => !isTaskDone(x)));
  const dailyFocusCount = (tasks || []).filter(task => {
    if (!isTaskOpen(task)) return false;
    const isDailyRepeat = task.repeat === "daily" || task.repeat === "weekdays";
    return isToday(task.dueDate) || isDailyRepeat;
  }).length;

  const reorderListTasks = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    const ids = filtered.map(x => x.id);
    const fromIdx = ids.indexOf(fromId);
    const toIdx = ids.indexOf(toId);
    if (fromIdx < 0 || toIdx < 0) return;
    const next = [...ids];
    const [m] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, m);
    const orderMap = new Map(next.map((id, i) => [id, i + 1]));
    setTasks(prev => (prev || []).map(task => orderMap.has(task.id) ? { ...task, order: orderMap.get(task.id) } : task));
  };

  const startListPress = (taskId) => {
    clearTimeout(listLongPressRef.current);
    listLongPressRef.current = setTimeout(() => setListDragTaskId(taskId), 260);
  };
  const endListPress = () => {
    clearTimeout(listLongPressRef.current);
  };

  const quickAddTask = () => {
    const clean = (quickTitle || "").trim();
    if (!clean) return;
    const task = {
      id: `task_${Date.now()}`,
      title: clean,
      folderId: quickFolderId || myLifeFolderId,
      priority: quickPriority,
      taskType: quickTaskType,
      startDate: quickDate || TODAY,
      dueDate: quickDate || TODAY,
      dueTime: "",
      repeat: "none",
      reminder: "none",
      reminderList: [],
      constantReminder: false,
      reminderChannel: defaultNotifyChannel || "notification",
      reminderSound: defaultNotifySound || "tick",
      estimateMin: 25,
      tags: [],
      subtasks: [],
      note: "",
      location: "",
      pinned: false,
      done: false,
      createdAt: Date.now(),
    };
    setTasks(p => [task, ...(p || [])]);
    setQuickTitle("");
    setQuickPriority("medium");
    setQuickTaskType("personal");
    setQuickDate(TODAY);
    setQuickDateMenuOpen(false);
    setQuickMetaMenuOpen(false);
    setQuickAddOpen(false);
  };

  const quickTomorrow = toDateKey(new Date(Date.now() + 86400000));
  const quickDateLabel = quickDate === TODAY ? (isRTL ? "اليوم" : "Today") : quickDate === quickTomorrow ? (isRTL ? "غدًا" : "Tomorrow") : quickDate;

  const emptyArtStyle = {
    width: 74,
    height: 74,
    borderRadius: 22,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: `radial-gradient(circle at 30% 30%, ${accent}33, ${bg.surface})`,
    border: `1px solid ${bg.border}`,
    boxShadow: `0 10px 30px ${accent}22`,
    margin: "0 auto 10px",
    fontSize: 30,
  };

  return (
    <div>
      {/* Add Task Bar */}
      <div style={{ background: bg.card, border: `1px solid ${bg.border}22`, borderRadius: 12, padding: "10px 12px", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: bg.muted, fontSize: isMobile ? "var(--mob-font-lg)" : 15, flexShrink: 0 }}>+</span>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => e.key === "Enter" && addTask()}
            placeholder={`${t.addTask}...`}
            style={{ flex: 1, background: "transparent", border: "none", color: bg.text, outline: "none", fontSize: isMobile ? "var(--mob-font-lg)" : 15, padding: "4px 0" }}
          />
          {uiMode === "pro" && <select value={folderId} onChange={e => setFolderId(e.target.value)} style={{ ...fieldStyle, padding: "5px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, maxWidth: 130, background: "transparent", border: "none", color: bg.muted }}>
            {(folders || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>}
          {uiMode === "pro" && <select value={priority} onChange={e => setPriority(e.target.value)} style={{ ...fieldStyle, padding: "5px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, maxWidth: 100, background: "transparent", border: "none", color: bg.muted }}>
            <option value="low">{t.low}</option><option value="medium">{t.medium}</option><option value="high">{t.high}</option>
          </select>}
          <button onClick={() => setAdvancedOpen(v => !v)} title={advancedOpen ? t.hideOptions : t.moreOptions} style={{ ...iconBtnBase, width: 32, height: 32, fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: advancedOpen ? accent : bg.muted }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
          </button>
        </div>
        {advancedOpen && (
          <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${bg.border}22`, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 6 }}>
            <select value={taskType} onChange={e => setTaskType(e.target.value)} style={fieldStyle}>
              <option value="personal">{t.personal}</option><option value="work">{t.work}</option><option value="study">{t.study}</option>
            </select>
            <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} style={fieldStyle} />
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} placeholder={t.startDate} style={fieldStyle} />
            <input type="time" value={dueTime} onChange={e => setDueTime(e.target.value)} style={fieldStyle} />
            <select value={repeat} onChange={e => setRepeat(e.target.value)} style={fieldStyle}>
              <option value="none">{t.noRepeat}</option><option value="daily">{t.daily}</option><option value="weekdays">{t.weekdays}</option><option value="weekly">{t.weekly}</option><option value="monthly">{t.monthly}</option>
            </select>
            <select value={reminder} onChange={e => setReminder(e.target.value)} style={fieldStyle}>
              <option value="none">{t.noReminder}</option><option value="at_time">{t.atTime}</option><option value="15m">{t.before15}</option><option value="60m">{t.before60}</option><option value="1d">{t.beforeDay}</option>
            </select>
            <select value={reminder2} onChange={e => setReminder2(e.target.value)} style={fieldStyle}>
              <option value="none">{t.noReminder}</option><option value="at_time">{t.atTime}</option><option value="15m">{t.before15}</option><option value="60m">{t.before60}</option><option value="1d">{t.beforeDay}</option>
            </select>
            <select value={reminderChannel} onChange={e => setReminderChannel(e.target.value)} style={fieldStyle}>
              <option value="notification">In-app</option><option value="voice">Voice</option><option value="silent">Silent</option>
            </select>
            <select value={reminderSound} onChange={e => setReminderSound(e.target.value)} style={fieldStyle}>
              <option value="tick">Tick</option><option value="soft">Soft Bell</option><option value="focus">Focus</option><option value="urgent">Urgent</option><option value="silent">Silent</option>
            </select>
            <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: bg.muted, padding: "0 4px" }}>
              <input type="checkbox" checked={constantReminder} onChange={e => setConstantReminder(e.target.checked)} />
              <span>{isRTL ? "تذكير مستمر" : "Constant reminder"}</span>
            </label>
            <input type="number" min="0" max="600" value={estimateMin} onChange={e => setEstimateMin(e.target.value)} placeholder={t.estimate + " (min)"} style={fieldStyle} />
            <input value={tagsInput} onChange={e => setTagsInput(e.target.value)} placeholder={t.tags} style={fieldStyle} />
            <input value={subtaskInput} onChange={e => setSubtaskInput(e.target.value)} placeholder={t.subtaskHint || "Subtasks (| separated)"} style={fieldStyle} />
            <input value={location} onChange={e => setLocation(e.target.value)} placeholder={t.location || "Location"} style={fieldStyle} />
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} placeholder={t.taskNotes || "Notes..."} style={{ ...fieldStyle, gridColumn: "1 / -1", resize: "vertical" }} />
          </div>
        )}
      </div>

      {/* Toolbar */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8, flexWrap: "wrap" }}>
        <div style={{ flex: 1, position: "relative", minWidth: 120 }}>
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t.taskSearch} style={{ width: "100%", background: bg.card, border: `1px solid ${bg.border}22`, borderRadius: 8, padding: "7px 10px 7px 30px", color: bg.text, outline: "none", fontSize: isMobile ? "var(--mob-font-base)" : 12 }} />
          <svg style={{ position: "absolute", left: 9, top: "50%", transform: "translateY(-50%)", opacity: 0.4 }} width="13" height="13" viewBox="0 0 24 24" fill="none" stroke={bg.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
        </div>
        <div style={{ display: "flex", gap: 2 }}>
          {[
            { id: "list", label: t.list, icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg> },
            { id: "calendar", label: t.calendar, icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg> },
            { id: "kanban", label: "Kanban", icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="5" height="18" rx="1" /><rect x="10" y="3" width="5" height="12" rx="1" /><rect x="17" y="3" width="5" height="8" rx="1" /></svg> },
            { id: "timeline", label: "Timeline", icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="2" x2="12" y2="22" /><polyline points="17 7 12 2 7 7" /><line x1="4" y1="12" x2="20" y2="12" /></svg> },
          ].map(v => (
            <button key={v.id} title={v.label} onClick={() => setViewMode(v.id)} style={{ ...iconBtnBase, width: 30, height: 30, borderRadius: 7, background: viewMode === v.id ? accent + "18" : "transparent", color: viewMode === v.id ? accent : bg.muted }}>{v.icon}</button>
          ))}
        </div>
        <div style={{ width: 1, height: 18, background: bg.border + "44" }} />
        <button onClick={() => setUiMode(m => m === "simple" ? "pro" : "simple")} title={uiMode === "simple" ? t.proView : t.simpleView} style={{ ...iconBtnBase, width: "auto", padding: "4px 10px", gap: 5, borderRadius: 7, fontSize: 11, fontWeight: 600, color: uiMode === "pro" ? accent : bg.muted, background: uiMode === "pro" ? accent + "14" : "transparent" }}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20V10M6 20V4M18 20v-4" /></svg>
          <span>{uiMode === "simple" ? "Pro" : "Simple"}</span>
        </button>
        <button onClick={requestNotificationPermission} title={t.enableNotify} style={{ ...iconBtnBase, width: 28, height: 28 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
        </button>
      </div>

      {/* Smart Filters */}
      <div style={{ display: "flex", gap: 2, marginBottom: 6, flexWrap: "wrap", alignItems: "center" }}>
        {(uiMode === "simple" ? [
          { id: "all", label: t.all }, { id: "today", label: t.todayOnly }, { id: "daily_focus", label: t.dailyTasks }
        ] : [
          { id: "all", label: t.all }, { id: "today", label: t.todayOnly }, { id: "daily_focus", label: t.dailyTasks },
          { id: "next7", label: "Next 7" }, { id: "upcoming", label: t.upcoming }, { id: "overdue", label: t.overdue },
          { id: "due_soon", label: t.dueSoon }, { id: "high", label: t.highPriority }, { id: "repeating", label: t.repeating }, { id: "pinned", label: t.pinned }
        ]).map(f => (
          <button key={f.id} onClick={() => setSmartFilter(f.id)} style={pillStyle(smartFilter === f.id)}>{f.label}</button>
        ))}
      </div>

      {/* Status & Due Filters + Sort (Pro mode) */}
      {uiMode === "pro" && (
        <div style={{ display: "flex", gap: 6, marginBottom: 8, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 1, background: bg.card, borderRadius: 8, padding: 2 }}>
            {[{ id: "open", label: t.open }, { id: "done", label: t.done }, { id: "wontdo", label: "Won't Do" }, { id: "trash", label: "Trash" }, { id: "all", label: t.all }].map(f => (
              <button key={f.id} onClick={() => setStatusFilter(f.id)} style={{ padding: "4px 10px", borderRadius: 6, border: "none", background: statusFilter === f.id ? accent + "22" : "transparent", color: statusFilter === f.id ? accent : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: statusFilter === f.id ? 600 : 400, transition: "all 0.15s" }}>{f.label}</button>
            ))}
          </div>
          <div style={{ width: 1, height: 16, background: bg.border + "44" }} />
          <div style={{ display: "flex", gap: 1, background: bg.card, borderRadius: 8, padding: 2 }}>
            {[{ id: "all", label: t.all }, { id: "today", label: t.todayOnly }, { id: "upcoming", label: t.upcoming }, { id: "overdue", label: t.overdue }].map(f => (
              <button key={f.id} onClick={() => setDueFilter(f.id)} style={{ padding: "4px 10px", borderRadius: 6, border: "none", background: dueFilter === f.id ? accent + "22" : "transparent", color: dueFilter === f.id ? accent : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: dueFilter === f.id ? 600 : 400, transition: "all 0.15s" }}>{f.label}</button>
            ))}
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 4, alignItems: "center" }}>
            <select value={folderFilter} onChange={e => { setFolderFilter(e.target.value); onActiveFolderChange?.(e.target.value); }} style={{ ...fieldStyle, padding: "4px 8px", fontSize: 11 }}>
              <option value="all">{t.all}</option>
              {(folders || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ ...fieldStyle, padding: "4px 8px", fontSize: 11 }}>
              <option value="created_desc">{t.createdNewest}</option><option value="due_asc">{t.dueEarliest}</option><option value="priority_desc">{t.highPriority}</option><option value="title_asc">{t.titleAZ}</option>
            </select>
          </div>
          <div style={{ fontSize: 10, color: bg.muted }}>{openCount} open · {doneCount} done</div>
          <button onClick={completeFiltered} title={t.completeAll} style={{ ...iconBtnBase, width: 24, height: 24, fontSize: 11 }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
          </button>
          <button onClick={clearCompleted} title={t.clearDone} style={{ ...iconBtnBase, width: 24, height: 24, color: "#ef4444" }}><TrashIcon size={12} color="#ef4444" /></button>
        </div>
      )}

      {viewMode === "list" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {!filtered.length && (
            <div style={{ padding: "60px 20px", textAlign: "center", color: bg.muted, fontSize: isMobile ? 18 : 20, fontWeight: 300, letterSpacing: "0.5px" }}>
              {isRTL ? "لا توجد مهام — استمتع بيومك" : "No tasks — Enjoy your day"}
            </div>
          )}
          {filtered.map(task => {
            const folder = (folders || []).find(f => f.id === task.folderId);
            const status = getTaskStatus(task);
            const done = isTaskDone(task);
            const nonOpen = status !== "open";
            const hasSubs = !!(task.subtasks || []).length;
            const flatSubs = hasSubs ? flatSubsDeep(task.subtasks) : [];
            const subsDone = flatSubs.filter(s => s.done).length;
            const subsTotal = flatSubs.length;
            const subsPercent = subsTotal ? Math.round(subsDone / subsTotal * 100) : 0;
            const isExpanded = listExpandedIds.has(task.id);
            const toggleExpand = () => setListExpandedIds(prev => { const next = new Set(prev); if (next.has(task.id)) next.delete(task.id); else next.add(task.id); return next; });
            return (
              <div key={task.id} style={{ background: bg.card, border: `1px solid ${done ? bg.border : priorityColor[task.priority] + "44"}`, borderRadius: 12, overflow: "hidden", opacity: nonOpen ? 0.65 : 1, boxShadow: `0 2px 10px ${done ? "#0000" : priorityColor[task.priority] + "12"}` }}>
                {/* Task Header */}
                <div
                  onPointerDown={() => startListPress(task.id)}
                  onPointerUp={() => { endListPress(); setListDragTaskId(null); }}
                  onPointerCancel={() => { endListPress(); setListDragTaskId(null); }}
                  onPointerEnter={() => { if (listDragTaskId && listDragTaskId !== task.id) reorderListTasks(listDragTaskId, task.id); }}
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 14px", cursor: listDragTaskId === task.id ? "grabbing" : "pointer", background: listDragTaskId === task.id ? accent + "18" : "transparent" }}
                >
                  <button onClick={() => toggleTask(task.id)} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${done ? "#10b981" : bg.border}`, background: done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{done ? "✓" : ""}</button>
                  <div style={{ flex: 1, minWidth: 0 }} onClick={() => onSelectTask && onSelectTask(task.id)}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                      <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 15, textDecoration: nonOpen ? "line-through" : "none", color: bg.text }}>{task.title}</div>
                      {task.pinned && <span style={{ fontSize: 11, color: accent, background: accent + "18", padding: "1px 7px", borderRadius: 99 }}>📌</span>}
                      {status === "wontdo" && <span style={{ fontSize: 11, color: "#f59e0b", background: "#f59e0b18", padding: "1px 7px", borderRadius: 99 }}>Won't Do</span>}
                      {status === "trash" && <span style={{ fontSize: 11, color: "#ef4444", background: "#ef444418", padding: "1px 7px", borderRadius: 99 }}>Trash</span>}
                    </div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, marginTop: 3 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 3 }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M3 7h18M3 12h18M3 17h18" /></svg>{folder?.name || "Inbox"}</span>
                      {task.dueDate && <span style={{ display: "flex", alignItems: "center", gap: 3 }}><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>{task.dueDate}{task.dueTime ? ` ${task.dueTime}` : ""}</span>}
                      <span style={{ color: priorityColor[task.priority], fontWeight: 600 }}>{t[task.priority]}</span>
                      {task.taskType && <span>{t[task.taskType] || task.taskType}</span>}
                      {task.repeat && task.repeat !== "none" && <span>🔁 {t[task.repeat] || task.repeat}</span>}
                      {task.estimateMin > 0 && <span>⏱ {task.estimateMin}m</span>}
                      {task.location && <span>📍 {task.location}</span>}
                    </div>
                    {!!(task.tags || []).length && <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 4 }}>{(task.tags || []).map((tg, i) => <span key={`${task.id}_${i}`} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 999, background: bg.surface, border: `1px solid ${bg.border}`, color: bg.muted }}>#{tg}</span>)}</div>}
                  </div>
                  {hasSubs && (
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                      <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: subsPercent === 100 ? "#10b981" : accent }}>{subsPercent}%</div>
                        <div style={{ fontSize: 11, color: bg.muted }}>{subsDone}/{subsTotal}</div>
                      </div>
                      <button onClick={toggleExpand} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${bg.border}`, background: isExpanded ? accent + "18" : "transparent", color: isExpanded ? accent : bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "all .15s" }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)", transition: "transform .15s" }}><polyline points="6 9 12 15 18 9" /></svg>
                      </button>
                    </div>
                  )}
                  <div style={{ display: "flex", gap: 3, flexShrink: 0 }}>
                    <button onClick={() => setEditingId(x => x === task.id ? null : task.id)} title={t.editTask} style={{ ...iconBtnBase, width: 28, height: 28, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>✎</button>
                    <button onClick={() => pinTask(task.id)} title={t.pinned} style={{ ...iconBtnBase, width: 28, height: 28, fontSize: isMobile ? "var(--mob-font-base)" : 13, color: task.pinned ? accent : bg.muted }}>📌</button>
                    <button onClick={() => deleteTask(task.id)} title="Delete" style={{ ...iconBtnBase, width: 28, height: 28, border: "1px solid #7f1d1d", background: "#7f1d1d22", color: "#ef4444" }}><TrashIcon size={13} color="#ef4444" /></button>
                  </div>
                </div>
                {/* Subtask progress bar */}
                {hasSubs && <div style={{ height: 3, background: bg.surface, margin: "0 14px" }}><div style={{ height: "100%", background: subsPercent === 100 ? "#10b981" : accent, borderRadius: 3, width: `${subsPercent}%`, transition: "width .3s" }} /></div>}
                {/* Expanded subtasks */}
                {hasSubs && isExpanded && (
                  <div style={{ padding: "8px 14px 12px", display: "flex", flexDirection: "column", gap: 1 }}>
                    {flatSubs.map((st, idx) => {
                      const isEditing = editingSubId === st.id;
                      return (
                        <div key={st.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: isMobile ? "12px 14px" : "8px 10px", borderRadius: 10, marginLeft: st._depth * 18, transition: "all .15s", cursor: "pointer", background: "transparent", position: "relative" }} onMouseEnter={e => e.currentTarget.style.background = bg.surface + "88"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                          {/* Depth connector line */}
                          {st._depth > 0 && <div style={{ position: "absolute", left: st._depth * 18 - 10, top: 0, bottom: 0, width: 2, background: bg.border + "44", borderRadius: 1 }} />}
                          {/* Animated checkbox */}
                          <div onClick={(e) => { e.stopPropagation(); toggleSubtask(task.id, st.id); }} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${st.done ? "#10b981" : accent + "88"}`, background: st.done ? "#10b981" : "transparent", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, flexShrink: 0, fontWeight: 700, cursor: "pointer", transition: "all .2s", boxShadow: st.done ? "0 0 8px #10b98144" : "none" }}>{st.done ? "✓" : ""}</div>
                          {/* Editable title */}
                          {isEditing ? (
                            <input autoFocus value={editingSubTitle} onChange={e => setEditingSubTitle(e.target.value)} onBlur={() => { renameSubtaskInTask(task.id, st.id, editingSubTitle); setEditingSubId(null); }} onKeyDown={e => { if (e.key === "Enter") { renameSubtaskInTask(task.id, st.id, editingSubTitle); setEditingSubId(null); } if (e.key === "Escape") setEditingSubId(null); }} style={{ flex: 1, background: bg.card, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 8px", color: bg.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none", fontWeight: 500 }} />
                          ) : (
                            <span onDoubleClick={() => { setEditingSubId(st.id); setEditingSubTitle(st.title); }} onClick={() => { onSelectTask && onSelectTask(task.id, st.id); }} style={{ flex: 1, fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: st.done ? bg.muted : bg.text, textDecoration: st.done ? "line-through" : "none", fontWeight: st.done ? 400 : 500, lineHeight: 1.4 }}>{st.title}</span>
                          )}
                          {/* Action buttons - visible on hover via parent */}
                          {!isEditing && (
                            <div className="sub-actions" style={{ display: "flex", gap: 2, opacity: 0.4, transition: "opacity .15s" }} onMouseEnter={e => e.currentTarget.style.opacity = "1"} onMouseLeave={e => e.currentTarget.style.opacity = "0.4"}>
                              {/* Edit button */}
                              <button onClick={(e) => { e.stopPropagation(); setEditingSubId(st.id); setEditingSubTitle(st.title); }} title={isRTL ? "تعديل" : "Edit"} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, fontSize: isMobile ? "var(--mob-font-base)" : 12, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = accent} onMouseLeave={e => e.currentTarget.style.color = bg.muted}>✎</button>
                              {/* Open in sidebar */}
                              <button onClick={(e) => { e.stopPropagation(); onSelectTask && onSelectTask(task.id, st.id); }} title={isRTL ? "ملاحظات" : "Notes"} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = accent} onMouseLeave={e => e.currentTarget.style.color = bg.muted}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                              </button>
                              {/* Delete button */}
                              <button onClick={(e) => { e.stopPropagation(); deleteSubtaskFromTask(task.id, st.id); }} title={isRTL ? "حذف" : "Delete"} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: bg.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => { e.currentTarget.style.color = "#ef4444"; e.currentTarget.style.background = "#ef444412"; }} onMouseLeave={e => { e.currentTarget.style.color = bg.muted; e.currentTarget.style.background = "transparent"; }}>
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                              </button>
                            </div>
                          )}
                          {/* Done badge */}
                          {st.done && !isEditing && <span style={{ fontSize: 10, color: "#10b981", background: "#10b98115", padding: "2px 8px", borderRadius: 99, fontWeight: 600, letterSpacing: 0.3 }}>{isRTL ? "✓" : "✓"}</span>}
                        </div>
                      );
                    })}
                    {/* Add subtask input */}
                    <div style={{ marginTop: 6, paddingLeft: 10, display: "flex", alignItems: "center", gap: 6 }}>
                      <div style={{ width: 18, height: 18, borderRadius: "50%", border: `2px dashed ${accent}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: accent, flexShrink: 0, fontWeight: 700 }}>+</div>
                      <input placeholder={isRTL ? "أضف مهمة فرعية..." : "Add subtask..."} onKeyDown={e => { if (e.key !== "Enter" || !e.currentTarget.value.trim()) return; addSubtaskToTask(task.id, e.currentTarget.value.trim()); e.currentTarget.value = ""; }} onFocus={e => e.currentTarget.parentElement.style.background = bg.surface + "66"} onBlur={e => e.currentTarget.parentElement.style.background = "transparent"} style={{ flex: 1, background: "transparent", border: "none", borderBottom: `1px solid ${bg.border}33`, borderRadius: 0, padding: "8px 4px", color: bg.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", transition: "border-color .15s" }} />
                    </div>
                  </div>
                )}
                {/* Note */}
                {!!task.note && <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted, padding: "0 14px 8px", lineHeight: 1.4 }}>{task.note}</div>}
                {/* Edit form */}
                {editingId === task.id && (
                  <div style={{ margin: "0 14px 10px", padding: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(130px,1fr))", gap: 7 }}>
                    <input defaultValue={task.title} onBlur={e => updateTask(task.id, { title: e.target.value })} placeholder={t.taskTitle} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                    <select defaultValue={task.priority} onChange={e => updateTask(task.id, { priority: e.target.value })} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }}><option value="low">{t.low}</option><option value="medium">{t.medium}</option><option value="high">{t.high}</option></select>
                    <input type="date" defaultValue={task.dueDate || ""} onChange={e => updateTask(task.id, { dueDate: e.target.value })} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                    <input type="time" defaultValue={task.dueTime || ""} onChange={e => updateTask(task.id, { dueTime: e.target.value })} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                    <input defaultValue={(task.tags || []).join(", ")} onBlur={e => updateTask(task.id, { tags: e.target.value.split(",").map(x => x.trim()).filter(Boolean).slice(0, 8) })} placeholder={t.tags} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                    <input defaultValue={task.location || ""} onBlur={e => updateTask(task.id, { location: e.target.value })} placeholder={t.location} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                    <input placeholder={t.addSubtask} onKeyDown={e => { if (e.key !== "Enter") return; addSubtaskToTask(task.id, e.currentTarget.value); e.currentTarget.value = ""; }} style={{ gridColumn: "1 / -1", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                    <textarea defaultValue={task.note || ""} onBlur={e => updateTask(task.id, { note: e.target.value })} rows={2} placeholder={t.taskNotes} style={{ gridColumn: "1 / -1", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "7px", color: bg.text }} />
                    <div style={{ gridColumn: "1 / -1", display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {status !== "wontdo" && <button onClick={() => setTaskStatus(task.id, "wontdo")} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}>✕ Won't Do</button>}
                      {status !== "trash" && <button onClick={() => setTaskStatus(task.id, "trash")} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}>🗑 Trash</button>}
                      {status !== "open" && <button onClick={() => setTaskStatus(task.id, "open")} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}>↺ Restore</button>}
                      <button onClick={() => duplicateTask(task)} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}>⧉ Duplicate</button>
                      <button onClick={() => renameTask(task.id, task.title)} style={{ ...iconBtnBase, width: "auto", padding: "4px 12px", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}>⌨ Rename</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {viewMode === "calendar" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button onClick={prevMonth} style={{ ...iconBtnBase }}>‹</button>
              <div style={{ minWidth: 220, textAlign: "center" }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 800 }}>{calendarHeaderTitle}</div>
                <div style={{ fontSize: 10, color: bg.muted }}>{calendarMode === "month" ? (isRTL ? "عرض شهري" : "Monthly view") : (isRTL ? "اسحب وأفلت لنقل المهام" : "Drag and drop tasks between days")}</div>
              </div>
              <button onClick={nextMonth} style={{ ...iconBtnBase }}>›</button>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
              <button onClick={goToday} style={{ ...iconBtnBase, width: "auto", padding: "0 10px", fontSize: 11 }}>{t.goToday}</button>
              {[{ id: "month", label: "Month" }, { id: "week", label: "Week" }, { id: "day", label: "Day" }, { id: "agenda", label: "Agenda" }, { id: "multi-day", label: "Multi-Day" }, { id: "multi-week", label: "Multi-Week" }].map(m => (
                <button key={`calm_${m.id}`} onClick={() => setCalendarMode(m.id)} style={{ ...iconBtnBase, width: "auto", padding: "0 10px", fontSize: 11, border: `1px solid ${calendarMode === m.id ? accent : bg.border}`, background: calendarMode === m.id ? accent + "22" : "transparent", color: calendarMode === m.id ? accent : bg.muted }}>{m.label}</button>
              ))}
              {calendarMode === "multi-day" && (
                <select value={calendarSpanDays} onChange={e => setCalendarSpanDays(Number(e.target.value) || 3)} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "0 8px", color: bg.text, fontSize: 11 }}>
                  {[2, 3, 4, 5, 6, 7, 10].map(n => <option key={`span_${n}`} value={n}>{n} days</option>)}
                </select>
              )}
              {showTimeGrid && (
                <select value={slotMinutes} onChange={e => setCalendarSlotMinutes(Number(e.target.value) || 30)} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "0 8px", color: bg.text, fontSize: 11 }}>
                  {[15, 30, 60].map(n => <option key={`slot_${n}`} value={n}>{n} min</option>)}
                </select>
              )}
              {showTimeGrid && (
                <select value={overlapDensityMode} onChange={e => setOverlapDensityMode(e.target.value)} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "0 8px", color: bg.text, fontSize: 11 }}>
                  <option value="auto">Density: Auto</option>
                  <option value="expanded">Density: Expanded</option>
                  <option value="tight">Density: Tight</option>
                </select>
              )}
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(120px,1fr))", gap: 8 }}>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>{isRTL ? "مفتوح في النطاق" : "Open in range"}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: accent }}>{calendarVisibleOpen}</div>
            </div>
            <div style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px" }}>
              <div style={{ fontSize: 10, color: bg.muted }}>{isRTL ? "مكتمل في النطاق" : "Done in range"}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: "#10b981" }}>{calendarVisibleDone}</div>
            </div>
          </div>

          {calendarMode === "month" && (
            <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6, marginBottom: 6 }}>
                {weekLabels.map((w, idx) => <div key={`${w}_${idx}`} style={{ fontSize: 10, color: bg.muted, textAlign: "center" }}>{w}</div>)}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 6 }}>
                {calendarCells.map((cell, idx) => {
                  if (!cell) return <div key={`empty_${idx}`} style={{ height: 82, opacity: 0.25, background: bg.surface, border: `1px dashed ${bg.border}`, borderRadius: 8 }} />;
                  const count = (byDate[cell] || []).length;
                  const done = (byDate[cell] || []).filter(x => x.done).length;
                  const selected = cell === selectedCalendarDate;
                  const isTodayCell = cell === TODAY;
                  const preview = (byDate[cell] || []).slice(0, 1)[0];
                  return (
                    <button key={cell} onClick={() => setSelectedCalendarDate(cell)} style={{ height: 82, textAlign: "left", padding: 6, borderRadius: 8, cursor: "pointer", background: selected ? accent + "22" : bg.surface, border: `1px solid ${selected ? accent : (isTodayCell ? accent + "88" : bg.border)}`, color: bg.text, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                        <div style={{ fontSize: 11, fontWeight: 700 }}>{Number(cell.slice(-2))}</div>
                        {count > 0 && <div style={{ fontSize: 9, color: bg.muted }}>{count}</div>}
                      </div>
                      {preview && <div style={{ fontSize: 9, color: bg.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 4 }}>{preview.title}</div>}
                      <div style={{ height: 2, background: bg.border, borderRadius: 99, marginTop: 4, overflow: "hidden" }}><div style={{ height: "100%", width: `${count ? Math.round(done / count * 100) : 0}%`, background: "#10b981" }} /></div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {calendarMode === "month" && (
            <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: accent, marginBottom: 8 }}>{selectedCalendarDate}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {selectedDateTasks.map(task => {
                  const folder = (folders || []).find(f => f.id === task.folderId);
                  const done = isTaskDone(task);
                  return (
                    <div key={task.id} onClick={() => onSelectTask?.(task.id)} style={{ display: "flex", alignItems: "center", gap: 8, padding: isMobile ? "12px 14px" : "8px 10px", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, cursor: "pointer" }}>
                      <button onClick={() => toggleTask(task.id)} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${done ? "#10b981" : bg.border}`, background: done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center" }}>{done ? "✓" : ""}</button>
                      <span style={{ flex: 1, fontSize: isMobile ? "var(--mob-font-lg)" : 14, textDecoration: done ? "line-through" : "none" }}>{task.title}</span>
                      <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted }}>{folder?.name || "Inbox"}</span>
                      {task.repeat && task.repeat !== "none" && <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted }}>{t[task.repeat] || task.repeat}</span>}
                    </div>
                  );
                })}
                {!selectedDateTasks.length && <div style={{ fontSize: 11, color: bg.muted, textAlign: "center", padding: 12 }}>{t.noTasksThisDay}</div>}
              </div>
            </div>
          )}

          {calendarMode !== "month" && (
            <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
              <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.max(timelineDates.length, 1)}, minmax(${dynamicCalendarColumnMin}px,1fr))`, gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                {timelineDates.map(day => {
                  const dayTasks = (tasks || [])
                    .filter(task => task.dueDate === day.iso)
                    .filter(task => statusFilter === "all" ? true : statusFilter === "open" ? isTaskOpen(task) : statusFilter === "done" ? isTaskDone(task) : getTaskStatus(task) === statusFilter)
                    .sort((a, b) => String(a.dueTime || "").localeCompare(String(b.dueTime || "")) || ((a.createdAt || 0) - (b.createdAt || 0)));
                  const timedTasks = showTimeGrid ? layoutTimedTasks(dayTasks) : [];
                  const timedTaskIds = new Set(timedTasks.map(task => task.id));
                  const allDayTasks = showTimeGrid ? dayTasks.filter(task => !timedTaskIds.has(task.id)) : dayTasks;
                  const dayOverlapMax = timedTasks.reduce((mx, item) => Math.max(mx, item._cols || 1), 1);
                  const dayColumnMinWidth = showTimeGrid
                    ? overlapDensityMode === "tight"
                      ? 160
                      : Math.min(360, dynamicCalendarColumnMin + Math.max(0, dayOverlapMax - 2) * 16)
                    : 160;
                  const nowDate = new Date(nowMarkerTs);
                  const nowMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();
                  return (
                    <div
                      key={`range_day_${day.iso}`}
                      onDragOver={(e) => { e.preventDefault(); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const droppedId = e.dataTransfer.getData("text/task-id") || calendarDragTaskId;
                        if (!droppedId) return;
                        moveTaskToDate(droppedId, day.iso);
                        setCalendarDragTaskId(null);
                      }}
                      style={{ background: day.isWeekend ? `${accent}12` : bg.surface, border: `1px solid ${calendarDragTaskId ? accent + "55" : bg.border}`, borderRadius: 10, padding: 8, minHeight: 220, minWidth: dayColumnMinWidth, boxShadow: day.iso === TODAY ? `inset 0 0 0 1px ${accent}66` : "none" }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6, marginBottom: 6 }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: accent }}>{day.label}</div>
                        <div style={{ fontSize: 9, color: bg.muted }}>{dayTasks.length}</div>
                      </div>

                      {showTimeGrid && allDayTasks.length > 0 && (
                        <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 8 }}>
                          {allDayTasks.slice(0, 3).map(task => {
                            const done = isTaskDone(task);
                            const pColor = priorityColor[task.priority] || accent;
                            return (
                              <div key={`allday_${task.id}`} onClick={() => onSelectTask?.(task.id)} style={{ border: `1px solid ${pColor}55`, background: pColor + "14", borderRadius: 7, padding: "4px 6px", cursor: "pointer" }}>
                                <div style={{ fontSize: 10, fontWeight: 700, textDecoration: done ? "line-through" : "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title}</div>
                              </div>
                            );
                          })}
                          {allDayTasks.length > 3 && <div style={{ fontSize: 9, color: bg.muted }}>+{allDayTasks.length - 3} more all-day</div>}
                        </div>
                      )}

                      {showTimeGrid && (
                        <div
                          onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const droppedId = e.dataTransfer.getData("text/task-id") || calendarDragTaskId;
                            if (!droppedId) return;
                            const rect = e.currentTarget.getBoundingClientRect();
                            const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
                            const rawMinutes = (y / Math.max(rect.height, 1)) * (24 * 60);
                            const snapped = snapMinutes(rawMinutes);
                            moveTaskToDateTime(droppedId, day.iso, snapped);
                            setCalendarDragTaskId(null);
                          }}
                          style={{ position: "relative", height: gridHeight, border: `1px solid ${bg.border}`, borderRadius: 8, background: bg.card, overflow: "hidden", marginBottom: 8 }}
                        >
                          {minuteSlots.map((minute, idx) => {
                            const topPct = (minute / (24 * 60)) * 100;
                            const isHour = minute % 60 === 0;
                            const label = isHour ? minutesToTime(minute) : "";
                            return (
                              <div key={`slot_${day.iso}_${idx}`} style={{ position: "absolute", left: 0, right: 0, top: `${topPct}%`, height: 1, borderTop: `1px ${isHour ? "solid" : "dashed"} ${isHour ? bg.border : bg.border + "88"}` }}>
                                {label && <span style={{ position: "absolute", left: 4, top: -7, fontSize: 8, color: bg.muted, background: bg.card, padding: "0 2px" }}>{label}</span>}
                              </div>
                            );
                          })}

                          {day.iso === TODAY && (
                            <div style={{ position: "absolute", left: 0, right: 0, top: `${(nowMinutes / (24 * 60)) * 100}%`, borderTop: "1px solid #ef4444", zIndex: 22 }}>
                              <span style={{ position: "absolute", left: 4, top: -8, fontSize: 8, color: "#ef4444", background: bg.card, padding: "0 3px", fontWeight: 700 }}>Now</span>
                            </div>
                          )}

                          <div style={{ position: "absolute", left: 44, right: 4, top: 0, bottom: 0 }}>
                            {timedTasks.map((task, idx) => {
                              const done = isTaskDone(task);
                              const pColor = priorityColor[task.priority] || accent;
                              const startMin = task._startMin || 0;
                              const durationMin = Math.max(slotMinutes, (task._endMin || slotMinutes) - startMin);
                              const topPct = (startMin / (24 * 60)) * 100;
                              const heightPct = Math.max((durationMin / (24 * 60)) * 100, 2.2);
                              const colCount = Math.max(task._cols || 1, 1);
                              const widthPct = 100 / colCount;
                              const leftPct = (task._col || 0) * widthPct;
                              const densityChoice = overlapDensityMode === "auto" ? (colCount >= 4 ? "tight" : "expanded") : overlapDensityMode;
                              const gapPx = densityChoice === "tight" ? 2 : 4;
                              return (
                                <div
                                  key={`timed_${task.id}`}
                                  draggable={calendarResizeTaskId !== task.id}
                                  onDragStart={(e) => {
                                    if (calendarResizeTaskId === task.id) { e.preventDefault(); return; }
                                    e.dataTransfer.setData("text/task-id", task.id);
                                    setCalendarDragTaskId(task.id);
                                  }}
                                  onDragEnd={() => setCalendarDragTaskId(null)}
                                  onClick={() => onSelectTask?.(task.id)}
                                  style={{ position: "absolute", top: `${topPct}%`, left: `calc(${leftPct}% + ${gapPx / 2}px)`, width: `calc(${widthPct}% - ${gapPx}px)`, minHeight: 18, height: `${heightPct}%`, border: `1px solid ${pColor}66`, background: pColor + "2a", borderRadius: 7, padding: "3px 5px 10px", cursor: "grab", boxShadow: `0 3px 10px ${pColor}33`, overflow: "hidden", zIndex: 2 + idx }}
                                >
                                  <div style={{ fontSize: 9, fontWeight: 800, color: pColor }}>{task.dueTime || minutesToTime(startMin)}</div>
                                  <div style={{ fontSize: 10, fontWeight: 700, textDecoration: done ? "line-through" : "none", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title}</div>
                                  <div
                                    data-resize-handle="1"
                                    onMouseDown={(ev) => startResizeTimedTask(ev, task.id, durationMin)}
                                    onTouchStart={(ev) => startResizeTimedTask(ev, task.id, durationMin)}
                                    style={{ position: "absolute", left: 2, right: 2, bottom: 1, height: 7, borderRadius: 6, background: `linear-gradient(90deg, ${pColor}00, ${pColor}aa, ${pColor}00)`, cursor: "ns-resize" }}
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {(showTimeGrid ? allDayTasks : dayTasks).map(task => {
                          const done = isTaskDone(task);
                          const pColor = priorityColor[task.priority] || accent;
                          return (
                            <div
                              key={`range_task_${task.id}`}
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData("text/task-id", task.id);
                                setCalendarDragTaskId(task.id);
                              }}
                              onDragEnd={() => setCalendarDragTaskId(null)}
                              onClick={() => onSelectTask?.(task.id)}
                              style={{ border: `1px solid ${pColor}55`, background: pColor + "1f", borderRadius: 8, padding: "6px 7px", cursor: "grab" }}
                            >
                              <div style={{ fontSize: 11, fontWeight: 700, textDecoration: done ? "line-through" : "none" }}>{task.title}</div>
                              <div style={{ fontSize: 9, color: bg.muted }}>{task.dueTime || "All day"} · {(task.estimateMin || 30)}m</div>
                              <div style={{ display: "flex", gap: 4, marginTop: 5 }}>
                                <button onClick={(e) => { e.stopPropagation(); moveTaskDays(task.id, -1); }} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>◀ Day</button>
                                <button onClick={(e) => { e.stopPropagation(); moveTaskDays(task.id, 1); }} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>Day ▶</button>
                                <button onClick={(e) => { e.stopPropagation(); resizeTaskDays(task.id, -1); }} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>-Dur</button>
                                <button onClick={(e) => { e.stopPropagation(); resizeTaskDays(task.id, 1); }} style={{ fontSize: 9, padding: "2px 6px", borderRadius: 6, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer" }}>+Dur</button>
                              </div>
                            </div>
                          );
                        })}
                        {!dayTasks.length && <div style={{ fontSize: 10, color: bg.muted, padding: "6px 4px" }}>{t.noTasks}</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {viewMode === "kanban" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 10 }}>
          {kanbanColumns.map(col => (
            <div key={`kan_${col.id}`} style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 12, minHeight: 260 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 800, color: col.color }}>{col.label}</div>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: bg.muted }}>{col.items.length}</div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {col.items.map(task => (
                  <div key={`kan_task_${task.id}`} onClick={() => onSelectTask?.(task.id)} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "10px", cursor: "pointer" }}>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, marginBottom: 3 }}>{task.title}</div>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: bg.muted }}>{task.dueDate || "-"} {task.dueTime || ""}</div>
                  </div>
                ))}
                {!col.items.length && <div style={{ fontSize: 11, color: bg.muted, padding: "8px 4px", textAlign: "center" }}>{t.noTasks}</div>}
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === "timeline" && (
        <div style={{ background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10 }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800, marginBottom: 8, color: accent }}>Timeline</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 520, overflow: "auto" }}>
            {timelineItems.map(task => {
              const leftPct = ((task._startTs - timelineMin) / timelineRange) * 100;
              const widthPct = Math.max(4, ((task._endTs - task._startTs + 86400000) / timelineRange) * 100);
              return (
                <div key={`tl_${task.id}`} style={{ display: "grid", gridTemplateColumns: "170px 1fr", gap: 8, alignItems: "center" }}>
                  <button onClick={() => onSelectTask?.(task.id)} style={{ background: "transparent", border: "none", textAlign: "left", color: bg.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.title}</button>
                  <div style={{ position: "relative", height: 22, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 999, overflow: "hidden" }}>
                    <div style={{ position: "absolute", left: `${leftPct}%`, width: `${Math.min(100 - leftPct, widthPct)}%`, top: 2, bottom: 2, borderRadius: 999, background: priorityColor[task.priority] || accent, opacity: 0.85 }} />
                  </div>
                </div>
              );
            })}
            {!timelineItems.length && <div style={{ fontSize: 11, color: bg.muted, padding: 12, textAlign: "center" }}>{t.noTasks}</div>}
          </div>
        </div>
      )}

      {/* Floating Add Task */}
      <button
        onClick={() => setQuickAddOpen(true)}
        title={t.addTask}
        style={{
          position: "fixed",
          bottom: 82,
          [isRTL ? "left" : "right"]: 18,
          width: 56,
          height: 56,
          borderRadius: "50%",
          border: "none",
          background: `linear-gradient(135deg,${accent},${accent}cc)`,
          color: "#fff",
          fontSize: 28,
          lineHeight: 1,
          cursor: "pointer",
          boxShadow: `0 10px 24px ${accent}66, 0 0 0 1px ${accent}88 inset`,
          zIndex: 160,
        }}
      >
        +
      </button>

      {quickAddOpen && (
        <div onClick={() => setQuickAddOpen(false)} style={{ position: "fixed", inset: 0, background: "#0008", zIndex: 220, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "78px 16px 16px" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "min(900px,100%)", background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 16, padding: 12, boxShadow: "0 20px 40px #0007" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, gap: 10 }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700 }}>{t.addTask}</div>
              <button onClick={() => setQuickAddOpen(false)} style={{ width: 28, height: 28, borderRadius: 7, border: `1px solid ${bg.border}`, background: bg.surface, color: bg.muted, cursor: "pointer", flexShrink: 0 }}>×</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 8, marginBottom: 8 }}>
              <input autoFocus value={quickTitle} onChange={e => setQuickTitle(e.target.value)} onKeyDown={e => e.key === "Enter" && quickAddTask()} placeholder={t.taskTitle} style={{ background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 9, padding: "10px", color: bg.text, outline: "none" }} />
              <button onClick={quickAddTask} style={{ background: accent, border: "none", borderRadius: 9, color: "#fff", padding: "0 14px", fontWeight: 700, cursor: "pointer" }}>{t.addTask}</button>
            </div>
            <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <button
                onClick={() => { setQuickDateMenuOpen(v => !v); setQuickMetaMenuOpen(false); }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, background: bg.surface, border: `1px solid ${quickDateMenuOpen ? accent : bg.border}`, borderRadius: 9, padding: "7px 10px", color: quickDateMenuOpen ? accent : bg.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}
              >
                <span>🗓</span><span>{quickDateLabel}</span><span style={{ fontSize: 10, color: bg.muted }}>▾</span>
              </button>
              <button
                onClick={() => { setQuickMetaMenuOpen(v => !v); setQuickDateMenuOpen(false); }}
                style={{ display: "inline-flex", alignItems: "center", gap: 6, background: bg.surface, border: `1px solid ${quickMetaMenuOpen ? accent : bg.border}`, borderRadius: 9, padding: "7px 10px", color: quickMetaMenuOpen ? accent : bg.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12 }}
              >
                <span>⋯</span><span>{isRTL ? "خيارات" : "Options"}</span>
              </button>
              <span style={{ fontSize: 11, color: bg.muted }}>
                {(folders || []).find(f => f.id === quickFolderId)?.name || "Inbox"} · {t[quickPriority] || quickPriority} · {t[quickTaskType] || quickTaskType}
              </span>

              {quickDateMenuOpen && (
                <div style={{ position: "absolute", top: "calc(100% + 8px)", left: 0, minWidth: 260, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10, boxShadow: "0 16px 32px #0006", zIndex: 3 }}>
                  <div style={{ fontSize: 11, color: bg.muted, marginBottom: 8 }}>{isRTL ? "تاريخ المهمة" : "Task date"}</div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
                    <button onClick={() => setQuickDate(TODAY)} style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${quickDate === TODAY ? accent : bg.border}`, background: quickDate === TODAY ? accent + "22" : "transparent", color: quickDate === TODAY ? accent : bg.muted, cursor: "pointer", fontSize: 11 }}>{isRTL ? "اليوم" : "Today"}</button>
                    <button onClick={() => setQuickDate(quickTomorrow)} style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${quickDate === quickTomorrow ? accent : bg.border}`, background: quickDate === quickTomorrow ? accent + "22" : "transparent", color: quickDate === quickTomorrow ? accent : bg.muted, cursor: "pointer", fontSize: 11 }}>{isRTL ? "غدًا" : "Tomorrow"}</button>
                  </div>
                  <input type="date" value={quickDate} onChange={e => setQuickDate(e.target.value)} style={{ width: "100%", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px", color: bg.text }} />
                </div>
              )}

              {quickMetaMenuOpen && (
                <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, width: 280, background: bg.card, border: `1px solid ${bg.border}`, borderRadius: 12, padding: 10, boxShadow: "0 16px 32px #0006", zIndex: 3 }}>
                  <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{isRTL ? "الأولوية" : "Priority"}</div>
                  <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
                    {[{ id: "high", c: "#ef4444", l: t.high }, { id: "medium", c: "#f59e0b", l: t.medium }, { id: "low", c: "#3b82f6", l: t.low }].map(p => (
                      <button key={p.id} onClick={() => setQuickPriority(p.id)} style={{ flex: 1, padding: "6px 8px", borderRadius: 8, border: `1px solid ${quickPriority === p.id ? p.c : bg.border}`, background: quickPriority === p.id ? p.c + "22" : "transparent", color: quickPriority === p.id ? p.c : bg.muted, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{p.l}</button>
                    ))}
                  </div>
                  <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{isRTL ? "القسم" : "Folder"}</div>
                  <select value={quickFolderId} onChange={e => setQuickFolderId(e.target.value)} style={{ width: "100%", marginBottom: 10, background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px", color: bg.text }}>
                    {(folders || []).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                  </select>
                  <div style={{ fontSize: 11, color: bg.muted, marginBottom: 6 }}>{isRTL ? "النوع" : "Type"}</div>
                  <select value={quickTaskType} onChange={e => setQuickTaskType(e.target.value)} style={{ width: "100%", background: bg.surface, border: `1px solid ${bg.border}`, borderRadius: 8, padding: "8px", color: bg.text }}>
                    <option value="personal">{t.personal}</option>
                    <option value="work">{t.work}</option>
                    <option value="study">{t.study}</option>
                  </select>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// RECURSIVE SUBTASK HELPERS
// ═══════════════════════════════════════════════════════════════
function toggleSubDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, done: !s.done };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}
function removeSubDeep(subs, subId) {
  return (subs || []).filter(s => s.id !== subId).map(s => {
    if (s.subtasks && s.subtasks.length) return { ...s, subtasks: removeSubDeep(s.subtasks, subId) };
    return s;
  });
}
function addSubDeep(subs, parentId, newSub) {
  if (!parentId) return [...(subs || []), newSub];
  return (subs || []).map(s => {
    if (s.id === parentId) return { ...s, subtasks: [...(s.subtasks || []), newSub] };
    if (s.subtasks && s.subtasks.length) {
      const next = addSubDeep(s.subtasks, parentId, newSub);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}
function countSubDeep(subs) {
  let done = 0, total = 0;
  (subs || []).forEach(s => {
    total++; if (s.done) done++;
    if (s.subtasks && s.subtasks.length) {
      const c = countSubDeep(s.subtasks);
      done += c.done; total += c.total;
    }
  });
  return { done, total };
}
function toggleCollapseDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, collapsed: !s.collapsed };
    if (s.subtasks && s.subtasks.length) {
      const next = toggleCollapseDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}
function findNextUndoneDeep(subs) {
  for (const s of (subs || [])) {
    if (!s.done) {
      if (s.subtasks && s.subtasks.length) {
        const child = findNextUndoneDeep(s.subtasks);
        if (child) return child;
      }
      return s;
    }
  }
  return null;
}
function completeSubDeep(subs, subId) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, done: true };
    if (s.subtasks && s.subtasks.length) {
      const next = completeSubDeep(s.subtasks, subId);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}
function flatSubsDeep(subs, depth = 0) {
  const out = [];
  (subs || []).forEach(s => {
    out.push({ ...s, _depth: depth });
    if (s.subtasks && s.subtasks.length) out.push(...flatSubsDeep(s.subtasks, depth + 1));
  });
  return out;
}
function makeSubId() {
  return `sub_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}
function patchSubDeep(subs, subId, patch) {
  return (subs || []).map(s => {
    if (s.id === subId) return { ...s, ...patch };
    if (s.subtasks && s.subtasks.length) {
      const next = patchSubDeep(s.subtasks, subId, patch);
      if (next !== s.subtasks) return { ...s, subtasks: next };
    }
    return s;
  });
}
function findSubDeep(subs, subId) {
  for (const s of (subs || [])) {
    if (s.id === subId) return s;
    if (s.subtasks && s.subtasks.length) {
      const found = findSubDeep(s.subtasks, subId);
      if (found) return found;
    }
  }
  return null;
}
let _addSubParent = null;

// ═══════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════
export default function App() {
  const { user, loading: authLoading, error: authError, configured, signIn, logout } = useGoogleAuth();
  const isDemoMode = !configured;
  const effectiveUser = user || (isDemoMode ? { uid: "local-device", displayName: "Local Mode" } : null);
  const [settings, setSettings, sL] = useStorage("mlpv4_settings", {
    lang: "en",
    theme: "midnight",
    accent: "blue",
    bgStyle: "circuit",
    font: "system",
    iconMode: "specific",
    sideNavPosition: "left",
    bottomNavOrder: ["today", "tasks", "habits", "settings", "more", "notes", "stats", "graph"],
    bottomNavVisible: ["today", "tasks", "habits", "settings", "more"],
    sideNavOrder: ["today", "tasks", "habits", "notes", "stats", "graph", "settings"],
    sideNavVisible: ["today", "tasks", "habits", "notes", "stats", "graph", "settings"],
    railOrder: ["tasks", "today", "calendar", "next7", "notes", "pomodoro", "settings"],
    railVisible: ["tasks", "today", "calendar", "next7", "notes", "pomodoro", "settings"],
    profileDisplayName: "",
    profileAvatarUrl: "",
    profileGender: "",
    customBackgrounds: [],
    notifyChannel: "notification",
    notifySound: "tick",
    pomodoroSound: "focus",
  });
  const [icons, setIcons, iL] = useStorage("mlpv4_icons", DEFAULT_ICONS);
  const [iconLibrary, setIconLibrary, ilL] = useStorage("mlpv4_icon_library", ICON_POOL);
  const [courseDefs, setCourseDefs, cdL] = useStorage("mlpv5_course_defs", COURSES_BASE);
  const [habitDefs, setHabitDefs, hdL] = useStorage("mlpv5_habit_defs", HABITS_BASE);
  const [folders, setFolders, fdL] = useStorage("mlpv4_folders", [
    { id: ROOT_MY_LIFE_ID, name: ROOT_MY_LIFE_NAME, color: "#3b82f6", parentId: null },
    { id: ROOT_CONTENT_FOLDER_ID, name: ROOT_CONTENT_FOLDER_NAME, color: "#f59e0b", parentId: ROOT_MY_LIFE_ID },
  ]);
  const [tasks, setTasks, tkL] = useStorage("mlpv4_tasks", []);
  const [customFilters, setCustomFilters] = useStorage("mlpv4_custom_filters", []);
  const [customTags, setCustomTags] = useStorage("mlpv4_custom_tags", []);
  const [graphSettings, setGraphSettings, gsL] = useStorage("mlpv4_graph_settings", GRAPH_SETTINGS_DEFAULT);
  const [progress, setProgress, pL] = useStorage("mlpv4_prog", {});
  const [subProg, setSubProg, spL] = useStorage("mlpv4_sub", {});
  const [habits, setHabits, hL] = useStorage("mlpv4_hab", {});
  const [habHist, setHabHist] = useStorage("mlpv4_hist", {});
  const [notes, setNotes] = useStorage("mlpv4_notes", []);
  const noteCount = Array.isArray(notes) ? notes.length : Array.isArray(notes?.notes) ? notes.notes.length : 0;

  useEffect(() => {
    if (notes == null) {
      setNotes([]);
      return;
    }
    if (Array.isArray(notes)) return;
    if (notes && typeof notes === "object" && Array.isArray(notes.notes) && Array.isArray(notes.folders)) return;
    if (notes && typeof notes === "object" && Array.isArray(notes.notes)) {
      setNotes({
        ...notes,
        version: 2,
        folders: [{ id: "notes_root", name: "All Notes", parentId: null, createdAt: TODAY }],
      });
      return;
    }
    setNotes([]);
  }, [notes, setNotes]);
  const [notificationLog, setNotificationLog] = useStorage("mlpv4_notification_log", []);
  const [coreFolderPages, setCoreFolderPages, cfpL] = useStorage("mlpv4_core_folder_pages", CORE_FOLDER_PAGES_DEFAULT);
  const [folderPages, setFolderPages, fpL] = useStorage("mlpv4_folder_pages", [
    { id: "courses", name: "Courses", nameAr: "الكورسات", folderId: ROOT_MY_LIFE_ID, pageType: "courses" },
    { id: "habits", name: "Habits", nameAr: "العادات", folderId: ROOT_MY_LIFE_ID, pageType: "habits" }
  ]);
   const [folderPageItems, setFolderPageItems, fpiL] = useStorage("mlpv4_folder_page_items", {});
   const [folderPageNotebooks, setFolderPageNotebooks] = useStorage("mlpv4_folder_page_notebooks", {});
  const [recStart, setRecStart, rL] = useStorage("mlpv4_rec", TODAY);
  const [isMobile, setIsMobile] = useState(typeof window !== "undefined" ? window.innerWidth < 900 : false);
  const [leftSidebarW, setLeftSidebarW] = useStorage("mlpv4_left_sidebar_w", 220);
  const [rightSidebarW, setRightSidebarW] = useStorage("mlpv4_right_sidebar_w", 320);
  const resizeLRef = useRef(null);
  const resizeRRef = useRef(null);
  const [isResizing, setIsResizing] = useState(false);

  const onResizeLeftStart = (e) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startW = leftSidebarW;
    const onMove = (ev) => { const dx = ev.clientX - startX; setLeftSidebarW(Math.max(160, Math.min(500, startW + (sideNavPosition === "right" ? -dx : dx)))); }; const onUp = () => { setIsResizing(false); document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
    document.addEventListener("mousemove", onMove); document.addEventListener("mouseup", onUp);
  };
  const onResizeRightStart = (e) => {
    e.preventDefault();
    setIsResizing(true);
    const startX = e.clientX;
    const startW = rightSidebarW;
    const onMove = (ev) => { const dx = ev.clientX - startX; setRightSidebarW(Math.max(260, Math.min(600, startW + (sideNavPosition === "right" ? dx : -dx)))); }; const onUp = () => { setIsResizing(false); document.removeEventListener("mousemove", onMove); document.removeEventListener("mouseup", onUp); };
    document.addEventListener("mousemove", onMove); document.addEventListener("mouseup", onUp);
  };
  const [tab, setTab] = useState("today");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [todayFocusDate, setTodayFocusDate] = useState(() => toDateKey());
  const [liveTodayKey, setLiveTodayKey] = useState(() => toDateKey());
  const [isNavEditMode, setIsNavEditMode] = useState(false);
  const navLongPressTimerRef = useRef(null);
  const handleStartNavPress = () => {
    clearTimeout(navLongPressTimerRef.current);
    navLongPressTimerRef.current = setTimeout(() => setIsNavEditMode(true), 500);
  };
  const handleEndNavPress = () => {
    clearTimeout(navLongPressTimerRef.current);
  };
  const moveBottomNavItem = (id, dir) => {
    setSettings(p => {
      const list = p.bottomNavOrder || bottomNavOrder;
      const idx = list.indexOf(id);
      if (idx < 0) return p;
      const nextIdx = dir === "up" ? Math.max(0, idx - 1) : Math.min(list.length - 1, idx + 1);
      if (nextIdx === idx) return p;
      const next = [...list];
      [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
      return { ...p, bottomNavOrder: next };
    });
  };
  const toggleBottomNavItem = (id) => {
    setSettings(p => {
      const ids = p.bottomNavVisible || bottomNavVisible;
      const exists = ids.includes(id);
      if (exists && ids.length <= 1) return p;
      const next = exists ? ids.filter(x => x !== id) : [...ids, id];
      return { ...p, bottomNavVisible: next };
    });
  };
  const [dayCenterTick, setDayCenterTick] = useState(0);
  const [todayOpen, setTodayOpen] = useState({ timeline: true, habits: true, study: true });
  const [expandedTodayTaskId, setExpandedTodayTaskId] = useState(null);
  const [dragTodayTaskId, setDragTodayTaskId] = useState(null);
  const [folderSidebarOpen, setFolderSidebarOpen] = useState(false);
  const [activeFolderId, setActiveFolderId] = useState(ROOT_MY_LIFE_ID);
  const [folderCollapsed, setFolderCollapsed] = useState({});
  const [editingFolderId, setEditingFolderId] = useState(null);
  const [editingFolderName, setEditingFolderName] = useState("");
  const [addingChildForId, setAddingChildForId] = useState(null);
  const [newChildFolderName, setNewChildFolderName] = useState("");
  const [newRootFolderName, setNewRootFolderName] = useState("");
  const [sidebarAddingFolder, setSidebarAddingFolder] = useState(null); // null | parentId for inline add
  const [sidebarNewFolderName, setSidebarNewFolderName] = useState("");
  const [sidebarFolderCollapsed, setSidebarFolderCollapsed] = useState({});
  const [addingFilter, setAddingFilter] = useState(false);
  const [newFilterName, setNewFilterName] = useState("");
  const [newFilterPreset, setNewFilterPreset] = useState("daily_focus");
  const [editingFilterId, setEditingFilterId] = useState(null);
  const [editingFilterName, setEditingFilterName] = useState("");
  const [addingTag, setAddingTag] = useState(false);
  const [newTagName, setNewTagName] = useState("");
  const [editingTagId, setEditingTagId] = useState(null);
  const [editingTagName, setEditingTagName] = useState("");
  const [sidebarTaskTitle, setSidebarTaskTitle] = useState("");
  const [sidebarTaskSubInput, setSidebarTaskSubInput] = useState("");
  const [sidebarHabitName, setSidebarHabitName] = useState("");
  const [sidebarCourseName, setSidebarCourseName] = useState("");
  const [folderSwipePage, setFolderSwipePage] = useState("habits");
  const [activeFolderPageId, setActiveFolderPageId] = useState("tasks");
  const [sidebarAddingPage, setSidebarAddingPage] = useState(null);
  const [newFolderPageName, setNewFolderPageName] = useState("");
  const [editingPageId, setEditingPageId] = useState(null);
  const [editingPageName, setEditingPageName] = useState("");
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [editingCourseName, setEditingCourseName] = useState("");
  const [editingHabitId, setEditingHabitId] = useState(null);
  const [editingHabitName, setEditingHabitName] = useState("");
  const [habitEditorId, setHabitEditorId] = useState(null);
  const [habitEditorDraft, setHabitEditorDraft] = useState({ name: "", targetDays: 7, color: "#10b981", iconKey: "" });
  const [editingSessionRef, setEditingSessionRef] = useState(null);
  const [editingSessionName, setEditingSessionName] = useState("");
  const [editingSubtaskRef, setEditingSubtaskRef] = useState(null);
  const [editingSubtaskName, setEditingSubtaskName] = useState("");
  const [newCourseInlineName, setNewCourseInlineName] = useState("");
  const [newHabitInlineName, setNewHabitInlineName] = useState("");
  const [habitMenuId, setHabitMenuId] = useState(null);
  const [taskCtxMenu, setTaskCtxMenu] = useState(null);
  const [taskCtxSubMenu, setTaskCtxSubMenu] = useState(null);
  const [taskCtxCal, setTaskCtxCal] = useState(false);
  const [taskCtxCalMonth, setTaskCtxCalMonth] = useState(() => new Date());
  const [taskCtxConfirm, setTaskCtxConfirm] = useState(null);
  const [taskCtxCalMode, setTaskCtxCalMode] = useState(null);
  const [courseCtxMenu, setCourseCtxMenu] = useState(null);
  const [courseCtxMode, setCourseCtxMode] = useState(null); // "addSection"|"confirmDelete"|"confirmReset"|null
  const [courseCtxInput, setCourseCtxInput] = useState("");
  const [courseCtxCal, setCourseCtxCal] = useState(false);
  const [courseCtxCalMonth, setCourseCtxCalMonth] = useState(() => new Date());
  const [courseCtxCalMode, setCourseCtxCalMode] = useState(null);
  const [sessionCtxMenu, setSessionCtxMenu] = useState(null);
  const [sessionCtxMode, setSessionCtxMode] = useState(null);
  const [sidebarSelection, setSidebarSelection] = useState({ type: null, id: null });
  const [openSubtaskId, setOpenSubtaskId] = useState(null);
  const [sidebarCourseExpSession, setSidebarCourseExpSession] = useState(null);
  const [sidebarCourseNewSubInput, setSidebarCourseNewSubInput] = useState("");
  const [sidebarCourseNewSessionInput, setSidebarCourseNewSessionInput] = useState("");
  const [pomodoroActive, setPomodoroActive] = useState(false);
  const [pomodoroEnd, setPomodoroEnd] = useState(null);
  const [pomodoroSec, setPomodoroSec] = useState(0);
  const [pomodoroTaskId, setPomodoroTaskId] = useState(null);
  const [taskBoardPreset, setTaskBoardPreset] = useState(null);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState(false);
  const [folderPageItemInput, setFolderPageItemInput] = useState("");
  const [expSubtaskTaskId, setExpSubtaskTaskId] = useState(null);
  const [expC, setExpC] = useState(null);
  const [expS, setExpS] = useState(null);
  const dndSessRef = useRef(null);
  const dndSubRef = useRef(null);
  const dndCourseRef = useRef(null);
  const [dndOver, setDndOver] = useState(null);
  const [settingsPreferredTab, setSettingsPreferredTab] = useState("appearance");
  const [iconTarget, setIconTarget] = useState(null);
  const [gentleTaskNotice, setGentleTaskNotice] = useState("");
  const [railDragId, setRailDragId] = useState(null);
  const [bgParallaxOffset, setBgParallaxOffset] = useState(0);
  const [railGhostPos, setRailGhostPos] = useState({ x: 0, y: 0 });
  const habitSwipeStartRef = useRef(null);
  const railPressTimerRef = useRef(null);
  const suppressRailClickRef = useRef(false);
  const longPressTimerRef = useRef(null);
  const dayStripRef = useRef(null);
  const dayDragRef = useRef({ active: false, startX: 0, scrollLeft: 0, moved: false });
  const suppressDayClickRef = useRef(false);
  const didCenterDayRef = useRef(false);
  const cleanedLegacyDefaultsRef = useRef(false);

  const focusDateObj = useMemo(() => new Date(`${todayFocusDate}T00:00:00`), [todayFocusDate]);
  const focusMonthLabel = useMemo(() => {
    if (Number.isNaN(focusDateObj.getTime())) return "";
    return focusDateObj.toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { month: "long", year: "numeric" });
  }, [focusDateObj, settings.lang]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onResize = () => setIsMobile(window.innerWidth < 900);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onScroll = () => {
      if (tab !== "today") { setBgParallaxOffset(0); return; }
      setBgParallaxOffset(Math.min(48, window.scrollY * 0.14));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [tab]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPointerUp = () => endRailHold();
    const onPointerMove = (e) => { if (railDragId) setRailGhostPos({ x: e.clientX, y: e.clientY }); };
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointermove", onPointerMove);
    return () => {
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [railDragId]);

  useEffect(() => {
    let timerId;
    const syncDay = () => {
      const nextKey = toDateKey();
      setLiveTodayKey(prev => {
        if (prev === nextKey) return prev;
        didCenterDayRef.current = false;
        setTodayFocusDate(nextKey);
        return nextKey;
      });
    };
    const schedule = () => {
      const now = new Date();
      const nextMidnight = new Date(now);
      nextMidnight.setHours(24, 0, 0, 20);
      const wait = Math.max(1000, nextMidnight.getTime() - now.getTime());
      timerId = setTimeout(() => {
        syncDay();
        schedule();
      }, wait);
    };
    schedule();
    const onVisibility = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      syncDay();
    };
    if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearTimeout(timerId);
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const loaded = sL && iL && ilL && cdL && hdL && fdL && tkL && gsL && pL && spL && hL && fpL && fpiL && rL && cfpL;

  const bg = THEMES[settings.theme || "midnight"] || THEMES.midnight;
  const accentObj = ACCENTS.find(a => a.id === (settings.accent || "blue")) || ACCENTS[0];
  const accent = accentObj.color;
  const fontStyle = FONTS.find(f => f.id === settings.font)?.style || "system-ui,sans-serif";
  const t = T[settings.lang || "en"] || T.en;
  const isRTL = settings.lang === "ar";

  const folderChildrenMap = useMemo(() => {
    const map = new Map();
    (folders || []).forEach((folder) => {
      const pid = folder.parentId ?? null;
      if (!map.has(pid)) map.set(pid, []);
      map.get(pid).push(folder);
    });
    return map;
  }, [folders]);

  const collectFolderScopeIds = (rootId) => {
    if (!rootId || rootId === "all") return null;
    const stack = [rootId];
    const seen = new Set();
    while (stack.length) {
      const id = stack.pop();
      if (!id || seen.has(id)) continue;
      seen.add(id);
      (folderChildrenMap.get(id) || []).forEach((child) => stack.push(child.id));
    }
    return seen;
  };

  const activeFolderScope = collectFolderScopeIds(activeFolderId);

  const HABITS = (habitDefs || [])
    .filter(h => h.id !== "recovery")
    .map(h => ({
      ...h,
      folderId: h.folderId || ROOT_MY_LIFE_ID,
      targetDays: Number(h.targetDays) || 7,
      name: settings.lang === "ar" ? h.nameAr : h.nameEn,
    }));
  const COURSES = (courseDefs || []).map(c => ({
    ...c,
    folderId: c.folderId || ROOT_MY_LIFE_ID,
    name: settings.lang === "ar" ? (c.nameAr || c.nameEn || c.name) : (c.nameEn || c.nameAr || c.name),
  }));
  const visibleCoursesForFolder = COURSES.filter(c => {
    if (!activeFolderScope) return true;
    if (activeFolderId === "today" && !c.locked) return true;
    return activeFolderScope.has(c.folderId || ROOT_MY_LIFE_ID);
  });
  const iconMode = settings.iconMode || "specific";
  const getCourseIcon = (key) => iconMode === "generic" ? (icons.course_generic || "📘") : (icons[key] || icons.course_generic || "📘");
  const getHabitIcon = (key) => iconMode === "generic" ? (icons.habit_generic || "✅") : (icons[key] || icons.habit_generic || "✅");

  const NAV_CATALOG = [
    { id: "today", label: t.today, ik: "tab_today" },
    { id: "tasks", label: t.tasks, ik: "tab_tasks" },
    { id: "habits", label: t.habits, ik: "tab_habits" },
    { id: "courses", label: settings.lang === "ar" ? "كورسات" : "Courses", ik: "tab_courses" },
    { id: "notes", label: t.notes, ik: "tab_notes" },
    { id: "stats", label: t.stats, ik: "tab_stats" },
    { id: "graph", label: t.graph, ik: "tab_graph" },
    { id: "settings", label: t.settings, ik: "tab_settings" },
    { id: "more", label: settings.lang === "ar" ? "المزيد" : "More", ik: "tab_graph" },
  ];
  const NAV_CATALOG_IDS = NAV_CATALOG.map(x => x.id);
  const normalizeOrder = (order, fallback) => {
    const raw = Array.isArray(order) ? order : [];
    const cleaned = raw.filter(id => NAV_CATALOG_IDS.includes(id));
    const unique = [...new Set(cleaned)];
    const finalOrder = unique.length ? unique : [...fallback];
    NAV_CATALOG_IDS.forEach(id => { if (!finalOrder.includes(id)) finalOrder.push(id); });
    return finalOrder;
  };

  const bottomFallback = ["today", "tasks", "habits", "courses", "settings", "more", "notes", "stats", "graph"];
  const sideFallback = ["today", "tasks", "habits", "courses", "notes", "stats", "graph", "settings", "more"];
  const bottomNavOrder = normalizeOrder(settings.bottomNavOrder, bottomFallback);
  const sideNavOrder = normalizeOrder(settings.sideNavOrder, sideFallback);
  const normalizeVisible = (visible, order, fallback) => {
    const raw = Array.isArray(visible) ? visible : [];
    const filtered = [...new Set(raw.filter(id => NAV_CATALOG_IDS.includes(id)))];
    if (filtered.length) return filtered;
    return fallback.filter(id => order.includes(id));
  };
  const bottomNavVisible = normalizeVisible(settings.bottomNavVisible, bottomNavOrder, ["today", "tasks", "habits", "settings", "more"]);
  const sideNavVisible = normalizeVisible(settings.sideNavVisible, sideNavOrder, ["today", "tasks", "habits", "notes", "stats", "graph", "settings"]);
  const sideNavPosition = settings.sideNavPosition === "right" ? "right" : "left";

  const RAIL_CATALOG = [
    { id: "tasks", label: t.tasks, icon: "tasks", action: "tasks" },
    { id: "today", label: t.today, icon: "today", action: "today" },
    { id: "courses", label: settings.lang === "ar" ? "كورسات" : "Courses", icon: "courses", action: "courses" },
    { id: "calendar", label: settings.lang === "ar" ? "التقويم" : "Calendar", icon: "calendar", action: "calendar" },
    { id: "next7", label: settings.lang === "ar" ? "7 أيام" : "Next 7", icon: "smartlist", action: "next7" },
    { id: "notes", label: t.notes, icon: "notes", action: "notes" },
    { id: "pomodoro", label: t.pomodoroTitle, icon: "datetime", action: "pomodoro" },
    { id: "settings", label: t.settings, icon: "settings", action: "settings" },
  ];
  const RAIL_IDS = RAIL_CATALOG.map(x => x.id);
  const normalizeRail = (input, fallback) => {
    const raw = Array.isArray(input) ? input : [];
    const filtered = [...new Set(raw.filter(id => RAIL_IDS.includes(id)))];
    const next = filtered.length ? filtered : [...fallback];
    RAIL_IDS.forEach(id => { if (!next.includes(id)) next.push(id); });
    return next;
  };
  const railOrder = normalizeRail(settings.railOrder, ["tasks", "today", "courses", "calendar", "next7", "notes", "pomodoro", "settings"]);
  const railVisible = normalizeRail(settings.railVisible, ["tasks", "today", "courses", "calendar", "next7", "notes", "pomodoro", "settings"]);
  const desktopRailTabs = railOrder.filter(id => railVisible.includes(id)).map(id => RAIL_CATALOG.find(x => x.id === id)).filter(Boolean);

  const APP_ORDERED_BOTTOM = (bottomNavOrder || []).map(id => NAV_CATALOG.find(x => x.id === id)).filter(Boolean);

  const PRIMARY_TABS = bottomNavOrder
    .filter(id => bottomNavVisible.includes(id))
    .map(id => NAV_CATALOG.find(item => item.id === id))
    .filter(Boolean);
  const bottomNavNeedsScroll = PRIMARY_TABS.length > 5;
  const desktopSideTabs = sideNavOrder
    .filter(id => sideNavVisible.includes(id))
    .map(id => NAV_CATALOG.find(item => item.id === id))
    .filter(Boolean);
  const MORE_TABS = ["graph", "notes", "stats"];

  const todayH = habits[TODAY] || {};
  const focusDayHabits = habits[todayFocusDate] || {};
  const toggleHab = (id, dateKey = TODAY) => {
    setHabits(prev => {
      const dayMap = { ...((prev || {})[dateKey] || {}) };
      dayMap[id] = !dayMap[id];
      return { ...(prev || {}), [dateKey]: dayMap };
    });
    setHabHist(prev => {
      const dayMap = { ...((prev || {})[dateKey] || {}) };
      dayMap[id] = !dayMap[id];
      return { ...(prev || {}), [dateKey]: dayMap };
    });
  };
  const visibleHabitsForFolder = HABITS.filter(h => !activeFolderScope || activeFolderScope.has(h.folderId || ROOT_MY_LIFE_ID));
  const activeHabitEditor = HABITS.find(h => h.id === habitEditorId) || null;
  const activeHabitWeekDone = activeHabitEditor ? getHabitWeekDone(activeHabitEditor.id) : 0;
  const visibleTodayHabits = visibleHabitsForFolder;
  const selectedTaskForSidebar = sidebarSelection.type === "task" ? (tasks || []).find(x => x.id === sidebarSelection.id) : null;
  const selectedHabitForSidebar = sidebarSelection.type === "habit" ? HABITS.find(x => x.id === sidebarSelection.id) : null;
  const selectedGenericItemForSidebar = useMemo(() => {
    if (sidebarSelection.type !== "course" && sidebarSelection.type !== "page_item") return null;
    const isCourse = sidebarSelection.type === "course";
    const itemId = isCourse ? sidebarSelection.courseId : sidebarSelection.itemId;

    let item = null;
    if (isCourse) {
      item = (COURSES || []).find(c => c.id === itemId);
    } else {
      Object.values(folderPageItems || {}).forEach(list => {
        const found = (list || []).find(x => x.id === itemId);
        if (found) item = found;
      });
    }

    if (!item) return null;

    const cid = item.id;
    const rawIdx = Number.isInteger(sidebarSelection.sessionIndex) ? sidebarSelection.sessionIndex : (isCourse ? (progress[cid] || 0) : 0);
    const sessions = item.sessions || [];
    const sessionIndex = Math.max(0, Math.min(rawIdx, Math.max(sessions.length - 1, 0)));
    const session = sessions[sessionIndex] || null;
    const leaves = session ? (session.subs || []) : []; // We use subs directly for custom items, or flatten for courses? 
    // Wait, the course logic used flattenSubtasks. Let's keep it consistent.
    const leavesFlat = session ? flattenSubtasks(session.subs) : [];
    
    let doneCount = 0;
    if (isCourse) {
      doneCount = subProg[`${cid}_${sessionIndex}`] || 0;
    } else {
      doneCount = leavesFlat.filter(l => l.done).length;
    }

    const leafIndex = Number.isInteger(sidebarSelection.leafIndex) ? sidebarSelection.leafIndex : null;
    const activeLeaf = leafIndex != null ? leavesFlat[leafIndex] : null;

    return { item, course: item, type: sidebarSelection.type, isCourse, sessionIndex, session, leaves: leavesFlat, doneCount, activeLeaf, leafIndex };
  }, [sidebarSelection, COURSES, folderPageItems, progress, subProg]);

  const selectedCourseForSidebar = selectedGenericItemForSidebar;
  const habDone = visibleTodayHabits.filter(h => focusDayHabits[h.id]).length;
  const statusOf = (task) => task?.status || (task?.done ? "done" : "open");
  const tasksToday = (tasks || []).filter(x => x.dueDate === TODAY && statusOf(x) === "open").length;
  const todayDateKey = liveTodayKey;
  const quickPanelDate = tab === "today" ? todayFocusDate : todayDateKey;
  const quickPanelDateLabel = (tab === "today" && todayFocusDate !== todayDateKey)
    ? (settings.lang === "ar" ? "اليوم المختار" : "Selected day")
    : (settings.lang === "ar" ? "اليوم" : "Today");
  const profileName = (settings.profileDisplayName || "").trim() || user?.displayName || "M";
  const userPhoto = (settings.profileAvatarUrl || "").trim() || ((user && user.photoURL) || "");
  const next7DateKey = toDateKey(new Date(Date.now() + 7 * 86400000));
  const allOpenTasks = (tasks || []).filter(x => statusOf(x) === "open");
  const todayOpenCount = allOpenTasks.filter(x => x.dueDate === todayDateKey).length;
  const next7OpenCount = allOpenTasks.filter(x => x.dueDate && x.dueDate >= todayDateKey && x.dueDate <= next7DateKey).length;
  const inboxOpenCount = allOpenTasks.filter(x => (x.folderId || ROOT_MY_LIFE_ID) === ROOT_MY_LIFE_ID).length;
  const summaryCount = (tasks || []).length;
  const dailyFocusCount = allOpenTasks.filter(task => task.dueDate === todayDateKey || task.repeat === "daily" || task.repeat === "weekdays").length;
  const overdueOpenCount = allOpenTasks.filter(task => task.dueDate && task.dueDate < todayDateKey).length;
  const unreadNotices = (notificationLog || []).filter(n => !n.readAt).length;

  const reorderRailIcons = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    suppressRailClickRef.current = true;
    setSettings(prev => ({ ...prev, railOrder: reorderByIds(prev.railOrder || railOrder, fromId, toId) }));
  };

  const beginRailHold = (id, e) => {
    if (e?.clientX != null && e?.clientY != null) setRailGhostPos({ x: e.clientX, y: e.clientY });
    clearTimeout(railPressTimerRef.current);
    railPressTimerRef.current = setTimeout(() => setRailDragId(id), 280);
  };

  const endRailHold = () => {
    clearTimeout(railPressTimerRef.current);
    railPressTimerRef.current = null;
    setRailDragId(null);
  };
  const openByFolder = (folderId) => {
    const scope = collectFolderScopeIds(folderId);
    return allOpenTasks.filter(task => scope.has(task.folderId || ROOT_MY_LIFE_ID)).length;
  };
  const allTagEntries = allOpenTasks.flatMap(task => (task.tags || []).map(tag => String(tag || "").trim()).filter(Boolean));
  const tagCountMap = allTagEntries.reduce((acc, tag) => {
    acc[tag] = (acc[tag] || 0) + 1;
    return acc;
  }, {});
  const tickTagColors = ["#8b5cf6", "#94a3b8", "#ec4899", "#fca5a5", "#22c55e", "#3b82f6", "#f59e0b"];
  const topTaskTags = Object.entries(tagCountMap)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([name, count], idx) => ({ name, count, color: tickTagColors[idx % tickTagColors.length] }));

  const applyTaskPreset = (key, value = "") => {
    setTaskBoardPreset({ key, value, ts: Date.now() });
    setSidebarSelection({ type: null, id: null });
    if (key === "today") {
      setTab("today");
      setTodayFocusDate(todayDateKey);
      return;
    }
    if (key === "summary") {
      setTab("stats");
      return;
    }
    setTab("tasks");
    if (key === "folder") setActiveFolderId(value || ROOT_MY_LIFE_ID);
    else if (key === "all" || key === "next7" || key === "tag" || key === "completed" || key === "daily_focus" || key === "high_priority" || key === "no_date") setActiveFolderId("all");
  };

  const pushNotificationEntry = (entry) => {
    if (!entry) return;
    setNotificationLog(prev => [entry, ...(prev || [])].slice(0, 300));
  };

  const markNotificationsRead = () => {
    setNotificationLog(prev => (prev || []).map(item => item.readAt ? item : { ...item, readAt: Date.now() }));
  };

  useEffect(() => {
    if (sidebarSelection.type === "task" && sidebarSelection.id && !selectedTaskForSidebar) {
      setSidebarSelection({ type: null, id: null });
      setOpenSubtaskId(null);
    }
  }, [sidebarSelection, selectedTaskForSidebar]);

  useEffect(() => {
    if (sidebarSelection.type === "habit" && sidebarSelection.id && !selectedHabitForSidebar) {
      setSidebarSelection({ type: null, id: null });
    }
  }, [sidebarSelection, selectedHabitForSidebar]);

  useEffect(() => {
    if (sidebarSelection.type === "course" && sidebarSelection.courseId && !selectedCourseForSidebar) {
      setSidebarSelection({ type: null, id: null });
    }
  }, [sidebarSelection, selectedCourseForSidebar]);

  // Pomodoro countdown timer
  useEffect(() => {
    if (!pomodoroActive || !pomodoroEnd) return;
    const iv = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((pomodoroEnd - Date.now()) / 1000));
      setPomodoroSec(remaining);
      if (remaining <= 0) {
        clearInterval(iv);
        setPomodoroActive(false);
        setPomodoroEnd(null);
        setPomodoroSec(0);
        const didComplete = window.confirm(settings.lang === "ar" ? "هل أكملت هذه المهمة؟" : "Did you complete this task?");
        if (didComplete && pomodoroTaskId) {
          setTasks(prev => (prev || []).map(t => t.id === pomodoroTaskId ? { ...t, done: true, completedAt: Date.now(), completedOn: todayDateKey } : t));
        }
        setPomodoroTaskId(null);
      }
    }, 1000);
    return () => clearInterval(iv);
  }, [pomodoroActive, pomodoroEnd, pomodoroTaskId, settings.lang, todayDateKey]);

  useEffect(() => {
    if (sidebarSelection.type !== "task") { setSidebarTaskSubInput(""); _addSubParent = null; }
  }, [sidebarSelection]);
  const todayStart = useMemo(() => {
    const d = new Date(`${todayDateKey}T00:00:00`);
    d.setHours(0, 0, 0, 0);
    return d;
  }, [todayDateKey]);
  const yesterdayDateKey = toDateKey(new Date(todayStart.getTime() - 86400000));
  const tomorrowDateKey = toDateKey(new Date(todayStart.getTime() + 86400000));

  const dayStrip = Array.from({ length: 1441 }, (_, i) => {
    const d = new Date(todayStart);
    d.setDate(d.getDate() + (i - 720));
    const iso = toDateKey(d);
    const isTodayDay = iso === todayDateKey;
    const isYesterday = iso === yesterdayDateKey;
    const isTomorrow = iso === tomorrowDateKey;
    let label = d.toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { weekday: "short" });
    if (settings.lang === "ar") {
      if (isYesterday) label = "أمس";
      if (isTodayDay) label = "اليوم";
      if (isTomorrow) label = "غدًا";
    } else {
      if (isYesterday) label = "Yesterday";
      if (isTodayDay) label = "Today";
      if (isTomorrow) label = "Tomorrow";
    }
    return { iso, day: d.getDate(), label, isTodayDay };
  });

  useEffect(() => {
    if (tab !== "today" || !todayOpen.timeline || !dayStripRef.current) return;
    const scroller = dayStripRef.current;
    const centerTarget = () => {
      const target = scroller.querySelector(`[data-day-iso="${todayFocusDate}"]`);
      if (!target) return;
      const targetCenter = target.offsetLeft + (target.offsetWidth / 2);
      const rawLeft = targetCenter - (scroller.clientWidth / 2);
      const maxLeft = Math.max(0, scroller.scrollWidth - scroller.clientWidth);
      const nextLeft = Math.max(0, Math.min(rawLeft, maxLeft));
      scroller.scrollTo({
        left: nextLeft,
        behavior: didCenterDayRef.current ? "smooth" : "auto",
      });
      didCenterDayRef.current = true;
    };
    const rafId = requestAnimationFrame(centerTarget);
    const retryId = setTimeout(centerTarget, 60);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(retryId);
    };
  }, [tab, todayFocusDate, todayDateKey, dayStrip.length, todayOpen.timeline, dayCenterTick]);

  useEffect(() => {
    if (tab !== "today") return;
    didCenterDayRef.current = false;
    setTodayFocusDate(todayDateKey);
    setDayCenterTick(v => v + 1);
  }, [tab, todayDateKey]);

  const onDayStripMouseDown = (e) => {
    if (!dayStripRef.current) return;
    dayDragRef.current = { active: true, startX: e.clientX, scrollLeft: dayStripRef.current.scrollLeft, moved: false };
  };
  const onDayStripMouseMove = (e) => {
    const st = dayDragRef.current;
    if (!st.active || !dayStripRef.current) return;
    const dx = e.clientX - st.startX;
    if (Math.abs(dx) > 4) st.moved = true;
    dayStripRef.current.scrollLeft = st.scrollLeft - dx;
  };
  const onDayStripMouseUp = () => {
    if (dayDragRef.current.moved) {
      suppressDayClickRef.current = true;
      setTimeout(() => { suppressDayClickRef.current = false; }, 0);
    }
    dayDragRef.current.active = false;
  };
  const onDayStripTouchStart = (e) => {
    if (!dayStripRef.current || !e.touches?.length) return;
    const x = e.touches[0].clientX;
    dayDragRef.current = { active: true, startX: x, scrollLeft: dayStripRef.current.scrollLeft, moved: false };
  };
  const onDayStripTouchMove = (e) => {
    const st = dayDragRef.current;
    if (!st.active || !dayStripRef.current || !e.touches?.length) return;
    const dx = e.touches[0].clientX - st.startX;
    if (Math.abs(dx) > 4) st.moved = true;
    dayStripRef.current.scrollLeft = st.scrollLeft - dx;
  };
  const onDayStripTouchEnd = () => onDayStripMouseUp();

  const todayFocusTasks = (tasks || [])
    .filter((task) => task.dueDate === todayFocusDate)
    .filter((task) => !activeFolderScope || activeFolderScope.has(task.folderId))
    .sort((a, b) => {
      if ((a.done ? 1 : 0) !== (b.done ? 1 : 0)) return (a.done ? 1 : 0) - (b.done ? 1 : 0);
      const ao = a.order ?? a.createdAt ?? 0;
      const bo = b.order ?? b.createdAt ?? 0;
      return ao - bo;
    });

  const todayPendingTasks = todayFocusTasks.filter(task => !task.done);
  const todaySubtaskTasks = todayFocusTasks.filter(task => !task.done && (task.subtasks || []).length > 0);
  const todayCompletedTasks = (tasks || [])
    .filter(task => task.done)
    .filter(task => !activeFolderScope || activeFolderScope.has(task.folderId))
    .filter(task => {
      const completedDay = task.completedOn || (task.done ? task.dueDate : null);
      return completedDay === todayFocusDate;
    })
    .sort((a, b) => (b.completedAt || b.createdAt || 0) - (a.completedAt || a.createdAt || 0));

  const tasksWithSubtasks = (tasks || [])
    .filter(task => (task.subtasks || []).length > 0)
    .filter(task => !activeFolderScope || activeFolderScope.has(task.folderId))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const deleteTask = (id) => setTasks(p => (p || []).filter(x => x.id !== id));
  const toggleTaskDone = (id) => {
    setTasks((prev) => (prev || []).map((task) => {
      if (task.id !== id) return task;
      const nextDone = !task.done;
      return {
        ...task,
        done: nextDone,
        completedOn: nextDone ? TODAY : null,
        completedAt: nextDone ? Date.now() : null,
      };
    }));
  };

  const completeNextSubtaskForTask = (taskId) => {
    let nextMessage = "";
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== taskId) return task;
      const nextUndone = findNextUndoneDeep(task.subtasks);
      if (!nextUndone) return task;
      const newSubs = completeSubDeep(task.subtasks, nextUndone.id);
      const remaining = countSubDeep(newSubs);

      if (remaining.total - remaining.done === 0) {
        nextMessage = settings.lang === "ar" ? `رائع! أنهيت ${task.title}` : `Great job! You finished ${task.title}`;
        return { ...task, subtasks: newSubs, done: true, completedOn: TODAY, completedAt: Date.now() };
      }

      const base = new Date(`${task.dueDate || todayDateKey}T00:00:00`);
      base.setDate(base.getDate() + 1);
      const nextDue = toDateKey(base);
      nextMessage = settings.lang === "ar" ? `تقدم ممتاز. تم تأجيل "${task.title}" إلى ${nextDue}` : `Nice progress. "${task.title}" moved to ${nextDue}`;
      return { ...task, subtasks: newSubs, dueDate: nextDue };
    }));
    if (nextMessage) setGentleTaskNotice(nextMessage);
  };

  const reorderTodayTasks = (fromId, toId) => {
    if (!fromId || !toId || fromId === toId) return;
    setTasks(prev => {
      const src = [...(prev || [])];
      const day = src.filter(t => t.dueDate === todayFocusDate).sort((a, b) => (a.order ?? a.createdAt ?? 0) - (b.order ?? b.createdAt ?? 0));
      const fromIdx = day.findIndex(t => t.id === fromId);
      const toIdx = day.findIndex(t => t.id === toId);
      if (fromIdx < 0 || toIdx < 0) return prev;
      const [m] = day.splice(fromIdx, 1);
      day.splice(toIdx, 0, m);
      const orderMap = new Map(day.map((t, i) => [t.id, i + 1]));
      return src.map(t => orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id) } : t);
    });
  };

  useEffect(() => {
    if (!loaded) return;
    const moved = [];
    setTasks(prev => {
      const src = (prev || []);
      let changed = false;
      const next = src.map(task => {
        if (task.done) return task;
        if (!task.dueDate || task.dueDate >= todayDateKey) return task;
        changed = true;
        moved.push(task.title);
        return { ...task, dueDate: todayDateKey };
      });
      return changed ? next : src;
    });
    if (moved.length) {
      const count = moved.length;
      setGentleTaskNotice(settings.lang === "ar" ? `تم تحديث ${count} مهمة بتاريخ اليوم حتى لا تضيع منك.` : `Updated ${count} task(s) to today so they stay visible.`);
    }
  }, [todayDateKey, loaded, setTasks, settings.lang]);

  const startTodayTaskPress = (taskId) => {
    clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => setDragTodayTaskId(taskId), 280);
  };
  const endTodayTaskPress = () => {
    clearTimeout(longPressTimerRef.current);
  };

  const getCur = cid => { const c = COURSES.find(x => x.id === cid); if (!c) return null; const d = progress[cid] || 0; if (d >= c.sessions.length) return null; return { index: d, session: c.sessions[d] }; };
  const getSub = (cid, si) => { const c = COURSES.find(x => x.id === cid); if (!c) return null; const key = `${cid}_${si}`; const leaves = flattenSubtasks(c.sessions[si].subs); const d = subProg[key] || 0; if (d >= leaves.length) return null; return { index: d, name: leaves[d].title }; };
  const isDoneS = (cid, si) => (progress[cid] || 0) > si;
  const isDoneSub = (cid, si, xi) => (subProg[`${cid}_${si}`] || 0) > xi;
  const doSub = (cid, si) => { const c = COURSES.find(x => x.id === cid); const key = `${cid}_${si}`; const totalLeaves = flattenSubtasks(c.sessions[si].subs).length; const cur = subProg[key] || 0; if (cur < totalLeaves) { const nxt = cur + 1; setSubProg(p => ({ ...p, [key]: nxt })); if (nxt >= totalLeaves) { const sd = progress[cid] || 0; if (sd === si) setProgress(p => ({ ...p, [cid]: si + 1 })); } } };
  const doSess = cid => { const c = COURSES.find(x => x.id === cid); const cur = progress[cid] || 0; if (cur < c.sessions.length) { const totalLeaves = flattenSubtasks(c.sessions[cur].subs).length; setSubProg(p => ({ ...p, [`${cid}_${cur}`]: totalLeaves })); setProgress(p => ({ ...p, [cid]: cur + 1 })); } };
  const undo = cid => {
    const c = COURSES.find(x => x.id === cid);
    if (!c) return;

    const sessionIdx = progress[cid] || 0;
    const activeIdx = Math.min(sessionIdx, c.sessions.length - 1);
    const activeKey = `${cid}_${activeIdx}`;
    const activeSub = subProg[activeKey] || 0;

    // Undo last sub-task step inside the current/last active session.
    if (activeSub > 0) {
      setSubProg(p => ({ ...p, [activeKey]: activeSub - 1 }));
      return;
    }

    // If there is no sub-task to undo, move one session back and keep it on last leaf.
    if (sessionIdx > 0) {
      const prevIdx = sessionIdx - 1;
      const prevLeaves = flattenSubtasks(c.sessions[prevIdx].subs).length;
      setProgress(p => ({ ...p, [cid]: prevIdx }));
      setSubProg(p => ({ ...p, [`${cid}_${prevIdx}`]: Math.max(prevLeaves - 1, 0) }));
    }
  };

  const addCourse = (name, folderId = ROOT_CONTENT_FOLDER_ID) => {
    const id = `course_${Date.now()}`;
    const course = {
      id,
      name,
      nameEn: name,
      nameAr: name,
      iconKey: id,
      color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
      folderId,
      locked: false,
      sessions: [{ name: "Session 1", subs: ["Subtask 1"] }],
    };
    setCourseDefs(p => [...p, course]);
  };

  const addInlineCourse = () => {
    const v = (newCourseInlineName || "").trim();
    if (!v) return;
    addCourse(v, activeFolderId || ROOT_MY_LIFE_ID);
    setNewCourseInlineName("");
  };

  const renameCourse = (cid, name) => setCourseDefs(p => p.map(c => c.id === cid ? { ...c, name, nameEn: name, nameAr: name } : c));

  const renameCourseSession = (cid, sessionIndex, name) => {
    const clean = (name || "").trim();
    if (!clean) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => si !== sessionIndex ? s : { ...s, name: clean });
      return { ...c, sessions };
    }));
  };

  const renameCourseLeafSubtask = (cid, sessionIndex, leafIndex, name) => {
    const clean = (name || "").trim();
    if (!clean) return;
    const renameLeaf = (items, targetLeafIndex, newTitle) => {
      let leafCounter = -1;
      const visit = (arr) => {
        return (arr || []).map((item) => {
          const node = typeof item === "string"
            ? { title: item, children: [] }
            : { title: typeof item?.title === "string" ? item.title : "Untitled", children: Array.isArray(item?.children) ? item.children : [] };
          if (node.children.length) {
            return { title: node.title, children: visit(node.children) };
          }
          leafCounter += 1;
          if (leafCounter === targetLeafIndex) return { title: newTitle, children: [] };
          return { title: node.title, children: [] };
        });
      };
      return visit(items || []);
    };

    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subs: renameLeaf(s.subs || [], leafIndex, clean) };
      });
      return { ...c, sessions };
    }));
  };

  const startSessionRename = (cid, sessionIndex, currentName) => {
    setEditingSessionRef({ cid, sessionIndex });
    setEditingSessionName(currentName || "");
  };
  const commitSessionRename = () => {
    if (!editingSessionRef) return;
    renameCourseSession(editingSessionRef.cid, editingSessionRef.sessionIndex, editingSessionName);
    setEditingSessionRef(null);
    setEditingSessionName("");
  };
  const cancelSessionRename = () => {
    setEditingSessionRef(null);
    setEditingSessionName("");
  };

  const startSubtaskRename = (cid, sessionIndex, leafIndex, currentTitle) => {
    setEditingSubtaskRef({ cid, sessionIndex, leafIndex });
    setEditingSubtaskName(currentTitle || "");
  };
  const commitSubtaskRename = () => {
    if (!editingSubtaskRef) return;
    renameCourseLeafSubtask(editingSubtaskRef.cid, editingSubtaskRef.sessionIndex, editingSubtaskRef.leafIndex, editingSubtaskName);
    setEditingSubtaskRef(null);
    setEditingSubtaskName("");
  };
  const cancelSubtaskRename = () => {
    setEditingSubtaskRef(null);
    setEditingSubtaskName("");
  };

  const startCourseRename = (cid, currentName) => {
    setEditingCourseId(cid);
    setEditingCourseName(currentName || "");
  };
  const commitCourseRename = () => {
    const v = (editingCourseName || "").trim();
    if (!editingCourseId || !v) return;
    renameCourse(editingCourseId, v);
    setEditingCourseId(null);
    setEditingCourseName("");
  };
  const cancelCourseRename = () => {
    setEditingCourseId(null);
    setEditingCourseName("");
  };

  const reorderCourses = (fromId, toId) => {
    if (fromId === toId) return;
    setCourseDefs(prev => {
      const arr = [...(prev || [])]; const fi = arr.findIndex(c => c.id === fromId), ti = arr.findIndex(c => c.id === toId);
      if (fi < 0 || ti < 0) return prev; const [m] = arr.splice(fi, 1); arr.splice(ti, 0, m); return arr;
    });
  };
  const deleteCourse = (cid) => {
    setCourseDefs(p => p.filter(c => c.id !== cid));
    setProgress(p => { const n = { ...p }; delete n[cid]; return n; });
    setSubProg(p => {
      const n = { ...p };
      Object.keys(n).forEach(k => { if (k.startsWith(`${cid}_`)) delete n[k]; });
      return n;
    });
  };

  const addSessionToCourse = (cid, name) => {
    const clean = (name || "").trim();
    if (!clean) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      return { ...c, sessions: [...(c.sessions || []), { name: clean, subs: [] }] };
    }));
  };

  const addSubtaskToSession = (cid, sessionIndex, title) => {
    const clean = (title || "").trim();
    if (!clean) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        return { ...s, subs: [...(s.subs || []), clean] };
      });
      return { ...c, sessions };
    }));
  };

  const removeSubtaskFromSession = (cid, sessionIndex, leafIndex) => {
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        const subs = (s.subs || []).filter((_, i) => i !== leafIndex);
        return { ...s, subs };
      });
      return { ...c, sessions };
    }));
  };
  const renameSubtaskInSession = (cid, sessionIndex, leafIndex, newTitle) => {
    if (!newTitle || !newTitle.trim()) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, si) => {
        if (si !== sessionIndex) return s;
        const subs = (s.subs || []).map((sub, i) => i === leafIndex ? newTitle.trim() : sub);
        return { ...s, subs };
      });
      return { ...c, sessions };
    }));
  };
  const [editingCourseSubKey, setEditingCourseSubKey] = useState(null);
  const [editingCourseSubTitle, setEditingCourseSubTitle] = useState("");
  const [viewingCourseSubKey, setViewingCourseSubKey] = useState(null);
  const [viewingCourseSubNote, setViewingCourseSubNote] = useState("");
  const [editingPanelTitle, setEditingPanelTitle] = useState(false);
  const [panelTitleDraft, setPanelTitleDraft] = useState("");
  const [newSubSubInput, setNewSubSubInput] = useState("");

  const removeSessionFromCourse = (cid, sessionIndex) => {
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).filter((_, si) => si !== sessionIndex);
      return { ...c, sessions };
    }));
    setSubProg(p => { const n = { ...p }; delete n[`${cid}_${sessionIndex}`]; return n; });
  };

  const reorderSessionsInCourse = (cid, from, to) => {
    if (from === to) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const s = [...c.sessions]; const [m] = s.splice(from, 1); s.splice(to, 0, m);
      return { ...c, sessions: s };
    }));
    setSubProg(p => {
      const n = {}; let pf = cid + '_';
      for (const [k, v] of Object.entries(p)) {
        if (!k.startsWith(pf)) { n[k] = v; continue; }
        const o = parseInt(k.slice(pf.length)); let w = o;
        if (o === from) w = to;
        else if (from < to && o > from && o <= to) w = o - 1;
        else if (from > to && o >= to && o < from) w = o + 1;
        n[pf + w] = v;
      }
      return n;
    });
  };
  const reorderSubsInSession = (cid, si, from, to) => {
    if (from === to) return;
    setCourseDefs(prev => (prev || []).map(c => {
      if (c.id !== cid) return c;
      const sessions = (c.sessions || []).map((s, i) => {
        if (i !== si) return s;
        const subs = [...(s.subs || [])]; const [m] = subs.splice(from, 1); subs.splice(to, 0, m);
        return { ...s, subs };
      });
      return { ...c, sessions };
    }));
  };

  const addHabit = (name, folderId = ROOT_CONTENT_FOLDER_ID) => {
    const id = `habit_${Date.now()}`;
    const habit = {
      id,
      nameEn: name,
      nameAr: name,
      iconKey: id,
      color: ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color,
      targetDays: 7,
      folderId,
    };
    setHabitDefs(p => [...p, habit]);
  };

  const addInlineHabit = () => {
    const v = (newHabitInlineName || "").trim();
    if (!v) return;
    addHabit(v, activeFolderId || ROOT_MY_LIFE_ID);
    setNewHabitInlineName("");
  };

  const renameHabit = (hid, name) => setHabitDefs(p => p.map(h => h.id === hid ? { ...h, nameEn: name, nameAr: name } : h));

  const startHabitRename = (hid, currentName) => {
    setEditingHabitId(hid);
    setEditingHabitName(currentName || "");
  };
  const commitHabitRename = () => {
    const v = (editingHabitName || "").trim();
    if (!editingHabitId || !v) return;
    renameHabit(editingHabitId, v);
    setEditingHabitId(null);
    setEditingHabitName("");
  };
  const cancelHabitRename = () => {
    setEditingHabitId(null);
    setEditingHabitName("");
  };

  const openHabitEditor = (habit) => {
    if (!habit) return;
    setHabitEditorId(habit.id);
    setHabitEditorDraft({
      name: settings.lang === "ar" ? (habit.nameAr || habit.nameEn || habit.name) : (habit.nameEn || habit.nameAr || habit.name),
      targetDays: Number(habit.targetDays) || 7,
      color: habit.color || "#10b981",
      iconKey: icons[habit.iconKey] || icons.habit_generic || "✅",
    });
  };

  const closeHabitEditor = () => {
    setHabitEditorId(null);
    setHabitEditorDraft({ name: "", targetDays: 7, color: "#10b981", iconKey: "" });
  };

  const saveHabitEditor = () => {
    if (!habitEditorId) return;
    const name = (habitEditorDraft.name || "").trim();
    if (!name) return;
    setHabitDefs(prev => (prev || []).map(h => h.id === habitEditorId ? {
      ...h,
      nameEn: name,
      nameAr: name,
      targetDays: Math.max(1, Math.min(7, Number(habitEditorDraft.targetDays) || 7)),
      color: habitEditorDraft.color || h.color,
    } : h));
    const baseHabit = (habitDefs || []).find(h => h.id === habitEditorId);
    if (baseHabit?.iconKey) {
      setIcons(prev => ({ ...prev, [baseHabit.iconKey]: habitEditorDraft.iconKey || prev[baseHabit.iconKey] }));
    }
    closeHabitEditor();
  };

  function getHabitWeekDone(hid) {
    const base = new Date(`${TODAY}T00:00:00`);
    const day = base.getDay();
    const diffToMonday = (day + 6) % 7;
    const weekStart = new Date(base);
    weekStart.setDate(base.getDate() - diffToMonday);
    let done = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      const k = toDateKey(d);
      if ((habHist[k] || {})[hid]) done += 1;
    }
    return done;
  }

  const deleteHabit = (hid) => {
    setHabitDefs(p => p.filter(h => h.id !== hid));
    setHabits(p => {
      const next = {};
      Object.entries(p || {}).forEach(([day, obj]) => { const n = { ...(obj || {}) }; delete n[hid]; next[day] = n; });
      return next;
    });
    setHabHist(p => {
      const next = {};
      Object.entries(p || {}).forEach(([day, obj]) => { const n = { ...(obj || {}) }; delete n[hid]; next[day] = n; });
      return next;
    });
  };

  const addFolder = (name, parentId = ROOT_MY_LIFE_ID) => {
    const id = `folder_${Date.now()}`;
    const color = ACCENTS[Math.floor(Math.random() * ACCENTS.length)].color;
    setFolders(p => [...p, { id, name, color, parentId }]);
  };
  const renameFolder = (fid, name) => setFolders(p => (p || []).map(f => f.id === fid ? { ...f, name } : f));
  const deleteFolder = (fid) => {
    if (fid === ROOT_MY_LIFE_ID) return;
    const idsToDelete = new Set([fid]);
    let changed = true;
    while (changed) {
      changed = false;
      (folders || []).forEach(f => {
        if (f.parentId && idsToDelete.has(f.parentId) && !idsToDelete.has(f.id)) {
          idsToDelete.add(f.id);
          changed = true;
        }
      });
    }
    setFolders(p => (p || []).filter(f => !idsToDelete.has(f.id)));
    setTasks(p => (p || []).filter(task => !idsToDelete.has(task.folderId)));
    setHabitDefs(p => (p || []).filter(h => !idsToDelete.has(h.folderId || ROOT_MY_LIFE_ID)));
    setCourseDefs(p => (p || []).filter(c => !idsToDelete.has(c.folderId || ROOT_MY_LIFE_ID)));
  };

  const beginFolderRename = (folder) => {
    if (!folder) return;
    setEditingFolderId(folder.id);
    setEditingFolderName(folder.name || "");
  };

  const commitFolderRename = () => {
    const fid = editingFolderId;
    const nextName = (editingFolderName || "").trim();
    if (!fid) {
      setEditingFolderName("");
      return;
    }
    if (nextName) renameFolder(fid, nextName);
    setEditingFolderId(null);
    setEditingFolderName("");
  };

  const cancelFolderRename = () => {
    setEditingFolderId(null);
    setEditingFolderName("");
  };

  const addSidebarTask = () => {
    const v = (sidebarTaskTitle || "").trim();
    if (!v || !selectedFolder) return;
    setTasks(p => [{ id: `task_${Date.now()}`, title: v, folderId: selectedFolder.id, priority: "medium", taskType: "personal", startDate: TODAY, dueDate: TODAY, dueTime: "", repeat: "none", reminder: "none", estimateMin: 25, tags: [], subtasks: [], note: "", location: "", pinned: false, done: false, createdAt: Date.now() }, ...(p || [])]);
    setSidebarTaskTitle("");
  };

  const addSidebarHabit = () => {
    const v = (sidebarHabitName || "").trim();
    if (!v || !selectedFolder) return;
    addHabit(v, selectedFolder.id);
    setSidebarHabitName("");
  };

  const addSidebarCourse = () => {
    const v = (sidebarCourseName || "").trim();
    if (!v || !selectedFolder) return;
    addCourse(v, selectedFolder.id);
    setSidebarCourseName("");
  };

  useEffect(() => {
    const current = folders || [];
    const byId = new Map(current.map(f => [f.id, f]));
    const next = [];
    const pushIfMissing = (folder) => {
      if (!next.some(x => x.id === folder.id)) {
        next.push(folder);
        return true;
      }
      return false;
    };

    const myLife = byId.get(ROOT_MY_LIFE_ID) || { id: ROOT_MY_LIFE_ID, name: ROOT_MY_LIFE_NAME, color: "#3b82f6", parentId: null };
    pushIfMissing({ ...myLife, name: ROOT_MY_LIFE_NAME, parentId: null });

    // The user wants to delete all "Content" folders. 
    // We will NOT auto-push it anymore.
    
    current.forEach(f => {
      // Exclude My Life (added above) and legacy folders. 
      // Also specifically filter out "Content" folders for this cleanup.
      if ([ROOT_MY_LIFE_ID, "work", "personal", "folder_courses", "folder_habits"].includes(f.id)) return;
      if (f.name === "Content" || f.id === ROOT_CONTENT_FOLDER_ID) return; 
      
      const parentId = (f.parentId ?? null) === null ? ROOT_MY_LIFE_ID : (f.parentId ?? null);
      pushIfMissing({ ...f, parentId });
    });

    const changed = JSON.stringify(current) !== JSON.stringify(next);
    if (changed) {
      setFolders(next);
      setTasks(prev => (prev || []).map(task => {
        if (["work", "personal", "folder_courses", "folder_habits", ROOT_CONTENT_FOLDER_ID].includes(task.folderId)) return { ...task, folderId: ROOT_MY_LIFE_ID };
        return task;
      }));
    }
  }, [folders, setFolders]);

  useEffect(() => {
    let changed = false;
    const next = (folders || []).map(f => {
      const normalized = { ...f };
      if (typeof normalized.parentId === "undefined") {
        normalized.parentId = normalized.id === ROOT_MY_LIFE_ID ? null : ROOT_MY_LIFE_ID;
        changed = true;
      }
      if (normalized.id !== ROOT_MY_LIFE_ID && (normalized.parentId ?? null) === null) {
        normalized.parentId = ROOT_MY_LIFE_ID;
        changed = true;
      }
      return normalized;
    });
    if (changed) setFolders(next);
  }, [folders, setFolders]);

  useEffect(() => {
    const validFolderIds = new Set((folders || []).map(f => f.id));
    const fallback = validFolderIds.has(ROOT_MY_LIFE_ID) ? ROOT_MY_LIFE_ID : (folders || [])[0]?.id;
    if (!fallback) return;
    setTasks(prev => {
      let changed = false;
      const next = (prev || []).map(task => {
        if (task.folderId && validFolderIds.has(task.folderId)) return task;
        changed = true;
        return { ...task, folderId: fallback };
      });
      return changed ? next : prev;
    });
    setHabitDefs(prev => {
      let changed = false;
      const next = (prev || []).map(habit => {
        const hid = ROOT_CONTENT_FOLDER_ID;
        if (habit.folderId === hid) return habit;
        changed = true;
        return { ...habit, folderId: validFolderIds.has(hid) ? hid : fallback };
      });
      return changed ? next : prev;
    });
    setCourseDefs(prev => {
      let changed = false;
      const next = (prev || []).map(course => {
        const cid = ROOT_CONTENT_FOLDER_ID;
        if (course.folderId === cid) return course;
        changed = true;
        return { ...course, folderId: validFolderIds.has(cid) ? cid : fallback };
      });
      return changed ? next : prev;
    });
  }, [folders, setTasks, setHabitDefs, setCourseDefs]);

  useEffect(() => {
    if (activeFolderId !== "all" && !(folders || []).some(f => f.id === activeFolderId)) {
      setActiveFolderId(ROOT_MY_LIFE_ID);
    }
  }, [folders, activeFolderId]);

  useEffect(() => {
    const currentFolderId = activeFolderId || ROOT_MY_LIFE_ID;
    const availableIds = [];
    if (coreFolderPages?.tasks?.enabled !== false) availableIds.push("tasks");
    if (coreFolderPages?.habits?.enabled !== false) availableIds.push("habits");
    if (coreFolderPages?.courses?.enabled !== false) availableIds.push("courses");
    (folderPages || [])
      .filter(p => (p.folderId || ROOT_MY_LIFE_ID) === currentFolderId)
      .forEach(p => availableIds.push(p.id));
    if (availableIds.includes(activeFolderPageId)) return;
    const nextId = availableIds[0] || "tasks";
    setActiveFolderPageId(nextId);
    if (nextId === "habits" || nextId === "courses") setFolderSwipePage(nextId);
  }, [activeFolderId, activeFolderPageId, coreFolderPages, folderPages]);

  useEffect(() => {
    if (!loaded || cleanedLegacyDefaultsRef.current) return;
    cleanedLegacyDefaultsRef.current = true;

    const legacyCourseIds = new Set(["oop", "mini-rag", "gen-ai", "ml", "dl", "langchain", "vlm"]);
    const legacyHabitIds = new Set(["prayer", "quran", "english", "workout", "sleep", "recovery"]);

    setCourseDefs(prev => {
      const src = Array.isArray(prev) ? prev : [];
      const filtered = src.filter(c => !legacyCourseIds.has(c.id));
      if (filtered.length === src.length) return prev;
      return filtered.length ? filtered : [...COURSES_BASE];
    });

    setHabitDefs(prev => {
      const src = Array.isArray(prev) ? prev : [];
      const filtered = src.filter(h => !legacyHabitIds.has(h.id));
      if (filtered.length === src.length) return prev;
      return filtered.length ? filtered : [...HABITS_BASE];
    });
  }, [loaded, setCourseDefs, setHabitDefs]);

  const allActiveCourses = COURSES.filter(c => !c.locked);
  const todayCourses = allActiveCourses.filter(c => !activeFolderScope || activeFolderScope.has(c.folderId || ROOT_MY_LIFE_ID));
  const totS = allActiveCourses.reduce((a, c) => a + c.sessions.length, 0);
  const donS = allActiveCourses.reduce((a, c) => a + (progress[c.id] || 0), 0);
  const ovPct = totS ? Math.round(donS / totS * 100) : 0;
  const recDays = Math.max(0, Math.floor((new Date(TODAY) - new Date(recStart || TODAY)) / (864e5)));
  const streakFn = hid => { let s = 0, d = new Date(); for (let i = 0; i < 365; i++) { const k = toDateKey(d); if ((habHist[k] || {})[hid]) { s++; d.setDate(d.getDate() - 1); } else break; } return s; };
  const last7 = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = toDateKey(d); const denom = Math.max(HABITS.length, 1); return { label: ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"][d.getDay()], pct: Math.round(HABITS.filter(h => (habHist[k] || {})[h.id]).length / denom * 100) }; });

  const syncPayload = useMemo(
    () => ({
      settings,
      icons,
      iconLibrary,
      courseDefs,
      habitDefs,
      folders,
      tasks,
      graphSettings,
      progress,
      subProg,
      habits,
      habHist,
      notes,
      recStart,
    }),
    [settings, icons, iconLibrary, courseDefs, habitDefs, folders, tasks, graphSettings, progress, subProg, habits, habHist, notes, recStart]
  );

  const cloudSetters = useMemo(
    () => ({
      setSettings,
      setIcons,
      setIconLibrary,
      setCourseDefs,
      setHabitDefs,
      setFolders,
      setTasks,
      setGraphSettings,
      setProgress,
      setSubProg,
      setHabits,
      setHabHist,
      setNotes,
      setRecStart,
    }),
    [setSettings, setIcons, setIconLibrary, setCourseDefs, setHabitDefs, setFolders, setTasks, setGraphSettings, setProgress, setSubProg, setHabits, setHabHist, setNotes, setRecStart]
  );

  const cloudSync = useCloudSync({
    user,
    ready: loaded,
    enabled: Boolean(user) && configured,
    payload: syncPayload,
    setters: cloudSetters,
  });

  const syncIcon = isDemoMode
    ? "💾"
    : cloudSync.status === "saving"
      ? "🔄"
      : cloudSync.status === "pulling"
        ? "☁️"
        : cloudSync.status === "error"
          ? "⚠️"
          : cloudSync.status === "synced"
            ? "✅"
            : "☁️";

  useEffect(() => {
    if (!taskCtxMenu) return;
    const close = () => { setTaskCtxMenu(null); setTaskCtxSubMenu(null); setTaskCtxCal(false); setTaskCtxConfirm(null); setTaskCtxCalMode(null); };
    const timer = setTimeout(() => document.addEventListener("click", close), 0);
    return () => { clearTimeout(timer); document.removeEventListener("click", close); };
  }, [taskCtxMenu]);
  useEffect(() => {
    if (!courseCtxMenu) return;
    const close = () => { setCourseCtxMenu(null); setCourseCtxMode(null); setCourseCtxInput(""); setCourseCtxCal(false); setCourseCtxCalMode(null); };
    const timer = setTimeout(() => document.addEventListener("click", close), 0);
    return () => { clearTimeout(timer); document.removeEventListener("click", close); };
  }, [courseCtxMenu]);
  useEffect(() => {
    if (!sessionCtxMenu) return;
    const close = () => { setSessionCtxMenu(null); setSessionCtxMode(null); };
    const timer = setTimeout(() => document.addEventListener("click", close), 0);
    return () => { clearTimeout(timer); document.removeEventListener("click", close); };
  }, [sessionCtxMenu]);

  if (authLoading || !loaded) return <div style={{ minHeight: "100vh", background: bg.bg, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
    <div style={{ width: 40, height: 40, border: `3px solid ${accent}`, borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
  </div>;

  const cs = { ...bg };
  const appIconBtnBase = { width: 38, height: 38, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 8, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 18, flexShrink: 0, transition: "all 0.15s" };
  const graphPrefs = { ...GRAPH_SETTINGS_DEFAULT, ...graphSettings };

  // Removed AuthGate blocker from here to make login optional
  if (false && !effectiveUser) {
    return <AuthGate configured={configured} signIn={signIn} error={authError} t={t} bg={cs} accent={accent} />;
  }

  const folderChildren = (pid) => folderChildrenMap.get(pid ?? null) || [];
  const selectedFolder = (folders || []).find(f => f.id === activeFolderId) || (folders || []).find(f => f.id === ROOT_MY_LIFE_ID) || null;
  const selectedFolderChildren = selectedFolder ? folderChildren(selectedFolder.id) : [];
  const selectedFolderTaskIds = selectedFolder ? collectFolderScopeIds(selectedFolder.id) : null;
  const selectedFolderTasks = (tasks || [])
    .filter(task => !selectedFolderTaskIds || selectedFolderTaskIds.has(task.folderId))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  const selectedFolderHabits = HABITS.filter(h => !selectedFolderTaskIds || selectedFolderTaskIds.has(h.folderId || ROOT_MY_LIFE_ID));
  const selectedFolderCourses = COURSES.filter(c => !selectedFolderTaskIds || selectedFolderTaskIds.has(c.folderId || ROOT_MY_LIFE_ID));
  const folderCustomPages = (folderPages || []).filter(p => (p.folderId || ROOT_MY_LIFE_ID) === (activeFolderId || ROOT_MY_LIFE_ID));
  const folderViewPages = folderCustomPages;
  const hasHiddenCorePages = coreFolderPages?.habits?.enabled === false || coreFolderPages?.courses?.enabled === false;
  const currentFolderPage = folderViewPages.find(p => p.id === activeFolderPageId) || folderViewPages[0];
  const folderPageKey = `${activeFolderId || ROOT_MY_LIFE_ID}__${activeFolderPageId}`;
  const folderPageList = folderPageItems[folderPageKey] || [];

  const addFolderCustomPage = (type = "tasks") => {
    const v = (newFolderPageName || "").trim();
    const pt = PAGE_TYPES.find(x => x.id === type) || PAGE_TYPES[0];
    const finalName = v || (isRTL ? pt.nameAr : pt.nameEn);
    const page = { 
      id: `page_${Date.now()}`, 
      name: finalName, 
      nameAr: pt.nameAr, 
      nameEn: pt.nameEn, 
      folderId: activeFolderId || ROOT_MY_LIFE_ID, 
      pageType: type 
    };
    setFolderPages(p => [...(p || []), page]);
    setActiveFolderPageId(page.id);
    setNewFolderPageName("");
  };

  const beginRenameFolderPage = (page) => {
    if (!page) return;
    setEditingPageId(page.id);
    setEditingPageName(page.name || "");
  };

  const commitRenameFolderPage = () => {
    const pid = editingPageId;
    const v = (editingPageName || "").trim();
    if (!pid || !v) return;
    if (pid === "habits" || pid === "courses") {
      const langKey = settings.lang === "ar" ? "nameAr" : "nameEn";
      setCoreFolderPages(prev => ({
        ...(prev || {}),
        [pid]: { ...(prev?.[pid] || CORE_FOLDER_PAGES_DEFAULT[pid]), [langKey]: v },
      }));
    } else {
      setFolderPages(prev => (prev || []).map(p => p.id === pid ? { ...p, name: v } : p));
    }
    setEditingPageId(null);
    setEditingPageName("");
  };

  const cancelRenameFolderPage = () => {
    setEditingPageId(null);
    setEditingPageName("");
  };

  const deleteFolderCustomPage = (pageId) => {
    if (!pageId) return;
    const key = `${activeFolderId || ROOT_MY_LIFE_ID}__${pageId}`;
    setFolderPages(prev => (prev || []).filter(p => p.id !== pageId));
    setFolderPageItems(prev => {
      const next = { ...(prev || {}) };
      delete next[key];
      return next;
    });
    if (activeFolderPageId === pageId) {
      const remaining = folderCustomPages.filter(p => p.id !== pageId);
      const nextId = remaining[0]?.id || "";
      setActiveFolderPageId(nextId);
    }
  };

  const restoreCoreFolderPages = () => {
    setCoreFolderPages(prev => ({
      tasks: { ...(prev?.tasks || CORE_FOLDER_PAGES_DEFAULT.tasks), enabled: true },
      habits: { ...(prev?.habits || CORE_FOLDER_PAGES_DEFAULT.habits), enabled: true },
      courses: { ...(prev?.courses || CORE_FOLDER_PAGES_DEFAULT.courses), enabled: true },
    }));
  };

  const addFolderPageItem = () => {
    const v = (folderPageItemInput || "").trim();
    if (!v) return;
    setFolderPageItems(p => ({
      ...(p || {}),
      [folderPageKey]: [{ 
        id: `fitem_${Date.now()}`, 
        text: v, 
        iconKey: "default", 
        color: accent,
        sessions: [{ name: "First Section", subs: [] }] 
      }, ...((p || {})[folderPageKey] || [])],
    }));
    setFolderPageItemInput("");
  };

  const deleteFolderPageItem = (itemId) => {
    setFolderPageItems(p => ({
      ...(p || {}),
      [folderPageKey]: (((p || {})[folderPageKey] || []).filter(x => x.id !== itemId)),
    }));
  };

  const startAddChildFolder = (parentId) => {
    setAddingChildForId(parentId);
    setNewChildFolderName("");
  };

  const commitAddChildFolder = () => {
    const parentId = addingChildForId;
    const v = (newChildFolderName || "").trim();
    if (!parentId || !v) return;
    addFolder(v, parentId);
    setAddingChildForId(null);
    setNewChildFolderName("");
  };

  const cancelAddChildFolder = () => {
    setAddingChildForId(null);
    setNewChildFolderName("");
  };

  const onHabitsTouchStart = (e) => {
    if (!e.touches?.length) return;
    habitSwipeStartRef.current = e.touches[0].clientX;
  };
  const onHabitsTouchEnd = (e) => {
    if (habitSwipeStartRef.current == null || !e.changedTouches?.length) return;
    const dx = e.changedTouches[0].clientX - habitSwipeStartRef.current;
    habitSwipeStartRef.current = null;
    if (dx > 55 && coreFolderPages?.courses?.enabled !== false) {
      setFolderSwipePage("courses");
      setActiveFolderPageId("courses");
    } else if (dx < -55 && coreFolderPages?.habits?.enabled !== false) {
      setFolderSwipePage("habits");
      setActiveFolderPageId("habits");
    }
  };

  const renderFolderTree = (parentId = null, depth = 0) => folderChildren(parentId).map(f => {
    const children = folderChildren(f.id);
    const open = !folderCollapsed[f.id];
    const isEditing = editingFolderId === f.id;
    return (
      <div key={f.id} style={{ marginBottom: 6 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 8px", borderRadius: 8, background: cs.surface, border: `1px solid ${cs.border}`, marginLeft: depth * 12 }}>
          <button onClick={() => setFolderCollapsed(p => ({ ...p, [f.id]: !(p?.[f.id]) }))} style={{ width: 20, height: 20, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer" }}>{children.length ? (open ? "▾" : "▸") : "•"}</button>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: f.color, display: "inline-block" }} />
          {isEditing ? (
            <input
              autoFocus
              value={editingFolderName}
              onChange={e => setEditingFolderName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }}
              style={{ flex: 1, background: cs.card, border: `1px solid ${accent}`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }}
            />
          ) : (
            <button onClick={() => { setActiveFolderId(f.id); setTab("folder"); setFolderSidebarOpen(false); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: activeFolderId === f.id ? accent : cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", padding: 0, fontWeight: activeFolderId === f.id ? 700 : 500 }}>{f.name}</button>
          )}
          <button onClick={() => startAddChildFolder(f.id)} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer" }}>+</button>
          {isEditing ? (
            <>
              <button onClick={commitFolderRename} style={{ width: 24, height: 22, borderRadius: 6, border: `1px solid ${accent}`, background: accent + "22", color: accent, cursor: "pointer", fontSize: 11 }}>✓</button>
              <button onClick={cancelFolderRename} style={{ width: 24, height: 22, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer", fontSize: 11 }}>✕</button>
            </>
          ) : (
            <button onClick={() => beginFolderRename(f)} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer" }}>✎</button>
          )}
          {f.id !== ROOT_MY_LIFE_ID && <button onClick={() => deleteFolder(f.id)} style={{ width: 22, height: 22, borderRadius: 6, border: "1px solid #7f1d1d", background: "#7f1d1d22", color: "#ef4444", cursor: "pointer" }}>×</button>}
        </div>
        {addingChildForId === f.id && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr auto auto", gap: 6, marginTop: 6, marginLeft: depth * 12 }}>
            <input
              autoFocus
              value={newChildFolderName}
              onChange={e => setNewChildFolderName(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") commitAddChildFolder(); if (e.key === "Escape") cancelAddChildFolder(); }}
              placeholder={settings.lang === "ar" ? "اسم فولدر فرعي" : "Subfolder name"}
              style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "6px 8px", color: cs.text, fontSize: 11, outline: "none" }}
            />
            <button onClick={commitAddChildFolder} style={{ border: `1px solid ${accent}`, background: accent + "22", color: accent, borderRadius: 7, padding: "0 10px", fontSize: 11, cursor: "pointer", fontWeight: 700 }}>Add</button>
            <button onClick={cancelAddChildFolder} style={{ border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, borderRadius: 7, padding: "0 10px", fontSize: 11, cursor: "pointer" }}>×</button>
          </div>
        )}
        {open && children.length > 0 && <div style={{ marginTop: 6 }}>{renderFolderTree(f.id, depth + 1)}</div>}
      </div>
    );
  });

  const priorityColorMap = { low: "#64748b", medium: "#f59e0b", high: "#ef4444" };
  const quickUpcomingTasks = (tasks || [])
    .filter(x => !x.done && x.dueDate && x.dueDate >= todayDateKey)
    .filter(x => !activeFolderScope || activeFolderScope.has(x.folderId || ROOT_MY_LIFE_ID))
    .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""))
    .slice(0, 12);
  const quickUpcomingTaskIds = new Set(quickUpcomingTasks.map(t => t.id));
  const quickRecentTasks = (tasks || [])
    .filter(x => !activeFolderScope || activeFolderScope.has(x.folderId || ROOT_MY_LIFE_ID))
    .filter(x => !quickUpcomingTaskIds.has(x.id))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    .slice(0, 12);

  const patchSidebarTask = (patch) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => task.id === selectedTaskForSidebar.id ? { ...task, ...patch } : task));
  };

  const toggleSidebarTaskDone = () => {
    if (!selectedTaskForSidebar) return;
    const nextDone = !selectedTaskForSidebar.done;
    patchSidebarTask({
      done: nextDone,
      completedOn: nextDone ? TODAY : null,
      completedAt: nextDone ? Date.now() : null,
    });
  };

  const pinSidebarTask = () => {
    if (!selectedTaskForSidebar) return;
    patchSidebarTask({ pinned: !selectedTaskForSidebar.pinned });
  };

  const duplicateSidebarTask = () => {
    if (!selectedTaskForSidebar) return;
    const copy = { ...selectedTaskForSidebar, id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, done: false, completedOn: null, completedAt: null, createdAt: Date.now() };
    setTasks(prev => [copy, ...(prev || [])]);
    setSidebarSelection({ type: "task", id: copy.id });
  };

  const deleteSidebarTask = () => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).filter(task => task.id !== selectedTaskForSidebar.id));
    setSidebarSelection({ type: null, id: null });
  };

  const toggleSidebarSubtask = (subId) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: toggleSubDeep(task.subtasks, subId) };
    }));
  };

  const removeSidebarSubtask = (subId) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: removeSubDeep(task.subtasks, subId) };
    }));
  };

  const addSidebarSubtask = (parentSubId) => {
    const clean = (sidebarTaskSubInput || "").trim();
    if (!clean || !selectedTaskForSidebar) return;
    const newSub = { id: makeSubId(), title: clean, done: false, subtasks: [], note: "", dueDate: "", priority: "none" };
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: addSubDeep(task.subtasks, parentSubId || null, newSub) };
    }));
    setSidebarTaskSubInput("");
    _addSubParent = null;
  };

  const toggleSidebarSubCollapse = (subId) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: toggleCollapseDeep(task.subtasks, subId) };
    }));
  };

  const patchSidebarSubtask = (subId, patch) => {
    if (!selectedTaskForSidebar) return;
    setTasks(prev => (prev || []).map(task => {
      if (task.id !== selectedTaskForSidebar.id) return task;
      return { ...task, subtasks: patchSubDeep(task.subtasks, subId, patch) };
    }));
  };

  /* ═══ TASK CONTEXT MENU (three-dot) ═══ */
  const openTaskCtxMenu = (e, taskId) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setTaskCtxMenu({ id: taskId, x: rect.left, y: rect.bottom + 4 });
    setTaskCtxSubMenu(null);
    setTaskCtxCal(false);
    setTaskCtxConfirm(null);
    setTaskCtxCalMode(null);
    setTaskCtxCalMonth(new Date());
  };
  const renderTaskCtxMenu = () => {
    if (!taskCtxMenu) return null;
    const task = (tasks || []).find(t => t.id === taskCtxMenu.id);
    if (!task) return null;
    const isAr = settings.lang === "ar";
    const menuW = taskCtxCal ? 500 : 240;
    const left = Math.min(taskCtxMenu.x, window.innerWidth - menuW - 12);
    const top = Math.min(taskCtxMenu.y, window.innerHeight - 520);
    const itemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "background 0.12s" };
    const dangerStyle = { ...itemStyle, color: "#ef4444" };
    const subMenuStyle = { position: "absolute", left: "100%", top: 0, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: 4, minWidth: 180, boxShadow: "0 8px 24px #0006", zIndex: 210 };
    const priorities = ["high", "medium", "low", "none"];
    const priColors = { high: "#ef4444", medium: "#f59e0b", low: "#3b82f6", none: cs.muted };
    const priLabels = { high: isAr ? "عالية" : "High", medium: isAr ? "متوسطة" : "Medium", low: isAr ? "منخفضة" : "Low", none: isAr ? "بدون" : "None" };
    const sectionLabel = (txt) => (<div style={{ padding: "6px 14px 2px", fontSize: 11, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{txt}</div>);
    const divider = () => (<div style={{ height: 1, background: cs.border + "44", margin: "4px 10px" }} />);
    /* Calendar builder */
    const buildCal = () => {
      const m = taskCtxCalMonth;
      const yr = m.getFullYear(), mo = m.getMonth();
      const firstDay = new Date(yr, mo, 1).getDay();
      const daysInMonth = new Date(yr, mo + 1, 0).getDate();
      const daysInPrevMonth = new Date(yr, mo, 0).getDate();
      const todayKey = toDateKey();
      const selKey = task.dueDate || "";
      const weeks = [];
      let day = 1 - firstDay;
      for (let w = 0; w < 6; w++) {
        const row = [];
        for (let d = 0; d < 7; d++, day++) {
          const isCurrentMonth = day >= 1 && day <= daysInMonth;
          const displayDay = day < 1 ? daysInPrevMonth + day : day > daysInMonth ? day - daysInMonth : day;
          const dateKey = isCurrentMonth ? `${yr}-${String(mo + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
          const isToday = dateKey === todayKey;
          const isSel = !!dateKey && dateKey === selKey;
          row.push({ displayDay, dateKey, isCurrentMonth, isToday, isSel });
        }
        weeks.push(row);
        if (day > daysInMonth) break;
      }
      return weeks;
    };
    const monthLabel = taskCtxCalMonth.toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "short", year: "numeric" });
    const dayNames = isAr ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["S", "M", "T", "W", "T", "F", "S"];
    return (
      <div onClick={e => e.stopPropagation()} style={{ position: "fixed", left, top, display: "flex", zIndex: 200 }}>
        {/* ── Left panel: menu items ── */}
        <div style={{ width: 240, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: taskCtxCal ? "14px 0 0 14px" : "14px", padding: "6px 0", boxShadow: taskCtxCal ? "none" : "0 12px 40px #000a", maxHeight: "80vh", overflowY: "auto" }}>
          {/* Date row */}
          {sectionLabel(isAr ? "التاريخ" : "Date")}
          <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px 6px" }}>
            <button onClick={() => { moveTaskToDate(task.id, toDateKey()); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: task.dueDate === toDateKey() ? accent + "22" : "transparent", color: task.dueDate === toDateKey() ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "اليوم" : "Today"}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" /></svg>
            </button>
            <button onClick={() => { const tmrw = new Date(); tmrw.setDate(tmrw.getDate() + 1); moveTaskToDate(task.id, tmrw.toISOString().slice(0, 10)); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "غداً" : "Tomorrow"}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 18a5 5 0 0 0-10 0" /><line x1="12" y1="9" x2="12" y2="2" /><line x1="4.22" y1="10.22" x2="5.64" y2="11.64" /><line x1="1" y1="18" x2="3" y2="18" /><line x1="21" y1="18" x2="23" y2="18" /><line x1="18.36" y1="11.64" x2="19.78" y2="10.22" /></svg>
            </button>
            <button onClick={() => { const nw = new Date(); const day = nw.getDay(); const diff = day === 0 ? 1 : (8 - day); nw.setDate(nw.getDate() + diff); moveTaskToDate(task.id, nw.toISOString().slice(0, 10)); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "الأسبوع القادم" : "Next Week"}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
            </button>
            <button onClick={() => { setTaskCtxCal(c => !c); if (!taskCtxCal && task.dueDate) { const d = new Date(task.dueDate + "T00:00:00"); if (!isNaN(d)) setTaskCtxCalMonth(d); } }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${taskCtxCal ? accent : cs.border}`, background: taskCtxCal ? accent + "22" : "transparent", color: taskCtxCal ? accent : cs.text, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={isAr ? "تقويم" : "Calendar"}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><rect x="7" y="14" width="4" height="4" rx="0.5" /></svg>
            </button>
          </div>
          {divider()}
          {/* Priority row */}
          {sectionLabel(isAr ? "الأولوية" : "Priority")}
          <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px 6px" }}>
            {priorities.map(p => (
              <button key={p} onClick={() => { setTasks(prev => (prev || []).map(x => x.id === task.id ? { ...x, priority: p } : x)); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${task.priority === p ? priColors[p] : cs.border}`, background: task.priority === p ? priColors[p] + "18" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={priLabels[p]}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill={task.priority === p ? priColors[p] : "none"} stroke={priColors[p]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>
              </button>
            ))}
          </div>
          {divider()}
          {/* Menu items */}
          <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { setTaskCtxMenu(null); setSidebarSelection({ type: "task", id: task.id }); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            <span>{isAr ? "إضافة مهمة فرعية" : "Add Subtask"}</span>
          </button>
          <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { pinTask(task.id); setTaskCtxMenu(null); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill={task.pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="17" x2="12" y2="22" /><path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24z" /></svg>
            <span>{task.pinned ? (isAr ? "إلغاء التثبيت" : "Unpin") : (isAr ? "تثبيت" : "Pin")}</span>
          </button>
          <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { setTaskStatus(task.id, "wontdo"); setTaskCtxMenu(null); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="4.93" y1="4.93" x2="19.07" y2="19.07" /></svg>
            <span>{isAr ? "لن أفعل" : "Won't Do"}</span>
          </button>
          {divider()}
          {/* Move to folder */}
          <div style={{ position: "relative" }} onMouseEnter={() => setTaskCtxSubMenu("move")} onMouseLeave={() => setTaskCtxSubMenu(null)}>
            <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg><span>{isAr ? "نقل إلى" : "Move to"}</span></span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg></button>
            {taskCtxSubMenu === "move" && (
              <div style={subMenuStyle}>
                {(folders || []).filter(f => f.id !== task.folderId).slice(0, 15).map(f => (
                  <button key={f.id} onClick={() => { setTasks(prev => (prev || []).map(x => x.id === task.id ? { ...x, folderId: f.id } : x)); setTaskCtxMenu(null); }} style={itemStyle}>
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color || accent, flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{f.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* Tags */}
          <div style={{ position: "relative" }} onMouseEnter={() => setTaskCtxSubMenu("tags")} onMouseLeave={() => setTaskCtxSubMenu(null)}>
            <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></svg><span>{isAr ? "الوسوم" : "Tags"}</span></span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg></button>
            {taskCtxSubMenu === "tags" && (
              <div style={subMenuStyle}>
                {allTagEntries.length === 0 && <div style={{ padding: isMobile ? "12px 14px" : "8px 10px", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted }}>{isAr ? "لا توجد وسوم" : "No tags"}</div>}
                {[...new Set(allTagEntries)].slice(0, 15).map(tag => {
                  const has = (task.tags || []).includes(tag);
                  return (
                    <button key={tag} onClick={() => { setTasks(prev => (prev || []).map(x => { if (x.id !== task.id) return x; const tgs = x.tags || []; return { ...x, tags: has ? tgs.filter(tg => tg !== tag) : [...tgs, tag] }; })); }} style={itemStyle}>
                      <span style={{ width: 14, textAlign: "center", fontSize: isMobile ? "var(--mob-font-base)" : 12, color: has ? accent : cs.muted }}>{has ? "✓" : ""}</span>
                      <span>#{tag}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          {divider()}
          {/* Start Focus */}
          {settings.ctxStartFocus !== false && <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { setTab("pomodoro"); setTaskCtxMenu(null); }} style={{ ...itemStyle, justifyContent: "space-between" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg><span>{isAr ? "بدء التركيز" : "Start Focus"}</span></span><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg></button>}
          {/* Duplicate */}
          <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { duplicateTask(task); setTaskCtxMenu(null); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
            <span>{isAr ? "تكرار" : "Duplicate"}</span>
          </button>
          {/* Copy Info */}
          {settings.ctxCopyInfo !== false && <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { const info = `${task.title}${task.dueDate ? `\n📅 ${task.dueDate}` : ""}${task.note ? `\n${task.note}` : ""}`; navigator.clipboard.writeText(info).catch(() => { }); setTaskCtxMenu(null); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
            <span>{isAr ? "نسخ الرابط" : "Copy Link"}</span>
          </button>}
          {/* Convert to Note */}
          {settings.ctxConvertNote !== false && <button onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => { setNotes(prev => { const store = (prev && typeof prev === "object" && !Array.isArray(prev) && Array.isArray(prev.notes)) ? prev : { version: 2, folders: prev?.folders || [{ id: "notes_root", name: "All Notes", parentId: null, createdAt: new Date().toISOString().slice(0, 10) }], notes: Array.isArray(prev) ? prev : [] }; const newNote = { id: `note_${Date.now()}`, title: task.title, content: task.note || "", folderId: "notes_root", createdAt: new Date().toISOString().slice(0, 10), updatedAt: Date.now() }; return { ...store, notes: [newNote, ...store.notes] }; }); setTab("notes"); setTaskCtxMenu(null); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
            <span>{isAr ? "تحويل إلى ملاحظة" : "Convert to Note"}</span>
          </button>}
          {divider()}
          {/* Delete */}
          {taskCtxConfirm === "delete" ? (
            <div style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
              <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#ef4444", fontWeight: 600 }}>{isAr ? "هل أنت متأكد؟" : "Are you sure?"}</span>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => { deleteTask(task.id); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: "#ef4444", color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "نعم" : "Yes"}</button>
                <button onClick={() => setTaskCtxConfirm(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "لا" : "No"}</button>
              </div>
            </div>
          ) : (
            <button onMouseEnter={e => e.currentTarget.style.background = "#ef444418"} onMouseLeave={e => e.currentTarget.style.background = "transparent"} onClick={() => setTaskCtxConfirm("delete")} style={dangerStyle}>
              <TrashIcon size={16} color="#ef4444" />
              <span>{isAr ? "حذف" : "Delete"}</span>
            </button>
          )}
        </div>
        {/* ── Right panel: calendar ── */}
        {taskCtxCal && (
          <div style={{ width: 260, background: cs.card, borderLeft: `1px solid ${cs.border}`, border: `1px solid ${cs.border}`, borderRadius: "0 14px 14px 0", padding: "8px 0", boxShadow: "4px 12px 40px #000a", display: "flex", flexDirection: "column" }}>
            {/* Date / Duration tabs */}
            <div style={{ display: "flex", margin: "4px 12px 8px", borderRadius: 8, overflow: "hidden", border: `1px solid ${cs.border}` }}>
              <button style={{ flex: 1, padding: "7px 0", border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "التاريخ" : "Date"}</button>
              <button style={{ flex: 1, padding: "7px 0", border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 500 }}>{isAr ? "المدة" : "Duration"}</button>
            </div>
            {/* Month nav */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "2px 12px 6px" }}>
              <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 600, color: cs.text }}>{monthLabel}</span>
              <div style={{ display: "flex", gap: 4 }}>
                <button onClick={() => setTaskCtxCalMonth(prev => { const d = new Date(prev); d.setMonth(d.getMonth() - 1); return d; })} style={{ width: 26, height: 26, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, display: "flex", alignItems: "center", justifyContent: "center" }}>‹</button>
                <button onClick={() => setTaskCtxCalMonth(new Date())} style={{ width: 26, height: 26, borderRadius: "50%", border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>○</button>
                <button onClick={() => setTaskCtxCalMonth(prev => { const d = new Date(prev); d.setMonth(d.getMonth() + 1); return d; })} style={{ width: 26, height: 26, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, display: "flex", alignItems: "center", justifyContent: "center" }}>›</button>
              </div>
            </div>
            {/* Day names */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", padding: "0 8px", marginBottom: 2 }}>
              {dayNames.map((dn, i) => (<div key={i} style={{ textAlign: "center", fontSize: 11, color: cs.muted, fontWeight: 600, padding: "2px 0" }}>{dn}</div>))}
            </div>
            {/* Calendar grid */}
            <div style={{ padding: "0 8px", flex: 1 }}>
              {buildCal().map((week, wi) => (
                <div key={wi} style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 1 }}>
                  {week.map((cell, di) => {
                    const cellSz = 30;
                    return (
                      <button key={di} onClick={() => { if (cell.dateKey) { moveTaskToDate(task.id, cell.dateKey); setTaskCtxMenu(null); } }} style={{ width: cellSz, height: cellSz, display: "flex", alignItems: "center", justifyContent: "center", border: "none", borderRadius: cell.isSel ? "50%" : 6, background: cell.isSel ? accent : cell.isToday ? accent + "22" : "transparent", color: cell.isSel ? "#fff" : cell.isToday ? accent : cell.isCurrentMonth ? cs.text : cs.muted + "66", cursor: cell.isCurrentMonth ? "pointer" : "default", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: cell.isToday || cell.isSel ? 700 : 400, margin: "1px auto", transition: "background 0.12s" }}>{cell.displayDay}</button>
                    );
                  })}
                </div>
              ))}
            </div>
            {divider()}
            {/* ── Time / Reminder / Repeat / Timezone toggle buttons ── */}
            {taskCtxCalMode === null && (<>
              {/* Time */}
              <button onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setTaskCtxCalMode("time"); }} onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between", padding: "8px 14px" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg><span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{task.dueTime || ""}{task.dueTime ? " " : " "}{isAr ? "الوقت" : "Time"}</span></span>{task.dueTime ? <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: accent, fontWeight: 600 }}>{task.dueTime}</span> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>}</button>
              {/* Reminder */}
              <button onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setTaskCtxCalMode("reminder"); }} onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between", padding: "8px 14px" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg><span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "تذكير" : "Reminder"}</span></span>{task.reminder ? <span style={{ fontSize: 11, color: accent, fontWeight: 600, maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.reminder.daysAdvance || 0}{isAr ? "ي" : "d"} {task.reminder.remindTime || "09:00"}</span> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>}</button>
              {/* Repeat */}
              <button onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setTaskCtxCalMode("repeat"); }} onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between", padding: "8px 14px" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg><span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "تكرار" : "Repeat"}</span></span>{task.repeat ? <span style={{ fontSize: 11, color: accent, fontWeight: 600, maxWidth: 100, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.repeat.every}{task.repeat.unit === "day" ? (isAr ? "ي" : "d") : task.repeat.unit === "week" ? (isAr ? "أ" : "w") : (isAr ? "ش" : "m")}</span> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>}</button>
              {/* Timezone */}
              <button onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setTaskCtxCalMode("timezone"); }} onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"} style={{ ...itemStyle, justifyContent: "space-between", padding: "8px 14px" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg><span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "المنطقة الزمنية" : "Time Zone"}</span></span>{task.timezone && task.timezone.zone ? <span style={{ fontSize: 11, color: accent, fontWeight: 600 }}>{task.timezone.zone}</span> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>}</button>
            </>)}

            {/* ═══ TIME panel ═══ */}
            {taskCtxCalMode === "time" && (() => {
              const curTime = task.dueTime || "";
              return (<div onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }} style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, color: cs.text }}>{isAr ? "الوقت" : "Time"}</span>
                </div>
                <input type="time" defaultValue={curTime} onChange={e => updateTask(task.id, { dueTime: e.target.value })} style={{ width: "100%", padding: isMobile ? "12px 14px" : "8px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { updateTask(task.id, { dueTime: "" }); setTaskCtxCalMode(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "مسح" : "Clear"}</button>
                  <button onClick={() => setTaskCtxCalMode(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
                </div>
              </div>);
            })()}

            {/* ═══ REMINDER panel (TickTick-style) ═══ */}
            {taskCtxCalMode === "reminder" && (() => {
              const rem = task.reminder || { type: "day", daysAdvance: 1, remindTime: "09:00" };
              const remTypes = [{ k: "day", l: isAr ? "يوم" : "Day" }, { k: "date", l: isAr ? "تاريخ" : "Date" }];
              const previewDate = (() => { if (!task.dueDate) return isAr ? "(لا يوجد تاريخ)" : "(no date set)"; const d = new Date(task.dueDate + "T00:00:00"); d.setDate(d.getDate() - (rem.daysAdvance || 0)); return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); })();
              return (<div onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }} style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, color: cs.text }}>{isAr ? "تذكير" : "Reminder"}</span>
                </div>
                {/* Reminder type */}
                <select value={rem.type || "day"} onChange={e => updateTask(task.id, { reminder: { ...rem, type: e.target.value } })} style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", cursor: "pointer" }}>
                  {remTypes.map(rt => (<option key={rt.k} value={rt.k}>{rt.l}</option>))}
                </select>
                {/* Days in advance */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, whiteSpace: "nowrap" }}>{isAr ? "أيام مقدمًا" : "Days in advance"}</span>
                  <input type="number" min="0" max="365" value={rem.daysAdvance ?? 1} onChange={e => updateTask(task.id, { reminder: { ...rem, daysAdvance: Math.max(0, parseInt(e.target.value) || 0) } })} style={{ width: 56, padding: "6px 8px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", textAlign: "center" }} />
                </div>
                {/* Remind time */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, whiteSpace: "nowrap" }}>{isAr ? "ذكرني في" : "Remind me at"}</span>
                  <input type="time" value={rem.remindTime || "09:00"} onChange={e => updateTask(task.id, { reminder: { ...rem, remindTime: e.target.value } })} style={{ flex: 1, padding: "6px 8px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
                </div>
                {/* Preview */}
                <div style={{ padding: isMobile ? "12px 14px" : "8px 10px", borderRadius: 8, background: cs.surface || cs.bg, border: `1px solid ${cs.border}` }}>
                  <span style={{ fontSize: 11, color: cs.muted, lineHeight: 1.5 }}>{rem.daysAdvance || 0} {isAr ? "يوم مقدمًا، ذكرني في" : "day(s) ahead, Remind at"} {rem.remindTime || "09:00"} {isAr ? "في" : "on"} {previewDate}</span>
                </div>
                {/* Actions */}
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { updateTask(task.id, { reminder: null }); setTaskCtxCalMode(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "إلغاء" : "Cancel"}</button>
                  <button onClick={() => setTaskCtxCalMode(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
                </div>
              </div>);
            })()}

            {/* ═══ REPEAT panel (TickTick-style) ═══ */}
            {taskCtxCalMode === "repeat" && (() => {
              const rep = task.repeat || { mode: "byDue", every: 1, unit: "week", days: [] };
              const units = [{ k: "day", l: isAr ? "يوم" : "Day" }, { k: "week", l: isAr ? "أسبوع" : "Week" }, { k: "month", l: isAr ? "شهر" : "Month" }];
              const dayLabels = isAr ? ["أ", "إ", "ث", "أ", "خ", "ج", "س"] : ["S", "M", "T", "W", "T", "F", "S"];
              const dayKeys = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
              const toggleDay = d => { const cur = rep.days || []; const next = cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d]; updateTask(task.id, { repeat: { ...rep, days: next } }); };
              const summaryChip = (() => { const dayStr = (rep.days || []).map(d => dayLabels[dayKeys.indexOf(d)] || d).join(", "); if (rep.unit === "week" && (rep.days || []).length > 0) return `${isAr ? "أسبوعي في" : "Weekly on"} ${dayStr}`; if (rep.unit === "day") return `${isAr ? "كل" : "Every"} ${rep.every} ${isAr ? "يوم" : "day(s)"}`; return `${isAr ? "كل" : "Every"} ${rep.every} ${rep.unit === "week" ? (isAr ? "أسبوع" : "week(s)") : (isAr ? "شهر" : "month(s)")}`; })();
              return (<div onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }} style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, color: cs.text }}>{isAr ? "تكرار" : "Repeat"}</span>
                </div>
                {/* Summary chip */}
                {task.repeat && <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 20, background: accent + "22", border: `1px solid ${accent}44` }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: accent, fontWeight: 600 }}>{summaryChip}</span>
                  <button onClick={() => updateTask(task.id, { repeat: null })} style={{ width: 18, height: 18, borderRadius: "50%", border: "none", background: accent + "33", color: accent, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>×</button>
                </div>}
                {/* Mode select */}
                <select value={rep.mode || "byDue"} onChange={e => updateTask(task.id, { repeat: { ...rep, mode: e.target.value } })} style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", cursor: "pointer" }}>
                  <option value="byDue">{isAr ? "حسب تاريخ الاستحقاق" : "By Due Dates"}</option>
                  <option value="byComplete">{isAr ? "حسب تاريخ الإنجاز" : "By Completion"}</option>
                </select>
                {/* Every X unit */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, whiteSpace: "nowrap" }}>{isAr ? "كل" : "Every"}</span>
                  <input type="number" min="1" max="99" value={rep.every ?? 1} onChange={e => updateTask(task.id, { repeat: { ...rep, every: Math.max(1, parseInt(e.target.value) || 1) } })} style={{ width: 48, padding: "6px 8px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", textAlign: "center" }} />
                  <select value={rep.unit || "week"} onChange={e => updateTask(task.id, { repeat: { ...rep, unit: e.target.value } })} style={{ flex: 1, padding: "7px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", cursor: "pointer" }}>
                    {units.map(u => (<option key={u.k} value={u.k}>{u.l}</option>))}
                  </select>
                </div>
                {/* Day-of-week toggles (only for week unit) */}
                {rep.unit === "week" && <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                  {dayLabels.map((dl, i) => {
                    const active = (rep.days || []).includes(dayKeys[i]); return (
                      <button key={i} onClick={() => toggleDay(dayKeys[i])} style={{ width: 30, height: 30, borderRadius: "50%", border: active ? `2px solid ${accent}` : `1px solid ${cs.border}`, background: active ? accent + "22" : "transparent", color: active ? accent : cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: active ? 700 : 500, display: "flex", alignItems: "center", justifyContent: "center" }}>{dl}</button>
                    );
                  })}
                </div>}
                {/* Actions */}
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { updateTask(task.id, { repeat: null }); setTaskCtxCalMode(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "إلغاء" : "Cancel"}</button>
                  <button onClick={() => setTaskCtxCalMode(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
                </div>
              </div>);
            })()}

            {/* ═══ TIMEZONE panel ═══ */}
            {taskCtxCalMode === "timezone" && (() => {
              const tz = task.timezone || { mode: "fixed", zone: Intl.DateTimeFormat().resolvedOptions().timeZone };
              const commonZones = [
                { v: "Africa/Cairo", l: "Cairo, GMT+2" }, { v: "Asia/Riyadh", l: "Riyadh, GMT+3" }, { v: "Asia/Dubai", l: "Dubai, GMT+4" },
                { v: "Europe/London", l: "London, GMT+0" }, { v: "Europe/Paris", l: "Paris, GMT+1" }, { v: "Europe/Berlin", l: "Berlin, GMT+1" },
                { v: "America/New_York", l: "New York, GMT-5" }, { v: "America/Chicago", l: "Chicago, GMT-6" },
                { v: "America/Los_Angeles", l: "Los Angeles, GMT-8" }, { v: "Asia/Tokyo", l: "Tokyo, GMT+9" },
                { v: "Asia/Shanghai", l: "Shanghai, GMT+8" }, { v: "Asia/Kolkata", l: "Kolkata, GMT+5:30" },
                { v: "Australia/Sydney", l: "Sydney, GMT+11" }, { v: "Pacific/Auckland", l: "Auckland, GMT+13" }
              ];
              return (<div onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }} style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, color: cs.text }}>{isAr ? "المنطقة الزمنية" : "Time Zone"}</span>
                </div>
                {/* Fixed Time Zone radio */}
                <label onClick={() => updateTask(task.id, { timezone: { ...tz, mode: "fixed" } })} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "6px 0" }}>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${tz.mode === "fixed" ? accent : cs.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {tz.mode === "fixed" && <span style={{ width: 10, height: 10, borderRadius: "50%", background: accent }} />}
                  </span>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.text, fontWeight: 500 }}>{isAr ? "منطقة زمنية ثابتة" : "Fixed Time Zone"}</span>
                </label>
                {tz.mode === "fixed" && <select value={tz.zone || "Africa/Cairo"} onChange={e => updateTask(task.id, { timezone: { ...tz, zone: e.target.value } })} style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none", cursor: "pointer", marginTop: -4 }}>
                  {commonZones.map(z => (<option key={z.v} value={z.v}>{z.l}</option>))}
                </select>}
                {/* Floating Time radio */}
                <label onClick={() => updateTask(task.id, { timezone: { ...tz, mode: "floating" } })} style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer", padding: "6px 0" }}>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${tz.mode === "floating" ? accent : cs.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2 }}>
                    {tz.mode === "floating" && <span style={{ width: 10, height: 10, borderRadius: "50%", background: accent }} />}
                  </span>
                  <div>
                    <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.text, fontWeight: 500 }}>{isAr ? "وقت عائم" : "Floating Time"}</span>
                    <div style={{ fontSize: 11, color: cs.muted, marginTop: 2, lineHeight: 1.4 }}>{isAr ? "يظل الوقت كما هو بغض النظر عن المنطقة الزمنية" : "Time stays the same regardless of time zone"}</div>
                  </div>
                </label>
                {/* Actions */}
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { updateTask(task.id, { timezone: null }); setTaskCtxCalMode(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "إلغاء" : "Cancel"}</button>
                  <button onClick={() => setTaskCtxCalMode(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
                </div>
              </div>);
            })()}
            {divider()}
            {/* Clear / OK */}
            <div style={{ display: "flex", gap: 8, padding: "8px 12px" }}>
              <button onClick={() => { updateTask(task.id, { dueDate: "", dueTime: "", reminder: null, repeat: null, timezone: null }); setTaskCtxMenu(null); }} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "مسح" : "Clear"}</button>
              <button onClick={() => setTaskCtxMenu(null)} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const openCourseCtxMenu = (e, courseId) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setCourseCtxMenu({ id: courseId, x: rect.left, y: rect.bottom + 4 });
    setCourseCtxMode(null);
    setCourseCtxInput("");
    setCourseCtxCal(false);
    setCourseCtxCalMode(null);
    setCourseCtxCalMonth(new Date());
  };
  const renderCourseCtxMenu = () => {
    if (!courseCtxMenu) return null;
    const course = (courseDefs || []).find(c => c.id === courseCtxMenu.id);
    if (!course) return null;
    const isAr = settings.lang === "ar";
    const totalW = courseCtxCal ? 500 : 260;
    const left = Math.min(courseCtxMenu.x, window.innerWidth - totalW - 12);
    const top = Math.min(courseCtxMenu.y, window.innerHeight - 520);
    const itemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "background 0.12s" };
    const dangerStyle = { ...itemStyle, color: "#ef4444" };
    const done = progress[course.id] || 0;
    const total = course.sessions.length;
    const pct = total ? Math.round(done / total * 100) : 0;
    const closeCM = () => { setCourseCtxMenu(null); setCourseCtxMode(null); setCourseCtxInput(""); setCourseCtxCal(false); setCourseCtxCalMode(null); };
    const divider = () => (<div style={{ height: 1, background: cs.border + "44", margin: "4px 10px" }} />);
    const hoverIn = e => { e.currentTarget.style.background = cs.surface; };
    const hoverOut = e => { e.currentTarget.style.background = "transparent"; };
    /* Calendar builder */
    const buildCourseCal = () => {
      const m = courseCtxCalMonth;
      const yr = m.getFullYear(), mo = m.getMonth();
      const firstDay = new Date(yr, mo, 1).getDay();
      const daysInMonth = new Date(yr, mo + 1, 0).getDate();
      const daysInPrevMonth = new Date(yr, mo, 0).getDate();
      const todayKey = toDateKey();
      const selKey = course.startDate || "";
      const weeks = [];
      let day = 1 - firstDay;
      for (let w = 0; w < 6; w++) {
        const row = [];
        for (let d = 0; d < 7; d++, day++) {
          const isCurrentMonth = day >= 1 && day <= daysInMonth;
          const displayDay = day < 1 ? daysInPrevMonth + day : day > daysInMonth ? day - daysInMonth : day;
          const dateKey = isCurrentMonth ? `${yr}-${String(mo + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
          const isToday = dateKey === todayKey;
          const isSel = !!dateKey && dateKey === selKey;
          row.push({ displayDay, dateKey, isCurrentMonth, isToday, isSel });
        }
        weeks.push(row);
        if (day > daysInMonth) break;
      }
      return weeks;
    };
    const cMonthLabel = courseCtxCalMonth.toLocaleDateString(isAr ? "ar-EG" : "en-US", { month: "short", year: "numeric" });
    const dayNames = isAr ? ["ح", "ن", "ث", "ر", "خ", "ج", "س"] : ["S", "M", "T", "W", "T", "F", "S"];
    return (
      <div onClick={e => e.stopPropagation()} style={{ position: "fixed", left, top, display: "flex", zIndex: 200 }}>
        {/* ── Left panel: menu items ── */}
        <div style={{ width: 260, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: courseCtxCal ? "14px 0 0 14px" : "14px", padding: "6px 0", boxShadow: courseCtxCal ? "none" : "0 12px 40px #000a", maxHeight: "80vh", overflowY: "auto" }}>
          {/* Progress header */}
          <div style={{ padding: "8px 14px 8px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, fontWeight: 500 }}>{isAr ? "التقدم" : "Progress"}</span>
              <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: pct === 100 ? "#10b981" : accent, fontWeight: 700 }}>{done}/{total} ({pct}%)</span>
            </div>
            <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: pct === 100 ? "#10b981" : course.color || accent, borderRadius: 99, transition: "width .3s" }} />
            </div>
          </div>
          {divider()}

          {/* Priority */}
          {(() => { const sectionLabel2 = (txt) => (<div style={{ padding: "6px 14px 2px", fontSize: 11, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.5px" }}>{txt}</div>); const priorities = ["high", "medium", "low", "none"]; const priColors2 = { high: "#ef4444", medium: "#f59e0b", low: "#3b82f6", none: cs.muted }; const priLabels2 = { high: isAr ? "عالية" : "High", medium: isAr ? "متوسطة" : "Medium", low: isAr ? "منخفضة" : "Low", none: isAr ? "بدون" : "None" }; return (<>{sectionLabel2(isAr ? "الأولوية" : "Priority")}<div style={{ display: "flex", alignItems: "center", gap: 4, padding: "4px 10px 6px" }}>{priorities.map(p => (<button key={p} onClick={() => { setCourseDefs(prev => (prev || []).map(c => c.id === course.id ? { ...c, priority: course.priority === p ? null : p } : c)); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${course.priority === p ? priColors2[p] : cs.border}`, background: course.priority === p ? priColors2[p] + "18" : "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={priLabels2[p]}><svg width="16" height="16" viewBox="0 0 24 24" fill={course.priority === p ? priColors2[p] : "none"} stroke={priColors2[p]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg></button>))}</div></>); })()}
          {divider()}

          {/* Add Section */}
          {courseCtxMode === "addSection" ? (
            <div style={{ padding: "6px 10px", display: "flex", gap: 6 }}>
              <input
                autoFocus
                value={courseCtxInput}
                onChange={e => setCourseCtxInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && courseCtxInput.trim()) { addSessionToCourse(course.id, courseCtxInput.trim()); closeCM(); } if (e.key === "Escape") setCourseCtxMode(null); }}
                placeholder={isAr ? "اسم السكشن..." : "Section name..."}
                style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}`, borderRadius: 8, padding: isMobile ? "12px 14px" : "8px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }}
              />
              <button onClick={() => { if (courseCtxInput.trim()) { addSessionToCourse(course.id, courseCtxInput.trim()); closeCM(); } }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "0 14px", cursor: "pointer", fontWeight: 700, fontSize: 16 }}>+</button>
            </div>
          ) : (
            <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseCtxMode("addSection"); setCourseCtxInput(""); }} style={itemStyle}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
              <span>{isAr ? "إضافة سكشن" : "Add Section"}</span>
            </button>
          )}

          {/* Start Date - opens calendar */}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseCtxCal(c => !c); if (!courseCtxCal && course.startDate) { const d = new Date(course.startDate + "T00:00:00"); if (!isNaN(d)) setCourseCtxCalMonth(d); } }} style={{ ...itemStyle, justifyContent: "space-between" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
              <span>{isAr ? "تاريخ البدء" : "Start Date"}</span>
            </span>
            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: course.startDate ? accent : cs.muted, fontWeight: course.startDate ? 600 : 400 }}>{course.startDate || "—"}</span>
          </button>

          {divider()}

          {/* Open */}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setSidebarSelection({ type: "course", courseId: course.id }); setSidebarCourseExpSession(null); closeCM(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
            <span>{isAr ? "فتح" : "Open"}</span>
          </button>
          {/* Rename */}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { startCourseRename(course.id, course.name); closeCM(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
            <span>{isAr ? "إعادة تسمية" : "Rename"}</span>
          </button>

          {divider()}

          {/* Lock */}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, locked: !c.locked } : c)); closeCM(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{course.locked ? <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 9.9-1" /></> : <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>}</svg>
            <span>{course.locked ? (isAr ? "فتح القفل" : "Unlock") : (isAr ? "قفل" : "Lock")}</span>
          </button>

          {/* Reset Progress */}
          {courseCtxMode === "confirmReset" ? (
            <div style={{ padding: "6px 10px" }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#f59e0b", marginBottom: 6, fontWeight: 600, textAlign: "center" }}>{isAr ? "هل تريد إعادة تعيين التقدم؟" : "Reset all progress?"}</div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => { setProgress(p => ({ ...p, [course.id]: 0 })); setSubProg(p => { const n = { ...p }; Object.keys(n).forEach(k => { if (k.startsWith(`${course.id}_`)) n[k] = 0; }); return n; }); closeCM(); }} style={{ flex: 1, background: "#f59e0b22", border: "1px solid #f59e0b", borderRadius: 8, color: "#f59e0b", padding: "7px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "نعم" : "Yes"}</button>
                <button onClick={() => setCourseCtxMode(null)} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "7px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "لا" : "No"}</button>
              </div>
            </div>
          ) : (
            <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => setCourseCtxMode("confirmReset")} style={itemStyle}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg>
              <span>{isAr ? "إعادة التقدم" : "Reset Progress"}</span>
            </button>
          )}

          {divider()}

          {/* Duplicate */}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { const dup = { ...course, id: `course_${Date.now()}`, name: course.name + " (copy)" }; setCourseDefs(p => [...p, dup]); closeCM(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
            <span>{isAr ? "تكرار" : "Duplicate"}</span>
          </button>
          {/* Copy Info */}
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { const info = `${course.name}\n${isAr ? "السكاشن" : "Sections"}: ${total}\n${isAr ? "التقدم" : "Progress"}: ${pct}%\n${course.sessions.map((s, i) => `${i + 1}. ${s.name}`).join("\n")}`; navigator.clipboard.writeText(info).catch(() => { }); closeCM(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
            <span>{isAr ? "نسخ المعلومات" : "Copy Info"}</span>
          </button>

          {divider()}

          {/* Delete */}
          {courseCtxMode === "confirmDelete" ? (
            <div style={{ padding: "6px 10px" }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#ef4444", marginBottom: 6, fontWeight: 600, textAlign: "center" }}>{isAr ? "هل تريد حذف هذا الكورس؟" : "Delete this course?"}</div>
              <div style={{ display: "flex", gap: 6 }}>
                <button onClick={() => { deleteCourse(course.id); closeCM(); }} style={{ flex: 1, background: "#7f1d1d44", border: "1px solid #ef4444", borderRadius: 8, color: "#ef4444", padding: "7px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "حذف" : "Delete"}</button>
                <button onClick={() => setCourseCtxMode(null)} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "7px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "إلغاء" : "Cancel"}</button>
              </div>
            </div>
          ) : (
            <button onMouseEnter={e => { e.currentTarget.style.background = "#ef444418"; }} onMouseLeave={hoverOut} onClick={() => setCourseCtxMode("confirmDelete")} style={dangerStyle}>
              <TrashIcon size={16} color="#ef4444" />
              <span>{isAr ? "حذف" : "Delete"}</span>
            </button>
          )}
        </div>

        {/* ── Right panel: calendar ── */}
        {courseCtxCal && (
          <div style={{ width: 260, background: cs.card, borderLeft: `1px solid ${cs.border}`, border: `1px solid ${cs.border}`, borderRadius: "0 14px 14px 0", padding: "8px 0", boxShadow: "4px 12px 40px #000a", display: "flex", flexDirection: "column" }}>
            {/* Month nav */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 12px 8px" }}>
              <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 600, color: cs.text }}>{cMonthLabel}</span>
              <div style={{ display: "flex", gap: 4 }}>
                <button onClick={() => setCourseCtxCalMonth(prev => { const d = new Date(prev); d.setMonth(d.getMonth() - 1); return d; })} style={{ width: 26, height: 26, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, display: "flex", alignItems: "center", justifyContent: "center" }}>‹</button>
                <button onClick={() => setCourseCtxCalMonth(new Date())} style={{ width: 26, height: 26, borderRadius: "50%", border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>○</button>
                <button onClick={() => setCourseCtxCalMonth(prev => { const d = new Date(prev); d.setMonth(d.getMonth() + 1); return d; })} style={{ width: 26, height: 26, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, display: "flex", alignItems: "center", justifyContent: "center" }}>›</button>
              </div>
            </div>
            {/* Day names */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", padding: "0 8px", marginBottom: 2 }}>
              {dayNames.map((dn, i) => (<div key={i} style={{ textAlign: "center", fontSize: 11, color: cs.muted, fontWeight: 600, padding: "2px 0" }}>{dn}</div>))}
            </div>
            {/* Calendar grid */}
            <div style={{ padding: "0 8px", flex: 1 }}>
              {buildCourseCal().map((week, wi) => (
                <div key={wi} style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 1 }}>
                  {week.map((cell, di) => (
                    <button key={di} onClick={() => { if (cell.dateKey) { setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, startDate: cell.dateKey } : c)); } }} style={{ width: 30, height: 30, display: "flex", alignItems: "center", justifyContent: "center", border: "none", borderRadius: cell.isSel ? "50%" : 6, background: cell.isSel ? accent : cell.isToday ? accent + "22" : "transparent", color: cell.isSel ? "#fff" : cell.isToday ? accent : cell.isCurrentMonth ? cs.text : cs.muted + "66", cursor: cell.isCurrentMonth ? "pointer" : "default", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: cell.isToday || cell.isSel ? 700 : 400, margin: "1px auto", transition: "background 0.12s" }}>{cell.displayDay}</button>
                  ))}
                </div>
              ))}
            </div>
            {divider()}
            {/* ── Time / Reminder / Repeat / Timezone toggle buttons ── */}
            {courseCtxCalMode === null && (<>
              {/* Time */}
              <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setCourseCtxCalMode("time"); }} style={{ ...itemStyle, justifyContent: "space-between", padding: "8px 14px" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg><span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "الوقت" : "Time"}</span></span>{course.startTime ? <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: accent, fontWeight: 600 }}>{course.startTime}</span> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>}</button>
              {/* Reminder */}
              <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setCourseCtxCalMode("reminder"); }} style={{ ...itemStyle, justifyContent: "space-between", padding: "8px 14px" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg><span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "تذكير" : "Reminder"}</span></span>{course.reminder ? <span style={{ fontSize: 11, color: accent, fontWeight: 600 }}>{typeof course.reminder === "object" ? (course.reminder.daysAdvance || 0) + "d " + (course.reminder.remindTime || "09:00") : ({ 5: "5m", 15: "15m", 30: "30m", 60: "1h", 1440: "1d" }[course.reminder] || course.reminder)}</span> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>}</button>
              {/* Repeat */}
              <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setCourseCtxCalMode("repeat"); }} style={{ ...itemStyle, justifyContent: "space-between", padding: "8px 14px" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg><span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "تكرار" : "Repeat"}</span></span>{course.repeatSchedule ? <span style={{ fontSize: 11, color: accent, fontWeight: 600 }}>{typeof course.repeatSchedule === "object" ? `${course.repeatSchedule.every}${course.repeatSchedule.unit === "day" ? "d" : course.repeatSchedule.unit === "week" ? "w" : "m"}` : ({ daily: isAr ? "يومي" : "Daily", weekdays: isAr ? "أيام عمل" : "Weekdays", weekly: isAr ? "أسبوعي" : "Weekly", monthly: isAr ? "شهري" : "Monthly" }[course.repeatSchedule] || course.repeatSchedule)}</span> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>}</button>
              {/* Timezone */}
              <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); setCourseCtxCalMode("timezone"); }} style={{ ...itemStyle, justifyContent: "space-between", padding: "8px 14px" }}><span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg><span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "المنطقة الزمنية" : "Time Zone"}</span></span>{course.timezone && course.timezone.zone ? <span style={{ fontSize: 11, color: accent, fontWeight: 600 }}>{course.timezone.zone}</span> : <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={cs.muted} strokeWidth="2"><polyline points="9 18 15 12 9 6" /></svg>}</button>
            </>)}

            {/* ═══ TIME panel ═══ */}
            {courseCtxCalMode === "time" && (() => {
              const patchCourse = patch => setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, ...patch } : c));
              return (<div onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }} style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, color: cs.text }}>{isAr ? "الوقت" : "Time"}</span>
                </div>
                <input type="time" value={course.startTime || ""} onChange={e => patchCourse({ startTime: e.target.value })} style={{ width: "100%", padding: isMobile ? "12px 14px" : "8px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", colorScheme: "dark" }} />
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { patchCourse({ startTime: "" }); setCourseCtxCalMode(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "مسح" : "Clear"}</button>
                  <button onClick={() => setCourseCtxCalMode(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
                </div>
              </div>);
            })()}

            {/* ═══ REMINDER panel (TickTick-style) ═══ */}
            {courseCtxCalMode === "reminder" && (() => {
              const patchCourse = patch => setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, ...patch } : c));
              const rawRem = course.reminder;
              const rem = (rawRem && typeof rawRem === "object") ? rawRem : { type: "day", daysAdvance: 1, remindTime: "09:00" };
              const remTypes = [{ k: "day", l: isAr ? "يوم" : "Day" }, { k: "date", l: isAr ? "تاريخ" : "Date" }];
              const previewDate = (() => { if (!course.startDate) return isAr ? "(لا يوجد تاريخ)" : "(no date set)"; const d = new Date(course.startDate + "T00:00:00"); d.setDate(d.getDate() - (rem.daysAdvance || 0)); return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); })();
              return (<div onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }} style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></svg>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, color: cs.text }}>{isAr ? "تذكير" : "Reminder"}</span>
                </div>
                <select value={rem.type || "day"} onChange={e => patchCourse({ reminder: { ...rem, type: e.target.value } })} style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", cursor: "pointer" }}>
                  {remTypes.map(rt => (<option key={rt.k} value={rt.k}>{rt.l}</option>))}
                </select>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, whiteSpace: "nowrap" }}>{isAr ? "أيام مقدمًا" : "Days in advance"}</span>
                  <input type="number" min="0" max="365" value={rem.daysAdvance ?? 1} onChange={e => patchCourse({ reminder: { ...rem, daysAdvance: Math.max(0, parseInt(e.target.value) || 0) } })} style={{ width: 56, padding: "6px 8px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", textAlign: "center" }} />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, whiteSpace: "nowrap" }}>{isAr ? "ذكرني في" : "Remind me at"}</span>
                  <input type="time" value={rem.remindTime || "09:00"} onChange={e => patchCourse({ reminder: { ...rem, remindTime: e.target.value } })} style={{ flex: 1, padding: "6px 8px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
                </div>
                <div style={{ padding: isMobile ? "12px 14px" : "8px 10px", borderRadius: 8, background: cs.surface || cs.bg, border: `1px solid ${cs.border}` }}>
                  <span style={{ fontSize: 11, color: cs.muted, lineHeight: 1.5 }}>{rem.daysAdvance || 0} {isAr ? "يوم مقدمًا، ذكرني في" : "day(s) ahead, Remind at"} {rem.remindTime || "09:00"} {isAr ? "في" : "on"} {previewDate}</span>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { patchCourse({ reminder: null }); setCourseCtxCalMode(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "إلغاء" : "Cancel"}</button>
                  <button onClick={() => setCourseCtxCalMode(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
                </div>
              </div>);
            })()}

            {/* ═══ REPEAT panel (TickTick-style) ═══ */}
            {courseCtxCalMode === "repeat" && (() => {
              const patchCourse = patch => setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, ...patch } : c));
              const rawRep = course.repeatSchedule;
              const rep = (rawRep && typeof rawRep === "object") ? rawRep : { mode: "byDue", every: 1, unit: "week", days: [] };
              const units = [{ k: "day", l: isAr ? "يوم" : "Day" }, { k: "week", l: isAr ? "أسبوع" : "Week" }, { k: "month", l: isAr ? "شهر" : "Month" }];
              const dayLabels2 = isAr ? ["أ", "إ", "ث", "أ", "خ", "ج", "س"] : ["S", "M", "T", "W", "T", "F", "S"];
              const dayKeys2 = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
              const toggleDay2 = d => { const cur = rep.days || []; const next = cur.includes(d) ? cur.filter(x => x !== d) : [...cur, d]; patchCourse({ repeatSchedule: { ...rep, days: next } }); };
              const summaryChip2 = (() => { const dayStr = (rep.days || []).map(d => dayLabels2[dayKeys2.indexOf(d)] || d).join(", "); if (rep.unit === "week" && (rep.days || []).length > 0) return `${isAr ? "أسبوعي في" : "Weekly on"} ${dayStr}`; if (rep.unit === "day") return `${isAr ? "كل" : "Every"} ${rep.every} ${isAr ? "يوم" : "day(s)"}`; return `${isAr ? "كل" : "Every"} ${rep.every} ${rep.unit === "week" ? (isAr ? "أسبوع" : "week(s)") : (isAr ? "شهر" : "month(s)")}`; })();
              return (<div onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }} style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, color: cs.text }}>{isAr ? "تكرار" : "Repeat"}</span>
                </div>
                {(rawRep && typeof rawRep === "object") && <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 20, background: accent + "22", border: `1px solid ${accent}44` }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: accent, fontWeight: 600 }}>{summaryChip2}</span>
                  <button onClick={() => patchCourse({ repeatSchedule: null })} style={{ width: 18, height: 18, borderRadius: "50%", border: "none", background: accent + "33", color: accent, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>×</button>
                </div>}
                <select value={rep.mode || "byDue"} onChange={e => patchCourse({ repeatSchedule: { ...rep, mode: e.target.value } })} style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", cursor: "pointer" }}>
                  <option value="byDue">{isAr ? "حسب تاريخ الاستحقاق" : "By Due Dates"}</option>
                  <option value="byComplete">{isAr ? "حسب تاريخ الإنجاز" : "By Completion"}</option>
                </select>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, whiteSpace: "nowrap" }}>{isAr ? "كل" : "Every"}</span>
                  <input type="number" min="1" max="99" value={rep.every ?? 1} onChange={e => patchCourse({ repeatSchedule: { ...rep, every: Math.max(1, parseInt(e.target.value) || 1) } })} style={{ width: 48, padding: "6px 8px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", textAlign: "center" }} />
                  <select value={rep.unit || "week"} onChange={e => patchCourse({ repeatSchedule: { ...rep, unit: e.target.value } })} style={{ flex: 1, padding: "7px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", cursor: "pointer" }}>
                    {units.map(u => (<option key={u.k} value={u.k}>{u.l}</option>))}
                  </select>
                </div>
                {rep.unit === "week" && <div style={{ display: "flex", gap: 4, justifyContent: "center" }}>
                  {dayLabels2.map((dl, i) => {
                    const active = (rep.days || []).includes(dayKeys2[i]); return (
                      <button key={i} onClick={() => toggleDay2(dayKeys2[i])} style={{ width: 30, height: 30, borderRadius: "50%", border: active ? `2px solid ${accent}` : `1px solid ${cs.border}`, background: active ? accent + "22" : "transparent", color: active ? accent : cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: active ? 700 : 500, display: "flex", alignItems: "center", justifyContent: "center" }}>{dl}</button>
                    );
                  })}
                </div>}
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { patchCourse({ repeatSchedule: null }); setCourseCtxCalMode(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "إلغاء" : "Cancel"}</button>
                  <button onClick={() => setCourseCtxCalMode(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
                </div>
              </div>);
            })()}

            {/* ═══ TIMEZONE panel ═══ */}
            {courseCtxCalMode === "timezone" && (() => {
              const patchCourse = patch => setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, ...patch } : c));
              const tz = course.timezone || { mode: "fixed", zone: Intl.DateTimeFormat().resolvedOptions().timeZone };
              const commonZones = [
                { v: "Africa/Cairo", l: "Cairo, GMT+2" }, { v: "Asia/Riyadh", l: "Riyadh, GMT+3" }, { v: "Asia/Dubai", l: "Dubai, GMT+4" },
                { v: "Europe/London", l: "London, GMT+0" }, { v: "Europe/Paris", l: "Paris, GMT+1" }, { v: "Europe/Berlin", l: "Berlin, GMT+1" },
                { v: "America/New_York", l: "New York, GMT-5" }, { v: "America/Chicago", l: "Chicago, GMT-6" },
                { v: "America/Los_Angeles", l: "Los Angeles, GMT-8" }, { v: "Asia/Tokyo", l: "Tokyo, GMT+9" },
                { v: "Asia/Shanghai", l: "Shanghai, GMT+8" }, { v: "Asia/Kolkata", l: "Kolkata, GMT+5:30" },
                { v: "Australia/Sydney", l: "Sydney, GMT+11" }, { v: "Pacific/Auckland", l: "Auckland, GMT+13" }
              ];
              return (<div onClick={e => { e.stopPropagation(); e.nativeEvent.stopImmediatePropagation(); }} style={{ padding: "8px 12px", display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, color: cs.text }}>{isAr ? "المنطقة الزمنية" : "Time Zone"}</span>
                </div>
                <label onClick={() => patchCourse({ timezone: { ...tz, mode: "fixed" } })} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", padding: "6px 0" }}>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${tz.mode === "fixed" ? accent : cs.border}`, display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {tz.mode === "fixed" && <span style={{ width: 10, height: 10, borderRadius: "50%", background: accent }} />}
                  </span>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.text, fontWeight: 500 }}>{isAr ? "منطقة زمنية ثابتة" : "Fixed Time Zone"}</span>
                </label>
                {tz.mode === "fixed" && <select value={tz.zone || "Africa/Cairo"} onChange={e => patchCourse({ timezone: { ...tz, zone: e.target.value } })} style={{ width: "100%", padding: "7px 10px", borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.bg, color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none", cursor: "pointer", marginTop: -4 }}>
                  {commonZones.map(z => (<option key={z.v} value={z.v}>{z.l}</option>))}
                </select>}
                <label onClick={() => patchCourse({ timezone: { ...tz, mode: "floating" } })} style={{ display: "flex", alignItems: "flex-start", gap: 8, cursor: "pointer", padding: "6px 0" }}>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", border: `2px solid ${tz.mode === "floating" ? accent : cs.border}`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2 }}>
                    {tz.mode === "floating" && <span style={{ width: 10, height: 10, borderRadius: "50%", background: accent }} />}
                  </span>
                  <div>
                    <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.text, fontWeight: 500 }}>{isAr ? "وقت عائم" : "Floating Time"}</span>
                    <div style={{ fontSize: 11, color: cs.muted, marginTop: 2, lineHeight: 1.4 }}>{isAr ? "يظل الوقت كما هو بغض النظر عن المنطقة الزمنية" : "Time stays the same regardless of time zone"}</div>
                  </div>
                </label>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => { patchCourse({ timezone: null }); setCourseCtxCalMode(null); }} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "إلغاء" : "Cancel"}</button>
                  <button onClick={() => setCourseCtxCalMode(null)} style={{ flex: 1, padding: "7px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
                </div>
              </div>);
            })()}
            {divider()}
            {/* Clear / OK */}
            <div style={{ display: "flex", gap: 8, padding: "8px 12px" }}>
              <button onClick={() => { setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, startDate: "", startTime: "", reminder: null, repeatSchedule: null, timezone: null } : c)); }} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "مسح" : "Clear"}</button>
              <button onClick={() => setCourseCtxCal(false)} style={{ flex: 1, padding: "8px 0", borderRadius: 8, border: "none", background: accent, color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600 }}>{isAr ? "موافق" : "OK"}</button>
            </div>
          </div>
        )}
      </div>
    );
  };

  /* ═══ Session Context Menu ═══ */
  const openSessionCtxMenu = (e, courseId, sessionIndex) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setSessionCtxMenu({ cid: courseId, si: sessionIndex, x: rect.left, y: rect.bottom + 4 });
    setSessionCtxMode(null);
  };
  const renderSessionCtxMenu = () => {
    if (!sessionCtxMenu) return null;
    const course = (courseDefs || []).find(c => c.id === sessionCtxMenu.cid);
    if (!course) return null;
    let si = sessionCtxMenu.si;
    const sess = course.sessions[si];
    if (!sess) return null;
    const isAr = settings.lang === "ar";
    const menuW = 220;
    const left = Math.min(sessionCtxMenu.x, window.innerWidth - menuW - 12);
    const top = Math.min(sessionCtxMenu.y, window.innerHeight - 260);
    const itemStyle = { width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "9px 14px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14, transition: "background 0.12s" };
    const dangerStyle = { ...itemStyle, color: "#ef4444" };
    const closeSM = () => { setSessionCtxMenu(null); setSessionCtxMode(null); };
    const hoverIn = e => { e.currentTarget.style.background = cs.surface; };
    const hoverOut = e => { e.currentTarget.style.background = "transparent"; };
    const divider2 = () => (<div style={{ height: 1, background: cs.border + "44", margin: "4px 10px" }} />);
    const sD = isDoneS(course.id, si);
    const isCurS = (progress[course.id] || 0) === si;
    const sk = `${course.id}_${si}`;
    const sd = subProg[sk] || 0;
    const leaves = flattenSubtasks(sess.subs);
    return (
      <div onClick={e => e.stopPropagation()} style={{ position: "fixed", left, top, width: menuW, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "6px 0", boxShadow: "0 12px 40px #000a", zIndex: 210, maxHeight: "80vh", overflowY: "auto" }}>
        {/* Header */}
        <div style={{ padding: "6px 14px 4px" }}>
          <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, color: cs.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sess.name}</div>
          <div style={{ fontSize: 11, color: cs.muted, marginTop: 2 }}>{sD ? (isAr ? "مكتمل" : "Completed") : isCurS ? (isAr ? "الحالي" : "Current") : (isAr ? "في الانتظار" : "Pending")} · {sd}/{leaves.length} {isAr ? "مهام فرعية" : "subtasks"}</div>
        </div>
        {divider2()}
        {/* Rename */}
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { startSessionRename(course.id, si, sess.name); closeSM(); }} style={itemStyle}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
          <span>{isAr ? "إعادة تسمية" : "Rename"}</span>
        </button>
        {/* Complete Section */}
        {!sD && isCurS && (
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { doSess(course.id); closeSM(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={course.color || accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
            <span style={{ color: course.color || accent, fontWeight: 600 }}>{isAr ? "إنهاء القسم" : "Complete Section"}</span>
          </button>
        )}
        {/* Duplicate section */}
        <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => { if (c.id !== course.id) return c; const dup = { ...sess, name: sess.name + " (copy)", subs: JSON.parse(JSON.stringify(sess.subs || [])) }; const sessions = [...c.sessions]; sessions.splice(si + 1, 0, dup); return { ...c, sessions }; })); closeSM(); }} style={itemStyle}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
          <span>{isAr ? "تكرار" : "Duplicate"}</span>
        </button>
        {divider2()}
        {/* Move Up */}
        {si > 0 && (
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => { if (c.id !== course.id) return c; const sessions = [...c.sessions];[sessions[si - 1], sessions[si]] = [sessions[si], sessions[si - 1]]; return { ...c, sessions }; })); closeSM(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15" /></svg>
            <span>{isAr ? "نقل لأعلى" : "Move Up"}</span>
          </button>
        )}
        {/* Move Down */}
        {si < course.sessions.length - 1 && (
          <button onMouseEnter={hoverIn} onMouseLeave={hoverOut} onClick={() => { setCourseDefs(p => (p || []).map(c => { if (c.id !== course.id) return c; const sessions = [...c.sessions];[sessions[si], sessions[si + 1]] = [sessions[si + 1], sessions[si]]; return { ...c, sessions }; })); closeSM(); }} style={itemStyle}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
            <span>{isAr ? "نقل لأسفل" : "Move Down"}</span>
          </button>
        )}
        {divider2()}
        {/* Delete */}
        {sessionCtxMode === "confirmDelete" ? (
          <div style={{ padding: "6px 10px" }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: "#ef4444", marginBottom: 6, fontWeight: 600, textAlign: "center" }}>{isAr ? "حذف هذا القسم؟" : "Delete this section?"}</div>
            <div style={{ display: "flex", gap: 6 }}>
              <button onClick={() => { removeSessionFromCourse(course.id, si); closeSM(); }} style={{ flex: 1, background: "#7f1d1d44", border: "1px solid #ef4444", borderRadius: 8, color: "#ef4444", padding: "7px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "حذف" : "Delete"}</button>
              <button onClick={() => setSessionCtxMode(null)} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "7px", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13 }}>{isAr ? "إلغاء" : "Cancel"}</button>
            </div>
          </div>
        ) : (
          <button onMouseEnter={e => { e.currentTarget.style.background = "#ef444418"; }} onMouseLeave={hoverOut} onClick={() => setSessionCtxMode("confirmDelete")} style={dangerStyle}>
            <TrashIcon size={16} color="#ef4444" />
            <span>{isAr ? "حذف" : "Delete"}</span>
          </button>
        )}
      </div>
    );
  };

  const renderQuickOrSelectionPanel = () => {
    if (selectedTaskForSidebar) {
      /* ═══ SUBTASK: TICKTICK-STYLE NOTES PANEL ═══ */
      const openSub = openSubtaskId ? findSubDeep(selectedTaskForSidebar.subtasks, openSubtaskId) : null;
      if (openSub) {
        const isAr = settings.lang === "ar";
        const pColor = priorityColorMap[selectedTaskForSidebar.priority] || accent;
        return (
          <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
            {/* Header: back + parent task name + close */}
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
              <button onClick={() => setOpenSubtaskId(null)} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "background .15s" }} onMouseEnter={e => e.currentTarget.style.background = cs.card} onMouseLeave={e => e.currentTarget.style.background = cs.surface}>←</button>
              <div style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{selectedTaskForSidebar.title}</div>
              <button onClick={() => { setOpenSubtaskId(null); setSidebarSelection({ type: null, id: null }); }} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }} title="Close">✕</button>
            </div>

            {/* Subtask checkbox + title with left accent */}
            <div style={{ display: "flex", alignItems: "flex-start", gap: 10, borderInlineStart: `3px solid ${pColor}`, paddingInlineStart: 12, marginBottom: 12, flexShrink: 0 }}>
              <button onClick={() => patchSidebarSubtask(openSub.id, { done: !openSub.done })} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${openSub.done ? "#10b981" : pColor + "88"}`, background: openSub.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0, marginTop: 3, transition: "all .2s", boxShadow: openSub.done ? "0 0 8px #10b98144" : "none" }}>{openSub.done ? "✓" : ""}</button>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 700, color: openSub.done ? cs.muted : cs.text, lineHeight: 1.4, textDecoration: openSub.done ? "line-through" : "none" }}>{openSub.title}</div>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginTop: 3 }}>{isAr ? "مهمة فرعية" : "Subtask"}{openSub.dueDate ? ` · 📅 ${openSub.dueDate}` : ""}</div>
              </div>
            </div>

            {/* Notes area - main focus */}
            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <textarea
                value={openSub.note || ""}
                onChange={e => patchSidebarSubtask(openSub.id, { note: e.target.value })}
                placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
                style={{ flex: 1, width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 15, lineHeight: 1.7, resize: "none", padding: "4px 2px", boxSizing: "border-box", fontFamily: "inherit", letterSpacing: "0.01em" }}
              />
            </div>

            {/* Formatting toolbar */}
            <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 2, padding: "8px 0 4px", borderTop: `1px solid ${cs.border}22`, flexWrap: "wrap", justifyContent: "center" }}>
              {[
                { title: "Undo", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg> },
                { title: "Heading", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>H</span> },
                { title: "Bold", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>B</span> },
                { title: "Color", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-base)" : 13, color: "#c8e920", background: "#c8e92033", borderRadius: 4, padding: "0 4px" }}>A</span> },
                { title: "Checkbox", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 12l2 2 4-4" /></svg> },
                { title: "Bullet List", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><circle cx="3" cy="6" r="1" fill="currentColor" /><circle cx="3" cy="12" r="1" fill="currentColor" /><circle cx="3" cy="18" r="1" fill="currentColor" /></svg> },
                { title: "Numbered List", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="10" y1="6" x2="21" y2="6" /><line x1="10" y1="12" x2="21" y2="12" /><line x1="10" y1="18" x2="21" y2="18" /></svg> },
                { title: "Italic", icon: <span style={{ fontStyle: "italic", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>I</span> },
                { title: "Underline", icon: <span style={{ textDecoration: "underline", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>U</span> },
                { title: "Strikethrough", icon: <span style={{ textDecoration: "line-through", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>S</span> },
                { title: "Horizontal Rule", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="12" x2="21" y2="12" /></svg> },
                { title: "Timestamp", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg> },
                { title: "Link", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg> },
                { title: "Code", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg> },
                { title: "Quote", icon: <span style={{ fontSize: 16, fontWeight: 800, lineHeight: 1, fontFamily: "Georgia,serif" }}>"</span> },
                { title: "Attachment", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg> },
              ].map((btn, i) => (
                <button key={i} title={btn.title} style={{ width: 30, height: 30, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s,background .15s" }} onMouseEnter={e => { e.currentTarget.style.background = cs.surface; e.currentTarget.style.color = cs.text; }} onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = cs.muted; }}>
                  {btn.icon}
                </button>
              ))}
            </div>

            {/* Bottom badge */}
            <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 6, padding: "6px 0 2px", borderTop: `1px solid ${cs.border}22` }}>
              <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, display: "flex", alignItems: "center", gap: 4 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: pColor, display: "inline-block" }} />
                {selectedTaskForSidebar.title}
              </span>
            </div>
          </div>
        );
      }
      const folder = (folders || []).find(f => f.id === selectedTaskForSidebar.folderId);
      const pColor = priorityColorMap[selectedTaskForSidebar.priority] || accent;
      const isAr = settings.lang === "ar";
      /* ═══ TICKTICK-STYLE NOTES PANEL ═══ */
      return (
        <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
          {/* Header: checkbox + Due Date + minimize */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
            <button onClick={toggleSidebarTaskDone} style={{ width: 22, height: 22, borderRadius: 6, border: `2px solid ${selectedTaskForSidebar.done ? "#10b981" : cs.border}`, background: selectedTaskForSidebar.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, padding: 0 }}>{selectedTaskForSidebar.done ? "✓" : ""}</button>
            <div style={{ flex: 1 }} />
            <button onClick={() => { const d = selectedTaskForSidebar.dueDate ? "" : (new Date().toISOString().slice(0, 10)); patchSidebarTask({ dueDate: d }); }} style={{ display: "flex", alignItems: "center", gap: 5, background: "transparent", border: "none", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, padding: "4px 6px", borderRadius: 6 }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
              <span>{isAr ? "تاريخ الاستحقاق" : "Due Date"}</span>
            </button>
            <button onClick={() => { setOpenSubtaskId(null); setSidebarSelection({ type: null, id: null }); }} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }} title="Close">✕</button>
          </div>

          {/* Pomodoro Timer */}
          {(() => {
            const isThisTask = pomodoroTaskId === selectedTaskForSidebar.id;
            if (pomodoroActive && isThisTask) {
              const mins = Math.floor(pomodoroSec / 60);
              const secs = pomodoroSec % 60;
              return (
                <div style={{ background: accent + "15", border: `1px solid ${accent}44`, borderRadius: 10, padding: "10px 12px", marginBottom: 10, textAlign: "center", flexShrink: 0 }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: accent, fontVariantNumeric: "tabular-nums" }}>{String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}</div>
                  <div style={{ fontSize: 11, color: cs.muted, marginTop: 2 }}>{isAr ? "جلسة تركيز جارية" : "Focus session in progress"}</div>
                  <button onClick={() => { setPomodoroActive(false); setPomodoroEnd(null); setPomodoroSec(0); setPomodoroTaskId(null); }} style={{ marginTop: 6, background: "#ef444422", border: "1px solid #ef4444", borderRadius: 8, color: "#ef4444", padding: "5px 14px", cursor: "pointer", fontSize: 12, fontWeight: 600 }}>{isAr ? "إلغاء" : "Cancel"}</button>
                </div>
              );
            }
            if (!pomodoroActive && !selectedTaskForSidebar.done) {
              return (
                <button onClick={() => { setPomodoroActive(true); const end = Date.now() + 25 * 60 * 1000; setPomodoroEnd(end); setPomodoroSec(25 * 60); setPomodoroTaskId(selectedTaskForSidebar.id); }} style={{ width: "100%", background: accent + "15", border: `1px solid ${accent}44`, borderRadius: 10, padding: "8px", marginBottom: 10, cursor: "pointer", color: accent, fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexShrink: 0 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                  {isAr ? "ابدأ جلسة 25 دقيقة" : "Start 25-min session"}
                </button>
              );
            }
            return null;
          })()}

          {/* Task title with left accent border */}
          <div style={{ borderInlineStart: `3px solid ${pColor}`, paddingInlineStart: 12, marginBottom: 12, flexShrink: 0 }}>
            <input
              value={selectedTaskForSidebar.title || ""}
              onChange={e => patchSidebarTask({ title: e.target.value })}
              placeholder={isAr ? "عنوان المهمة" : "Task title"}
              style={{ width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: 18, fontWeight: 700, padding: "4px 0", lineHeight: 1.4, boxSizing: "border-box" }}
            />
            {selectedTaskForSidebar.dueDate && (
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 4 }}>
                <input type="date" value={selectedTaskForSidebar.dueDate || ""} onChange={e => patchSidebarTask({ dueDate: e.target.value })} style={{ background: "transparent", border: "none", outline: "none", color: cs.muted, fontSize: isMobile ? "var(--mob-font-base)" : 13, padding: 0, cursor: "pointer" }} />
                {selectedTaskForSidebar.dueTime && <input type="time" value={selectedTaskForSidebar.dueTime || ""} onChange={e => patchSidebarTask({ dueTime: e.target.value })} style={{ background: "transparent", border: "none", outline: "none", color: cs.muted, fontSize: isMobile ? "var(--mob-font-base)" : 13, padding: 0, cursor: "pointer" }} />}
              </div>
            )}
          </div>

          {/* Notes area – large, full-height */}
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <textarea
              value={selectedTaskForSidebar.note || ""}
              onChange={e => patchSidebarTask({ note: e.target.value })}
              placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
              style={{
                flex: 1,
                width: "100%",
                background: "transparent",
                border: "none",
                outline: "none",
                color: cs.text,
                fontSize: isMobile ? "var(--mob-font-lg)" : 15,
                lineHeight: 1.7,
                resize: "none",
                padding: "4px 2px",
                boxSizing: "border-box",
                fontFamily: "inherit",
                letterSpacing: "0.01em",
              }}
            />
          </div>

          {/* Formatting toolbar – TickTick style */}
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 2, padding: "8px 0 4px", borderTop: `1px solid ${cs.border}22`, flexWrap: "wrap", justifyContent: "center" }}>
            {[
              { title: "Undo", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg> },
              { title: "Heading", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>H</span> },
              { title: "Bold", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>B</span> },
              { title: "Color", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-base)" : 13, color: "#c8e920", background: "#c8e92033", borderRadius: 4, padding: "0 4px" }}>A</span> },
              { title: "Checkbox", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 12l2 2 4-4" /></svg> },
              { title: "Bullet List", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><circle cx="3" cy="6" r="1" fill="currentColor" /><circle cx="3" cy="12" r="1" fill="currentColor" /><circle cx="3" cy="18" r="1" fill="currentColor" /></svg> },
              { title: "Numbered List", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="10" y1="6" x2="21" y2="6" /><line x1="10" y1="12" x2="21" y2="12" /><line x1="10" y1="18" x2="21" y2="18" /><text x="1" y="8" fill="currentColor" fontSize="8" fontWeight="700">1</text><text x="1" y="14" fill="currentColor" fontSize="8" fontWeight="700">2</text><text x="1" y="20" fill="currentColor" fontSize="8" fontWeight="700">3</text></svg> },
              { title: "Italic", icon: <span style={{ fontStyle: "italic", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>I</span> },
              { title: "Underline", icon: <span style={{ textDecoration: "underline", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>U</span> },
              { title: "Strikethrough", icon: <span style={{ textDecoration: "line-through", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>S</span> },
              { title: "Horizontal Rule", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="8" y2="6" /><line x1="16" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="8" y2="18" /><line x1="16" y1="18" x2="21" y2="18" /></svg> },
              { title: "Timestamp", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg> },
              { title: "Link", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg> },
              { title: "Code", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg> },
              { title: "Quote", icon: <span style={{ fontSize: 16, fontWeight: 800, lineHeight: 1, fontFamily: "Georgia,serif" }}>"</span> },
              { title: "Attachment", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg> },
            ].map((btn, i) => (
              <button key={i} title={btn.title} style={{ width: 30, height: 30, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s,background .15s" }} onMouseEnter={e => { e.currentTarget.style.background = cs.surface; e.currentTarget.style.color = cs.text; }} onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = cs.muted; }}>
                {btn.icon}
              </button>
            ))}
          </div>

          {/* Comment input – TickTick style */}
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 6, padding: "6px 4px", borderTop: `1px solid ${cs.border}22`, background: cs.surface + "44", borderRadius: 8, margin: "4px 0" }}>
            <input
              placeholder={isAr ? "اكتب تعليق..." : "Write a comment"}
              style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, padding: "6px 4px", fontFamily: "inherit" }}
            />
            {/* Emoji */}
            <button style={{ width: 26, height: 26, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = cs.text} onMouseLeave={e => e.currentTarget.style.color = cs.muted} title="Emoji">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M8 14s1.5 2 4 2 4-2 4-2" /><line x1="9" y1="9" x2="9.01" y2="9" /><line x1="15" y1="9" x2="15.01" y2="9" /></svg>
            </button>
            {/* Reply/Send */}
            <button style={{ width: 26, height: 26, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = cs.text} onMouseLeave={e => e.currentTarget.style.color = cs.muted} title="Send">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" /></svg>
            </button>
          </div>

          {/* Bottom action bar – TickTick style */}
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 4, padding: "6px 0 2px", borderTop: `1px solid ${cs.border}22` }}>
            {/* Folder/Inbox label */}
            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, display: "flex", alignItems: "center", gap: 4, cursor: "pointer", padding: "3px 6px", borderRadius: 6, transition: "background .15s" }} onMouseEnter={e => e.currentTarget.style.background = cs.surface} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" /><rect x="14" y="14" width="7" height="7" /><rect x="3" y="14" width="7" height="7" /></svg>
              {folder?.name || "Inbox"}
            </span>
            <div style={{ flex: 1 }} />
            {/* Notification/Alert */}
            <button style={{ width: 28, height: 28, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = cs.text} onMouseLeave={e => e.currentTarget.style.color = cs.muted} title={isAr ? "تنبيه" : "Alert"}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
            </button>
            {/* Comment bubble */}
            <button style={{ width: 28, height: 28, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = cs.text} onMouseLeave={e => e.currentTarget.style.color = cs.muted} title={isAr ? "تعليقات" : "Comments"}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
            </button>
            {/* More menu */}
            <button style={{ width: 28, height: 28, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s" }} onMouseEnter={e => e.currentTarget.style.color = cs.text} onMouseLeave={e => e.currentTarget.style.color = cs.muted} title={isAr ? "المزيد" : "More"}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
            </button>
          </div>
        </div>
      );
    }

    if (selectedHabitForSidebar) {
      const isAr = settings.lang === "ar";
      const hColor = selectedHabitForSidebar.color || accent;
      /* ═══ HABIT: TICKTICK-STYLE NOTES PANEL ═══ */
      return (
        <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
            <span style={{ fontSize: 20 }}>{getHabitIcon(selectedHabitForSidebar.iconKey)}</span>
            <div style={{ flex: 1 }} />
            <button onClick={() => setSidebarSelection({ type: null, id: null })} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }} title="Close">✕</button>
          </div>

          {/* Title with left accent */}
          <div style={{ borderInlineStart: `3px solid ${hColor}`, paddingInlineStart: 12, marginBottom: 12, flexShrink: 0 }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: cs.text, lineHeight: 1.4 }}>{selectedHabitForSidebar.name}</div>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginTop: 4 }}>{isAr ? "العادة" : "Habit"}</div>
          </div>

          {/* Notes area */}
          <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
            <textarea
              value={selectedHabitForSidebar.note || ""}
              onChange={e => { const id = selectedHabitForSidebar.id; setHabitDefs(p => (p || []).map(h => h.id === id ? { ...h, note: e.target.value } : h)); }}
              placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
              style={{ flex: 1, width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 15, lineHeight: 1.7, resize: "none", padding: "4px 2px", boxSizing: "border-box", fontFamily: "inherit", letterSpacing: "0.01em" }}
            />
          </div>

          {/* Formatting toolbar */}
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 2, padding: "8px 0 4px", borderTop: `1px solid ${cs.border}22`, flexWrap: "wrap", justifyContent: "center" }}>
            {[
              { title: "Undo", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" /></svg> },
              { title: "Heading", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>H</span> },
              { title: "Bold", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>B</span> },
              { title: "Color", icon: <span style={{ fontWeight: 800, fontSize: isMobile ? "var(--mob-font-base)" : 13, color: "#c8e920", background: "#c8e92033", borderRadius: 4, padding: "0 4px" }}>A</span> },
              { title: "Checkbox", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M9 12l2 2 4-4" /></svg> },
              { title: "Bullet List", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><circle cx="3" cy="6" r="1" fill="currentColor" /><circle cx="3" cy="12" r="1" fill="currentColor" /><circle cx="3" cy="18" r="1" fill="currentColor" /></svg> },
              { title: "Numbered List", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="10" y1="6" x2="21" y2="6" /><line x1="10" y1="12" x2="21" y2="12" /><line x1="10" y1="18" x2="21" y2="18" /></svg> },
              { title: "Italic", icon: <span style={{ fontStyle: "italic", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>I</span> },
              { title: "Underline", icon: <span style={{ textDecoration: "underline", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>U</span> },
              { title: "Strikethrough", icon: <span style={{ textDecoration: "line-through", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>S</span> },
              { title: "Horizontal Rule", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="12" x2="21" y2="12" /></svg> },
              { title: "Timestamp", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg> },
              { title: "Link", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg> },
              { title: "Code", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg> },
              { title: "Quote", icon: <span style={{ fontSize: 16, fontWeight: 800, lineHeight: 1, fontFamily: "Georgia,serif" }}>"</span> },
              { title: "Attachment", icon: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48" /></svg> },
            ].map((btn, i) => (
              <button key={i} title={btn.title} style={{ width: 30, height: 30, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, transition: "color .15s,background .15s" }} onMouseEnter={e => { e.currentTarget.style.background = cs.surface; e.currentTarget.style.color = cs.text; }} onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = cs.muted; }}>
                {btn.icon}
              </button>
            ))}
          </div>

          {/* Bottom badge */}
          <div style={{ flexShrink: 0, display: "flex", alignItems: "center", gap: 6, padding: "6px 0 2px", borderTop: `1px solid ${cs.border}22` }}>
            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, display: "flex", alignItems: "center", gap: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: hColor, display: "inline-block" }} />
              {isAr ? "عادة" : "Habit"}
            </span>
          </div>
        </div>
      );
    }

    if (selectedGenericItemForSidebar) {
      const { item, type, isCourse } = selectedGenericItemForSidebar;
      const c = item;
      const isAr = settings.lang === "ar";
      
      // Calculate Granular Progress
      let tU = 0, dU = 0;
      (c.sessions || []).forEach((s, idx) => {
        const isSessDone = isCourse ? isDoneS(c.id, idx) : s.done;
        const subFlat = flattenSubtasks(s.subs);
        if (subFlat.length > 0) {
          tU += subFlat.length;
          dU += subFlat.filter(x => x.done).length;
        } else {
          tU += 1;
          if (isSessDone) dU += 1;
        }
      });
      const pct = tU ? Math.round((dU / tU) * 100) : 0;

      const updateRef = (patch) => {
        if (isCourse) {
          setCourseDefs(p => (p || []).map(x => x.id === c.id ? { ...x, ...patch } : x));
        } else {
          setFolderPageItems(p => {
            const next = { ...(p || {}) };
            Object.keys(next).forEach(k => {
              next[k] = next[k].map(it => it.id === c.id ? { ...it, ...patch } : it);
            });
            return next;
          });
        }
      };

      /* ═══ GENERIC SUBTASK NOTES PANEL ═══ */
      if (viewingCourseSubKey) {
        const [vSi, vXi] = viewingCourseSubKey.split("_").map(Number);
        const sess = (c.sessions || [])[vSi];
        const subLeaves = sess ? flattenSubtasks(sess.subs) : [];
        const subTitle = subLeaves[vXi] ? subLeaves[vXi].title : "";

        return (
          <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)", position: "relative" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0 10px", flexShrink: 0 }}>
              <button onClick={() => setViewingCourseSubKey(null)} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "background .15s" }}>←</button>
              <div style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{c.name || c.text} · {sess ? sess.name : ""}</div>
              <button onClick={() => { setViewingCourseSubKey(null); setSidebarSelection({ type: null, id: null }); }} style={{ width: 24, height: 24, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
            </div>

            <div style={{ borderInlineStart: `3px solid ${c.color || accent}`, paddingInlineStart: 12, marginBottom: 8, flexShrink: 0 }}>
              {editingPanelTitle ? (
                <input autoFocus value={panelTitleDraft} onChange={e => setPanelTitleDraft(e.target.value)} onBlur={() => { if (isCourse) renameSubtaskInSession(c.id, vSi, vXi, panelTitleDraft); else { const nextS = [...c.sessions]; const sL = flattenSubtasks(nextS[vSi].subs); if (sL[vXi]) sL[vXi].title = panelTitleDraft; updateRef({ sessions: nextS }); } setEditingPanelTitle(false); }} onKeyDown={e => { if (e.key === "Enter") { e.currentTarget.blur(); } if (e.key === "Escape") setEditingPanelTitle(false); }} style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 8, padding: isMobile ? "12px 14px" : "8px 10px", color: cs.text, fontSize: 18, fontWeight: 700, outline: "none" }} />
              ) : (
                <div onClick={() => { setEditingPanelTitle(true); setPanelTitleDraft(subTitle); }} style={{ fontSize: 18, fontWeight: 700, color: cs.text, lineHeight: 1.4, cursor: "pointer", padding: "4px 0" }}>{subTitle || "Subtask"}</div>
              )}
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{isAr ? "مهمة فرعية" : "Subtask"}</div>
            </div>

            <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column", overflow: "hidden" }}>
              <textarea
                value={viewingCourseSubNote}
                onChange={e => setViewingCourseSubNote(e.target.value)}
                placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
                style={{ flex: 1, width: "100%", background: "transparent", border: "none", outline: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 15, lineHeight: 1.7, resize: "none" }}
              />
            </div>
          </div>
        );
      }

      return (
        <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 20px)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ fontSize: 13, color: cs.muted }}>{isAr ? "التفاصيل" : "Details"}</div>
            <button onClick={() => setSidebarSelection({ type: null, id: null })} style={{ width: 28, height: 28, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted }}>×</button>
          </div>

          <div style={{ marginBottom: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span onClick={() => setIconTarget({ type, id: c.id })} style={{ fontSize: 26, cursor: "pointer" }}>{type === "course" ? getCourseIcon(c.iconKey) : (icons[c.iconKey] || "📄")}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 800, color: cs.text }}>{c.name || c.text}</div>
                <div style={{ fontSize: 14, color: cs.muted }}>{dU}/{tU} {isAr ? "مهام" : "tasks"} · {pct}%</div>
              </div>
              <div style={{ display: "flex", gap: 3 }}>
                {isCourse && <button onClick={() => undo(c.id)} style={{ ...appIconBtnBase, width: 28, height: 28 }}>↩</button>}
                <button onClick={() => updateRef({ locked: !c.locked })} style={{ ...appIconBtnBase, width: 28, height: 28 }}>{c.locked ? "🔓" : "🔒"}</button>
                <button onClick={() => { if (isCourse) startCourseRename(c.id, c.name); else { setEditingPageId(c.id); setEditingPageName(c.text); } }} style={{ ...appIconBtnBase, width: 28, height: 28 }}><EditIcon size={12} /></button>
                <button onClick={() => { if (isCourse) deleteCourse(c.id); else deleteFolderPageItem(c.id); setSidebarSelection({ type: null, id: null }); }} style={{ ...appIconBtnBase, width: 28, height: 28, color: "#ef4444" }}><TrashIcon size={12} /></button>
              </div>
            </div>
            {editingCourseId === c.id && (
              <div style={{ display: "flex", gap: 4 }}>
                <input value={editingCourseName} onChange={e => setEditingCourseName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") commitCourseRename(); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}`, borderRadius: 8, padding: "6px 8px", color: cs.text }} />
                <button onClick={commitCourseRename} style={{ background: accent, border: "none", borderRadius: 7, color: "#fff", padding: "0 10px" }}>OK</button>
              </div>
            )}
            {!isCourse && editingPageId === c.id && (
              <div style={{ display: "flex", gap: 4 }}>
                <input value={editingPageName} onChange={e => setEditingPageName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { updateRef({ text: editingPageName }); setEditingPageId(null); } }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}`, borderRadius: 8, padding: "6px 8px", color: cs.text }} />
                <button onClick={() => { updateRef({ text: editingPageName }); setEditingPageId(null); }} style={{ background: accent, border: "none", borderRadius: 7, color: "#fff", padding: "0 10px" }}>OK</button>
              </div>
            )}
            <div style={{ height: 3, background: cs.border, borderRadius: 99, overflow: "hidden" }}><div style={{ height: "100%", width: `${pct}%`, background: c.color || accent, borderRadius: 99, transition: "width 0.4s" }} /></div>
          </div>

          <div style={{ flex: 1, overflowY: "auto", paddingRight: 4 }}>
            {(c.sessions || []).map((sess, si) => {
              const sessDone = isCourse ? isDoneS(c.id, si) : sess.done;
              const subLeaves = flattenSubtasks(sess.subs);
              const sessPct = subLeaves.length ? Math.round(subLeaves.filter(x => x.done).length / subLeaves.length * 100) : (sessDone ? 100 : 0);
              const isExpanded = sidebarCourseExpSession === si;
              
              return (
                <div key={si} style={{ background: cs.surface, borderRadius: 12, padding: "8px 12px", marginBottom: 8, border: `1px solid ${cs.border}55` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                    <button onClick={() => {
                        if (isCourse) { if (sessDone) undo(c.id); else markSessionDone(c.id, si); }
                        else { const nextS = [...c.sessions]; nextS[si].done = !nextS[si].done; updateRef({ sessions: nextS }); }
                      }} style={{ width: 20, height: 20, borderRadius: 6, border: `2px solid ${sessDone ? "#10b981" : cs.border}`, background: sessDone ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>{sessDone ? "✓" : ""}</button>
                    <div onClick={() => setSidebarCourseExpSession(isExpanded ? null : si)} style={{ flex: 1, fontWeight: 700, fontSize: 14, cursor: "pointer" }}>{sess.name}</div>
                    <div style={{ fontSize: 11, color: cs.muted }}>{sessPct}%</div>
                    <span onClick={() => setSidebarCourseExpSession(isExpanded ? null : si)} style={{ color: cs.muted, fontSize: 10, cursor: "pointer" }}>{isExpanded ? "▲" : "▼"}</span>
                  </div>
                  {isExpanded && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingLeft: 20 }}>
                      {subLeaves.map((sub, xi) => (
                        <div key={xi} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <button onClick={() => {
                              if (isCourse) toggleSubtaskInCourse(c.id, si, xi);
                              else { const nextS = [...c.sessions]; const sL = flattenSubtasks(nextS[si].subs); sL[xi].done = !sL[xi].done; updateRef({ sessions: nextS }); }
                            }} style={{ width: 16, height: 16, borderRadius: "50%", border: `2px solid ${sub.done ? "#10b981" : cs.border}`, background: sub.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: 8, display: "flex", alignItems: "center", justifyContent: "center" }}>{sub.done ? "✓" : ""}</button>
                          <div onClick={() => setViewingCourseSubKey(`${si}_${xi}_${c.id}`)} style={{ flex: 1, fontSize: 13, color: sub.done ? cs.muted : cs.text, cursor: "pointer", textDecoration: sub.done ? "line-through" : "none" }}>{sub.title}</div>
                        </div>
                      ))}
                      <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                        <input 
                          onKeyDown={e => {
                            if (e.key === "Enter" && e.target.value.trim()) {
                              if (isCourse) addSubtaskToSession(c.id, si, e.target.value.trim());
                              else { const nextS = [...c.sessions]; nextS[si].subs = [...(nextS[si].subs || []), { id: `ss_${Date.now()}`, title: e.target.value.trim(), done: false, depth: 0 }]; updateRef({ sessions: nextS }); }
                              e.target.value = "";
                            }
                          }}
                          placeholder={isAr ? "+ مهمة فرعية..." : "+ Add task..."} 
                          style={{ flex: 1, background: "transparent", border: "none", borderBottom: `1px solid ${cs.border}33`, fontSize: 12, outline: "none", color: cs.text }} 
                        />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <button onClick={() => {
                const n = isAr ? "قسم جديد" : "New Section";
                const nextS = [...(c.sessions || []), { name: n, done: false, subs: [] }];
                updateRef({ sessions: nextS });
              }} style={{ width: "100%", padding: "10px", borderRadius: 10, border: `1px dashed ${cs.border}`, background: "transparent", color: cs.muted, fontSize: 13, cursor: "pointer" }}>+ {isAr ? "أضف قسم جديد" : "Add new section"}</button>
          </div>
          {/* Notes area */}
          <div style={{ marginTop: 8, borderTop: `1px solid ${cs.border}33`, paddingTop: 8 }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 4 }}>{isAr ? "ملاحظات" : "Notes"}</div>
            <textarea
              value={c.note || ""}
              onChange={e => updateRef({ note: e.target.value })}
              placeholder={isAr ? "اكتب ملاحظاتك هنا..." : "Write your notes here..."}
              rows={3}
              style={{ width: "100%", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 8, outline: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, lineHeight: 1.6, resize: "vertical", padding: isMobile ? "12px 14px" : "8px 10px", boxSizing: "border-box", fontFamily: "inherit" }}
            />
          </div>
        </div>
      );
    }


    return (
      <>
        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 8 }}>{settings.lang === "ar" ? "نظرة سريعة" : "Quick View"}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginBottom: 10 }}>
          <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: isMobile ? "14px 16px" : "9px 10px" }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{settings.lang === "ar" ? "المهام المفتوحة" : "Open Tasks"}</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: accent }}>{(tasks || []).filter(x => !x.done).length}</div>
          </div>
          <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: isMobile ? "14px 16px" : "9px 10px" }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{quickPanelDateLabel}</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: accent }}>{(tasks || []).filter(x => !x.done && x.dueDate === quickPanelDate).length}</div>
          </div>
        </div>
        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 6 }}>{settings.lang === "ar" ? "القادم" : "Upcoming"}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 220, overflow: "auto", paddingRight: 2, marginBottom: 8 }}>
          {quickUpcomingTasks.map(task => (
            <button key={`right_task_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: isMobile ? "14px 16px" : "9px 10px", cursor: "pointer", textAlign: "left", color: cs.text }}>
              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title}</div>
              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{task.dueDate}{task.dueTime ? ` • ${task.dueTime}` : ""}</div>
            </button>
          ))}
        </div>
        <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 6 }}>{settings.lang === "ar" ? "كل المهام" : "Tasks"}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, maxHeight: 220, overflow: "auto", paddingRight: 2 }}>
          {quickRecentTasks.map(task => {
            const pColor = priorityColorMap[task.priority] || cs.muted;
            return (
              <button key={`quick_task_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: isMobile ? "14px 16px" : "9px 10px", cursor: "pointer", textAlign: "left", color: cs.text, opacity: task.done ? 0.7 : 1 }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 700, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.done ? "✓ " : ""}{task.title}</div>
                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{task.dueDate || "-"}{task.dueTime ? ` • ${task.dueTime}` : ""} <span style={{ color: pColor }}>• {t[task.priority] || task.priority}</span></div>
              </button>
            );
          })}
        </div>
      </>
    );
  };

  const renderCourseCard = course => {
    const done = progress[course.id] || 0, pct = Math.round(done / course.sessions.length * 100);
    const isExp = expC === course.id;
    return (
      <div key={course.id} style={{ background: course.locked ? cs.surface : cs.card, border: `1px solid ${course.locked ? cs.border : cs.border}`, borderRadius: 14, marginBottom: 9, overflow: "hidden", opacity: course.locked ? 0.55 : 1 }}>
        <div onClick={() => { if (!course.locked) { setSidebarSelection({ type: "course", courseId: course.id }); setSidebarCourseExpSession(null); } }} style={{ padding: isMobile ? "var(--mob-p)" : "14px 16px", display: "flex", alignItems: "center", gap: 11, cursor: course.locked ? "default" : "pointer" }}>
          {!course.locked && course.sessions.length > 0 && <button onClick={e => { e.stopPropagation(); setExpC(isExp ? null : course.id); }} style={{ width: 28, height: 28, borderRadius: 8, border: `1px solid ${cs.border}`, background: isExp ? accent + "18" : "transparent", color: isExp ? accent : cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.15s", padding: 0 }} title={isExp ? (settings.lang === "ar" ? "إخفاء" : "Collapse") : (settings.lang === "ar" ? "عرض" : "Expand")}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">{isExp ? <polyline points="6 15 12 9 18 15" /> : <polyline points="9 6 15 12 9 18" />}</svg>
          </button>}
          <span style={{ fontSize: 22 }}>{getCourseIcon(course.iconKey)}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            {editingCourseId === course.id ? (
              <input
                value={editingCourseName}
                onChange={e => setEditingCourseName(e.target.value)}
                onClick={e => e.stopPropagation()}
                onKeyDown={e => { if (e.key === "Enter") commitCourseRename(); if (e.key === "Escape") cancelCourseRename(); }}
                style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}`, borderRadius: 8, padding: "6px 8px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none", marginBottom: 5 }}
              />
            ) : (
              <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 5 }}>{course.name}{course.locked && ` 🔒`}</div>
            )}
            <div style={{ height: 4, background: cs.border, borderRadius: 99, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, background: course.locked ? cs.muted : course.color, borderRadius: 99, transition: "width 0.5s", boxShadow: pct > 0 ? `0 0 6px ${course.color}55` : "none" }} />
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 17, fontWeight: 700, color: course.locked ? cs.muted : course.color }}>{pct}%</div>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{done}/{course.sessions.length}</div>
          </div>
          {course.sessions.length > 0 && <button onClick={e => openCourseCtxMenu(e, course.id)} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "4px 8px", fontSize: 18, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }} title="More">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
          </button>}
          {!course.sessions.length && <>
            <button onClick={e => { e.stopPropagation(); setCourseDefs(p => (p || []).map(c => c.id === course.id ? { ...c, locked: !c.locked } : c)); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }} title={course.locked ? "Unlock" : "Lock"}>{course.locked ? "🔓" : "🔒"}</button>                  {editingCourseId === course.id ? (
              <>
                <button onClick={e => { e.stopPropagation(); commitCourseRename(); }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }} title="Save">Save</button>
                <button onClick={e => { e.stopPropagation(); cancelCourseRename(); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }} title="Cancel">Cancel</button>
              </>
            ) : (
              <button onClick={e => { e.stopPropagation(); startCourseRename(course.id, course.name); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 8, color: cs.muted, padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }} title="Edit">✏️</button>
            )}
            <button onClick={e => { e.stopPropagation(); deleteCourse(course.id); }} style={{ background: "#7f1d1d22", border: "1px solid #7f1d1d", borderRadius: 8, color: "#ef4444", padding: "4px 8px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title="Delete"><TrashIcon size={12} color="#ef4444" /></button>
          </>}
        </div>
        {isExp && !course.locked && (
          <div style={{ borderTop: `1px solid ${cs.border}` }}>
            {course.sessions.map((sess, si) => {
              const sD = isDoneS(course.id, si), isCurS = (progress[course.id] || 0) === si;
              const sk = `${course.id}_${si}`, sd = subProg[sk] || 0, isExpS = expS === `${course.id}_${si}`;
              const leaves = flattenSubtasks(sess.subs);
              const isEditingSession = editingSessionRef?.cid === course.id && editingSessionRef?.sessionIndex === si;
              return (
                <div key={si} style={{ borderBottom: `1px solid ${cs.bg}` }}>
                  <div onClick={() => setExpS(isExpS ? null : `${course.id}_${si}`)} style={{ display: "flex", alignItems: "center", gap: 9, padding: "10px 15px", cursor: "pointer", background: isCurS ? `${course.color}09` : "transparent" }}>
                    <div style={{ width: 21, height: 21, borderRadius: "50%", flexShrink: 0, fontSize: 9, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", background: sD ? course.color : isCurS ? `${course.color}33` : cs.border, color: sD ? "#fff" : isCurS ? course.color : cs.muted }}>{sD ? "✓" : si + 1}</div>
                    <div style={{ flex: 1 }}>
                      {isEditingSession ? (
                        <input
                          value={editingSessionName}
                          onChange={e => setEditingSessionName(e.target.value)}
                          onClick={e => e.stopPropagation()}
                          onKeyDown={e => { if (e.key === "Enter") commitSessionRename(); if (e.key === "Escape") cancelSessionRename(); }}
                          style={{ width: "100%", background: cs.surface, border: `1px solid ${accent}`, borderRadius: 7, padding: "4px 7px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 12, outline: "none" }}
                        />
                      ) : (
                        <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: sD ? cs.muted : isCurS ? cs.text : cs.muted, textDecoration: sD ? "line-through" : "none" }}>{sess.name}</div>
                      )}
                      {!sD && sd > 0 && <div style={{ height: 2, background: cs.border, borderRadius: 99, marginTop: 3, overflow: "hidden", width: "50%" }}><div style={{ height: "100%", width: `${Math.round(sd / Math.max(leaves.length, 1) * 100)}%`, background: course.color, borderRadius: 99 }} /></div>}
                    </div>
                    {isEditingSession ? (
                      <>
                        <button onClick={e => { e.stopPropagation(); commitSessionRename(); }} style={{ background: accent, border: "none", borderRadius: 7, color: "#fff", padding: "4px 9px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>Save</button>
                        <button onClick={e => { e.stopPropagation(); cancelSessionRename(); }} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 7, color: cs.muted, padding: "4px 9px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>Cancel</button>
                      </>
                    ) : (
                      <button onClick={e => openSessionCtxMenu(e, course.id, si)} style={{ background: "transparent", border: `1px solid ${cs.border}`, borderRadius: 7, color: cs.muted, padding: "4px 6px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", lineHeight: 1 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>
                      </button>
                    )}
                    {isCurS && <span style={{ fontSize: 10, background: course.color, color: "#fff", padding: "3px 8px", borderRadius: 99, fontWeight: 700, flexShrink: 0 }}>{t.current}</span>}
                    <span style={{ color: cs.muted, fontSize: 11 }}>{isExpS ? "▲" : "▼"}</span>
                  </div>
                  {isExpS && (
                    <div style={{ padding: "5px 15px 10px 46px" }}>
                      {leaves.map((sub, xi) => {
                        const d2 = isDoneSub(course.id, si, xi), isCurSub = !sD && isCurS && xi === (subProg[sk] || 0);
                        const isEditingSub = editingSubtaskRef?.cid === course.id && editingSubtaskRef?.sessionIndex === si && editingSubtaskRef?.leafIndex === xi;
                        return (
                          <div key={xi} style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", paddingLeft: 10 + sub.depth * 14, borderRadius: 7, marginBottom: 2, background: isCurSub ? `${course.color}11` : "transparent", border: isCurSub ? `1px solid ${course.color}33` : "1px solid transparent" }}>
                            <div style={{ width: 16, height: 16, borderRadius: "50%", flexShrink: 0, background: d2 ? course.color : isCurSub ? `${course.color}44` : cs.border, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9 }}>{d2 ? "✓" : ""}</div>
                            {isEditingSub ? (
                              <input
                                value={editingSubtaskName}
                                onChange={e => setEditingSubtaskName(e.target.value)}
                                onClick={e => e.stopPropagation()}
                                onKeyDown={e => { if (e.key === "Enter") commitSubtaskRename(); if (e.key === "Escape") cancelSubtaskRename(); }}
                                style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 11, outline: "none" }}
                              />
                            ) : (
                              <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: d2 ? cs.muted : isCurSub ? cs.text : cs.muted, textDecoration: d2 ? "line-through" : "none" }}>{sub.title}</span>
                            )}
                            {isEditingSub ? (
                              <>
                                <button onClick={e => { e.stopPropagation(); commitSubtaskRename(); }} style={{ fontSize: 11, background: accent, border: "none", color: "#fff", padding: "3px 8px", borderRadius: 99, cursor: "pointer", fontWeight: 700, flexShrink: 0 }}>Save</button>
                                <button onClick={e => { e.stopPropagation(); cancelSubtaskRename(); }} style={{ fontSize: 11, background: "transparent", border: `1px solid ${cs.border}`, color: cs.muted, padding: "3px 8px", borderRadius: 99, cursor: "pointer", fontWeight: 700, flexShrink: 0 }}>Cancel</button>
                              </>
                            ) : (
                              <button onClick={e => { e.stopPropagation(); startSubtaskRename(course.id, si, xi, sub.title); }} style={{ fontSize: 11, background: "transparent", border: `1px solid ${cs.border}`, color: cs.muted, padding: "3px 8px", borderRadius: 99, cursor: "pointer", fontWeight: 700, flexShrink: 0 }}>✏️</button>
                            )}
                            {isCurSub && <button onClick={e => { e.stopPropagation(); doSub(course.id, si); }} style={{ marginLeft: "auto", fontSize: 11, background: course.color, border: "none", color: "#fff", padding: "3px 9px", borderRadius: 99, cursor: "pointer", fontWeight: 700, flexShrink: 0 }}>✓</button>}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };
  return (
    <div dir={isRTL ? "rtl" : "ltr"} style={{ minHeight: "100vh", background: cs.bg, color: cs.text, fontFamily: fontStyle, paddingBottom: 70, position: "relative" }}>
      <style>{`
        *{box-sizing:border-box}
        html,body,#root{margin:0;padding:0;background:${cs.bg};min-height:100vh;min-height:100dvh;overflow-x:hidden;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
        body{overscroll-behavior-y:none;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;user-select:none;-webkit-user-select:none}
        input,textarea,select{user-select:auto;-webkit-user-select:auto}
        
        ::-webkit-scrollbar{width:4px;height:4px}
        ::-webkit-scrollbar-track{background:transparent}
        ::-webkit-scrollbar-thumb{background:${cs.border};border-radius:99px}
        ::-webkit-scrollbar-thumb:hover{background:${cs.muted}}
        
        button{transition:transform 0.15s cubic-bezier(.4,0,.2,1), opacity 0.15s, background 0.2s;outline:none;-webkit-tap-highlight-color:transparent;cursor:pointer}
        button:active{transform:scale(0.95);opacity:0.8;transition:none}
        
        /* Interactive Input Tuning */
        input,textarea,select{transition:border-color 0.2s cubic-bezier(.4,0,.2,1),box-shadow 0.2s;-webkit-appearance:none;font-size:16px!important}
        input:focus,textarea:focus,select:focus{border-color:${accent}!important;box-shadow:0 0 0 2px ${accent}22!important}
        
        /* Fluid Mobile System */
        :root {
          --mob-scale: 1; 
          --mob-p: 0px; 
          --mob-font: inherit; 
          --mob-target: auto;
          --mob-br: inherit;
          --bg-blur: blur(16px);
          --nav-bg: ${cs.navBg || cs.card};
          --header-bg: ${cs.headerBg};
        }
        
        @media (max-width: 900px) {
          :root {
            --mob-scale: 1.1; 
            --mob-p: 16px; 
            --mob-font-lg: clamp(16px, 4.5vw, 18px);
            --mob-font-base: clamp(13px, 3.8vw, 15px);
            --mob-target: 48px;
            --mob-br: 16px;
            --bg-blur: none;
            --nav-bg: ${cs.bg};
            --header-bg: ${cs.bg};
          }
          .mobile-hero-title { font-size: 28px !important; margin-bottom: 8px !important; }
          .mobile-hero-sub { font-size: 14px !important; opacity: 0.8 !important; }
          .mobile-card { padding: 18px !important; border-radius: 18px !important; margin-bottom: 12px !important; }
          .mobile-item { padding: 14px 16px !important; min-height: 52px !important; border-radius: 12px !important; }
          .mobile-item-title { font-size: 15px !important; }
          .mobile-item-sub { font-size: 13px !important; }
          .mobile-action-btn { min-height: 54px !important; border-radius: 14px !important; font-size: 16px !important; font-weight: 700 !important; }
          .mobile-nav-btn { padding: 8px 0 !important; }
          .mobile-nav-icon { transform: scale(1.15) !important; margin-bottom: 4px !important; }
          .mobile-nav-text { font-size: 11px !important; letter-spacing: 0.2px !important; }
          
          .mobile-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); z-index: 999; opacity: 0; animation: fadeIn 0.2s forwards; }
          .mobile-drawer { position: fixed; top: 0; left: 0; bottom: 0; width: 280px; z-index: 1000; background: ${cs.bg}; transform: translateX(-100%); animation: slideIn 0.25s cubic-bezier(.4,0,.2,1) forwards; box-shadow: 4px 0 24px rgba(0,0,0,0.5); border-right: 1px solid ${cs.border}22; overflow-y: auto; padding: 20px 12px !important; }
          
        }
        
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes slideIn{from{transform:translateX(-100%)}to{transform:translateX(0)}}
        @keyframes fi{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
        @keyframes floatCard{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
        @keyframes glowPulse{0%,100%{box-shadow:0 0 0 rgba(0,0,0,0)}50%{box-shadow:0 0 16px ${accent}22}}
        
        .tc{animation:fi 0.25s cubic-bezier(.4,0,.2,1) both}
        .section-card{animation:fi 0.28s cubic-bezier(.4,0,.2,1) both;transition:border-color 0.2s,box-shadow 0.25s,transform 0.2s;will-change:transform}
        
        /* Disable Heavy GPU Animations on Mobile */
        @media (min-width: 900px) {
          .section-card:hover{border-color:${accent}44;box-shadow:0 4px 24px ${accent}11}
          .stat-card{animation:floatCard 3.5s ease-in-out infinite,glowPulse 3.5s ease-in-out infinite}
        }
        .resize-handle:hover .resize-bar{opacity:0.9!important;width:4px!important}
        .resize-handle:active .resize-bar{opacity:1!important;width:5px!important;background:${accent}!important}
      `}</style>

      <BgPattern style={settings.bgStyle || "circuit"} bg={cs} customBackgrounds={settings.customBackgrounds || []} parallaxOffset={tab === "today" ? bgParallaxOffset : 0} />

      {!isMobile && (
        <div style={{ position: "fixed", [sideNavPosition]: 0, top: 0, bottom: 0, width: 62, background: cs.card, borderInlineEnd: `1px solid ${cs.border}`, zIndex: 145, display: "flex", flexDirection: "column", alignItems: "center", padding: "10px 5px", gap: 10, paddingTop: 10 }}>
          <button
            onClick={() => { setSettingsPreferredTab("account"); setTab("settings"); setSidebarSelection({ type: null, id: null }); }}
            title={settings.lang === "ar" ? "إعدادات الحساب" : "Account settings"}
            style={{ width: 46, height: 46, borderRadius: 11, border: `1px solid ${tab === "settings" && settingsPreferredTab === "account" ? accent : cs.border}`, background: tab === "settings" && settingsPreferredTab === "account" ? accent + "22" : cs.surface, color: cs.muted, cursor: "pointer", padding: 0, display: "flex", alignItems: "center", justifyContent: "center", marginBottom: 2, overflow: "hidden" }}
          >
            {userPhoto ? (
              <img
                src={userPhoto}
                alt="profile"
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            ) : (
              <span style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: `linear-gradient(135deg,${accent},${accent}aa)`, color: "#fff", fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 800 }}>{(profileName || "M").slice(0, 1).toLowerCase()}</span>
            )}
          </button>
          {desktopRailTabs.map(item => {
            const active = (item.id === "tasks" && tab === "tasks") || (item.id === "today" && tab === "today") || (item.id === "calendar" && taskBoardPreset?.key === "calendar") || (item.id === "next7" && taskBoardPreset?.key === "next7") || (item.id === "notes" && tab === "notes") || (item.id === "pomodoro" && tab === "pomodoro") || (item.id === "settings" && tab === "settings");
            const action = () => {
              setSidebarSelection({ type: null, id: null });
              if (item.action === "tasks") setTab("tasks");
              if (item.action === "today") applyTaskPreset("today");
              if (item.action === "calendar") applyTaskPreset("calendar");
              if (item.action === "next7") applyTaskPreset("next7");
              if (item.action === "notes") setTab("notes");
              if (item.action === "settings") setTab("settings");
              if (item.action === "pomodoro") setTab("pomodoro");
            };
            return (
              <button
                key={`rail_${item.id}`}
                onClick={action}
                title={item.label}
                onPointerDown={(e) => beginRailHold(item.id, e)}
                onPointerUp={endRailHold}
                onPointerCancel={endRailHold}
                onPointerEnter={() => { if (railDragId && railDragId !== item.id) reorderRailIcons(railDragId, item.id); }}
                style={{ width: 48, height: 48, borderRadius: 12, border: `1px solid ${active ? accent + "77" : cs.border}`, background: active ? accent + "22" : "transparent", color: active ? accent : cs.muted, cursor: railDragId === item.id ? "grabbing" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", opacity: railDragId && railDragId !== item.id ? 0.85 : 1 }}
              >
                <span style={{ position: "absolute", left: 4, top: 10, display: "flex", flexDirection: "column", gap: 3, opacity: 0.45, pointerEvents: "none" }}>
                  <span style={{ width: 3, height: 3, borderRadius: 99, background: "currentColor" }} />
                  <span style={{ width: 3, height: 3, borderRadius: 99, background: "currentColor" }} />
                  <span style={{ width: 3, height: 3, borderRadius: 99, background: "currentColor" }} />
                </span>
                <span style={{ fontSize: 20, lineHeight: 1, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <TabIcon id={item.id} size={24} icons={icons} />
                </span>
                {item.id === "settings" && unreadNotices > 0 && <span style={{ position: "absolute", marginTop: -20, marginInlineStart: 18, background: "#ef4444", color: "#fff", borderRadius: 999, fontSize: 11, padding: "0 5px", lineHeight: "16px", minWidth: 16, textAlign: "center" }}>{Math.min(unreadNotices, 9)}</span>}
              </button>
            );
          })}

          {railDragId && (
            <div style={{ position: "fixed", left: railGhostPos.x + 14, top: railGhostPos.y + 14, pointerEvents: "none", zIndex: 260, background: accent, border: `1px solid ${accent}`, borderRadius: 10, color: "#fff", padding: "6px 9px", display: "flex", alignItems: "center", gap: 6, boxShadow: `0 10px 24px ${accent}66` }}>
              <TabIcon id={railDragId} size={13} icons={icons} />
              <span style={{ fontSize: 11, fontWeight: 800, whiteSpace: "nowrap" }}>{desktopRailTabs.find(x => x.id === railDragId)?.label || railDragId}</span>
            </div>
          )}

        </div>
      )}

      {notificationCenterOpen && (
        <div style={{ position: "fixed", top: 90, [sideNavPosition === "left" ? "left" : "right"]: 64, width: "min(380px,92vw)", maxHeight: "calc(100vh - 150px)", overflow: "auto", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, zIndex: 170, padding: 12, boxShadow: "0 20px 40px #0006" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800 }}>{settings.lang === "ar" ? "مركز الإشعارات" : "Notifications Center"}</div>
            <button onClick={() => setNotificationCenterOpen(false)} style={{ width: 30, height: 30, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15 }}>×</button>
          </div>
          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, marginBottom: 8 }}>{settings.lang === "ar" ? `مهام متأخرة: ${overdueOpenCount}` : `Overdue tasks: ${overdueOpenCount}`}</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {(notificationLog || []).slice(0, 40).map(item => (
              <button key={item.id} onClick={() => { setTab("tasks"); if (item.taskId) setSidebarSelection({ type: "task", id: item.taskId }); }} style={{ textAlign: "left", background: cs.surface, border: `1px solid ${item.readAt ? cs.border : accent + "66"}`, borderRadius: 9, padding: isMobile ? "14px 16px" : "9px 10px", color: cs.text, cursor: "pointer" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700 }}>{item.title}</span>
                  <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted }}>{item.channel || "notification"}</span>
                </div>
                <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.body || ""}</div>
              </button>
            ))}
            {!(notificationLog || []).length && <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, padding: "8px 4px" }}>{settings.lang === "ar" ? "لا توجد إشعارات بعد" : "No notifications yet."}</div>}
          </div>
        </div>
      )}

      {folderSidebarOpen && (
        <div onClick={() => setFolderSidebarOpen(false)} style={{ position: "fixed", inset: 0, background: "#0008", zIndex: 180, display: "flex", justifyContent: isRTL ? "flex-start" : "flex-end" }}>
          <div onClick={e => e.stopPropagation()} style={{ width: "min(380px,92vw)", height: "100%", background: cs.card, borderLeft: isRTL ? "none" : `1px solid ${cs.border}`, borderRight: isRTL ? `1px solid ${cs.border}` : "none", padding: 14, overflowY: "auto" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ fontSize: 16, fontWeight: 700 }}>{t.folders}</div>
              <button onClick={() => setFolderSidebarOpen(false)} style={{ width: 32, height: 32, borderRadius: 7, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15 }}>×</button>
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
              <input value={newRootFolderName} onChange={e => setNewRootFolderName(e.target.value)} placeholder={t.addFolder} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "9px 11px", color: cs.text, outline: "none", fontSize: isMobile ? "var(--mob-font-lg)" : 14 }} />
              <button onClick={() => { const v = (newRootFolderName || "").trim(); if (!v) return; addFolder(v, activeFolderId === "all" ? ROOT_MY_LIFE_ID : activeFolderId); setNewRootFolderName(""); }} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "0 14px", fontWeight: 700, cursor: "pointer", fontSize: 16 }}>+</button>
            </div>
            <div>{renderFolderTree(null)}</div>

            {selectedFolder && (
              <div style={{ marginTop: 10, paddingTop: 8, borderTop: `1px solid ${cs.border}33` }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Sections</div>
                  <div style={{ display: "flex", gap: 3 }}>
                    {[{ id: "tasks", label: "Tasks" }, { id: "courses", label: "Courses" }, { id: "habits", label: "Habits" }].map(s => (
                      <button key={s.id} onClick={() => { setTab("folder"); setActiveFolderPageId(s.id); }} style={{ border: "none", background: "transparent", color: cs.muted, borderRadius: 6, padding: "3px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", transition: "color 0.15s" }}>{s.label}</button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, marginTop: 8 }}>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: cs.muted, textTransform: "uppercase", letterSpacing: "0.06em" }}>Subfolders ({selectedFolderChildren.length})</div>
                  <button onClick={() => setActiveFolderId(selectedFolder.id)} style={{ border: "none", background: "transparent", color: cs.muted, borderRadius: 6, padding: "3px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>+</button>
                </div>
                {selectedFolderChildren.map((f) => (
                  <div key={`sf_${f.id}`} style={{ display: "flex", alignItems: "center", gap: 6, background: cs.surface, border: `1px solid ${cs.border}22`, borderRadius: 8, padding: isMobile ? "12px 14px" : "8px 10px", marginBottom: 4 }}>
                    <span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color, display: "inline-block" }} />
                    {editingFolderId === f.id ? (
                      <input
                        autoFocus
                        value={editingFolderName}
                        onChange={e => setEditingFolderName(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }}
                        style={{ flex: 1, background: cs.card, border: `1px solid ${accent}`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }}
                      />
                    ) : (
                      <button onClick={() => { setActiveFolderId(f.id); setTab("folder"); setFolderSidebarOpen(false); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: "pointer", padding: 0 }}>{f.name}</button>
                    )}
                    {editingFolderId === f.id ? (
                      <>
                        <button onClick={commitFolderRename} style={{ border: "none", background: accent, color: "#fff", borderRadius: 5, padding: "2px 7px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", fontWeight: 600 }}>OK</button>
                        <button onClick={cancelFolderRename} style={{ ...appIconBtnBase, width: 18, height: 18, fontSize: 10 }}>×</button>
                      </>
                    ) : (
                      <button onClick={() => beginFolderRename(f)} style={{ ...appIconBtnBase, width: 24, height: 24 }} title="Edit"><EditIcon size={12} color={cs.muted} /></button>
                    )}
                    {f.id !== ROOT_MY_LIFE_ID && <button onClick={() => deleteFolder(f.id)} style={{ ...appIconBtnBase, width: 24, height: 24, color: "#ef4444" }} title="Delete"><TrashIcon size={12} color="#ef4444" /></button>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* HEADER */}
      <div style={{ background: "var(--header-bg)", padding: isMobile ? "16px 20px 12px" : "10px 14px 8px", borderBottom: `1px solid ${cs.border}22`, position: "sticky", top: 0, zIndex: 130, backdropFilter: "var(--bg-blur)", WebkitBackdropFilter: "var(--bg-blur)", transition: "background 0.3s", [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 62 : undefined }}>
        <div style={{ maxWidth: "100%", margin: "0 auto", paddingInline: isMobile ? 0 : 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
              {isMobile && (
                <button onClick={() => setMobileDrawerOpen(true)} style={{ background: "transparent", border: "none", color: cs.text, padding: "8px 0", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
                </button>
              )}
              <div>
                <div style={{ fontSize: 20, fontWeight: 700, letterSpacing: "-0.01em" }}>{new Date().toLocaleDateString(settings.lang === "ar" ? "ar-EG" : "en-US", { weekday: "long", month: "short", day: "numeric" })}</div>
                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, color: cs.muted, marginTop: 3 }}>{tasksToday} {t.tasks} · {ovPct}% {t.progress}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cloudSync.status === "error" ? "#fca5a5" : cloudSync.status === "synced" ? "#10b981" : cs.muted, display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ display: "inline-block", animation: cloudSync.status === "saving" ? "spinSync 1.1s linear infinite" : "none" }}>{syncIcon}</span>
                <span>{isDemoMode ? "Local" : cloudSync.status === "saving" ? "Syncing" : cloudSync.status === "synced" ? "Synced" : cloudSync.status === "error" ? "Error" : "Ready"}</span>
              </span>
              {!isDemoMode && <button onClick={logout} style={{ ...appIconBtnBase, width: 38, height: 38, fontSize: 16 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
              </button>}
            </div>
          </div>
          <div style={{ height: 10, background: cs.border + "44", borderRadius: 99, overflow: "hidden", marginTop: 10 }}>
            <div style={{ height: "100%", width: `${ovPct}%`, background: `linear-gradient(90deg,${accent},${accent}88)`, borderRadius: 99, transition: "width 0.6s" }} />
          </div>
        </div>
      </div>

      {/* CONTENT */}
      <div style={{ maxWidth: "100%", margin: "0 auto", padding: isMobile ? "6px" : 0, [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 62 : undefined, position: "relative", zIndex: 1, paddingBottom: 58 }} className="tc">
        <div style={{ display: isMobile ? "block" : "grid", gridTemplateColumns: isMobile ? "1fr" : (tab === "notes" ? "1fr" : `${leftSidebarW}px 10px minmax(0,1fr) 10px ${rightSidebarW}px`), gap: 0, alignItems: "start", userSelect: isResizing ? "none" : undefined }}>
          {isMobile && mobileDrawerOpen && <div className="mobile-overlay" onClick={() => setMobileDrawerOpen(false)} />}
          {((!isMobile && sideNavPosition === "left" && tab !== "notes") || (isMobile && mobileDrawerOpen)) && (
            <aside style={{ background: cs.bg, borderInlineEnd: `1px solid ${cs.border}22`, borderRadius: 0, padding: "12px 8px", position: "sticky", top: 0, height: "100vh", overflowY: "auto", overflowX: "hidden", paddingTop: 12 }} className={isMobile ? "sidebar-modern mobile-drawer" : "sidebar-modern"}>
              <style>{`.sidebar-modern button:hover{opacity:1!important}.sidebar-nav-item{transition:background 0.15s,color 0.15s}.sidebar-nav-item:hover{background:${cs.surface}!important}.sidebar-section-btn{opacity:0;transition:opacity 0.15s}.sidebar-section:hover .sidebar-section-btn{opacity:0.7}`}</style>
              <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
                {[
                  { id: "all", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></svg>, label: settings.lang === "ar" ? "الكل" : "All", count: allOpenTasks.length, onClick: () => applyTaskPreset("all") },
                  { id: "today", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>, label: settings.lang === "ar" ? "اليوم" : "Today", count: todayOpenCount, onClick: () => applyTaskPreset("today") },
                  { id: "next7", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>, label: settings.lang === "ar" ? "الأسبوع" : "Next 7 Days", count: next7OpenCount, onClick: () => applyTaskPreset("next7") },
                  { id: "inbox", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 16 12 14 15 10 15 8 12 2 12" /><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" /></svg>, label: "Inbox", count: inboxOpenCount, onClick: () => applyTaskPreset("folder", ROOT_MY_LIFE_ID) },
                  { id: "summary", icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10" /><line x1="12" y1="20" x2="12" y2="4" /><line x1="6" y1="20" x2="6" y2="14" /></svg>, label: settings.lang === "ar" ? "الملخص" : "Summary", count: summaryCount, onClick: () => applyTaskPreset("summary") },
                ].map(item => {
                  const active = (item.id === "today" && tab === "today") || (item.id === "summary" && tab === "stats") || (item.id === "inbox" && tab === "tasks" && activeFolderId === ROOT_MY_LIFE_ID) || (item.id === "all" && tab === "tasks" && activeFolderId === "all") || (item.id === "next7" && taskBoardPreset?.key === "next7");
                  return (
                    <button key={`smart_${item.id}`} onClick={item.onClick} className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "10px 14px", borderRadius: 10, border: "none", background: active ? accent + "18" : "transparent", color: active ? accent : cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15, textAlign: "left", width: "100%", fontWeight: active ? 600 : 400, letterSpacing: "-0.01em" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 11, overflow: "hidden" }}><span style={{ color: active ? accent : cs.muted, display: "flex", flexShrink: 0 }}>{item.icon}</span><span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.label}</span></span>
                      {item.count > 0 && <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: active ? accent : cs.muted, fontWeight: 500, minWidth: 18, textAlign: "right" }}>{item.count}</span>}
                    </button>
                  );
                })}
              </div>

              <div style={{ height: 1, background: cs.border + "44", margin: "4px 8px 8px" }} />
              {/* ===== LISTS (Nested Folder Tree) ===== */}
              <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, padding: "0 12px" }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em" }}>{settings.lang === "ar" ? "القوائم" : "Lists"}</div>
                <button className="sidebar-section-btn" onClick={() => { setSidebarAddingFolder("__root__"); setSidebarNewFolderName(""); }} style={{ width: 28, height: 28, borderRadius: 7, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 18, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>+</button>
              </div>
              {sidebarAddingFolder === "__root__" && (
                <div style={{ display: "flex", gap: 4, marginBottom: 6, padding: "0 6px" }}>
                  <input autoFocus value={sidebarNewFolderName} onChange={e => setSidebarNewFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, null); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } } if (e.key === "Escape") { setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} placeholder={settings.lang === "ar" ? "اسم القائمة" : "List name"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none" }} />
                  <button onClick={() => { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, null); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 7, padding: "0 12px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer", fontWeight: 600 }}>Add</button>
                  <button onClick={() => { setSidebarAddingFolder(null); setSidebarNewFolderName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 7, padding: "0 12px", fontSize: isMobile ? "var(--mob-font-base)" : 13, cursor: "pointer" }}>×</button>
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
                {(() => {
                  const renderSidebarFolders = (parentId, depth = 0) => {
                    const children = folderChildrenMap.get(parentId ?? null) || [];
                    return children.map(f => {
                      const active = (tab === "tasks" || tab === "habits" || tab === "folder") && activeFolderId === f.id;
                      const subChildren = folderChildrenMap.get(f.id) || [];
                      const open = sidebarFolderCollapsed[f.id] !== true;
                      const isEditing = editingFolderId === f.id;
                      return (
                        <div key={`sb_f_${f.id}`}>
                          <div className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 12px", borderRadius: 9, border: "none", background: active ? accent + "18" : "transparent", marginLeft: depth * 16, cursor: "pointer", position: "relative" }}
                            onContextMenu={e => { e.preventDefault(); if (f.id !== ROOT_MY_LIFE_ID) { beginFolderRename(f); } }}
                          >
                            {subChildren.length > 0 ? (
                              <button onClick={e => { e.stopPropagation(); setSidebarFolderCollapsed(p => ({ ...p, [f.id]: !p[f.id] })); }} style={{ width: 20, height: 20, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 13, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>{open ? "▾" : "▸"}</button>
                            ) : (
                              <span style={{ width: 16, flexShrink: 0 }} />
                            )}
                            <span style={{ width: 10, height: 10, borderRadius: "50%", background: f.color, display: "inline-block", flexShrink: 0, boxShadow: `0 0 6px ${f.color}44` }} />
                            {isEditing ? (
                              <input autoFocus value={editingFolderName} onChange={e => setEditingFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") commitFolderRename(); if (e.key === "Escape") cancelFolderRename(); }} onBlur={commitFolderRename} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, outline: "none", minWidth: 0 }} />
                            ) : (
                              <button onClick={() => { setActiveFolderId(f.id); setTab("folder"); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: active ? accent : cs.text, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: "pointer", padding: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: active ? 600 : 400 }}>{f.name}</button>
                            )}
                            {openByFolder(f.id) > 0 && <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: active ? accent : cs.muted, flexShrink: 0, fontWeight: 500 }}>{openByFolder(f.id)}</span>}
                            <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); setSidebarAddingFolder(f.id); setSidebarNewFolderName(""); }} style={{ width: 20, height: 20, borderRadius: 5, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 15, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "فولدر فرعي" : "Add subfolder"}>+</button>
                            {!isEditing && (
                              <>
                                <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); beginFolderRename(f); }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 13, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "تعديل" : "Edit"}>✎</button>
                                <button className="sidebar-section-btn" onClick={e => { e.stopPropagation(); if (confirm(settings.lang === "ar" ? "حذف هذا الفولدر وكل محتوياته؟" : "Delete this folder and all contents?")) { deleteFolder(f.id); } }} style={{ width: 22, height: 22, borderRadius: 5, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }} title={settings.lang === "ar" ? "حذف" : "Delete"}>×</button>
                              </>
                            )}
                          </div>
                          {sidebarAddingFolder === f.id && (
                            <div style={{ display: "flex", gap: 4, marginTop: 2, marginLeft: (depth + 1) * 14 + 10, paddingRight: 6 }}>
                              <input autoFocus value={sidebarNewFolderName} onChange={e => setSidebarNewFolderName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, f.id); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } } if (e.key === "Escape") { setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} placeholder={settings.lang === "ar" ? "فولدر فرعي" : "Subfolder"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, padding: "5px 7px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }} />
                              <button onClick={() => { const v = sidebarNewFolderName.trim(); if (v) { addFolder(v, f.id); setSidebarAddingFolder(null); setSidebarNewFolderName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 5, padding: "0 8px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer", fontWeight: 600 }}>Add</button>
                              <button onClick={() => { setSidebarAddingFolder(null); setSidebarNewFolderName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 5, padding: "0 8px", fontSize: isMobile ? "var(--mob-font-base)" : 12, cursor: "pointer" }}>×</button>
                            </div>
                          )}
                          {open && subChildren.length > 0 && renderSidebarFolders(f.id, depth + 1)}
                        </div>
                      );
                    });
                  };
                  return renderSidebarFolders(null);
                })()}
              </div>

              {/* ===== FILTERS (Dynamic CRUD) ===== */}
              {((customFilters || []).length > 0 || addingFilter) && (
                <>
                  <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4, padding: "0 10px" }}>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>{settings.lang === "ar" ? "الفلاتر" : "Filters"}</div>
                    <button className="sidebar-section-btn" onClick={() => { setAddingFilter(true); setNewFilterName(""); setNewFilterPreset("daily_focus"); }} style={{ width: 20, height: 20, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>+</button>
                  </div>
                  {addingFilter && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 8, padding: "8px", background: cs.surface, borderRadius: 10, marginInline: 4 }}>
                      <input autoFocus value={newFilterName} onChange={e => setNewFilterName(e.target.value)} placeholder={settings.lang === "ar" ? "اسم الفلتر" : "Filter name"} style={{ background: cs.bg, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: 13, outline: "none" }} />
                      <select value={newFilterPreset} onChange={e => setNewFilterPreset(e.target.value)} style={{ background: cs.bg, border: `1px solid ${cs.border}`, borderRadius: 7, padding: "7px 10px", color: cs.text, fontSize: 13, outline: "none", appearance: "auto" }}>
                        <option value="daily_focus">{settings.lang === "ar" ? "تركيز اليوم" : "Today's Focus"}</option>
                        <option value="today">{settings.lang === "ar" ? "اليوم" : "Today"}</option>
                        <option value="next7">{settings.lang === "ar" ? "السبعة أيام القادمة" : "Next 7 Days"}</option>
                        <option value="completed">{settings.lang === "ar" ? "مكتمل" : "Completed"}</option>
                        <option value="high_priority">{settings.lang === "ar" ? "أولوية عالية" : "High Priority"}</option>
                        <option value="no_date">{settings.lang === "ar" ? "بدون تاريخ" : "No Date"}</option>
                      </select>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button onClick={() => { const v = newFilterName.trim(); if (v) { setCustomFilters(p => [...p, { id: `filter_${Date.now()}`, name: v, preset: newFilterPreset, icon: "🔍" }]); setAddingFilter(false); setNewFilterName(""); } }} style={{ flex: 1, border: "none", background: accent, color: "#fff", borderRadius: 7, padding: "7px 0", fontSize: 13, cursor: "pointer", fontWeight: 600 }}>{settings.lang === "ar" ? "إضافة" : "Add"}</button>
                        <button onClick={() => { setAddingFilter(false); setNewFilterName(""); }} style={{ flex: 1, border: `1px solid ${cs.border}`, background: "transparent", color: cs.muted, borderRadius: 7, padding: "7px 0", fontSize: 13, cursor: "pointer" }}>{settings.lang === "ar" ? "إلغاء" : "Cancel"}</button>
                      </div>
                    </div>
                  )}
                  <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
                    {(customFilters || []).map(cf => {
                      const active = taskBoardPreset?.key === cf.preset && taskBoardPreset?.filterId === cf.id;
                      const isEditing = editingFilterId === cf.id;
                      const presetIcons = { daily_focus: "🎯", today: "📅", next7: "📆", completed: "✅", high_priority: "🔴", no_date: "📭" };
                      return (
                        <div key={cf.id} className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 8, border: "none", background: active ? accent + "18" : "transparent" }}>
                          <span style={{ fontSize: 13, flexShrink: 0 }}>{presetIcons[cf.preset] || "🔍"}</span>
                          {isEditing ? (
                            <input autoFocus value={editingFilterName} onChange={e => setEditingFilterName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingFilterName.trim(); if (v) { setCustomFilters(p => p.map(x => x.id === cf.id ? { ...x, name: v } : x)); setEditingFilterId(null); } } if (e.key === "Escape") setEditingFilterId(null); }} onBlur={() => { const v = editingFilterName.trim(); if (v) { setCustomFilters(p => p.map(x => x.id === cf.id ? { ...x, name: v } : x)); } setEditingFilterId(null); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 }} />
                          ) : (
                            <button onClick={() => { applyTaskPreset(cf.preset); setTaskBoardPreset(p => ({ ...p, filterId: cf.id })); }} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: active ? accent : cs.muted, fontSize: 13, cursor: "pointer", padding: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: active ? 600 : 500 }}>
                              {cf.name}
                            </button>
                          )}
                          <button className="sidebar-section-btn" onClick={() => { setEditingFilterId(cf.id); setEditingFilterName(cf.name); }} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>✎</button>
                          <button className="sidebar-section-btn" onClick={() => setCustomFilters(p => p.filter(x => x.id !== cf.id))} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>×</button>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* ===== TAGS (CRUD like TickTick) ===== */}
              {(() => {
                const customTagNames = new Set((customTags || []).map(t => t.name));
                const autoOnly = topTaskTags.filter(t => !customTagNames.has(t.name));
                const allDisplayTags = [...(customTags || []).map(ct => {
                  const autoMatch = topTaskTags.find(at => at.name === ct.name);
                  return { ...ct, count: autoMatch ? autoMatch.count : 0, isCustom: true };
                }), ...autoOnly.map(at => ({ ...at, id: `auto_${at.name}`, isCustom: false }))];
                
                if (allDisplayTags.length === 0 && !addingTag) return null;
                
                return (
                  <>
                    <div className="sidebar-section" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4, padding: "0 10px" }}>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em" }}>{settings.lang === "ar" ? "الوسوم" : "Tags"}</div>
                      <button className="sidebar-section-btn" onClick={() => { setAddingTag(true); setNewTagName(""); }} style={{ width: 20, height: 20, borderRadius: 6, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, display: "flex", alignItems: "center", justifyContent: "center", padding: 0 }}>+</button>
                    </div>
                    {addingTag && (
                      <div style={{ display: "flex", gap: 4, marginBottom: 6, padding: "0 6px" }}>
                        <input autoFocus value={newTagName} onChange={e => setNewTagName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = newTagName.trim(); if (v) { setCustomTags(p => [...p, { id: `tag_${Date.now()}`, name: v, color: tickTagColors[((customTags || []).length) % tickTagColors.length] }]); setAddingTag(false); setNewTagName(""); } } if (e.key === "Escape") { setAddingTag(false); setNewTagName(""); } }} placeholder={settings.lang === "ar" ? "اسم الوسم" : "Tag name"} style={{ flex: 1, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 6, padding: "6px 8px", color: cs.text, fontSize: 13, outline: "none" }} />
                        <button onClick={() => { const v = newTagName.trim(); if (v) { setCustomTags(p => [...p, { id: `tag_${Date.now()}`, name: v, color: tickTagColors[((customTags || []).length) % tickTagColors.length] }]); setAddingTag(false); setNewTagName(""); } }} style={{ border: "none", background: accent, color: "#fff", borderRadius: 6, padding: "0 10px", fontSize: 12, cursor: "pointer", fontWeight: 600 }}>Add</button>
                        <button onClick={() => { setAddingTag(false); setNewTagName(""); }} style={{ border: "none", background: cs.surface, color: cs.muted, borderRadius: 6, padding: "0 10px", fontSize: 12, cursor: "pointer" }}>×</button>
                      </div>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: 1, marginBottom: 12 }}>
                      {allDisplayTags.map(tag => {
                        const active = taskBoardPreset?.key === "tag" && taskBoardPreset?.value === tag.name;
                        const isEditing = editingTagId === tag.id;
                        return (
                          <div key={`tag_${tag.id}`} className="sidebar-nav-item sidebar-section" style={{ display: "flex", alignItems: "center", gap: 7, padding: "6px 10px", borderRadius: 8, border: "none", background: active ? accent + "18" : "transparent" }}>
                            <span style={{ width: 8, height: 8, borderRadius: "50%", background: tag.color, display: "inline-block", flexShrink: 0, boxShadow: `0 0 6px ${tag.color}44` }} />
                            {isEditing ? (
                              <input autoFocus value={editingTagName} onChange={e => setEditingTagName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { const v = editingTagName.trim(); if (v) { setCustomTags(p => p.map(x => x.id === tag.id ? { ...x, name: v } : x)); setEditingTagId(null); } } if (e.key === "Escape") setEditingTagId(null); }} onBlur={() => { const v = editingTagName.trim(); if (v) { setCustomTags(p => p.map(x => x.id === tag.id ? { ...x, name: v } : x)); } setEditingTagId(null); }} style={{ flex: 1, background: cs.surface, border: `1px solid ${accent}55`, borderRadius: 6, padding: "3px 6px", color: cs.text, fontSize: 13, outline: "none", minWidth: 0 }} />
                            ) : (
                              <button onClick={() => applyTaskPreset("tag", tag.name)} style={{ flex: 1, textAlign: "left", background: "transparent", border: "none", color: active ? accent : cs.muted, fontSize: 13, cursor: "pointer", padding: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: active ? 600 : 500 }}>{tag.name}</button>
                            )}
                            {tag.count > 0 && <span style={{ fontSize: 12, color: active ? accent : cs.muted, flexShrink: 0, fontWeight: 500 }}>{tag.count}</span>}
                            {tag.isCustom && (
                              <>
                                <button className="sidebar-section-btn" onClick={() => { setEditingTagId(tag.id); setEditingTagName(tag.name); }} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>✎</button>
                                <button className="sidebar-section-btn" onClick={() => setCustomTags(p => p.filter(x => x.id !== tag.id))} style={{ width: 16, height: 16, borderRadius: 4, border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", padding: 0, flexShrink: 0 }}>×</button>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}

              <div style={{ height: 1, background: cs.border + "44", margin: "4px 8px 8px" }} />
              <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                {(() => {
                  const completedActive = taskBoardPreset?.key === "completed"; return (
                    <button onClick={() => applyTaskPreset("completed")} className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "7px 10px", borderRadius: 8, border: "none", background: completedActive ? accent + "18" : "transparent", color: completedActive ? accent : cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, textAlign: "left", width: "100%", fontWeight: completedActive ? 600 : 400 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 10 }}><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg><span>{settings.lang === "ar" ? "مكتمل" : "Completed"}</span></span>
                      {(tasks || []).filter(x => statusOf(x) === "done").length > 0 && <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 500 }}>{(tasks || []).filter(x => statusOf(x) === "done").length}</span>}
                    </button>);
                })()}
                <button className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 10px", borderRadius: 8, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, textAlign: "left", width: "100%" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
                  <span>{settings.lang === "ar" ? "لن أفعل" : "Won't Do"}</span>
                </button>
                <button className="sidebar-nav-item" style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 10px", borderRadius: 8, border: "none", background: "transparent", color: cs.muted, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-lg)" : 14, textAlign: "left", width: "100%" }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                  <span>{settings.lang === "ar" ? "المهملات" : "Trash"}</span>
                </button>
              </div>
            </aside>
          )}

          {!isMobile && sideNavPosition === "right" && tab !== "notes" && (
            <aside style={{ background: cs.card, borderInlineEnd: `1px solid ${cs.border}`, borderRadius: 0, padding: "8px", position: "sticky", top: 0, height: "100vh", overflowY: "auto", paddingTop: 8 }}>
              {renderQuickOrSelectionPanel()}
            </aside>
          )}

          {/* Left resize handle */}
          {!isMobile && tab !== "notes" && <div onMouseDown={onResizeLeftStart} className="resize-handle" style={{ width: 10, cursor: "col-resize", display: "flex", alignItems: "center", justifyContent: "center", userSelect: "none", position: "sticky", top: 0, height: "100vh", zIndex: 5 }}><div className="resize-bar" style={{ width: 3, height: 50, borderRadius: 3, background: cs.border, opacity: 0.4, transition: "opacity 0.2s, width 0.2s" }} /></div>}

          <div style={{ padding: "0 4px" }}>

            {/* TODAY */}
            {tab === "today" && (
              <>
                {!!gentleTaskNotice && (
                  <div style={{ background: accent + "15", border: `1px solid ${accent}55`, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px", marginBottom: 8, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                    <div style={{ fontSize: 11, color: cs.text }}>{gentleTaskNotice}</div>
                    <button onClick={() => setGentleTaskNotice("")} style={{ width: 22, height: 22, borderRadius: 6, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer" }}>×</button>
                  </div>
                )}
                {/* Daily Progress Summary */}
                {(() => {
                  const todayHabTotal = visibleTodayHabits.length;
                  const todayHabDone = visibleTodayHabits.filter(h => focusDayHabits[h.id]).length;
                  const todayTskTotal = todayPendingTasks.length + todayCompletedTasks.length;
                  const todayTskDone = todayCompletedTasks.length;
                  const coursesFolderId = (folders || []).find(f => ["OOP Python", "Mini RAG", "Gen AI"].some(n => (folders || []).some(ch => ch.name === n && ch.parentId === f.id)))?.id;
                  const chaptersDone = coursesFolderId ? (() => { const scope = collectFolderScopeIds(coursesFolderId); return (tasks || []).filter(t => t.done && t.completedOn === todayFocusDate && scope && scope.has(t.folderId)).length; })() : 0;
                  return (
                    <div style={{ display: "flex", alignItems: "center", gap: 12, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, padding: isMobile ? "10px 14px" : "7px 12px", marginBottom: 4, fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted, flexWrap: "wrap" }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: "#10b981", display: "inline-block" }} />{todayHabDone}/{todayHabTotal} {settings.lang === "ar" ? "عادات" : "habits"}</span>
                      <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: accent, display: "inline-block" }} />{todayTskDone}/{todayTskTotal} {settings.lang === "ar" ? "مهام" : "tasks"}</span>
                      {chaptersDone > 0 && <span style={{ display: "flex", alignItems: "center", gap: 4 }}><span style={{ width: 7, height: 7, borderRadius: "50%", background: "#f59e0b", display: "inline-block" }} />{chaptersDone} {settings.lang === "ar" ? "فصول" : "chapters"}</span>}
                    </div>
                  );
                })()}
                <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "10px 12px", marginBottom: 4 }}>
                  <button onClick={() => setTodayOpen(p => ({ ...p, timeline: !p.timeline }))} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                      <span>{t.today}</span>
                      {selectedFolder && <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 600, color: accent, background: accent + "1a", border: `1px solid ${accent}55`, borderRadius: 99, padding: "2px 7px" }}>{selectedFolder.name}</span>}
                    </div>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{todayPendingTasks.length} open • {todayCompletedTasks.length} done {todayOpen.timeline ? "▴" : "▾"}</div>
                  </button>
                  {todayOpen.timeline && <>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 7, paddingInline: 2 }}>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, color: accent }}>{focusMonthLabel}</div>
                      <button onClick={() => { setTodayFocusDate(todayDateKey); setDayCenterTick(v => v + 1); }} style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, padding: "6px 14px", borderRadius: 999, border: `1px solid ${accent}66`, background: accent + "14", color: accent, cursor: "pointer", fontWeight: 700 }}>{isRTL ? "اليوم" : "Today"}</button>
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
                      style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4, cursor: dayDragRef.current.active ? "grabbing" : "grab", userSelect: "none" }}
                    >
                      {dayStrip.map((d) => {
                        const isSelected = todayFocusDate === d.iso;
                        return (
                          <button key={d.iso} data-day-iso={d.iso} onClick={() => { if (suppressDayClickRef.current) return; setTodayFocusDate(d.iso); }} style={{ minWidth: 100, padding: "10px 12px", borderRadius: 12, cursor: "pointer", background: isSelected ? accent + "2e" : cs.surface, border: `1px solid ${isSelected ? accent : cs.border}`, boxShadow: isSelected ? `0 0 0 1px ${accent}88 inset, 0 6px 18px ${accent}22` : "none", color: isSelected ? accent : cs.muted, textAlign: "center", position: "relative" }}>
                            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, marginBottom: 2 }}>{d.label}</div>
                            <div style={{ fontSize: 18, fontWeight: 800, color: isSelected ? accent : cs.text }}>{d.day}</div>
                            {!isSelected && d.isTodayDay && <span style={{ position: "absolute", bottom: 4, left: "50%", transform: "translateX(-50%)", width: 6, height: 6, borderRadius: "50%", background: accent, opacity: 0.85 }} />}
                          </button>
                        );
                      })}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10 }}>
                      {!todayPendingTasks.length && !todayCompletedTasks.length && (() => {
                        const coursesFolderId = (folders || []).find(f => ["OOP Python", "Mini RAG", "Gen AI"].some(n => (folders || []).some(ch => ch.name === n && ch.parentId === f.id)))?.id;
                        if (coursesFolderId) {
                          const scope = collectFolderScopeIds(coursesFolderId);
                          const nextTask = (tasks || []).find(t => !t.done && scope && scope.has(t.folderId));
                          if (nextTask) {
                            const taskFolder = (folders || []).find(f => f.id === nextTask.folderId);
                            return (
                              <div style={{ background: accent + "12", border: `1px solid ${accent}44`, borderRadius: 10, padding: isMobile ? "16px" : "12px 14px", textAlign: "center" }}>
                                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.text, marginBottom: 6 }}>{settings.lang === "ar" ? `تابع من حيث توقفت → ${nextTask.title}` : `Continue where you left off → ${nextTask.title}`}</div>
                                {taskFolder && <div style={{ fontSize: 11, color: cs.muted, marginBottom: 8 }}>{taskFolder.name}</div>}
                                <button onClick={() => setSidebarSelection({ type: "task", id: nextTask.id })} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 20px", cursor: "pointer", fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>{settings.lang === "ar" ? "ابدأ الآن" : "Start now"}</button>
                              </div>
                            );
                          }
                        }
                        return <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted, textAlign: "center", padding: "12px 4px" }}>{settings.lang === "ar" ? "لا مهام — يوم هادئ" : "No tasks for selected day"}</div>;
                      })()}
                      {todayPendingTasks.map(task => {
                        const folder = (folders || []).find(f => f.id === task.folderId);
                        return (
                          <div
                            key={task.id}
                            onClick={() => setSidebarSelection({ type: "task", id: task.id })}
                            onPointerDown={() => startTodayTaskPress(task.id)}
                            onPointerUp={() => { endTodayTaskPress(); setDragTodayTaskId(null); }}
                            onPointerCancel={() => { endTodayTaskPress(); setDragTodayTaskId(null); }}
                            onPointerEnter={() => { if (dragTodayTaskId && dragTodayTaskId !== task.id) reorderTodayTasks(dragTodayTaskId, task.id); }}
                            style={{ display: "flex", flexDirection: "column", gap: 6, padding: "10px 12px", background: dragTodayTaskId === task.id ? accent + "22" : cs.surface, border: `1px solid ${dragTodayTaskId === task.id ? accent : cs.border}`, borderRadius: 10, opacity: task.done ? 0.65 : 1, cursor: dragTodayTaskId === task.id ? "grabbing" : "pointer" }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <button onClick={() => toggleTaskDone(task.id)} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${task.done ? "#10b981" : cs.border}`, background: task.done ? "#10b981" : "transparent", color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{task.done ? "✓" : ""}</button>
                              <div onClick={() => setExpandedTodayTaskId(x => x === task.id ? null : task.id)} style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ fontSize: 16, fontWeight: 600, textDecoration: task.done ? "line-through" : "none" }}>{task.title}</div>
                                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{folder?.name || "Inbox"} • {t[task.taskType] || task.taskType} • {task.priority}</div>
                              </div>
                              <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, color: cs.muted }}>{expandedTodayTaskId === task.id ? "▴" : "▾"}</span>
                              {settings.showDatePickerIcon !== false && <label onClick={e => e.stopPropagation()} style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0, position: "relative", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }} title={settings.lang === "ar" ? "تاريخ الاستحقاق" : "Due date"}>
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={task.dueDate ? accent : cs.muted} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                                <input type="date" value={task.dueDate || ""} onChange={e => { e.stopPropagation(); updateTask(task.id, { dueDate: e.target.value }); }} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%", height: "100%" }} />
                              </label>}
                              <button onClick={e => openTaskCtxMenu(e, task.id)} style={{ ...appIconBtnBase, width: 28, height: 28, flexShrink: 0 }}><MoreIcon size={14} color={cs.muted} /></button>
                              {!!task.dueTime && <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{task.dueTime}</div>}
                            </div>
                            {expandedTodayTaskId === task.id && (
                              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 8, padding: 8, lineHeight: 1.5 }}>
                                {(task.note || "").trim() || "No details"}
                                {!!(task.tags || []).length && <div style={{ marginTop: 4 }}>{(task.tags || []).map((tg, i) => <span key={`${task.id}_tg_${i}`} style={{ marginInlineEnd: 4 }}>#{tg}</span>)}</div>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {!!todayCompletedTasks.length && (
                        <div style={{ marginTop: 6, paddingTop: 8, borderTop: `1px solid ${cs.border}` }}>
                          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 700, color: cs.muted, marginBottom: 8 }}>Completed on {todayFocusDate} ({todayCompletedTasks.length})</div>
                          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                            {todayCompletedTasks.map(task => {
                              const folder = (folders || []).find(f => f.id === task.folderId);
                              return (
                                <div key={`done_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px", background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 10, opacity: 0.7, cursor: "pointer" }}>
                                  <button onClick={() => toggleTaskDone(task.id)} style={{ width: 24, height: 24, borderRadius: "50%", border: "2px solid #10b981", background: "#10b981", color: "#fff", cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>✓</button>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontSize: 16, fontWeight: 600, textDecoration: "line-through" }}>{task.title}</div>
                                    <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{folder?.name || "My Life"} • {t[task.taskType] || task.taskType} • {task.priority}</div>
                                  </div>
                                  {!!task.dueTime && <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{task.dueTime}</div>}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </>}
                </div>

                <div style={{ background: cs.card, borderRadius: 14, padding: "13px", marginBottom: 4, border: `1px solid ${cs.border}` }}>
                  <button onClick={() => setTodayOpen(p => ({ ...p, habits: !p.habits }))} style={{ width: "100%", display: "flex", justifyContent: "space-between", marginBottom: 8, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 17, display: "flex", alignItems: "center", gap: 7 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg> {t.todayHabits}</div>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700, color: habDone === visibleTodayHabits.length ? "#10b981" : cs.muted }}>{habDone}/{visibleTodayHabits.length} {todayOpen.habits ? "▴" : "▾"}</div>
                  </button>
                  {todayOpen.habits && <>
                    <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden", marginBottom: 10 }}>
                      <div style={{ height: "100%", width: `${Math.round(habDone / Math.max(visibleTodayHabits.length, 1) * 100)}%`, background: `linear-gradient(90deg,#10b981,${accent})`, borderRadius: 99, transition: "width 0.4s" }} />
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 8 }}>
                      {visibleTodayHabits.map(h => (
                        <div key={h.id} onClick={() => { setSidebarSelection({ type: "habit", id: h.id }); toggleHab(h.id, todayFocusDate); }} style={{ display: "flex", alignItems: "center", gap: 8, background: focusDayHabits[h.id] ? h.color + "20" : cs.bg, border: "none", borderRadius: 11, padding: "11px 12px", cursor: "pointer", transition: "all 0.2s", boxShadow: "none" }}>
                          <span style={{ fontSize: 20 }}>{focusDayHabits[h.id] ? "✅" : getHabitIcon(h.iconKey)}</span>
                          <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 600, color: focusDayHabits[h.id] ? h.color : cs.muted }}>{h.name}</span>
                        </div>
                      ))}
                    </div>
                  </>}
                </div>

                <button onClick={() => setTodayOpen(p => ({ ...p, study: !p.study }))} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: 17, marginBottom: 4, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}><span style={{ display: "flex", alignItems: "center", gap: 7 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg> {settings.lang === "ar" ? "مهام بخطوات" : "Task Steps"}</span> <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, color: cs.muted }}>{todayOpen.study ? "▴" : "▾"}</span></button>
                {todayOpen.study && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
                    {!todaySubtaskTasks.length && (
                      <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "12px", fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, textAlign: "center" }}>{settings.lang === "ar" ? "لا توجد مهام فرعية مجدولة لهذا اليوم" : "No subtask tasks scheduled for this day"}</div>
                    )}
                    {todaySubtaskTasks.map(task => {
                      const sc = countSubDeep(task.subtasks);
                      const doneCount = sc.done;
                      const totalCount = sc.total;
                      const nextUndone = findNextUndoneDeep(task.subtasks);
                      const flatSubs = flatSubsDeep(task.subtasks);
                      const nextIdx = flatSubs.findIndex(s => s.id === nextUndone?.id);
                      const folder = (folders || []).find(f => f.id === task.folderId);
                      const pct = Math.round(doneCount / Math.max(totalCount, 1) * 100);
                      return (
                        <div key={`step_task_${task.id}`} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "13px", boxShadow: `0 0 12px ${accent}12` }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 9, marginBottom: 8 }}>
                            <span style={{ fontSize: 20 }}>{icons.tab_tasks}</span>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 700, fontSize: 16, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title}</div>
                              <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{folder?.name || "Inbox"} • {task.dueDate || "-"}</div>
                            </div>
                            <div style={{ fontSize: 17, fontWeight: 800, color: accent }}>{pct}%</div>
                          </div>
                          <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden", marginBottom: 9 }}>
                            <div style={{ height: "100%", width: `${pct}%`, background: accent, borderRadius: 99, transition: "width 0.4s" }} />
                          </div>
                          <div style={{ background: cs.surface, borderRadius: 10, padding: "10px", marginBottom: 7, border: `1px solid ${cs.border}` }}>
                            <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted, marginBottom: 5 }}>{settings.lang === "ar" ? "المهام الفرعية" : "Subtasks"} {doneCount}/{totalCount}</div>
                            {flatSubs.map((sub, xi) => {
                              const isDone = !!sub.done;
                              const isCur = sub.id === nextUndone?.id;
                              return (
                                <div key={`today_sub_${task.id}_${sub.id || xi}`} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 8px", borderRadius: 7, marginBottom: 2, marginLeft: sub._depth * 14, background: isCur ? accent + "12" : "transparent", border: isCur ? `1px solid ${accent}33` : "1px solid transparent" }}>
                                  <div style={{ width: 20, height: 20, borderRadius: "50%", flexShrink: 0, fontSize: 10, display: "flex", alignItems: "center", justifyContent: "center", background: isDone ? accent : (isCur ? accent + "55" : cs.border), color: isDone ? "#fff" : cs.muted }}>{isDone ? "✓" : xi + 1}</div>
                                  <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: isDone ? cs.muted : (isCur ? cs.text : cs.muted), textDecoration: isDone ? "line-through" : "none" }}>{sub.title}</span>
                                  {isCur && <span style={{ marginLeft: "auto", fontSize: 10, background: accent, color: "#fff", padding: "2px 7px", borderRadius: 99, fontWeight: 700, flexShrink: 0 }}>{t.now}</span>}
                                </div>
                              );
                            })}
                          </div>
                          <div style={{ display: "flex", gap: 7 }}>
                            <button onClick={() => completeNextSubtaskForTask(task.id)} disabled={!nextUndone} style={{ flex: 1, padding: "10px", background: accent, border: "none", borderRadius: 10, color: "#fff", fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: !nextUndone ? "not-allowed" : "pointer", opacity: !nextUndone ? 0.6 : 1 }}>{t.subTaskDone}</button>
                            <button onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ padding: "10px 14px", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 10, color: cs.muted, fontSize: isMobile ? "var(--mob-font-lg)" : 14, cursor: "pointer" }}>{settings.lang === "ar" ? "فتح" : "Open"}</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {visibleCoursesForFolder.filter(c => !c.locked).length > 0 && (
                  <div style={{ background: cs.card, borderRadius: 14, padding: "13px", marginBottom: 4, border: `1px solid ${cs.border}` }}>
                    <button onClick={() => setTodayOpen(p => ({ ...p, courses: p.courses !== false ? false : true }))} style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 700, fontSize: 17, marginBottom: 8, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 7 }}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg> {settings.lang === "ar" ? "كورسات نشطة" : "Active Courses"}</span>
                      <span style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{visibleCoursesForFolder.filter(c => !c.locked).length} {todayOpen.courses !== false ? "▴" : "▾"}</span>
                    </button>
                    {todayOpen.courses !== false && (
                      <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
                        {visibleCoursesForFolder.filter(c => !c.locked).map(renderCourseCard)}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* COURSES */}
            {tab === "courses" && (
              <>
                <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: isMobile ? "var(--mob-p)" : "12px 14px", marginBottom: 10 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{settings.lang === "ar" ? "كل المهام التي تحتوي على مهام فرعية" : "All tasks with subtasks"}</div>
                    <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{tasksWithSubtasks.length}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {!tasksWithSubtasks.length && <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: cs.muted }}>{settings.lang === "ar" ? "لا توجد مهام فرعية بعد" : "No subtasks tasks yet"}</div>}
                    {tasksWithSubtasks.map(task => {
                      const sc = countSubDeep(task.subtasks);
                      const total = sc.total;
                      const done = sc.done;
                      const pct = Math.round(done / Math.max(total, 1) * 100);
                      const isExp = expSubtaskTaskId === task.id;
                      const flatList = flatSubsDeep(task.subtasks);
                      return (
                        <div key={`subhub_${task.id}`} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 9, padding: "9px 11px" }}>
                          <button onClick={() => setExpSubtaskTaskId(isExp ? null : task.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
                            <div style={{ flex: 1, textAlign: "left" }}>
                              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700 }}>{task.title}</div>
                              <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{done}/{total} • {pct}%</div>
                            </div>
                            <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{isExp ? "▲" : "▼"}</div>
                          </button>
                          <div style={{ height: 3, background: cs.border, borderRadius: 99, overflow: "hidden", marginTop: 6 }}>
                            <div style={{ height: "100%", width: `${pct}%`, background: accent, borderRadius: 99 }} />
                          </div>
                          {isExp && (
                            <div style={{ marginTop: 6, display: "flex", flexDirection: "column", gap: 3 }}>
                              {flatList.map(sub => (
                                <div key={sub.id} style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, color: sub.done ? cs.muted : cs.text, textDecoration: sub.done ? "line-through" : "none", marginLeft: sub._depth * 14 }}>{sub.done ? "✓" : "•"} {sub.title}</div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: isMobile ? "var(--mob-p)" : "12px 14px", marginBottom: 10, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>Manage courses directly from this tab</div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 6, minWidth: 190 }}>
                    <input
                      value={newCourseInlineName}
                      onChange={e => setNewCourseInlineName(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && addInlineCourse()}
                      placeholder={settings.lang === "ar" ? "اسم الكورس" : "Course name"}
                      style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 8, padding: "7px 10px", color: cs.text, fontSize: isMobile ? "var(--mob-font-base)" : 13, outline: "none" }}
                    />
                    <button onClick={addInlineCourse} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>+ Add Course</button>
                  </div>
                </div>

                {visibleCoursesForFolder.map(renderCourseCard)}
              </>
            )}

            {/* TASKS */}
            {
              tab === "tasks" && (
                <TaskBoard tasks={tasks} setTasks={setTasks} folders={folders} t={t} bg={cs} accent={accent} isRTL={isRTL} activeFolderId={activeFolderId} onActiveFolderChange={setActiveFolderId} onSelectTask={(id, subId) => { setSidebarSelection({ type: "task", id }); if (subId) setOpenSubtaskId(subId); }} externalPreset={taskBoardPreset} onNotificationEvent={pushNotificationEntry} defaultNotifyChannel={settings.notifyChannel || "notification"} defaultNotifySound={settings.notifySound || "tick"} />
              )
            }

            {
              tab === "more" && (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 10 }}>
                  {[
                    { id: "graph", title: t.graph, desc: settings.lang === "ar" ? "نظرة بصرية شاملة" : "Visual progress map", icon: (settings.iconStyle || "modern") === "modern" ? <TabIcon id="graph" size={20} icons={icons} /> : icons.tab_graph },
                    { id: "notes", title: t.notes, desc: settings.lang === "ar" ? "ملاحظات وأفكار" : "Notes and ideas", icon: (settings.iconStyle || "modern") === "modern" ? <TabIcon id="notes" size={20} icons={icons} /> : icons.tab_notes },
                    { id: "stats", title: t.stats, desc: settings.lang === "ar" ? "تحليلات الأداء" : "Performance analytics", icon: (settings.iconStyle || "modern") === "modern" ? <TabIcon id="stats" size={20} icons={icons} /> : icons.tab_stats },
                  ].map(item => (
                    <button key={item.id} onClick={() => { setTab(item.id); setSidebarSelection({ type: null, id: null }); }} style={{ textAlign: "left", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "14px 12px", cursor: "pointer", color: cs.text, display: "flex", flexDirection: "column", gap: 8 }}>
                      <div style={{ color: accent, display: "flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, borderRadius: 10, background: accent + "18", border: `1px solid ${accent}44` }}>{item.icon}</div>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, fontWeight: 700 }}>{item.title}</div>
                      <div style={{ fontSize: 11, color: cs.muted }}>{item.desc}</div>
                    </button>
                  ))}
                </div>
              )
            }

            {/* HABITS */}
            {
              tab === "habits" && (
                <>
                  <div
                    onTouchStart={onHabitsTouchStart}
                    onTouchEnd={onHabitsTouchEnd}
                    style={{ marginBottom: 8 }}
                  >
                    <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 10, padding: isMobile ? "var(--mob-p)" : "12px 14px", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                      <input
                        value={newHabitInlineName}
                        onChange={e => setNewHabitInlineName(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && addInlineHabit()}
                        placeholder={settings.lang === "ar" ? "أضف عادة جديدة..." : "Add a new habit..."}
                        style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: isMobile ? "var(--mob-font-lg)" : 15, padding: "5px 0" }}
                      />
                      <button onClick={addInlineHabit} style={{ background: accent, border: "none", borderRadius: 8, color: "#fff", padding: "8px 16px", cursor: "pointer", fontWeight: 600, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>+</button>
                    </div>

                    {visibleHabitsForFolder.map(h => (
                      <div key={h.id} onClick={() => { setHabitMenuId(null); setSidebarSelection({ type: "habit", id: h.id }); }} style={{ display: "flex", alignItems: "center", gap: 12, background: todayH[h.id] ? h.color + "12" : cs.card, border: `1px solid ${todayH[h.id] ? h.color + "33" : cs.border + "22"}`, borderRadius: 10, padding: "13px 14px", cursor: "pointer", transition: "all 0.15s", marginBottom: 4, position: "relative" }}>
                        <div style={{ width: 42, height: 42, borderRadius: 10, background: todayH[h.id] ? h.color : cs.surface, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 19, transition: "all 0.2s", flexShrink: 0 }}>{todayH[h.id] ? "✓" : getHabitIcon(h.iconKey)}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 600, color: todayH[h.id] ? h.color : cs.text }}>{h.name}</div>
                          <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 14, color: cs.muted }}>{icons.recovery} {streakFn(h.id)}{streakFn(h.id) >= 3 ? " 🔥" : ""} {t.streak} · {getHabitWeekDone(h.id)}/{h.targetDays || 7} {settings.lang === "ar" ? "أيام" : "days"}</div>
                          <div style={{ display: "flex", gap: 3, marginTop: 4 }}>{Array.from({ length: 7 }, (_, i) => { const d = new Date(); const dayOfWeek = d.getDay(); const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek; d.setDate(d.getDate() + mondayOffset + i); const dk = toDateKey(d); const done = !!(habHist[dk] || {})[h.id]; return <div key={i} style={{ width: 14, height: 14, borderRadius: 3, background: done ? h.color : cs.border + "55", transition: "background 0.2s", boxShadow: done ? `0 0 4px ${h.color}44` : "none" }} title={dk} />; })}</div>
                        </div>
                        <button
                          onClick={e => { e.stopPropagation(); setHabitMenuId(prev => prev === h.id ? null : h.id); }}
                          style={{ ...appIconBtnBase, width: 26, height: 26 }}
                          title={settings.lang === "ar" ? "إجراءات" : "Actions"}
                        >
                          <MoreIcon size={13} color={cs.muted} />
                        </button>
                        {habitMenuId === h.id && (
                          <div onClick={e => e.stopPropagation()} style={{ position: "absolute", top: 42, right: 12, background: cs.card, border: `1px solid ${cs.border}33`, borderRadius: 10, padding: 4, minWidth: 130, boxShadow: "0 8px 24px #0006", zIndex: 60 }}>
                            <button onClick={() => { setHabitMenuId(null); openHabitEditor(h); }} style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", border: "none", background: "transparent", color: cs.text, cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
                              <EditIcon size={12} color={cs.muted} />
                              <span>{settings.lang === "ar" ? "تعديل" : "Edit"}</span>
                            </button>
                            <button onClick={() => { setHabitMenuId(null); deleteHabit(h.id); }} style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "7px 8px", border: "none", background: "transparent", color: "#ef4444", cursor: "pointer", borderRadius: 8, textAlign: "left", fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>
                              <TrashIcon size={12} color="#ef4444" />
                              <span>{settings.lang === "ar" ? "حذف" : "Delete"}</span>
                            </button>
                          </div>
                        )}
                        <button onClick={(e) => { e.stopPropagation(); toggleHab(h.id, TODAY); }} style={{ width: 22, height: 22, borderRadius: "50%", border: `2px solid ${todayH[h.id] ? h.color : cs.border}`, background: todayH[h.id] ? h.color : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "#fff", flexShrink: 0, transition: "all 0.2s", cursor: "pointer" }}>{todayH[h.id] ? "✓" : ""}</button>
                      </div>
                    ))}
                    {visibleHabitsForFolder.length === 0 && (
                      <div style={{ textAlign: "center", padding: "24px 0", color: cs.muted, fontSize: isMobile ? "var(--mob-font-lg)" : 14 }}>{settings.lang === "ar" ? "لا توجد عادات" : "No habits yet"}</div>
                    )}
                  </div>
                </>
              )
            }

             {
                tab === "folder" && (
                  <>
                    <div style={{ marginBottom: 16 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <div style={{ fontSize: isMobile ? 26 : 22, fontWeight: 800, color: cs.text, letterSpacing: "-0.02em" }}>{selectedFolder?.name || (settings.lang === "ar" ? "قائمة" : "List")}</div>
                      </div>
                    </div>

                    {(() => {
                      const children = folderChildrenMap.get(activeFolderId) || [];
                      const folderCourses = (courseDefs || []).filter(c => (c.folderId || ROOT_MY_LIFE_ID) === (activeFolderId || ROOT_MY_LIFE_ID));
                      const folderHabits = (habitDefs || []).filter(h => (h.folderId || ROOT_MY_LIFE_ID) === (activeFolderId || ROOT_MY_LIFE_ID));
                      const activePage = currentFolderPage || folderViewPages[0];

                      return (
                        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                          
                          {/* 1. SUBFOLDERS (GRID) */}
                          {children.length > 0 && (
                            <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(auto-fill, minmax(200px, 1fr))", gap: 14 }}>
                              {children.map(f => (
                                <button
                                  key={f.id}
                                  onClick={() => setActiveFolderId(f.id)}
                                  onContextMenu={e => { e.preventDefault(); beginFolderRename(f); }}
                                  className="folder-card"
                                  style={{ 
                                    display: "flex", 
                                    flexDirection: "column", 
                                    alignItems: "flex-start", 
                                    gap: 12, 
                                    padding: "24px 20px", 
                                    background: cs.card, 
                                    border: `1px solid ${cs.border}33`, 
                                    borderRadius: 20, 
                                    cursor: "pointer", 
                                    textAlign: "left",
                                    transition: "all 0.2s cubic-bezier(0.4, 0, 0.2, 1)",
                                    boxShadow: "0 6px 16px rgba(0,0,0,0.04)"
                                  }}
                                >
                                  <div style={{ width: 14, height: 14, borderRadius: "50%", background: f.color || accent, boxShadow: `0 0 12px ${f.color || accent}66` }} />
                                  <div style={{ fontWeight: 700, fontSize: isMobile ? 17 : 16, color: cs.text, overflow: "hidden", textOverflow: "ellipsis", width: "100%", whiteSpace: "nowrap" }}>{f.name}</div>
                                  <div style={{ fontSize: 12, color: cs.muted, fontWeight: 500 }}>{(tasks || []).filter(t => t.folderId === f.id && !t.done).length} {t.tasks}</div>
                                </button>
                              ))}
                              <button
                                onClick={() => { setSidebarAddingFolder(activeFolderId); setSidebarNewFolderName(""); }}
                                style={{ 
                                  display: "flex", 
                                  flexDirection: "column", 
                                  alignItems: "center", 
                                  justifyContent: "center",
                                  gap: 10, 
                                  padding: "24px 20px", 
                                  background: "transparent", 
                                  border: `2px dashed ${cs.border}66`, 
                                  borderRadius: 20, 
                                  cursor: "pointer", 
                                  color: cs.muted,
                                  transition: "all 0.2s"
                                }}
                              >
                                <span style={{ fontSize: 28 }}>+</span>
                                <span style={{ fontSize: 13, fontWeight: 600 }}>{settings.lang === "ar" ? "مجلد جديد" : "New Folder"}</span>
                              </button>
                            </div>
                          )}

                          {/* 2. PAGES (TABS) & ADD PAGE BUTTON */}
                          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                            <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 8, overflowX: "auto", paddingBottom: 4, scrollbarWidth: "none" }}>
                                {folderViewPages.map(p => {
                                  const isActive = activePage?.id === p.id;
                                  const isEditing = editingPageId === p.id;
                                  return (
                                    <div key={p.id} style={{ position: "relative", display: "flex", alignItems: "center" }}>
                                      {isEditing ? (
                                        <div style={{ display: "flex", gap: 4, background: cs.card, padding: "4px 8px", borderRadius: 12, border: `1px solid ${accent}` }}>
                                          <input 
                                            autoFocus
                                            value={editingPageName}
                                            onChange={e => setEditingPageName(e.target.value)}
                                            onKeyDown={e => { if (e.key === "Enter") commitRenameFolderPage(); if (e.key === "Escape") cancelRenameFolderPage(); }}
                                            style={{ background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 14, width: 80 }}
                                          />
                                          <button onClick={commitRenameFolderPage} style={{ background: "transparent", border: "none", color: accent, cursor: "pointer", fontWeight: 800 }}>✓</button>
                                        </div>
                                      ) : (
                                        <div style={{ display: "flex", alignItems: "center", background: isActive ? accent : cs.card, borderRadius: 12, border: `1px solid ${isActive ? accent : cs.border}33`, transition: "all 0.2s", padding: "0 10px" }}>
                                          {(() => {
                                            const pt = PAGE_TYPES.find(x => x.id === (p.pageType || 'tasks')) || PAGE_TYPES[0];
                                            return (
                                              <div style={{ marginRight: -10, marginLeft: 4, transform: 'scale(0.8)', opacity: isActive ? 1 : 0.7 }}>
                                                <TabIcon id={pt.id} size={16} icons={icons} />
                                              </div>
                                            );
                                          })()}
                                          <button
                                            onClick={() => setActiveFolderPageId(p.id)}
                                            onContextMenu={e => { e.preventDefault(); beginRenameFolderPage(p); }}
                                            style={{
                                              padding: "10px 14px",
                                              fontSize: 14,
                                              fontWeight: 700,
                                              background: "transparent",
                                              border: "none",
                                              color: isActive ? "#fff" : cs.text,
                                              whiteSpace: "nowrap",
                                              cursor: "pointer",
                                            }}
                                          >
                                            {settings.lang === "ar" ? (p.nameAr || p.name) : (p.nameEn || p.name)}
                                          </button>
                                          <button 
                                            onClick={() => deleteFolderCustomPage(p.id)}
                                            style={{ 
                                              background: "transparent", 
                                              border: "none", 
                                              color: isActive ? "#fff" : cs.muted, 
                                              cursor: "pointer", 
                                              opacity: 0.6,
                                              fontSize: 16,
                                              padding: "0 4px"
                                            }}
                                          >×</button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>

                            <button
                              onClick={() => { setNewFolderPageName(""); setSidebarAddingPage(activeFolderId); }}
                              style={{ 
                                width: 38, 
                                height: 38, 
                                borderRadius: 12, 
                                background: cs.card, 
                                border: `1px solid ${cs.border}55`, 
                                color: accent, 
                                fontSize: 22, 
                                cursor: "pointer", 
                                display: "flex", 
                                alignItems: "center", 
                                justifyContent: "center",
                                transition: "all 0.2s",
                                flexShrink: 0
                              }}
                            >+</button>
                          </div>

                          {/* 3. ACTIVE PAGE CONTENT */}
                          <div style={{ flex: 1, position: "relative" }}>
                            {sidebarAddingPage === activeFolderId && (
                              <div style={{ 
                                position: "absolute", 
                                top: 10, 
                                left: 10, 
                                right: 10, 
                                background: cs.surface, 
                                border: `1px solid ${cs.border}55`, 
                                borderRadius: 24, 
                                padding: "20px", 
                                boxShadow: "0 20px 50px rgba(0,0,0,0.3)", 
                                zIndex: 1000, 
                                display: "flex", 
                                flexDirection: "column", 
                                gap: 16,
                                backdropFilter: "blur(10px)",
                                animation: "fadeIn 0.2s ease-out"
                              }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                  <div style={{ fontSize: 16, fontWeight: 800, color: cs.text }}>{settings.lang === "ar" ? "اختر نوع الصفحة" : "Choose Page Type"}</div>
                                  <button onClick={() => setSidebarAddingPage(null)} style={{ background: cs.card, border: "none", color: cs.muted, cursor: "pointer", width: 32, height: 32, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
                                </div>
                                <div style={{ display: "flex", flexDirection: "row", gap: 12, justifyContent: "space-between", margin: "8px 0" }}>
                                  {PAGE_TYPES.filter(pt => ["tasks","notebook","habits","goal","review"].includes(pt.id)).map(pt => (
                                    <button
                                      key={pt.id}
                                      onClick={() => { addFolderCustomPage(pt.id); setSidebarAddingPage(null); }}
                                      style={{
                                        flex: 1,
                                        minWidth: 0,
                                        display: "flex",
                                        flexDirection: "column",
                                        alignItems: "center",
                                        gap: 7,
                                        padding: "18px 8px 14px 8px",
                                        borderRadius: 14,
                                        border: `1.5px solid ${cs.border}55`,
                                        background: cs.card,
                                        cursor: "pointer",
                                        boxShadow: "none",
                                        transition: "border 0.18s, background 0.18s",
                                        outline: "none",
                                      }}
                                      onMouseOver={e => e.currentTarget.style.border = `2px solid ${pt.color}`}
                                      onMouseOut={e => e.currentTarget.style.border = `1.5px solid ${cs.border}55`}
                                    >
                                      <div style={{
                                        width: 44,
                                        height: 44,
                                        borderRadius: 12,
                                        background: pt.color + "22",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        fontSize: 28,
                                        color: pt.color,
                                        marginBottom: 2,
                                        boxShadow: "none"
                                      }}>{pt.icon}</div>
                                      <span style={{ fontSize: 13, fontWeight: 700, color: pt.color }}>{settings.lang === "ar" ? pt.nameAr : pt.nameEn}</span>
                                      <span style={{ fontSize: 11, color: cs.muted, marginTop: 2, textAlign: "center", minHeight: 18, lineHeight: 1.3 }}>{settings.lang === "ar" ? pt.descAr : pt.descEn}</span>
                                    </button>
                                  ))}
                                </div>
                                <div style={{ position: "relative" }}>
                                  <input 
                                    autoFocus
                                    placeholder={settings.lang === "ar" ? "اسم الصفحة (اختياري)..." : "Page name (optional)..."}
                                    value={newFolderPageName}
                                    onChange={e => setNewFolderPageName(e.target.value)}
                                    onKeyDown={e => { 
                                      if (e.key === "Enter" && newFolderPageName.trim()) { addFolderCustomPage(); setSidebarAddingPage(null); } 
                                      if (e.key === "Escape") setSidebarAddingPage(null); 
                                    }}
                                    style={{ 
                                      width: "100%", 
                                      background: cs.card, 
                                      border: `1px solid ${cs.border}22`, 
                                      color: cs.text, 
                                      outline: "none", 
                                      fontSize: 14, 
                                      padding: "12px 16px",
                                      borderRadius: 14,
                                      boxSizing: "border-box"
                                    }}
                                  />
                                </div>
                              </div>
                            )}

                            {/* CONTENT BRANCHING BY TYPE */}
                            {(() => {
                              if (!activePage) return null;
                              const type = activePage.pageType || 'tasks';

                              if (type === 'tasks') {
                                return (
                                  <>
                                    <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 12, padding: 14, marginBottom: 12, display: "flex", alignItems: "center", gap: 10 }}>
                                      <input
                                        value={sidebarTaskTitle}
                                        onChange={e => setSidebarTaskTitle(e.target.value)}
                                        onKeyDown={e => { if (e.key === "Enter") { addSidebarTask(); } }}
                                        placeholder={settings.lang === "ar" ? "أضف مهمة جديدة..." : "Add a new task..."}
                                        style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }}
                                      />
                                      <button onClick={addSidebarTask} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700 }}>+</button>
                                    </div>
                                    <div style={{ display: "flex", flexDirection: "column", gap: 6, overflowY: "auto", flex: 1, paddingBottom: 20 }}>
                                      {(tasks || []).filter(x => statusOf(x) === "open" && x.folderId === activeFolderId).map(task => (
                                        <div key={`ft_${task.id}`} onClick={() => setSidebarSelection({ type: "task", id: task.id })} style={{ display: "flex", alignItems: "center", gap: 12, background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 14, padding: "14px 16px", cursor: "pointer", transition: "all 0.15s" }}>
                                          <button onClick={e => { e.stopPropagation(); toggleTaskDone(task.id); }} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${task.priority === "high" ? "#ef4444" : task.priority === "medium" ? "#f59e0b" : cs.border}`, background: "transparent", cursor: "pointer", flexShrink: 0 }} />
                                          <div style={{ flex: 1, minWidth: 0, fontWeight: 600, fontSize: 15 }}>{task.title}</div>
                                          <button onClick={e => openTaskCtxMenu(e, task.id)} style={{ ...appIconBtnBase, width: 28, height: 28 }}><MoreIcon size={14} color={cs.muted} /></button>
                                        </div>
                                      ))}
                                      {(tasks || []).filter(x => statusOf(x) === "open" && x.folderId === activeFolderId).length === 0 && (
                                        <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد مهام حالياً" : "No open tasks"}</div>
                                      )}
                                    </div>
                                  </>
                                );
                              }

                              if (type === 'habits') {
                                return (
                                  <>
                                    <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 12, padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
                                      <input
                                        value={newHabitInlineName}
                                        onChange={e => setNewHabitInlineName(e.target.value)}
                                        onKeyDown={e => e.key === "Enter" && addInlineHabit()}
                                        placeholder={settings.lang === "ar" ? "أضف عادة جديدة..." : "Add a new habit..."}
                                        style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }}
                                      />
                                      <button onClick={addInlineHabit} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700 }}>+</button>
                                    </div>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8, overflowY: "auto", flex: 1, paddingBottom: 20 }}>
                                      {folderHabits.map(h => (
                                        <div key={h.id} onClick={() => setSidebarSelection({ type: "habit", id: h.id })} style={{ display: "flex", alignItems: "center", gap: 14, background: cs.card, padding: "16px", borderRadius: 16, border: `1px solid ${cs.border}22`, cursor: "pointer" }}>
                                          <div style={{ fontSize: 24, width: 44, height: 44, borderRadius: 12, background: h.color + "15", display: "flex", alignItems: "center", justifyContent: "center", color: h.color }}>{getHabitIcon(h.iconKey)}</div>
                                          <div style={{ flex: 1, fontWeight: 700, fontSize: 16 }}>{h.name}</div>
                                          <button onClick={e => { e.stopPropagation(); toggleHab(h.id, TODAY); }} style={{ width: 28, height: 28, borderRadius: "50%", border: `2px solid ${todayH[h.id] ? h.color : cs.border}`, background: todayH[h.id] ? h.color : "transparent", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 800, transition: "all 0.2s" }}>{todayH[h.id] ? "✓" : ""}</button>
                                        </div>
                                      ))}
                                      {folderHabits.length === 0 && (
                                        <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد عادات مضافة" : "No habits added yet"}</div>
                                      )}
                                    </div>
                                  </>
                                );
                              }

                              if (type === 'notebook') {
                                const noteContent = folderPageNotebooks[activePage.id] || "";
                                return (
                                  <div style={{ display: "flex", flexDirection: "column", height: "100%", gap: 12 }}>
                                    <textarea 
                                      value={noteContent}
                                      onChange={e => setFolderPageNotebooks(p => ({ ...p, [activePage.id]: e.target.value }))}
                                      placeholder={settings.lang === "ar" ? "ابدأ الكتابة هنا..." : "Start writing here..."}
                                      style={{ flex: 1, minHeight: 300, background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 16, padding: 20, color: cs.text, fontSize: 16, lineHeight: 1.6, outline: "none", resize: "none" }}
                                    />
                                  </div>
                                );
                              }

                              if (type === 'goal') {
                                return (
                                  <div style={{ background: cs.card, padding: 20, borderRadius: 20, border: `1px solid ${cs.border}22` }}>
                                    <div style={{ fontSize: 14, color: cs.muted, marginBottom: 8 }}>{settings.lang === "ar" ? "نسبة الإنجاز" : "Completion Progress"}</div>
                                    <div style={{ height: 12, background: cs.border + "44", borderRadius: 10, overflow: "hidden", marginBottom: 12 }}>
                                      <div style={{ height: "100%", width: "45%", background: "linear-gradient(90deg, #f97316, #fb923c)", borderRadius: 10 }} />
                                    </div>
                                    <div style={{ fontSize: 18, fontWeight: 800 }}>45% Done</div>
                                    <div style={{ marginTop: 20, padding: 12, background: cs.bg, borderRadius: 12, border: `1px solid ${cs.border}11`, fontSize: 13, color: cs.text }}>
                                      {settings.lang === "ar" ? "🎯 هل اشتغلت على هدفك اليوم؟" : "🎯 Did you work on your goal today?"}
                                    </div>
                                  </div>
                                );
                              }

                              if (type === 'courses') {
                                return (
                                  <div style={{ display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", flex: 1, paddingBottom: 20 }}>
                                    {/* Tasks with Subtasks Section */}
                                    {tasksWithSubtasks.length > 0 && (
                                      <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 16, padding: 16 }}>
                                        <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 12, display: "flex", justifyContent: "space-between", color: cs.text }}>
                                          <span>{settings.lang === "ar" ? "مهام فرعية" : "Tasks with Subtasks"}</span>
                                          <span style={{ color: cs.muted }}>{tasksWithSubtasks.length}</span>
                                        </div>
                                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                          {tasksWithSubtasks.map(task => {
                                            const sc = countSubDeep(task.subtasks);
                                            const pct = Math.round(sc.done / Math.max(sc.total, 1) * 100);
                                            const isExp = expSubtaskTaskId === task.id;
                                            return (
                                              <div key={`f_subhub_${task.id}`} style={{ background: cs.bg, border: `1px solid ${cs.border}11`, borderRadius: 12, padding: 12 }}>
                                                <button onClick={() => setExpSubtaskTaskId(isExp ? null : task.id)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, background: "transparent", border: "none", color: cs.text, cursor: "pointer", padding: 0 }}>
                                                  <div style={{ flex: 1, textAlign: "left" }}>
                                                    <div style={{ fontSize: 14, fontWeight: 700 }}>{task.title}</div>
                                                    <div style={{ fontSize: 12, color: cs.muted }}>{sc.done}/{sc.total} • {pct}%</div>
                                                  </div>
                                                  <div style={{ fontSize: 16 }}>{isExp ? "▲" : "▼"}</div>
                                                </button>
                                                <div style={{ height: 4, background: cs.border + "44", borderRadius: 10, overflow: "hidden", marginTop: 8 }}>
                                                  <div style={{ height: "100%", width: `${pct}%`, background: accent, borderRadius: 10 }} />
                                                </div>
                                                {isExp && (
                                                  <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
                                                    {flatSubsDeep(task.subtasks).map(sub => (
                                                      <div key={sub.id} style={{ fontSize: 13, color: sub.done ? cs.muted : cs.text, textDecoration: sub.done ? "line-through" : "none", marginLeft: sub._depth * 16, display: "flex", alignItems: "center", gap: 8 }}>
                                                        <span>{sub.done ? "✓" : "○"}</span>
                                                        {sub.title}
                                                      </div>
                                                    ))}
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}

                                    {/* Add Course Inline */}
                                    <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 16, padding: 14, display: "flex", alignItems: "center", gap: 10 }}>
                                      <input
                                        value={newCourseInlineName}
                                        onChange={e => setNewCourseInlineName(e.target.value)}
                                        onKeyDown={e => e.key === "Enter" && addInlineCourse()}
                                        placeholder={settings.lang === "ar" ? "أضف كورس جديد..." : "Add a new course..."}
                                        style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }}
                                      />
                                      <button onClick={addInlineCourse} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", cursor: "pointer", fontWeight: 700 }}>+</button>
                                    </div>

                                    {/* Course Cards List */}
                                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                      {folderCourses.map(renderCourseCard)}
                                      {folderCourses.length === 0 && (
                                        <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد كورسات مضافة" : "No courses added yet"}</div>
                                      )}
                                    </div>
                                  </div>
                                );
                              }

                              if (type === 'review') {
                                return (
                                  <div style={{ display: "flex", flexDirection: "column", gap: 12, overflowY: "auto", flex: 1, paddingBottom: 20 }}>
                                    <div style={{ background: cs.card, border: `1px solid ${cs.border}22`, borderRadius: 12, padding: 14, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
                                      <input 
                                        value={folderPageItemInput} 
                                        onChange={e => setFolderPageItemInput(e.target.value)} 
                                        onKeyDown={e => e.key === "Enter" && addFolderPageItem()} 
                                        placeholder={settings.lang === "ar" ? "مثال: عاصمة مصر | القاهرة" : "Example: Capital of Egypt | Cairo" } 
                                        style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} 
                                      />
                                      <button onClick={addFolderPageItem} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", fontWeight: 700 }}>+</button>
                                    </div>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 12 }}>
                                      {folderPageList.map(item => {
                                        const parts = item.text.split('|');
                                        const q = parts[0].trim();
                                        const a = parts[1] ? parts[1].trim() : "";
                                        const isRevealed = openSubtaskId === item.id;
                                        return (
                                          <div key={item.id} style={{ background: cs.card, padding: 20, borderRadius: 20, border: `1px solid ${isRevealed ? accent : cs.border}44`, cursor: 'default' }}>
                                            <div style={{ fontSize: 14, color: accent, fontWeight: 700, marginBottom: 8, opacity: 0.8 }}>{settings.lang === 'ar' ? 'البطاقة' : 'Flashcard'}</div>
                                            <div style={{ fontWeight: 800, fontSize: 18, marginBottom: 12, color: cs.text }}>{q}</div>
                                            <div onClick={() => setOpenSubtaskId(isRevealed ? null : item.id)} style={{ padding: 16, background: isRevealed ? accent + "08" : cs.bg, borderRadius: 14, minHeight: 60, color: isRevealed ? cs.text : cs.muted, fontSize: 15, border: `1px dashed ${isRevealed ? accent : cs.border}66`, cursor: "pointer", transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: isRevealed ? 'flex-start' : 'center' }}>
                                              {isRevealed ? a : (settings.lang === "ar" ? "اضغط للإظهار..." : "Click to show answer...")}
                                            </div>
                                            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
                                              <button onClick={() => deleteFolderPageItem(item.id)} style={{ width: 44, height: 44, background: cs.border + "44", border: "none", borderRadius: 12, color: cs.muted, cursor: "pointer" }}>✕</button>
                                              <button onClick={() => { setOpenSubtaskId(null); }} style={{ flex: 1, background: accent, border: "none", borderRadius: 12, color: "#fff", padding: "10px", fontWeight: 700, cursor: "pointer" }}>
                                                {settings.lang === "ar" ? "تمت المراجعة بنجاح ✅" : "Mark as Reviewed ✅"}
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })}
                                      {folderPageList.length === 0 && (
                                        <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد بطاقات مراجعة" : "No revision cards yet"}</div>
                                      )}
                                    </div>
                                  </div>
                                );
                              }

                              return (
                                <div style={{ background: cs.bg, borderRadius: 16 }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: 10, background: cs.card, borderRadius: 16, padding: "10px 16px", marginBottom: 16, border: `1px solid ${cs.border}22` }}>
                                    <input 
                                      value={folderPageItemInput} 
                                      onChange={e => setFolderPageItemInput(e.target.value)} 
                                      onKeyDown={e => e.key === "Enter" && addFolderPageItem()} 
                                      placeholder={settings.lang === "ar" ? "أضف عنصراً جديداً..." : "Add a new item..." } 
                                      style={{ flex: 1, background: "transparent", border: "none", color: cs.text, outline: "none", fontSize: 15 }} 
                                    />
                                    <button onClick={addFolderPageItem} style={{ background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "8px 14px", fontWeight: 700 }}>+</button>
                                  </div>
                                  <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
                                    {folderPageList.map(item => {
                                      const sess = item.sessions || [];
                                      let tU = 0, dU = 0;
                                      sess.forEach(s => {
                                        const sub = s.subs || [];
                                        if (sub.length > 0) { tU += sub.length; dU += sub.filter(x => x.done).length; }
                                        else { tU += 1; if (s.done) dU += 1; }
                                      });
                                      const pRatio = tU ? (dU / tU) * 100 : 0;
                                      const fIcon = icons[item.iconKey] || "📄";

                                      return (
                                        <div key={item.id} style={{ background: cs.card, padding: "18px", borderRadius: 18, border: `1px solid ${cs.border}22`, cursor: "pointer", transition: "transform 0.1s" }} onClick={() => setSidebarSelection({ type: "page_item", itemId: item.id, item })}>
                                          <div style={{ display: "flex", gap: 14, alignItems: "center", marginBottom: 12 }}>
                                            <div onClick={(e) => { e.stopPropagation(); setIconTarget({ type: "page_item", id: item.id }); }} style={{ fontSize: 24, width: 48, height: 48, borderRadius: 14, background: (item.color || accent) + "15", display: "flex", alignItems: "center", justifyContent: "center", color: item.color || accent }}>{fIcon}</div>
                                            <div style={{ flex: 1 }}>
                                              <div style={{ fontWeight: 800, fontSize: 17, color: cs.text }}>{item.text}</div>
                                              <div style={{ fontSize: 13, color: cs.muted, fontWeight: 500 }}>{dU}/{tU} {settings.lang === "ar" ? "مهام" : "tasks"}</div>
                                            </div>
                                            <button onClick={(e) => { e.stopPropagation(); deleteFolderPageItem(item.id); }} style={{ background: "transparent", border: "none", color: cs.muted, cursor: "pointer", padding: 8 }}>✕</button>
                                          </div>
                                          <div style={{ height: 6, background: cs.border + "44", borderRadius: 10, overflow: "hidden", border: `1px solid ${cs.border}11` }}>
                                            <div style={{ height: "100%", width: `${pRatio}%`, background: item.color || accent, boxShadow: `0 0 10px ${(item.color || accent)}66`, transition: "width 0.5s ease-out" }} />
                                          </div>
                                        </div>
                                      );
                                    })}
                                    {folderPageList.length === 0 && (
                                      <div style={{ textAlign: "center", padding: "40px 0", color: cs.muted, fontSize: 14 }}>{settings.lang === "ar" ? "لا توجد عناصر مضاف" : "No items added yet"}</div>
                                    )}
                                  </div>
                                </div>
                              );
                              })()}
                            </div>
                          </div>
                        );
                      })()}
                  </>
                )
              }
             {
              tab === "graph" && (
                <>
                  <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "10px 12px", marginBottom: 10 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                      <div style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: cs.muted }}>{settings.lang === "ar" ? "تحكم كامل في عرض الجراف" : "Professional graph controls"}</div>
                      <div style={{ fontSize: 11, color: cs.muted }}>{settings.lang === "ar" ? "بدون تداخل خطوط" : "No line overlaps"}</div>
                    </div>
                    <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
                      {[
                        { key: "showHabits", label: settings.lang === "ar" ? "عرض العادات" : "Show habits" },
                        { key: "showCourses", label: settings.lang === "ar" ? "عرض الكورسات" : "Show courses" },
                        { key: "showTaskStages", label: settings.lang === "ar" ? "مراحل المهام" : "Task stages" },
                        { key: "showCompletionPanel", label: settings.lang === "ar" ? "ملخص الإنجاز" : "Completion panel" },
                      ].map(opt => (
                        <button key={opt.key} onClick={() => setGraphSettings(p => ({ ...p, [opt.key]: !({ ...GRAPH_SETTINGS_DEFAULT, ...(p || {}) }[opt.key]) }))} style={{ padding: "6px 10px", borderRadius: 999, border: `1px solid ${graphPrefs[opt.key] ? accent : cs.border}`, background: graphPrefs[opt.key] ? accent + "22" : "transparent", color: graphPrefs[opt.key] ? accent : cs.muted, cursor: "pointer", fontSize: 11, fontWeight: 700 }}>{opt.label}</button>
                      ))}
                    </div>
                  </div>
                  <GraphView
                    progress={progress}
                    icons={icons}
                    bg={cs}
                    accent={accent}
                    iconMode={iconMode}
                    courses={visibleCoursesForFolder}
                    habits={visibleHabitsForFolder}
                    todayHabits={todayH}
                    tasks={selectedFolderTasks}
                    graphSettings={graphSettings}
                    t={t}
                    isRTL={isRTL}
                    coursesLabel={settings.lang === "ar" ? (coreFolderPages?.courses?.nameAr || "الكورسات") : (coreFolderPages?.courses?.nameEn || "Courses")}
                    habitsLabel={settings.lang === "ar" ? (coreFolderPages?.habits?.nameAr || "العادات") : (coreFolderPages?.habits?.nameEn || "Habits")}
                  />
                  <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(120px,1fr))", gap: 7 }}>
                    {[{ l: "Hub", c: "#fff" }, { l: "Category", c: "#8b5cf6" }, { l: "Course", c: accent }, { l: "Session", c: "#f59e0b" }, { l: "Locked", c: cs.muted }].map(x => (
                      <div key={x.l} style={{ display: "flex", alignItems: "center", gap: 7, background: cs.card, borderRadius: 9, padding: "7px 11px", border: `1px solid ${cs.border}` }}>
                        <div style={{ width: 9, height: 9, borderRadius: "50%", background: x.c, flexShrink: 0, boxShadow: `0 0 4px ${x.c}` }} />
                        <span style={{ fontSize: 11, color: cs.muted }}>{x.l}</span>
                      </div>
                    ))}
                  </div>
                </>
              )
            }

            {/* NOTES */}
            {tab === "notes" && <ProfessionalNotes notes={notes} setNotes={setNotes} t={t} bg={cs} accent={accent} settings={settings} />}

            {/* POMODORO */}
            {tab === "pomodoro" && <Pomodoro t={t} accent={accent} bg={cs} soundProfile={settings.pomodoroSound || "focus"} channel={settings.notifyChannel || "notification"} isRTL={isRTL} isMobile={isMobile} tasks={tasks} habitDefs={habitDefs} habits={habits} icons={icons} settings={settings} getHabitIcon={getHabitIcon} />}

            {/* STATS */}
            {
              tab === "stats" && (
                <>
                  <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "14px", marginBottom: 11 }}>
                    <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, marginBottom: 11, color: accent }}>{t.courseProgress}</div>
                    {COURSES.map(c => {
                      const d = progress[c.id] || 0, p = Math.round(d / c.sessions.length * 100); return (
                        <div key={c.id} style={{ marginBottom: 9 }}>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, color: c.locked ? cs.muted : cs.text }}>{getCourseIcon(c.iconKey)} {c.name}{c.locked && " 🔒"}</span>
                            <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 12, fontWeight: 700, color: c.locked ? cs.muted : c.color }}>{d}/{c.sessions.length}</span>
                          </div>
                          <div style={{ height: 5, background: cs.border, borderRadius: 99, overflow: "hidden" }}>
                            <div style={{ height: "100%", width: `${p}%`, background: c.locked ? cs.muted : c.color, borderRadius: 99, transition: "width 0.5s", boxShadow: p > 0 ? `0 0 6px ${c.color}44` : "none" }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "14px", marginBottom: 11 }}>
                    <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, marginBottom: 12, color: accent }}>{t.lastDays}</div>
                    <div style={{ display: "flex", gap: 5, alignItems: "flex-end", height: 80 }}>
                      {last7.map((d, i) => (
                        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                          <div style={{ width: "100%", background: d.pct > 0 ? accent : cs.border, borderRadius: 4, height: `${Math.max(d.pct, 5)}%`, minHeight: 4, transition: "height 0.5s", opacity: d.pct > 0 ? 0.5 + d.pct / 200 : 0.3, boxShadow: d.pct > 0 ? `0 0 8px ${accent}44` : "none" }} />
                          <div style={{ fontSize: 9, color: cs.muted }}>{d.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9, marginBottom: 12 }}>
                    {[{ l: t.sessionsDone, v: donS, c: accent, e: icons.tab_courses }, { l: t.remaining, v: totS - donS, c: "#f59e0b", e: icons.remaining || "📋" }, { l: t.recoveryDays, v: recDays, c: "#ef4444", e: icons.recovery }, { l: t.notesCreated, v: noteCount, c: "#8b5cf6", e: icons.tab_notes }].map(x => (
                      <div key={x.l} style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "14px", textAlign: "center", boxShadow: `0 0 20px ${x.c}11` }}>
                        <div style={{ fontSize: 22 }}>{x.e}</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: x.c, margin: "4px 0", textShadow: `0 0 10px ${x.c}44` }}>{x.v}</div>
                        <div style={{ fontSize: 11, color: cs.muted }}>{x.l}</div>
                      </div>
                    ))}
                  </div>
                  {/* Export/Import */}
                  <div style={{ background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 14, padding: "16px" }}>
                    <div style={{ fontWeight: 700, fontSize: isMobile ? "var(--mob-font-lg)" : 14, marginBottom: 4 }}>{t.syncTitle}</div>
                    <div style={{ fontSize: 11, color: cs.muted, marginBottom: 12 }}>{isDemoMode ? "Running locally. Add Firebase .env to enable Google login + cloud sync." : t.syncDesc}</div>
                    <div style={{ fontSize: 11, color: cloudSync.status === "error" ? "#fca5a5" : cloudSync.status === "saving" ? "#fbbf24" : "#10b981", marginBottom: 10, display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ width: 8, height: 8, borderRadius: "50%", background: cloudSync.status === "error" ? "#ef4444" : cloudSync.status === "saving" ? "#f59e0b" : navigator.onLine ? "#10b981" : "#f97316", display: "inline-block", animation: cloudSync.status === "saving" ? "pulse 1s infinite" : "none" }} />
                      {isDemoMode ? "local-only" : cloudSync.status === "saving" ? (settings.lang === "ar" ? "جاري الحفظ..." : "Syncing...") : cloudSync.status === "error" ? (cloudSync.error || "Error") : !navigator.onLine ? (settings.lang === "ar" ? "غير متصل — التغييرات محفوظة محلياً" : "Offline — changes saved locally") : cloudSync.lastSync ? `${settings.lang === "ar" ? "آخر مزامنة" : "Last synced"}: ${new Date(cloudSync.lastSync).toLocaleTimeString()} ✓` : (settings.lang === "ar" ? "جاهز" : "Idle")}
                      {!isDemoMode && cloudSync.error && ` · ${cloudSync.error}`}
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 9 }}>
                      <button onClick={() => { const b = new Blob([JSON.stringify({ progress, subProg, habits, habHist, notes, settings, icons, iconLibrary, courseDefs, habitDefs, folders, tasks, graphSettings }, null, 2)], { type: "application/json" }); const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = `mylife_${TODAY}.json`; a.click(); }} style={{ background: accent + "22", border: `1px solid ${accent}`, borderRadius: 10, color: accent, padding: "11px", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, cursor: "pointer" }}>📤 {t.exportBackup}</button>
                      <label style={{ background: "#10b98122", border: "1px solid #10b981", borderRadius: 10, color: "#10b981", padding: "11px", fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        📥 {t.importBackup}
                        <input type="file" accept=".json" onChange={e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = ev => { try { const d = JSON.parse(ev.target.result); if (d.progress) setProgress(d.progress); if (d.subProg) setSubProg(d.subProg); if (d.habits) setHabits(d.habits); if (d.habHist) setHabHist(d.habHist); if (d.notes) setNotes(d.notes); if (d.settings) setSettings(d.settings); if (d.icons) setIcons(d.icons); if (d.iconLibrary) setIconLibrary(d.iconLibrary); if (d.courseDefs) setCourseDefs(d.courseDefs); if (d.habitDefs) setHabitDefs(d.habitDefs); if (d.folders) setFolders(d.folders); if (d.tasks) setTasks(d.tasks); if (d.graphSettings) setGraphSettings(d.graphSettings); } catch { } }; r.readAsText(f); }} style={{ display: "none" }} />
                      </label>
                    </div>
                  </div>
                </>
              )
            }

            {/* SETTINGS */}
            {tab === "settings" && <SettingsPanel isMobile={isMobile} settings={settings} setSettings={setSettings} icons={icons} setIcons={setIcons} iconLibrary={iconLibrary} setIconLibrary={setIconLibrary} courses={COURSES} habits={HABITS} folders={folders} onAddFolder={addFolder} onRenameFolder={renameFolder} onDeleteFolder={deleteFolder} graphSettings={graphSettings} setGraphSettings={setGraphSettings} t={t} bg={cs} accent={accent} user={user} configured={configured} authError={authError} onSignIn={signIn} onLogout={logout} cloudSync={cloudSync} isDemoMode={isDemoMode} navCatalog={NAV_CATALOG} bottomNavOrder={bottomNavOrder} bottomNavVisible={bottomNavVisible} sideNavOrder={sideNavOrder} sideNavVisible={sideNavVisible} sideNavPosition={sideNavPosition} railCatalog={RAIL_CATALOG} railOrder={railOrder} railVisible={railVisible} notificationLog={notificationLog} onClearNotificationLog={() => setNotificationLog([])} onOpenNotificationCenter={() => { setNotificationCenterOpen(true); markNotificationsRead(); }} preferredTab={settingsPreferredTab} iconTarget={iconTarget} setIconTarget={setIconTarget} />}

          </div>

          {/* Right resize handle */}
          {!isMobile && tab !== "notes" && <div onMouseDown={onResizeRightStart} className="resize-handle" style={{ width: 10, cursor: "col-resize", display: "flex", alignItems: "center", justifyContent: "center", userSelect: "none", position: "sticky", top: 0, height: "100vh", zIndex: 5 }}><div className="resize-bar" style={{ width: 3, height: 50, borderRadius: 3, background: cs.border, opacity: 0.4, transition: "opacity 0.2s, width 0.2s" }} /></div>}

          {
            !isMobile && sideNavPosition === "left" && tab !== "notes" && (
              <aside style={{ background: cs.card, borderInlineEnd: `1px solid ${cs.border}`, borderRadius: 0, padding: "8px", position: "sticky", top: 0, height: "100vh", overflowY: "auto", paddingTop: 8 }}>
                {renderQuickOrSelectionPanel()}
              </aside>
            )
          }

          {
            ((!isMobile && sideNavPosition === "right" && tab !== "notes") || (isMobile && mobileDrawerOpen && sideNavPosition === "right")) && (
              <aside style={{ background: cs.card, borderInlineStart: `1px solid ${cs.border}`, borderRadius: 0, padding: 10, position: "sticky", top: 0, height: "100vh", overflowY: "auto", paddingTop: 74 }} className={isMobile ? "mobile-drawer" : ""}>
                <div style={{ fontSize: 11, color: cs.muted, marginBottom: 8 }}>{settings.lang === "ar" ? "الأقسام" : "Sections"}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 5, marginBottom: 10 }}>
                  {desktopSideTabs.map(item => {
                    const active = item.id === tab;
                    const iconView = (settings.iconStyle || "modern") === "modern" ? <TabIcon id={item.id} size={13} icons={icons} /> : icons[item.ik];
                    return (
                      <button key={item.id} onClick={() => { setTab(item.id); setSidebarSelection({ type: null, id: null }); }} style={{ display: "flex", alignItems: "center", gap: 7, padding: "7px 8px", borderRadius: 8, border: `1px solid ${active ? accent + "66" : cs.border}`, background: active ? accent + "1a" : cs.surface, color: active ? accent : cs.text, cursor: "pointer", fontSize: isMobile ? "var(--mob-font-base)" : 12, textAlign: "left" }}>
                        <span style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, opacity: 0.95, display: "flex", alignItems: "center", justifyContent: "center" }}>{iconView}</span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div style={{ fontSize: 11, color: cs.muted, marginBottom: 6 }}>{settings.lang === "ar" ? "الفولدرات" : "Folders"}</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 340, overflow: "auto", paddingRight: 2 }}>
                  {[{ id: "all", name: settings.lang === "ar" ? "الكل" : "All" }, ...(folders || [])].slice(0, 18).map(f => {
                    const id = f.id;
                    const name = f.name;
                    const active = activeFolderId === id || (id === "all" && activeFolderId === "all");
                    return (
                      <button key={`right_folder_${id}`} onClick={() => setActiveFolderId(id)} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, padding: "6px 8px", borderRadius: 8, border: `1px solid ${active ? accent + "66" : cs.border}`, background: active ? accent + "14" : cs.surface, color: active ? accent : cs.text, cursor: "pointer", fontSize: 11, textAlign: "left" }}>
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{name}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>
            )
          }
        </div>

        {activeHabitEditor && (
          <div onClick={closeHabitEditor} style={{ position: "fixed", inset: 0, background: "#0009", zIndex: 190, display: "flex", alignItems: "center", justifyContent: "center", padding: 14 }}>
            <div onClick={e => e.stopPropagation()} style={{ width: "min(560px,100%)", background: cs.card, border: `1px solid ${cs.border}`, borderRadius: 16, padding: 14, boxShadow: "0 20px 50px #0008" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <div style={{ fontSize: isMobile ? "var(--mob-font-lg)" : 15, fontWeight: 800 }}>{settings.lang === "ar" ? "تحرير العادة" : "Edit Habit"}</div>
                <button onClick={closeHabitEditor} style={{ width: 30, height: 30, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.surface, color: cs.muted, cursor: "pointer" }}>×</button>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 8, marginBottom: 10 }}>
                <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px" }}>
                  <div style={{ fontSize: 10, color: cs.muted }}>{settings.lang === "ar" ? "الاستمرارية" : "Streak"}</div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: habitEditorDraft.color || accent }}>{streakFn(activeHabitEditor.id)} {settings.lang === "ar" ? "يوم" : "days"}</div>
                </div>
                <div style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 10, padding: isMobile ? "12px 14px" : "8px 10px" }}>
                  <div style={{ fontSize: 10, color: cs.muted }}>{settings.lang === "ar" ? "هذا الأسبوع" : "This week"}</div>
                  <div style={{ fontSize: 17, fontWeight: 800, color: habitEditorDraft.color || accent }}>{activeHabitWeekDone}/{Math.max(1, Math.min(7, Number(habitEditorDraft.targetDays) || 7))}</div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 10 }}>
                <label style={{ fontSize: 11, color: cs.muted }}>
                  {settings.lang === "ar" ? "اسم العادة" : "Habit name"}
                  <input
                    value={habitEditorDraft.name}
                    onChange={e => setHabitEditorDraft(p => ({ ...p, name: e.target.value }))}
                    onKeyDown={e => e.key === "Enter" && saveHabitEditor()}
                    style={{ width: "100%", marginTop: 5, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 9, padding: isMobile ? "12px 14px" : "8px 10px", color: cs.text, outline: "none" }}
                  />
                </label>

                <label style={{ fontSize: 11, color: cs.muted }}>
                  {settings.lang === "ar" ? "هدف الأيام أسبوعيًا" : "Target days per week"}: {Math.max(1, Math.min(7, Number(habitEditorDraft.targetDays) || 7))}
                  <input
                    type="range"
                    min="1"
                    max="7"
                    value={Math.max(1, Math.min(7, Number(habitEditorDraft.targetDays) || 7))}
                    onChange={e => setHabitEditorDraft(p => ({ ...p, targetDays: Number(e.target.value) }))}
                    style={{ width: "100%", marginTop: 6 }}
                  />
                </label>

                <div>
                  <div style={{ fontSize: 11, color: cs.muted, marginBottom: 6 }}>{settings.lang === "ar" ? "اللون" : "Color"}</div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
                    {ACCENTS.map(a => (
                      <button key={a.id} onClick={() => setHabitEditorDraft(p => ({ ...p, color: a.color }))} style={{ width: 24, height: 24, borderRadius: "50%", border: `2px solid ${(habitEditorDraft.color || "") === a.color ? "#fff" : "transparent"}`, boxShadow: (habitEditorDraft.color || "") === a.color ? `0 0 0 2px ${a.color}` : "none", background: a.color, cursor: "pointer" }} title={settings.lang === "ar" ? a.nameAr : a.name} />
                    ))}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, color: cs.muted, marginBottom: 6 }}>{settings.lang === "ar" ? "الأيقونة" : "Icon"}</div>
                  <div style={{ display: "flex", gap: 7, flexWrap: "wrap", maxHeight: 110, overflow: "auto", padding: 2 }}>
                    {(iconLibrary || []).slice(0, 48).map((ic, idx) => (
                      <button key={idx} onClick={() => setHabitEditorDraft(p => ({ ...p, iconKey: ic }))} style={{ background: habitEditorDraft.iconKey === ic ? accent + "22" : "transparent", border: `1px solid ${habitEditorDraft.iconKey === ic ? accent : cs.border}`, borderRadius: 8, padding: 6, fontSize: 18, cursor: "pointer" }}>{ic}</button>
                    ))}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
                  <button onClick={saveHabitEditor} style={{ flex: 2, background: accent, border: "none", borderRadius: 10, color: "#fff", padding: "12px", fontSize: 13, fontWeight: 800, cursor: "pointer" }}>{settings.lang === "ar" ? "حفظ التغييرات" : "Save changes"}</button>
                  <button onClick={() => deleteHabit(activeHabitEditor.id)} style={{ flex: 1, background: "#7f1d1d33", border: "1px solid #7f1d1d66", borderRadius: 10, color: "#ef4444", padding: "12px", fontSize: 11, fontWeight: 700, cursor: "pointer" }}>{settings.lang === "ar" ? "مسح" : "Delete"}</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Global Icon Picker */}
        {iconTarget && (
          <IconPicker 
            current={typeof iconTarget === "string" ? iconTarget : ""}
            onSelect={(newIcon) => {
              if (iconTarget?.type === "course") {
                setCourseDefs(p => (p || []).map(c => c.id === iconTarget.id ? { ...c, iconKey: newIcon } : c));
              } else if (iconTarget?.type === "page_item") {
                setFolderPageItems(p => {
                  const next = { ...(p || {}) };
                  Object.keys(next).forEach(k => {
                    next[k] = next[k].map(it => it.id === iconTarget.id ? { ...it, iconKey: newIcon } : it);
                  });
                  return next;
                });
              } else if (typeof iconTarget === "string") {
                setIcons(p => ({ ...p, [iconTarget]: newIcon }));
              }
              setIconTarget(null);
            }}
            onClose={() => setIconTarget(null)}
            t={t}
            iconLibrary={iconLibrary}
          />
        )}
      </div>

      {/* MOBILE DETAILS OVERLAY */}
      {isMobile && sidebarSelection && (
        <div style={{ position: "fixed", inset: 0, zIndex: 300, background: cs.bg, display: "flex", flexDirection: "column", animation: "slideUpPopup 0.3s cubic-bezier(0.16, 1, 0.3, 1)" }}>
          <div style={{ padding: "16px 20px", borderBottom: `1px solid ${cs.border}`, display: "flex", alignItems: "center", gap: 16, background: cs.card, position: "sticky", top: 0, zIndex: 10 }}>
            <button onClick={() => setSidebarSelection(null)} style={{ background: "transparent", border: "none", color: cs.text, fontSize: 28, padding: 0, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>
            </button>
            <div style={{ fontSize: 18, fontWeight: 800, color: cs.text }}>
              {sidebarSelection.type === "task" ? (settings.lang === "ar" ? "تفاصيل المهمة" : "Task Details") :
               sidebarSelection.type === "course" ? (settings.lang === "ar" ? "تفاصيل الكورس" : "Course Details") :
               sidebarSelection.type === "habit" ? (settings.lang === "ar" ? "تفاصيل العادة" : "Habit Details") :
               "Details"}
            </div>
          </div>
          <div style={{ flex: 1, overflowY: "auto", padding: "16px", background: cs.bg, paddingBottom: 60 }}>
            {renderQuickOrSelectionPanel()}
          </div>
          <style>{`@keyframes slideUpPopup { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
        </div>
      )}

      {/* TASK CONTEXT MENU */}
      {renderTaskCtxMenu()}
      {/* COURSE CONTEXT MENU */}
      {renderCourseCtxMenu()}
      {/* SESSION CONTEXT MENU */}
      {renderSessionCtxMenu()}

      {/* BOTTOM NAV */}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "var(--nav-bg)", borderTop: `1px solid ${cs.border}44`, display: "flex", zIndex: 100, backdropFilter: "var(--bg-blur)", WebkitBackdropFilter: "var(--bg-blur)", transition: "background 0.3s", [!isMobile ? (sideNavPosition === "right" ? "paddingRight" : "paddingLeft") : "paddingLeft"]: !isMobile ? 62 : undefined, paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        {PRIMARY_TABS.map(tb => {
          const active = (tb.id === "today" && tab === "today") || (tb.id === "tasks" && (tab === "tasks" || tab === "folder")) || (tb.id === "habits" && tab === "habits") || (tb.id === "courses" && tab === "courses") || (tb.id === "notes" && tab === "notes") || (tb.id === "stats" && tab === "stats") || (tb.id === "graph" && tab === "graph") || (tb.id === "settings" && tab === "settings") || (tb.id === "more" && tab === "more");
          return (
            <button 
              key={tb.id} 
              onPointerDown={handleStartNavPress}
              onPointerUp={handleEndNavPress}
              onPointerLeave={handleEndNavPress}
              onClick={() => { handleEndNavPress(); setTab(tb.id); setSidebarSelection({ type: null, id: null }); }} 
              className={isMobile ? "mobile-nav-btn" : ""} 
              style={{ flex: 1, padding: "12px 0 10px", background: "none", border: "none", cursor: "pointer", color: active ? accent : cs.muted, borderTop: active ? `2px solid ${accent}` : "2px solid transparent", transition: "all 0.2s cubic-bezier(.4,0,.2,1)" }}
            >
              <div className={isMobile ? "mobile-nav-icon" : ""} style={{ fontSize: 22, display: "flex", alignItems: "center", justifyContent: "center", filter: active ? `drop-shadow(0 0 4px ${accent})` : "none", transition: "transform 0.2s" }}><TabIcon id={tb.id} size={24} icons={icons} /></div>
              <div className={isMobile ? "mobile-nav-text" : ""} style={{ fontSize: isMobile ? "var(--mob-font-base)" : 13, fontWeight: active ? 700 : 400, marginTop: 3 }}>{tb.label}</div>
            </button>
          );
        })}
      </div>

      {/* BOTTOM NAV EDIT SHEET */}
      {isNavEditMode && (
        <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 99999, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
          <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.4)", backdropFilter: "blur(2px)", WebkitBackdropFilter: "blur(2px)" }} onClick={() => setIsNavEditMode(false)} />
          <div style={{ background: cs.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: "24px 20px", display: "flex", flexDirection: "column", gap: 15, zIndex: 1, maxHeight: "80vh", animation: "slideUpPopup 0.3s cubic-bezier(0.16, 1, 0.3, 1)", paddingBottom: "max(24px, env(safe-area-inset-bottom))" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
              <div style={{ fontSize: 18, fontWeight: 700, color: cs.text }}>{settings.lang === "ar" ? "تخصيص الشريط السفلي" : "Customize Bottom Bar"}</div>
              <button onClick={() => setIsNavEditMode(false)} style={{ background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: "50%", width: 32, height: 32, display: "flex", alignItems: "center", justifyContent: "center", color: cs.text, cursor: "pointer" }}>✕</button>
            </div>
            
            <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8 }}>
              {APP_ORDERED_BOTTOM.map(item => {
                const enabled = (bottomNavVisible || []).includes(item.id);
                return (
                  <div key={`bedit_${item.id}`} style={{ display: "grid", gridTemplateColumns: "auto 1fr auto auto", alignItems: "center", gap: 12, background: cs.surface, border: `1px solid ${cs.border}`, borderRadius: 12, padding: "12px 14px" }}>
                    <button onClick={() => toggleBottomNavItem(item.id)} style={{ width: 24, height: 24, borderRadius: 6, border: `2px solid ${enabled ? accent : cs.border}`, background: enabled ? accent + "22" : "transparent", color: enabled ? accent : cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>{enabled ? "✓" : ""}</button>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <TabIcon id={item.id} size={20} color={enabled ? accent : cs.muted} icons={icons} />
                      <div style={{ fontSize: 15, color: enabled ? cs.text : cs.muted, fontWeight: enabled ? 600 : 400 }}>{item.label}</div>
                    </div>
                    <button onClick={() => moveBottomNavItem(item.id, "up")} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>↑</button>
                    <button onClick={() => moveBottomNavItem(item.id, "down")} style={{ width: 32, height: 32, borderRadius: 8, border: `1px solid ${cs.border}`, background: cs.card, color: cs.muted, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>↓</button>
                  </div>
                );
              })}
            </div>
            <button onClick={() => setIsNavEditMode(false)} style={{ width: "100%", background: accent, color: "#fff", padding: "14px", borderRadius: 12, border: "none", fontWeight: 700, fontSize: 16, cursor: "pointer", marginTop: 10 }}>{settings.lang === "ar" ? "تم" : "Done"}</button>
          </div>
        </div>
      )}
    </div>
  );
}
