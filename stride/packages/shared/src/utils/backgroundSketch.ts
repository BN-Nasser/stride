/** Night Sketch (رسم الليل): delicate line-art background scenes. Pure generated SVG, original art, no network, no deps.
 *  Dark = charcoal with very low opacity white line-art plus a seeded scatter of small stars.
 *  Light = paper with soft ink. viewBox 1600x1000, preserveAspectRatio slice, deterministic per id and mode. */
import type { SceneDef } from './backgroundScenes2';

const W = 1600, H = 1000;
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const n1 = (v: number) => Math.round(v * 10) / 10;

type R = () => number;
const p = (d: string, w = 4) => `<path d="${d}" fill="none" stroke-width="${w}"/>`;
const c = (x: number, y: number, r: number, w = 4) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="none" stroke-width="${w}"/>`;
const rc = (x: number, y: number, w: number, h: number, rx = 12, sw = 4) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${rx}" fill="none" stroke-width="${sw}"/>`;
const ln = (x1: number, y1: number, x2: number, y2: number, w = 4) => `<line x1="${n1(x1)}" y1="${n1(y1)}" x2="${n1(x2)}" y2="${n1(y2)}" stroke-width="${w}"/>`;

// reusable elements (thin line art)
const mug = (x: number, y: number, s = 1) => p(`M${x} ${y}h${90 * s}v${80 * s}q0 ${26 * s} ${-26 * s} ${26 * s}h${-38 * s}q${-26 * s} 0 ${-26 * s} ${-26 * s}z`) + p(`M${x + 90 * s} ${y + 14 * s}q${34 * s} 4 ${30 * s} ${30 * s}q${-4 * s} ${22 * s} ${-30 * s} ${22 * s}`) + p(`M${x + 22 * s} ${y - 26 * s}q${8 * s} ${-14 * s} 0 ${-26 * s}M${x + 46 * s} ${y - 22 * s}q${8 * s} ${-14 * s} 0 ${-26 * s}`, 3);
const notebook = (x: number, y: number, s = 1) => rc(x, y, 200 * s, 260 * s, 10) + ln(x + 26 * s, y, x + 26 * s, y + 260 * s) + ln(x + 48 * s, y + 46 * s, x + 170 * s, y + 46 * s, 3) + ln(x + 48 * s, y + 86 * s, x + 170 * s, y + 86 * s, 3) + ln(x + 48 * s, y + 126 * s, x + 150 * s, y + 126 * s, 3);
const bookStack = (x: number, y: number, s = 1) => rc(x, y, 220 * s, 44 * s, 8) + rc(x + 16 * s, y - 48 * s, 190 * s, 44 * s, 8) + rc(x + 6 * s, y - 96 * s, 204 * s, 44 * s, 8);
const smiley = (x: number, y: number, s = 1) => rc(x, y, 120 * s, 120 * s, 16) + c(x + 42 * s, y + 48 * s, 6 * s, 3) + c(x + 78 * s, y + 48 * s, 6 * s, 3) + p(`M${x + 38 * s} ${y + 78 * s}q${22 * s} ${20 * s} ${44 * s} 0`, 3);
const checklist = (x: number, y: number, s = 1) => rc(x, y, 150 * s, 190 * s, 12) + rc(x + 18 * s, y + 24 * s, 22 * s, 22 * s, 5, 3) + p(`M${x + 22 * s} ${y + 36 * s}l${7 * s} ${8 * s}l${10 * s} ${-14 * s}`, 3) + ln(x + 52 * s, y + 36 * s, x + 128 * s, y + 36 * s, 3) + rc(x + 18 * s, y + 66 * s, 22 * s, 22 * s, 5, 3) + ln(x + 52 * s, y + 78 * s, x + 128 * s, y + 78 * s, 3) + rc(x + 18 * s, y + 108 * s, 22 * s, 22 * s, 5, 3) + ln(x + 52 * s, y + 120 * s, x + 110 * s, y + 120 * s, 3);
const triangle = (x: number, y: number, s = 1) => p(`M${x} ${y + 150 * s}L${x + 190 * s} ${y + 150 * s}L${x} ${y}z`) + ln(x + 30 * s, y + 128 * s, x + 30 * s, y + 140 * s, 3) + ln(x + 60 * s, y + 128 * s, x + 60 * s, y + 140 * s, 3) + ln(x + 90 * s, y + 128 * s, x + 90 * s, y + 140 * s, 3) + ln(x + 120 * s, y + 128 * s, x + 120 * s, y + 140 * s, 3);
const cloud = (x: number, y: number, s = 1) => p(`M${x} ${y + 40 * s}q${-8 * s} ${-42 * s} ${44 * s} ${-40 * s}q${14 * s} ${-34 * s} ${54 * s} ${-28 * s}q${40 * s} ${-8 * s} ${44 * s} ${28 * s}q${34 * s} ${-2 * s} ${30 * s} ${26 * s}q${-4 * s} ${16 * s} ${-28 * s} ${16 * s}z`);
const moon = (x: number, y: number, r = 60) => p(`M${x + r} ${y - r}a${r} ${r} 0 1 0 0 ${2 * r}a${r * 0.8} ${r * 0.8} 0 1 1 0 ${-2 * r}z`);
const star4 = (x: number, y: number, s = 1) => p(`M${x} ${y - 14 * s}q${3 * s} ${11 * s} ${14 * s} ${14 * s}q${-11 * s} ${3 * s} ${-14 * s} ${14 * s}q${-3 * s} ${-11 * s} ${-14 * s} ${-14 * s}q${11 * s} ${-3 * s} ${14 * s} ${-14 * s}z`, 3);
const pencil = (x: number, y: number, s = 1) => p(`M${x} ${y}l${130 * s} ${-130 * s}l${26 * s} ${26 * s}l${-130 * s} ${130 * s}l${-34 * s} ${8 * s}z`) + ln(x + 108 * s, y - 108 * s, x + 134 * s, y - 82 * s, 3);

