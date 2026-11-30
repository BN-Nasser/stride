// Series art (batch 2): Season landscapes and procedural photo-like scenes. Original generated shapes only, no photos or third-party assets.
// viewBox 1600x1000, preserveAspectRatio "xMidYMid slice". Pure and deterministic per id and mode. Dark mode = night variant.
const W = 1600, H = 1000;
function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const n1 = (v: number) => Math.round(v * 10) / 10;
function hex(c: string): [number, number, number] { let h = c.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function mx(a: string, b: string, t: number): string { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (y[i] - v) * t))).toString(16).padStart(2, '0')).join(''); }
const circ = (x: number, y: number, r: number, f: string, extra = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${f}"${extra}/>`;
const path = (d: string, f: string, extra = '') => `<path d="${d}" fill="${f}"${extra}/>`;
const grad = (id: string, top: string, bot: string, extra = '') => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"${extra}><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>`;
const svg = (defs: string, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>${defs}</defs>${body}</svg>`;
const blur = (id: string, sd: number) => `<filter id="${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;

/** Smooth ridge line across the width: sum of sines, then closed to the bottom. */
function ridge(r: () => number, base: number, amp: number, fill: string, extra = ''): string {
  const k = [1 + r() * 1.5, 2.5 + r() * 2, 5 + r() * 3], ph = [r() * 6, r() * 6, r() * 6];
  let d = '';
  for (let x = 0; x <= W; x += 40) { const y = base - amp * (0.55 * Math.sin(x / W * k[0] * 3.1 + ph[0]) + 0.3 * Math.sin(x / W * k[1] * 3.1 + ph[1]) + 0.15 * Math.sin(x / W * k[2] * 3.1 + ph[2])); d += (x ? 'L' : 'M') + x + ' ' + n1(y); }
  return path(d + `L${W} ${H}L0 ${H}Z`, fill, extra);
}
function starsAt(r: () => number, n: number, maxY: number): string {
  let o = ''; for (let i = 0; i < n; i++) o += circ(r() * W, r() * maxY, 0.8 + r() * 1.6, '#fff', ` opacity="${n1(0.35 + r() * 0.6)}"`); return o;
}
function cloud(x: number, y: number, s: number, f: string, op: number): string {
  return `<g opacity="${op}" fill="${f}">${`<ellipse cx="${x}" cy="${y}" rx="${90 * s}" ry="${24 * s}"/><ellipse cx="${x - 50 * s}" cy="${y + 4 * s}" rx="${55 * s}" ry="${20 * s}"/><ellipse cx="${x + 55 * s}" cy="${y + 6 * s}" rx="${60 * s}" ry="${18 * s}"/><ellipse cx="${x + 10 * s}" cy="${y - 18 * s}" rx="${50 * s}" ry="${24 * s}"/>`}</g>`;
}

/* ---------- Seasons ---------- */
export interface SceneDef { id: string; en: string; ar: string }
export const SEASONS: SceneDef[] = [
  { id: 'spring', en: 'Spring', ar: 'الربيع' }, { id: 'summer', en: 'Summer', ar: 'الصيف' },
  { id: 'autumn', en: 'Autumn', ar: 'الخريف' }, { id: 'winter', en: 'Winter', ar: 'الشتاء' },
];
interface SeasonPal { skyT: string; skyB: string; far: string; mid: string; near: string; tree: string; trunk: string; accent: string; sun: string; nSkyT: string; nSkyB: string }
const SEASON_PAL: Record<string, SeasonPal> = {
  spring: { skyT: '#a9d8f0', skyB: '#f4e6ee', far: '#b9d9b4', mid: '#8fc48a', near: '#6aad6c', tree: '#f3b8cc', trunk: '#6b4f4a', accent: '#fff3a8', sun: '#fff2c0', nSkyT: '#1d2a4f', nSkyB: '#4c4570' },
  summer: { skyT: '#56b6ee', skyB: '#d7f0ff', far: '#7cc27c', mid: '#4fa65a', near: '#2f8a45', tree: '#2e7d3d', trunk: '#5b4030', accent: '#ffd94a', sun: '#fff5b0', nSkyT: '#0f2a55', nSkyB: '#315c8c' },
  autumn: { skyT: '#e9b98a', skyB: '#fbe3c4', far: '#cf9a5c', mid: '#b97a3c', near: '#8f5a2c', tree: '#d9541e', trunk: '#4a3126', accent: '#f2a93b', sun: '#ffe2a0', nSkyT: '#2b2036', nSkyB: '#6b3b45' },
  winter: { skyT: '#b8cde3', skyB: '#eef4fa', far: '#dfe9f3', mid: '#f4f8fc', near: '#ffffff', tree: '#3e5a5a', trunk: '#4a3a34', accent: '#ffffff', sun: '#fff8e0', nSkyT: '#0e1a33', nSkyB: '#33486f' },
};
function tree(x: number, y: number, s: number, p: SeasonPal, id: string, night: boolean): string {
  const leaf = night ? mx(p.tree, '#0b1020', 0.45) : p.tree, trunk = night ? mx(p.trunk, '#0b1020', 0.4) : p.trunk;
  if (id === 'winter') {
    const g = night ? '#1f3a3c' : p.tree, snow = night ? '#aab9d0' : '#fff';
    return path(`M${x} ${y - 150 * s}l${-48 * s} ${110 * s}h${24 * s}l${-36 * s} ${60 * s}h${120 * s}l${-36 * s}${-60 * s}h${24 * s}Z`, g) + path(`M${x} ${y - 150 * s}l${-20 * s} ${44 * s}h${40 * s}Z`, snow);
  }
  return `<rect x="${n1(x - 5 * s)}" y="${n1(y - 70 * s)}" width="${n1(10 * s)}" height="${n1(70 * s)}" fill="${trunk}"/>` + circ(x, y - 100 * s, 52 * s, leaf) + circ(x - 34 * s, y - 80 * s, 36 * s, leaf) + circ(x + 36 * s, y - 82 * s, 38 * s, leaf);
}
export function seasonSvg(id: string, dark: boolean): string | null {
  const p = SEASON_PAL[id]; if (!p) return null;
  const r = rng(hash('season:' + id)); const sk = dark ? p.nSkyT : p.skyT, sb = dark ? p.nSkyB : p.skyB;
  const dim = (c: string) => (dark ? mx(c, '#0b1020', 0.5) : c);
  let defs = grad('sk', sk, sb) + `<radialGradient id="gl"><stop offset="0" stop-color="${dark ? '#ffffff' : p.sun}" stop-opacity="${dark ? 0.35 : 0.8}"/><stop offset="1" stop-color="${p.sun}" stop-opacity="0"/></radialGradient>`;
  let o = `<rect width="${W}" height="${H}" fill="url(#sk)"/>`;
  if (dark) o += starsAt(r, 90, 420);
  o += circ(1180, 190, 180, 'url(#gl)') + circ(1180, 190, dark ? 36 : 44, dark ? '#f4f1e6' : p.sun);
  for (let i = 0; i < 4; i++) o += cloud(150 + i * 400 + r() * 120, 120 + r() * 160, 0.8 + r() * 0.8, dark ? '#8a8fb5' : '#ffffff', dark ? 0.25 : 0.8);
  o += ridge(r, 620, 90, dim(p.far)) + ridge(r, 720, 80, dim(p.mid)) + ridge(r, 830, 60, dim(p.near));
  const xs = [140, 330, 520, 1060, 1290, 1480];
  xs.forEach((x, i) => { o += tree(x, 700 + (i % 3) * 70, 1.1 + (i % 2) * 0.5, p, id, dark); });
  if (id === 'winter') { for (let i = 0; i < 90; i++) o += circ(r() * W, r() * H, 1.5 + r() * 2.5, '#fff', ` opacity="${n1(0.4 + r() * 0.5)}"`); }
  if (id === 'autumn') { for (let i = 0; i < 40; i++) { const x = r() * W, y = 500 + r() * 480; o += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="9" ry="5" fill="${i % 2 ? p.accent : p.tree}" transform="rotate(${n1(r() * 180)} ${n1(x)} ${n1(y)})" opacity="${dark ? 0.6 : 0.9}"/>`; } }
  if (id === 'spring') { for (let i = 0; i < 50; i++) o += circ(r() * W, 780 + r() * 200, 4 + r() * 4, i % 2 ? p.accent : '#ffffff', ` opacity="${dark ? 0.55 : 0.95}"`); }
  if (id === 'summer') { for (let i = 0; i < 40; i++) o += circ(r() * W, 800 + r() * 190, 4 + r() * 3, p.accent, ` opacity="${dark ? 0.5 : 0.95}"`); if (dark) for (let i = 0; i < 24; i++) o += circ(r() * W, 600 + r() * 380, 3, '#d8ff7a', ` opacity="${n1(0.5 + r() * 0.5)}" filter="url(#fl)"`); defs += blur('fl', 3); }
  return svg(defs, o);
}

/* ---------- Photo-like (procedural: layered gradients, blur, haze) ---------- */
export const PHOTOS: SceneDef[] = [
  { id: 'aurora', en: 'Aurora', ar: 'الشفق القطبي' }, { id: 'alpine', en: 'Alpine dusk', ar: 'جبال الغروب' },
  { id: 'sunset', en: 'Ocean sunset', ar: 'غروب البحر' }, { id: 'forest', en: 'Misty forest', ar: 'غابة ضبابية' },
  { id: 'dunes', en: 'Desert dunes', ar: 'كثبان' }, { id: 'nebula', en: 'Nebula', ar: 'سديم' },
];
export function photoSvg(id: string, dark: boolean): string | null {
  if (!PHOTOS.some((p) => p.id === id)) return null;
  const r = rng(hash('photo:' + id)); let defs = blur('b1', 30) + blur('b2', 70) + blur('b3', 8); let o = '';
  const hazeBand = (y: number, c: string, op: number) => `<rect x="0" y="${y}" width="${W}" height="140" fill="${c}" opacity="${op}" filter="url(#b2)"/>`;
  if (id === 'aurora') {
    defs += grad('s', dark ? '#050a1a' : '#26406b', dark ? '#0f2a3f' : '#86b4cf');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + (dark ? starsAt(r, 140, 560) : '');
    const cols = dark ? ['#3dffa2', '#4fd0ff', '#9b6bff'] : ['#7affc4', '#9be3ff', '#c9a8ff'];
    for (let i = 0; i < 3; i++) { const y0 = 200 + i * 70; let d = `M-100 ${y0 + 260}`; for (let x = -100; x <= W + 100; x += 100) d += `L${x} ${n1(y0 + 60 * Math.sin(x / 260 + i * 2) + 40 * r())}`; d += `L${W + 100} ${y0 + 360}L-100 ${y0 + 360}Z`; o += path(d, cols[i], ` opacity="${dark ? 0.5 : 0.35}" filter="url(#b1)"`); }
    o += ridge(r, 780, 70, dark ? '#05090f' : '#1d2d3d') + ridge(r, 880, 40, dark ? '#02050a' : '#101c28');
  } else if (id === 'alpine') {
    defs += grad('s', dark ? '#14153a' : '#5d6fb0', dark ? '#8b4a6a' : '#f5b48a');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + (dark ? starsAt(r, 70, 300) : '') + circ(800, 560, 200, dark ? '#ffb27a' : '#ffe0b0', ' opacity="0.45" filter="url(#b2)"');
    const t = ['#7a6a9a', '#5d5483', '#3f3a63', '#262548', '#14142e'];
    t.forEach((c, i) => { o += ridge(r, 520 + i * 90, 150 - i * 15, dark ? mx(c, '#000010', 0.35) : c) + hazeBand(540 + i * 80, dark ? '#c47a8a' : '#ffd2b0', 0.3); });
  } else if (id === 'sunset') {
    defs += grad('s', dark ? '#1a1240' : '#3a5a9a', dark ? '#c4506a' : '#ffa86a') + grad('w', dark ? '#7a3a5a' : '#ff9a60', dark ? '#0d0a24' : '#2c4a7a');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + circ(800, 640, dark ? 90 : 110, dark ? '#ffb08a' : '#fff0c0') + circ(800, 640, 260, dark ? '#ff8a7a' : '#ffd08a', ' opacity="0.35" filter="url(#b1)"');
    o += `<rect y="650" width="${W}" height="350" fill="url(#w)"/>`;
    for (let i = 0; i < 26; i++) { const y = 660 + i * 13 + r() * 6, w = 260 * (1 - i / 34) + r() * 60; o += `<rect x="${n1(800 - w / 2 + (r() - 0.5) * 40)}" y="${n1(y)}" width="${n1(w)}" height="3" rx="1.5" fill="${dark ? '#ffcaa0' : '#fff2cc'}" opacity="${n1(0.55 - i * 0.017)}"/>`; }
    for (let i = 0; i < 3; i++) o += cloud(300 + i * 480, 280 + r() * 120, 1.6, dark ? '#e87a8a' : '#ffd0b0', 0.5);
  } else if (id === 'forest') {
    defs += grad('s', dark ? '#0c1c24' : '#9ec2b8', dark ? '#2a4a4a' : '#e6f0e2');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>`;
    for (let L = 0; L < 5; L++) { const base = 560 + L * 80, c = mx(dark ? '#16352f' : '#5f8f78', dark ? '#02080a' : '#0e2a22', L / 5); let g = ''; for (let i = 0; i < 18 + L * 4; i++) { const x = r() * W, h = 160 + r() * 140 + L * 40, w = 40 + r() * 30 + L * 8; g += path(`M${n1(x)} ${base - h}l${-w} ${h * 0.45}h${w * 0.5}l${-w * 0.7} ${h * 0.35}h${w * 0.7}l${-w * 0.9} ${h * 0.4}h${w * 2.4}l${-w * 0.9}${-h * 0.4}h${w * 0.7}l${-w * 0.7}${-h * 0.35}h${w * 0.5}Z`, c); } o += g + hazeBand(base - 40, dark ? '#8fb5b0' : '#ffffff', dark ? 0.2 : 0.5); }
    o += `<rect y="880" width="${W}" height="120" fill="${dark ? '#030a0b' : '#173a2d'}"/>`;
  } else if (id === 'dunes') {
    defs += grad('s', dark ? '#0b1030' : '#6ab0e0', dark ? '#4a3a5a' : '#fbe2b8');
    o += `<rect width="${W}" height="${H}" fill="url(#s)"/>` + (dark ? starsAt(r, 110, 420) + circ(1250, 170, 40, '#f4efe0') : circ(1250, 170, 55, '#fff6d0'));
    const c = ['#e8b676', '#d79a56', '#bd7c3e', '#8f5a2c'];
    c.forEach((col, i) => { o += ridge(r, 600 + i * 110, 90 - i * 10, dark ? mx(col, '#0b1030', 0.55) : col) ; });
    for (let i = 0; i < 4; i++) { let d = `M-50 ${640 + i * 100}`; for (let x = 0; x <= W; x += 80) d += `L${x} ${n1(640 + i * 100 + 12 * Math.sin(x / 90 + i))}`; o += `<path d="${d}" fill="none" stroke="${dark ? '#000' : '#fff'}" stroke-opacity="0.12" stroke-width="2"/>`; }
  } else {
    defs += `<radialGradient id="n1"><stop offset="0" stop-color="#ff7ad9" stop-opacity="0.8"/><stop offset="1" stop-color="#ff7ad9" stop-opacity="0"/></radialGradient><radialGradient id="n2"><stop offset="0" stop-color="#5aa7ff" stop-opacity="0.8"/><stop offset="1" stop-color="#5aa7ff" stop-opacity="0"/></radialGradient><radialGradient id="n3"><stop offset="0" stop-color="#9b6bff" stop-opacity="0.8"/><stop offset="1" stop-color="#9b6bff" stop-opacity="0"/></radialGradient>`;
    o += `<rect width="${W}" height="${H}" fill="${dark ? '#05061a' : '#1b2150'}"/>`;
    [['n1', 450, 380, 420], ['n2', 1000, 520, 480], ['n3', 760, 300, 380], ['n1', 1300, 250, 300], ['n2', 300, 760, 340]].forEach(([g, x, y, rr]) => { o += circ(x as number, y as number, rr as number, `url(#${g})`, ` opacity="${dark ? 1 : 0.8}" filter="url(#b3)"`); });
    o += starsAt(r, 260, H);
  }
  return svg(defs, o + (dark || id === 'nebula' ? '' : ''));
}
export const SCENE_COUNT_2 = { season: SEASONS.length * 2, photo: PHOTOS.length * 2 };
