// ═══════════════════════════════════════════════════════════════
// Background Configuration
// ═══════════════════════════════════════════════════════════════

const svgDataUri = (svg) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export const SCENIC_BACKGROUNDS = {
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

export const SCENIC_BACKGROUND_STYLES = Object.entries(SCENIC_BACKGROUNDS).map(([id, item]) => ({ id, label: item.label, labelAr: item.labelAr, isScenic: true }));

export const ATMOSPHERE_BACKGROUNDS = {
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

export const DEFAULT_SOUNDS = [
  { id: "tick", label: "Modern Pulse", labelAr: "نبض عصري", src: "/sounds/tick.mp3" },
  { id: "soft", label: "Crystal Chime", labelAr: "جرس كريستالي", src: "/sounds/soft.mp3" },
  { id: "focus", label: "Professional Flow", labelAr: "انسياب احترافي", src: "/sounds/focus.mp3" },
  { id: "urgent", label: "Emergency Alert", labelAr: "تنبيه طوارئ", src: "/sounds/urgent.mp3" },
  { id: "harmony", label: "Zen Harmony", labelAr: "تناغم هادئ", src: "https://actions.google.com/sounds/v1/alarms/beep_short.ogg" },
  { id: "digital", label: "Digital Echo", labelAr: "صدى رقمي", src: "https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg" },
  { id: "gong", label: "Executive Gong", labelAr: "ناقوس تنفيذي", src: "https://actions.google.com/sounds/v1/alarms/bugle_tune.ogg" },
  { id: "piano", label: "Piano Note", labelAr: "نوتة بيانو", src: "https://actions.google.com/sounds/v1/alarms/alarm_clock.ogg" },
  { id: "clean_bell", label: "Clean Bell", labelAr: "جرس نقي", src: "https://actions.google.com/sounds/v1/alarms/medium_bell_ringing_near.ogg" },
  { id: "tech_ping", label: "Tech Ping", labelAr: "تنبيه تقني", src: "https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg" },
  { id: "studio_pop", label: "Studio Pop", labelAr: "بوب ستوديو", src: "https://actions.google.com/sounds/v1/cartoon/pop.ogg" },
  { id: "glass_drop", label: "Glass Drop", labelAr: "سقوط زجاجي", src: "https://actions.google.com/sounds/v1/cartoon/glass_ping.ogg" },
  { id: "soft_marimba", label: "Soft Marimba", labelAr: "ماريمبا ناعمة", src: "https://actions.google.com/sounds/v1/cartoon/marimba_ascending.ogg" },
  { id: "precision_click", label: "Precision Click", labelAr: "نقرة دقيقة", src: "https://actions.google.com/sounds/v1/foley/click_wood_plastic.ogg" },
  { id: "deep_notify", label: "Deep Notify", labelAr: "تنبيه عميق", src: "https://actions.google.com/sounds/v1/alarms/analog_watch_alarm_long.ogg" },
  { id: "uplift", label: "Uplift Rise", labelAr: "صعود محفز", src: "https://actions.google.com/sounds/v1/cartoon/concussive_drum_hit.ogg" },
  { id: "bright_tone", label: "Bright Tone", labelAr: "نغمة ساطعة", src: "https://actions.google.com/sounds/v1/cartoon/wood_plank_flicks.ogg" },
  { id: "night_signal", label: "Night Signal", labelAr: "إشارة ليلية", src: "https://actions.google.com/sounds/v1/alarms/dinner_bell_triangle.ogg" }
];

export const SOUND_ASSET_MAP = Object.fromEntries(DEFAULT_SOUNDS.map(s => [s.id, s.src]));

export const BACKGROUND_GROUPS = [
  { id: "basic", title: "Basic", titleAr: "أساسي", ids: ["solid", "grid", "dots", "circuit", "noise"] },
  { id: "tick", title: "TickTick-style", titleAr: "ستايل TickTick", ids: SCENIC_BACKGROUND_STYLES.map(s => s.id) },
  { id: "city", title: "City Series", titleAr: "سلسلة المدن", ids: Object.keys(ATMOSPHERE_BACKGROUNDS).filter(id => id.startsWith("city_")) },
  { id: "season", title: "Season Series", titleAr: "سلسلة الفصول", ids: Object.keys(ATMOSPHERE_BACKGROUNDS).filter(id => id.startsWith("season_")) },
  { id: "photo", title: "Photograph", titleAr: "تصوير", ids: Object.keys(ATMOSPHERE_BACKGROUNDS).filter(id => id.startsWith("photo_")) },
];

export function getBackgroundPreviewStyle(styleId, bg, customBackgroundMap, scenicBackgrounds) {
  if (customBackgroundMap?.has(styleId)) {
    const custom = customBackgroundMap.get(styleId);
    return {
      backgroundColor: bg.surface,
      backgroundImage: `url(${custom?.image || custom?.dataUrl || custom?.url || ""})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  if (scenicBackgrounds && scenicBackgrounds[styleId]) {
    return {
      backgroundColor: bg.surface,
      backgroundImage: `url(${scenicBackgrounds[styleId]?.image})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  if (SCENIC_BACKGROUNDS[styleId]) {
    return {
      backgroundColor: bg.surface,
      backgroundImage: `url("${SCENIC_BACKGROUNDS[styleId].image}")`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  if (ATMOSPHERE_BACKGROUNDS[styleId]) {
    return { backgroundColor: bg.surface, backgroundImage: ATMOSPHERE_BACKGROUNDS[styleId] };
  }
  return { background: bg.surface };
}