function starsLayer(r: R, count = 60): string {
  let o = '';
  for (let i = 0; i < count; i++) {
    const x = r() * W, y = r() * H, rad = 1.2 + r() * 2.2, op = 0.12 + r() * 0.4;
    o += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(rad)}" fill="#ffffff" opacity="${op.toFixed(2)}" stroke="none"/>`;
  }
  for (let i = 0; i < 7; i++) { const x = r() * W, y = r() * H * 0.7; o += `<g opacity="${(0.2 + r() * 0.3).toFixed(2)}">${star4(x, y, 0.8 + r() * 0.9)}</g>`; }
  return o;
}

/** Per-design art. Each returns line-art only (no background, no stars). */
const ART: Record<string, (r: R) => string> = {
  'desk-scene': (r) => notebook(420, 430, 1.1) + mug(760, 560, 1.1) + smiley(980, 430, 0.9) + checklist(1130, 470, 1) + triangle(500, 180, 0.9) + pencil(900, 760, 0.9),
  'night-notebook': (r) => notebook(640, 320, 1.5) + pencil(1050, 700, 1.1),
  'mug-steam': (r) => mug(700, 480, 2.2) + cloud(560, 200, 1.2) + cloud(950, 260, 0.8),
  'book-stack': (r) => bookStack(620, 640, 1.6) + smiley(950, 300, 1) + mug(420, 420, 1),
  'desk-lamp': (r) => p('M700 700l120-260h120l120 260') + p('M820 440a60 60 0 0 1 120 0') + ln(760, 700, 1060, 700) + p('M880 560q0 60 -40 90M940 560q0 60 40 90', 3) + bookStack(1120, 690, 0.9),
  'pencil-cup': (r) => p('M700 520h200l-24 240h-152z') + pencil(640, 470, 0.9) + pencil(820, 480, 0.8) + ln(760, 400, 780, 500) + checklist(1000, 480, 0.8),
  'study-glasses': (r) => c(660, 520, 80) + c(940, 520, 80) + ln(740, 520, 860, 520) + ln(580, 500, 480, 470) + ln(1020, 500, 1120, 470) + notebook(700, 660, 0.9),
  'desk-timepiece': (r) => c(800, 480, 150) + c(800, 480, 130, 3) + ln(800, 480, 800, 390) + ln(800, 480, 870, 510) + p('M700 630l-30 60M900 630l30 60') + star4(1080, 300, 1.4),
  'desk-calendar': (r) => rc(600, 360, 400, 320, 16) + ln(600, 440, 1000, 440) + ln(660, 330, 660, 380) + ln(940, 330, 940, 380) + rc(660, 480, 60, 50, 8, 3) + rc(760, 480, 60, 50, 8, 3) + rc(660, 560, 60, 50, 8, 3) + p('M676 505l14 14l20 -24', 3),
  'ruler-compass': (r) => triangle(560, 420, 1.4) + c(1010, 470, 90) + ln(1010, 380, 1050, 560) + ln(1010, 380, 970, 560) + pencil(760, 760, 0.9),
  'headphones': (r) => p('M640 560v-60a160 160 0 0 1 320 0v60') + rc(600, 540, 70, 130, 24) + rc(930, 540, 70, 130, 24) + notebook(980, 700, 0.7),
  'keys-desk': (r) => c(660, 480, 50) + c(660, 480, 22, 3) + ln(696, 516, 800, 620) + ln(770, 580, 800, 550) + ln(790, 600, 820, 570) + checklist(950, 420, 0.9),
  'water-glass': (r) => p('M700 400h200l-30 300h-140z') + p('M716 470q42 -26 84 0t84 0', 3) + p('M724 540q38 -22 76 0t76 0', 3) + c(980, 700, 26, 3),
  'apple-leaf': (r) => p('M800 440a130 130 0 0 1 0 260q-30 20 -60 0a130 130 0 0 1 0 -260q30 -18 60 0zM800 440q0 -50 10 -80') + p(`M810 360q50 -40 90 -10q-40 40 -90 10z`, 3) + star4(1050, 560, 1.1),
  'dumbbell': (r) => rc(560, 440, 60, 140, 10) + rc(660, 460, 50, 100, 10) + ln(710, 510, 890, 510) + rc(890, 460, 50, 100, 10) + rc(940, 440, 60, 140, 10) + star4(800, 300, 1.2),
  'yoga-pose': (r) => c(800, 380, 40) + p('M800 420v120M800 480l-90 60M800 480l90 60M800 540l-70 150M800 540l70 150') + p('M620 700h360', 3),
  'heart-pulse': (r) => p('M800 700q-160 -110 -160 -220a80 80 0 0 1 160 -20a80 80 0 0 1 160 20q0 110 -160 220z') + p('M660 520h60l30 -60l40 110l30 -50h60', 3),
  'candle': (r) => rc(740, 520, 120, 220, 14) + ln(800, 520, 800, 480) + p('M800 400a46 60 0 0 1 0 80a46 60 0 0 1 0 -80z', 3) + p('M700 780h200', 3) + star4(960, 380, 1),
  'potted-plant': (r) => p('M720 620h160l-24 160h-112z') + p('M800 620q-10 -120 -90 -160q100 -20 110 100q20 -110 110 -120q-60 60 -40 160z') + star4(1020, 420, 1.1),
  'vitamins': (r) => rc(680, 380, 240, 150, 75) + ln(800, 380, 800, 530) + c(720, 455, 6, 3) + c(880, 455, 6, 3) + mug(980, 520, 0.9),
  'moon-stars': (r) => moon(760, 420, 110) + star4(1020, 340, 1.6) + star4(560, 520, 1.2) + cloud(620, 660, 1.3),
  'crescent-cloud': (r) => moon(860, 380, 90) + cloud(640, 560, 1.6) + cloud(880, 640, 1),
  'constellation': (r) => { const pts = [[500, 600], [700, 460], [860, 520], [1020, 380], [1100, 560], [880, 680]]; let o = ''; for (let i = 0; i < pts.length - 1; i++) o += ln(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 2.5); for (const [x, y] of pts) o += star4(x, y, 1.3); return o; },
  'planet-ring': (r) => c(800, 500, 120) + p('M560 560a260 70 0 0 1 480 -60', 3) + p('M600 470a90 90 0 0 1 80 -50', 3) + star4(1080, 320, 1.4),
  'telescope': (r) => p('M760 420l220 -110l40 80l-220 110z') + ln(830, 500, 760, 720) + ln(830, 500, 920, 720) + ln(830, 500, 840, 720) + star4(1120, 300, 1.5),
  'shooting-star': (r) => star4(960, 380, 2) + p('M960 380q-160 60 -300 160', 3) + p('M940 400q-140 80 -240 190', 3) + star4(600, 560, 1),
  'star-trail': (r) => c(800, 520, 60, 3) + c(800, 520, 120, 3) + c(800, 520, 190, 3) + star4(800, 330, 1.6),
  'window-night': (r) => rc(560, 280, 480, 440, 18) + ln(800, 280, 800, 720) + ln(560, 500, 1040, 500) + moon(700, 400, 46) + star4(920, 380, 1.2) + star4(700, 600, 1),
  'lantern': (r) => p('M800 320q-40 0 -40 40h80q0 -40 -40 -40z') + rc(720, 360, 160, 220, 60) + p('M760 420q40 30 80 0M760 500q40 -30 80 0', 3) + ln(800, 580, 800, 640) + c(800, 660, 20, 3),
  'north-star': (r) => star4(800, 400, 2.6) + p('M800 250v-40M800 590v-40M650 400h-40M990 400h-40', 3) + c(800, 400, 150, 2.5) + p('M620 720q180 -90 360 0', 3),
  'mountain-night': (r) => p('M400 760l240 -300l140 170l120 -140l300 270') + moon(1100, 320, 60) + star4(520, 340, 1.3),
  // coding / tech
  'code-brackets': (r) => p('M640 420l-90 100l90 100M960 420l90 100l-90 100') + ln(860, 400, 740, 640) + star4(1060, 340, 1.1),
  'terminal-window': (r) => rc(560, 340, 480, 320, 16) + ln(560, 420, 1040, 420) + c(600, 380, 9, 3) + c(640, 380, 9, 3) + p('M640 480l60 40l-60 40', 3) + ln(720, 560, 820, 560, 3),
  'laptop-night': (r) => rc(600, 360, 400, 260, 14) + p('M540 680h520l60 50h-640z') + star4(800, 470, 1.2) + ln(760, 700, 840, 700, 3),
  'gear-shift': (r) => { let o = c(800, 500, 110) + c(800, 500, 46); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; o += ln(800 + Math.cos(a) * 110, 500 + Math.sin(a) * 110, 800 + Math.cos(a) * 150, 500 + Math.sin(a) * 150); } return o; },
  'git-branch': (r) => c(640, 400, 26) + c(640, 640, 26) + c(920, 520, 26) + p('M640 426v188M666 640q120 -20 230 -96', 3) + star4(1000, 380, 1),
  'wifi-night': (r) => p('M640 540q160 -140 320 0M700 600q100 -90 200 0M760 660q40 -36 80 0', 3) + c(800, 710, 14) + moon(1020, 340, 44),
  // courses / learning
  'graduation-cap': (r) => p('M800 380l240 90l-240 90l-240 -90z') + p('M680 520v80q120 60 240 0v-80') + ln(1040, 470, 1040, 600) + c(1040, 620, 14, 3),
  'open-book': (r) => p('M800 420q-110 -50 -220 -20v300q110 -30 220 20q110 -50 220 -20v-300q-110 -30 -220 20zM800 420v300') + ln(620, 470, 740, 480, 3) + ln(860, 480, 980, 470, 3) + ln(620, 530, 740, 540, 3) + ln(860, 540, 980, 530, 3),
  'atom-night': (r) => c(800, 500, 22) + p('M800 380a300 120 0 0 1 0 240a300 120 0 0 1 0 -240z', 3) + p('M660 425a300 120 60 0 1 280 150a300 120 60 0 1 -280 -150z', 3) + p('M940 425a300 120 120 0 1 -280 150a300 120 120 0 1 280 -150z', 3),
  'microscope': (r) => p('M760 380l60 -40l140 200l-60 40z') + ln(880, 560, 880, 640) + p('M740 640h280M700 700h360') + p('M830 640q50 60 -30 60', 3),
  'certificate': (r) => rc(620, 360, 360, 260, 12) + ln(670, 420, 930, 420, 3) + ln(670, 470, 880, 470, 3) + c(900, 560, 34) + p('M880 590l-16 60l36 -24l36 24l-16 -60', 3) + star4(560, 320, 1),
  // tasks / checklists
  'big-check': (r) => c(800, 500, 150) + p('M720 500l60 60l120 -130'),
  'kanban-cards': (r) => rc(560, 340, 130, 300, 10) + rc(735, 340, 130, 300, 10) + rc(910, 340, 130, 300, 10) + rc(580, 370, 90, 60, 8, 3) + rc(580, 450, 90, 60, 8, 3) + rc(755, 370, 90, 60, 8, 3) + rc(930, 370, 90, 60, 8, 3) + rc(930, 450, 90, 60, 8, 3),
  'flag-goal': (r) => ln(660, 340, 660, 700) + p('M660 360h260l-60 60l60 60h-260z') + p('M560 700h200', 3) + star4(1000, 380, 1.2),
  'inbox-tray': (r) => p('M600 480h140l50 70h220l50 -70h140v200q0 30 -30 30h-540q-30 0 -30 -30z') + p('M790 550q10 40 110 40t110 -40', 3) + star4(1020, 360, 1.1),
  'priority-bolt': (r) => p('M860 340l-160 240h90l-60 200l190 -260h-100z') + c(800, 520, 210, 2.5),
  // calendar / time
  'hourglass': (r) => p('M700 340h200M700 720h200M720 340q0 120 80 160q-80 40 -80 160M880 340q0 120 -80 160q80 40 80 160') + p('M770 640q30 -40 60 0', 3),
  'stopwatch': (r) => c(800, 540, 130) + ln(800, 540, 800, 450) + ln(800, 540, 860, 570) + rc(770, 380, 60, 26, 8) + ln(940, 440, 980, 410) + star4(560, 420, 1),
  'wall-calendar': (r) => rc(580, 340, 440, 340, 16) + ln(580, 420, 1020, 420) + p('M640 480h80v70h-80zM770 480h80v70h-80zM900 480h80v70h-80zM640 580h80v70h-80z', 3) + moon(1090, 330, 40),
  'bell-reminder': (r) => p('M800 360a120 120 0 0 1 120 120v90l40 60h-320l40 -60v-90a120 120 0 0 1 120 -120z') + p('M760 650a40 40 0 0 0 80 0') + ln(800, 330, 800, 360),
  'week-grid': (r) => { let o = rc(560, 340, 480, 320, 12); for (let i = 1; i < 7; i++) o += ln(560 + i * (480 / 7), 340, 560 + i * (480 / 7), 660, 3); o += ln(560, 420, 1040, 420) + p('M610 470h30v30h-30zM920 470h30v30h-30zM610 550h30v30h-30z', 3); return o; },
  // focus / pomodoro
  'tomato-timer': (r) => c(800, 520, 140) + p('M800 380q-30 -40 10 -60M800 380q40 -30 70 -10M800 380q-50 -20 -70 10', 3) + ln(800, 520, 800, 440) + ln(800, 520, 850, 550),
  'target-rings': (r) => c(800, 500, 150) + c(800, 500, 100) + c(800, 500, 50) + c(800, 500, 10) + ln(880, 420, 990, 310, 3) + p('M950 310h50M990 270v50', 3),
  'zen-stones': (r) => p('M700 640a100 60 0 0 1 200 0zM720 560a80 45 0 0 1 160 0zM745 495a55 32 0 0 1 110 0z') + star4(1020, 420, 1.1) + p('M620 700h360', 3),
  'focus-beam': (r) => p('M700 340l100 200l100 -200') + rc(740, 540, 120, 160, 12) + c(800, 610, 30, 3) + p('M660 780h280', 3),
  // nature at night
  'pine-trees': (r) => p('M620 700l80 -160l-50 0l70 -140l70 140l-50 0l80 160zM720 700v50') + p('M880 700l70 -140l-44 0l60 -120l60 120l-44 0l70 140zM966 700v50') + moon(520, 380, 44),
  'night-owl': (r) => p('M740 420q-60 -30 -50 -90q40 20 60 10M860 420q60 -30 50 -90q-40 20 -60 10') + p('M720 420a80 90 0 0 1 160 0v140a80 90 0 0 1 -160 0z') + c(765, 480, 22) + c(835, 480, 22) + p('M790 520l10 16l10 -16', 3) + p('M760 650l10 30M800 660l0 30M840 650l-10 30', 3),
  'campfire': (r) => p('M800 640q-70 -60 -20 -140q10 50 50 60q-20 -80 40 -130q0 70 50 100q40 30 10 110q-40 40 -130 0z') + ln(680, 700, 920, 640) + ln(920, 700, 680, 640) + star4(1020, 400, 1.2),
  'night-tent': (r) => p('M600 720l200 -320l200 320z') + p('M760 720l40 -110l40 110') + p('M560 720h480', 3) + moon(1100, 340, 46) + star4(560, 380, 1),
  'fireflies': (r) => { let o = p('M600 700q100 -120 200 -60q120 60 200 -60', 3); for (let i = 0; i < 9; i++) { const x = 560 + r() * 480, y = 380 + r() * 300; o += c(x, y, 7 + r() * 5, 3); } return o; },
  'desert-dunes': (r) => p('M400 700q200 -160 400 -60q240 100 400 -40') + p('M300 760q240 -120 480 -40q260 80 520 -30', 3) + moon(1120, 330, 56) + star4(520, 360, 1.2),
  // travel
  'plane-night': (r) => p('M560 520l480 -140l-140 140l60 40l-80 30l-60 -40l-260 60l60 -60z') + p('M560 640q140 -40 240 0', 3) + star4(1020, 640, 1.2),
  'suitcase': (r) => rc(640, 420, 320, 260, 24) + p('M740 420v-40a60 40 0 0 1 120 0v40') + ln(640, 480, 960, 480, 3) + rc(760, 560, 80, 50, 8, 3) + star4(1040, 380, 1),
  'compass': (r) => c(800, 500, 140) + p('M860 440l-40 100l-80 40l40 -100z', 3) + c(800, 500, 12) + ln(800, 360, 800, 380, 3) + ln(800, 620, 800, 640, 3) + ln(660, 500, 640, 500, 3) + ln(940, 500, 960, 500, 3),
  'map-pin': (r) => p('M800 340a110 110 0 0 1 110 110q0 90 -110 220q-110 -130 -110 -220a110 110 0 0 1 110 -110z') + c(800, 450, 40) + p('M600 760q200 -60 400 0', 3),
  'sailboat-moon': (r) => p('M800 380v240M800 400l-110 220h110M800 430l90 190h-90') + p('M620 620h360l-40 60h-280z') + moon(1080, 340, 50) + p('M560 740q80 -30 160 0t160 0t160 0', 3),
  // music
  'music-notes': (r) => p('M700 400v240M700 400l200 -40v240') + p('M700 460l200 -40', 3) + c(670, 640, 34) + c(870, 600, 34) + star4(1020, 420, 1.1),
  'guitar-night': (r) => p('M760 560a90 110 30 0 1 120 30a80 90 -20 0 1 60 -120') + p('M860 480l160 -160l30 30l-160 160z') + c(820, 560, 30, 3) + ln(880, 460, 1030, 330, 3),
  'vinyl-record': (r) => c(800, 500, 160) + c(800, 500, 110, 3) + c(800, 500, 24) + p('M700 420a110 110 0 0 1 60 -30', 3) + star4(1060, 380, 1.2),
  'piano-keys': (r) => rc(560, 420, 480, 200, 12) + ln(680, 420, 680, 620, 3) + ln(800, 420, 800, 620, 3) + ln(920, 420, 920, 620, 3) + rc(650, 420, 40, 110, 4, 3) + rc(770, 420, 40, 110, 4, 3) + rc(890, 420, 40, 110, 4, 3),
  // food and drink
  'coffee-beans': (r) => p('M740 440a90 120 20 0 1 120 200a90 120 20 0 1 -120 -200z') + p('M770 460q60 80 60 160', 3) + p('M880 620a60 80 20 0 1 80 130a60 80 20 0 1 -80 -130z', 3) + star4(1020, 400, 1),
  'teapot': (r) => p('M700 480h200v120a100 80 0 0 1 -200 0z') + p('M900 500q90 10 60 90M700 500q-80 20 -60 90l60 10') + p('M770 480q30 -50 60 0') + p('M780 400q8 -14 0 -26M810 404q8 -14 0 -26', 3),
  'croissant': (r) => p('M640 540q80 -110 160 -110t160 110q-60 -30 -100 20q-60 -50 -120 -10q-40 -50 -100 -10z') + p('M700 520q30 -30 60 -10M840 510q30 -20 60 10', 3) + c(1030, 620, 20, 3),
  'noodle-bowl': (r) => p('M640 540h320a160 110 0 0 1 -320 0z') + p('M680 540q20 -60 10 -100M760 540q20 -60 10 -100M840 540q20 -60 10 -100', 3) + ln(880, 460, 1000, 400) + ln(890, 480, 1010, 420),
  'cupcake': (r) => p('M700 520h200l-30 160h-140z') + p('M700 520a40 40 0 0 1 40 -60a50 50 0 0 1 60 -40a50 50 0 0 1 60 40a40 40 0 0 1 40 60') + c(800, 400, 10) + star4(1000, 460, 1),
  // home
  'house-night': (r) => p('M600 520l200 -160l200 160M640 520v180h320v-180') + rc(760, 600, 80, 100, 8) + moon(1080, 340, 48) + star4(540, 360, 1.1),
  'bed-moon': (r) => p('M600 480v220M600 580h400v120M600 640h400') + c(680, 540, 36) + rc(730, 530, 120, 40, 14, 3) + moon(1020, 380, 44),
  'sofa-lamp': (r) => p('M640 560v-60a40 40 0 0 1 40 -40h240a40 40 0 0 1 40 40v60M620 560h360a30 30 0 0 1 30 30v60h-420v-60a30 30 0 0 1 30 -30z') + ln(680, 650, 680, 690) + ln(920, 650, 920, 690) + p('M1060 690v-200l40 -40', 3) + c(1110, 440, 26, 3),
  'cat-window': (r) => rc(600, 340, 400, 360, 16) + ln(800, 340, 800, 700, 3) + moon(700, 440, 34) + p('M880 620a60 70 0 0 1 120 0v80h-120z') + p('M890 560l-14 -26l30 12M990 560l14 -26l-30 12') + p('M1000 700q40 0 30 -40', 3),
};

