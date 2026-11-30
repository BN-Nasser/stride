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
