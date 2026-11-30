// Series art (batch 3): Element landscapes (waves, meadow, rain, canyon, lake, hills).
// Original generated shapes only, no photos or third-party assets.
// viewBox 1600x1000, preserveAspectRatio "xMidYMid slice". Pure and deterministic per id and mode. Dark mode = night variant.
import type { SceneDef } from './backgroundScenes2';
const W = 1600, H = 1000;
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const n1 = (v: number) => Math.round(v * 10) / 10;
function hex(c: string): [number, number, number] { let h = c.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function mx(a: string, b: string, t: number): string { const x = hex(a), y = hex(b), u = (v: number) => Math.max(0, Math.min(255, Math.round(v))); return '#' + x.map((v, i) => u(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const circ = (x: number, y: number, r: number, f: string, extra = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${f}"${extra}/>`;
const path = (d: string, f: string, extra = '') => `<path d="${d}" fill="${f}"${extra}/>`;
const grad = (id: string, top: string, bot: string) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`;
const blur = (id: string, sd: number) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
const svg = (defs: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;
function ridge(r: () => number, base: number, amp: number, fill: string, extra = ''): string {
  const k = [1 + r() * 1.5, 2.5 + r() * 2, 5 + r() * 3], ph = [r() * 6, r() * 6, r() * 6];
  let d = '';
  for (let x = 0; x <= W; x += 40) { const y = base - amp * (0.55 * Math.sin(x / W * k[0] * 3.1 + ph[0]) + 0.3 * Math.sin(x / W * k[1] * 3.1 + ph[1]) + 0.15 * Math.sin(x / W * k[2] * 3.1 + ph[2])); d += (x ? 'L' : 'M') + x + ' ' + n1(y); }
  return path(d + `L${W} ${H}L0 ${H}Z`, fill, extra);
}
function starsAt(r: () => number, n: number, maxY: number): string {
  let s = '';
  for (let i = 0; i < n; i++) { const x = r() * W, y = r() * maxY, rad = 0.8 + r() * 1.8; s += circ(x, y, rad, '#ffffff', ` opacity="${n1(0.35 + r() * 0.55)}"`); }
  return s;
}
function cloud(x: number, y: number, s: number, c: string, op: number): string {
  return `<g opacity="${op}" fill="${c}"><ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(90 * s)}" ry="${n1(26 * s)}"/><ellipse cx="${n1(x - 55 * s)}" cy="${n1(y + 10 * s)}" rx="${n1(60 * s)}" ry="${n1(20 * s)}"/><ellipse cx="${n1(x + 60 * s)}" cy="${n1(y + 8 * s)}" rx="${n1(66 * s)}" ry="${n1(22 * s)}"/></g>`;
}
function grassTufts(r: () => number, base: number, n: number, c: string): string {
  let g = '';
  for (let i = 0; i < n; i++) { const x = r() * W, y = base + r() * 60, h = 14 + r() * 26; g += path(`M${n1(x)} ${n1(y)}q${n1(3)} ${n1(-h)} ${n1(6)} 0M${n1(x + 8)} ${n1(y)}q${n1(2)} ${n1(-h * 0.7)} ${n1(5)} 0`, 'none', ` stroke="${c}" stroke-width="3" stroke-linecap="round"`); }
  return g;
}

export const ELEMENTS: SceneDef[] = [
  { id: 'waves', en: 'Ocean waves', ar: 'أمواج' }, { id: 'meadow', en: 'Meadow', ar: 'مرج' },
  { id: 'rain', en: 'Soft rain', ar: 'مطر هادئ' }, { id: 'canyon', en: 'Canyon', ar: 'الوادي الصخري' },
  { id: 'lake', en: 'Still lake', ar: 'بحيرة هادئة' }, { id: 'hills', en: 'Rolling hills', ar: 'تلال' },
];
export function elementSvg(id: string, dark: boolean): string | null {
  if (!ELEMENTS.some((e) => e.id === id)) return null;
  const r = rng(hash('element:' + id));
  let defs = blur('b1', 30) + blur('b2', 70); let o = '';
  if (id === 'waves') {
    defs += grad('s', dark ? '#04101f' : '#7ec8e8', dark ? '#0a2a45' : '#d8f0fa');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + (dark ? starsAt(r, 120, 380) : circ(1250, 170, 60, '#fff4c8', ' opacity="0.9"'));
    const cs = dark ? ['#0d3a5c', '#0a2f4c', '#082540', '#051a2e'] : ['#8fd4ea', '#5cb8dc', '#379ac4', '#1d7aa8'];
    cs.forEach((c, i) => { o += ridge(r, 560 + i * 110, 60 + i * 12, c); });
    for (let i = 0; i < 30; i++) { const y = 620 + r() * 340; o += `<rect x="${n1(r() * W)}" y="${n1(y)}" width="${n1(40 + r() * 90)}" height="3" rx="1.5" fill="#ffffff" opacity="${n1(dark ? 0.10 : 0.35)}"/>`; }
  } else if (id === 'meadow') {
    defs += grad('s', dark ? '#0a1a2e' : '#8ec8ee', dark ? '#14304a' : '#e6f4e0');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + (dark ? starsAt(r, 110, 400) : cloud(400, 160, 1.4, '#ffffff', 0.85) + cloud(1050, 220, 1.1, '#ffffff', 0.8));
    o += ridge(r, 640, 80, dark ? '#143a28' : '#7cbf6a') + ridge(r, 760, 70, dark ? '#0f2f20' : '#4f9e4c') + ridge(r, 880, 50, dark ? '#0a2318' : '#2e7d3a');
    const fl = dark ? '#cfe8ff' : ['#ffffff', '#ffd94a', '#ff9ac0', '#c9a8ff'];
    for (let i = 0; i < 40; i++) { const x = r() * W, y = 800 + r() * 180, c = Array.isArray(fl) ? fl[i % 4] : fl; o += circ(x, y, 2.5 + r() * 2.5, c, ' opacity="0.85"'); }
    o += grassTufts(r, 860, 26, dark ? '#1d4a34' : '#2e7d3a');
  } else if (id === 'rain') {
    defs += grad('s', dark ? '#101a28' : '#5f7a94', dark ? '#1d2c3e' : '#a8bdd0');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
    for (let i = 0; i < 5; i++) o += cloud(200 + i * 320, 140 + r() * 120, 1.6 + r() * 0.8, dark ? '#2c3c50' : '#ffffff', dark ? 0.8 : 0.9);
    o += ridge(r, 720, 90, dark ? '#16222f' : '#4a6478') + ridge(r, 860, 60, dark ? '#0e1822' : '#33485c');
    for (let i = 0; i < 130; i++) { const x = r() * (W + 200) - 100, y = r() * H, l = 14 + r() * 22; o += `<line x1="${n1(x)}" y1="${n1(y)}" x2="${n1(x - 7)}" y2="${n1(y + l)}" stroke="${dark ? '#9fc4e8' : '#ffffff'}" stroke-width="2" stroke-linecap="round" opacity="${n1(0.25 + r() * 0.4)}"/>`; }
    for (let i = 0; i < 8; i++) { const x = r() * W; o += `<ellipse cx="${n1(x)}" cy="${n1(930 + r() * 40)}" rx="${n1(20 + r() * 30)}" ry="${n1(5 + r() * 4)}" fill="none" stroke="${dark ? '#9fc4e8' : '#ffffff'}" stroke-width="2" opacity="0.3"/>`; }
  } else if (id === 'canyon') {
    defs += grad('s', dark ? '#1a1030' : '#f0a868', dark ? '#3a2450' : '#ffdca8');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + (dark ? starsAt(r, 130, 400) : circ(400, 220, 70, '#fff0c0', ' opacity="0.85" filter="url(#b1)"'));
    const cs = dark ? ['#4a3260', '#3a2748', '#2a1c38', '#1a1228'] : ['#e09a5c', '#c47a44', '#a05a30', '#7a3f20'];
    cs.forEach((c, i) => { const base = 520 + i * 120; o += ridge(r, base, 40, c); for (let j = 0; j < 5; j++) o += `<rect x="${n1(r() * W)}" y="${n1(base - 30 + r() * 60)}" width="${n1(60 + r() * 120)}" height="6" rx="3" fill="${mx(c, '#000000', 0.15)}" opacity="0.5"/>`; });
  } else if (id === 'lake') {
    defs += grad('s', dark ? '#0a1430' : '#9ec8e8', dark ? '#1a2c4c' : '#e0f0f4') + grad('w', dark ? '#101c38' : '#6aa8cc', dark ? '#060c1c' : '#2c5a80');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + (dark ? starsAt(r, 120, 340) + circ(1200, 180, 42, '#f4f0dc') : circ(1200, 180, 55, '#fff6cc'));
    o += ridge(r, 520, 110, dark ? '#16263e' : '#5a84a8') + ridge(r, 600, 70, dark ? '#0e1a2c' : '#3c6488');
    o += `<rect y="620" width="${W}" height="380" fill="url(#w)"/>`;
    for (let i = 0; i < 22; i++) { const y = 645 + i * 15 + r() * 6, w = 200 * (1 - i / 30) + r() * 80; o += `<rect x="${n1(800 - w / 2 + (r() - 0.5) * 60)}" y="${n1(y)}" width="${n1(w)}" height="3" rx="1.5" fill="${dark ? '#b8d0f0' : '#ffffff'}" opacity="${n1(0.5 - i * 0.02)}"/>`; }
    o += circ(1200, 660, 30, dark ? '#d8d0b8' : '#ffeeb0', ' opacity="0.4" filter="url(#b1)"');
  } else {
    defs += grad('s', dark ? '#0c1428' : '#88bce8', dark ? '#182c48' : '#e2f0dc');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + (dark ? starsAt(r, 100, 360) : cloud(500, 180, 1.3, '#ffffff', 0.85));
    const cs = dark ? ['#1a3a4a', '#143040', '#0e2434', '#081826'] : ['#9cc48a', '#74a868', '#4e8a4c', '#2f6a38'];
    cs.forEach((c, i) => { o += ridge(r, 580 + i * 110, 100 - i * 12, c); });
    for (let i = 0; i < 14; i++) { const x = r() * W, y = 640 + r() * 300, s = 0.5 + r() * 0.9, c = dark ? '#0a2018' : '#265e2e'; o += `<rect x="${n1(x - 4 * s)}" y="${n1(y - 50 * s)}" width="${n1(8 * s)}" height="${n1(50 * s)}" fill="${dark ? '#061410' : '#3a2e20'}"/>` + circ(x, y - 75 * s, 38 * s, c) + circ(x - 24 * s, y - 58 * s, 26 * s, c) + circ(x + 26 * s, y - 60 * s, 28 * s, c); }
  }
  return svg(defs, o);
}
export const SCENE_COUNT_3 = { element: ELEMENTS.length * 2 };