export const SKETCHES: SceneDef[] = [
  { id: 'desk-scene', en: 'Night desk', ar: 'مكتب الليل' }, { id: 'night-notebook', en: 'Notebook', ar: 'دفتر' },
  { id: 'mug-steam', en: 'Warm mug', ar: 'كوب دافئ' }, { id: 'book-stack', en: 'Book stack', ar: 'كومة كتب' },
  { id: 'desk-lamp', en: 'Desk lamp', ar: 'مصباح المكتب' }, { id: 'pencil-cup', en: 'Pencil cup', ar: 'كوب الأقلام' },
  { id: 'study-glasses', en: 'Reading glasses', ar: 'نظارة القراءة' }, { id: 'desk-timepiece', en: 'Timepiece', ar: 'ساعة المكتب' },
  { id: 'desk-calendar', en: 'Desk calendar', ar: 'تقويم المكتب' }, { id: 'ruler-compass', en: 'Geometry set', ar: 'أدوات هندسية' },
  { id: 'headphones', en: 'Headphones', ar: 'سماعات' }, { id: 'keys-desk', en: 'Keys and list', ar: 'مفاتيح وقائمة' },
  { id: 'water-glass', en: 'Glass of water', ar: 'كوب ماء' }, { id: 'apple-leaf', en: 'Apple', ar: 'تفاحة' },
  { id: 'dumbbell', en: 'Dumbbell', ar: 'دمبل' }, { id: 'yoga-pose', en: 'Yoga', ar: 'يوغا' },
  { id: 'heart-pulse', en: 'Heartbeat', ar: 'نبض القلب' }, { id: 'candle', en: 'Candle', ar: 'شمعة' },
  { id: 'potted-plant', en: 'Plant', ar: 'نبتة' }, { id: 'vitamins', en: 'Vitamins', ar: 'فيتامينات' },
  { id: 'moon-stars', en: 'Moon and stars', ar: 'قمر ونجوم' }, { id: 'crescent-cloud', en: 'Crescent and cloud', ar: 'هلال وسحابة' },
  { id: 'constellation', en: 'Constellation', ar: 'كوكبة نجوم' }, { id: 'planet-ring', en: 'Ringed planet', ar: 'كوكب بحلقة' },
  { id: 'telescope', en: 'Telescope', ar: 'تلسكوب' }, { id: 'shooting-star', en: 'Shooting star', ar: 'شهاب' },
  { id: 'star-trail', en: 'Star circles', ar: 'مدارات النجوم' }, { id: 'window-night', en: 'Night window', ar: 'نافذة الليل' },
  { id: 'lantern', en: 'Lantern', ar: 'فانوس' }, { id: 'north-star', en: 'North star', ar: 'نجمة الشمال' },
  { id: 'mountain-night', en: 'Night mountains', ar: 'جبال الليل' },
  { id: 'code-brackets', en: 'Code', ar: 'برمجة' }, { id: 'terminal-window', en: 'Terminal', ar: 'طرفية' },
  { id: 'laptop-night', en: 'Laptop', ar: 'حاسوب محمول' }, { id: 'gear-shift', en: 'Gear', ar: 'ترس' },
  { id: 'git-branch', en: 'Branch', ar: 'فرع' }, { id: 'wifi-night', en: 'Signal', ar: 'إشارة' },
  { id: 'graduation-cap', en: 'Graduation', ar: 'تخرج' }, { id: 'open-book', en: 'Open book', ar: 'كتاب مفتوح' },
  { id: 'atom-night', en: 'Atom', ar: 'ذرة' }, { id: 'microscope', en: 'Microscope', ar: 'مجهر' },
  { id: 'certificate', en: 'Certificate', ar: 'شهادة' }, { id: 'big-check', en: 'Done', ar: 'تم' },
  { id: 'kanban-cards', en: 'Board', ar: 'لوحة' }, { id: 'flag-goal', en: 'Goal flag', ar: 'علم الهدف' },
  { id: 'inbox-tray', en: 'Inbox', ar: 'الوارد' }, { id: 'priority-bolt', en: 'Priority', ar: 'أولوية' },
  { id: 'hourglass', en: 'Hourglass', ar: 'ساعة رملية' }, { id: 'stopwatch', en: 'Stopwatch', ar: 'ساعة إيقاف' },
  { id: 'wall-calendar', en: 'Calendar', ar: 'تقويم' }, { id: 'bell-reminder', en: 'Reminder', ar: 'تذكير' },
  { id: 'week-grid', en: 'Week grid', ar: 'شبكة الأسبوع' }, { id: 'tomato-timer', en: 'Focus timer', ar: 'مؤقت التركيز' },
  { id: 'target-rings', en: 'Target', ar: 'هدف' }, { id: 'zen-stones', en: 'Zen stones', ar: 'حجارة التوازن' },
  { id: 'focus-beam', en: 'Focus beam', ar: 'شعاع التركيز' }, { id: 'pine-trees', en: 'Pines', ar: 'صنوبر' },
  { id: 'night-owl', en: 'Owl', ar: 'بومة' }, { id: 'campfire', en: 'Campfire', ar: 'نار المخيم' },
  { id: 'night-tent', en: 'Tent', ar: 'خيمة' }, { id: 'fireflies', en: 'Fireflies', ar: 'يراعات' },
  { id: 'desert-dunes', en: 'Dunes', ar: 'كثبان' }, { id: 'plane-night', en: 'Night flight', ar: 'رحلة ليلية' },
  { id: 'suitcase', en: 'Suitcase', ar: 'حقيبة سفر' }, { id: 'compass', en: 'Compass', ar: 'بوصلة' },
  { id: 'map-pin', en: 'Destination', ar: 'وجهة' }, { id: 'sailboat-moon', en: 'Sailboat', ar: 'قارب شراعي' },
  { id: 'music-notes', en: 'Music', ar: 'موسيقى' }, { id: 'guitar-night', en: 'Guitar', ar: 'جيتار' },
  { id: 'vinyl-record', en: 'Vinyl', ar: 'أسطوانة' }, { id: 'piano-keys', en: 'Piano', ar: 'بيانو' },
  { id: 'coffee-beans', en: 'Coffee', ar: 'قهوة' }, { id: 'teapot', en: 'Teapot', ar: 'إبريق شاي' },
  { id: 'croissant', en: 'Croissant', ar: 'كرواسون' }, { id: 'noodle-bowl', en: 'Noodles', ar: 'نودلز' },
  { id: 'cupcake', en: 'Cupcake', ar: 'كب كيك' }, { id: 'house-night', en: 'Home', ar: 'بيت' },
  { id: 'bed-moon', en: 'Sleep', ar: 'نوم' }, { id: 'sofa-lamp', en: 'Living room', ar: 'غرفة معيشة' },
  { id: 'cat-window', en: 'Cat at window', ar: 'قطة عند النافذة' },
];
export const SKETCH_COUNT = SKETCHES.length;

export function sketchSvg(id: string, dark: boolean): string | null {
  const draw = ART[id];
  if (!draw) return null;
  const r = rng(hash('sketch:' + id + (dark ? ':d' : ':l')));
  const bg = dark ? '#14161c' : '#f4f0e6';
  const ink = dark ? '#ffffff' : '#3d4250';
  const inkOp = dark ? 0.16 : 0.38;
  const stars = dark ? starsLayer(r, 60) : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><rect width="${W}" height="${H}" fill="${bg}"/>${stars}<g stroke="${ink}" opacity="${inkOp}" stroke-linecap="round" stroke-linejoin="round" fill="none">${draw(r)}</g></svg>`;
}
