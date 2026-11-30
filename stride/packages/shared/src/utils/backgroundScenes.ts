// Series art (batch 1): flat illustrated Color plates and City scenes, composed at runtime from shared parts. Original shapes only.
// viewBox 1600x1000, meant for preserveAspectRatio="xMidYMid slice". Pure functions, deterministic per id and mode.
const W = 1600, H = 1000, HZ = 690; // horizon y

function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const n1 = (v: number) => Math.round(v * 10) / 10;
function hex(c: string): [number, number, number] { let h = c.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
export function mix(a: string, b: string, t: number): string { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.max(0, Math.min(255, Math.round(v + (y[i] - v) * t))).toString(16).padStart(2, '0')).join(''); }
const rect = (x: number, y: number, w: number, h: number, f: string, extra = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${f}"${extra}/>`;
const poly = (pts: number[][], f: string, extra = '') => `<polygon points="${pts.map((p) => `${n1(p[0])},${n1(p[1])}`).join(' ')}" fill="${f}"${extra}/>`;
const circ = (x: number, y: number, r: number, f: string, extra = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${f}"${extra}/>`;
const path = (d: string, f: string, extra = '') => `<path d="${d}" fill="${f}"${extra}/>`;
const line = (d: string, s: string, w: number, extra = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;

/* ---------- Color series ---------- */
export interface ColorDef { id: string; en: string; ar: string; dt: string; db: string; lt: string; lb: string }
export const COLOR_PLATES: ColorDef[] = [
  { id: 'ocean', en: 'Ocean', ar: 'المحيط', dt: '#0f2a43', db: '#1c5d7a', lt: '#d7ecf7', lb: '#a9d3ea' },
  { id: 'lavender', en: 'Lavender', ar: 'لافندر', dt: '#241f3d', db: '#4b3f7a', lt: '#ece6fa', lb: '#cdbff0' },
  { id: 'sunset', en: 'Sunset', ar: 'الغروب', dt: '#3a1a33', db: '#a34a3f', lt: '#fde3d0', lb: '#f6b99b' },
  { id: 'mint', en: 'Mint', ar: 'نعناع', dt: '#10302b', db: '#23695c', lt: '#dcf5ec', lb: '#aee3d0' },
  { id: 'rose', en: 'Rose', ar: 'وردي', dt: '#3a1824', db: '#8e3a55', lt: '#fde4ea', lb: '#f4b4c6' },
  { id: 'slate', en: 'Slate', ar: 'أردوازي', dt: '#1b2128', db: '#3a4653', lt: '#e6eaef', lb: '#c3ccd6' },
  { id: 'sand', en: 'Sand', ar: 'رمل', dt: '#2f261b', db: '#7a6444', lt: '#f7efdd', lb: '#e4d0a6' },
  { id: 'forest', en: 'Forest', ar: 'غابة', dt: '#0f2417', db: '#2b5a3a', lt: '#e0f1dd', lb: '#b4d9ae' },
  { id: 'sky', en: 'Sky', ar: 'سماء', dt: '#13284a', db: '#2f6db5', lt: '#e1f0ff', lb: '#b3d6f7' },
  { id: 'graphite', en: 'Graphite', ar: 'جرافيت', dt: '#16171a', db: '#2c2e33', lt: '#eeeff1', lb: '#d3d5da' },
  { id: 'peach', en: 'Peach', ar: 'خوخي', dt: '#38211b', db: '#a85c45', lt: '#ffe9dc', lb: '#fbc7a8' },
  { id: 'indigo', en: 'Indigo', ar: 'نيلي', dt: '#15173d', db: '#3a3f97', lt: '#e4e6fb', lb: '#b9bff0' },
];
export function colorSvg(id: string, dark: boolean): string | null {
  const c = COLOR_PLATES.find((x) => x.id === id); if (!c) return null;
  const top = dark ? c.dt : c.lt, bot = dark ? c.db : c.lb, glow = dark ? mix(bot, '#ffffff', 0.25) : mix(top, '#ffffff', 0.7);
  const sh = dark ? mix(top, '#000000', 0.35) : mix(bot, '#ffffff', 0.15), r = rng(hash(id));
  const orbs = [0, 1, 2].map((i) => `<circle cx="${Math.round(300 + i * 500 + r() * 200)}" cy="${Math.round(200 + r() * 600)}" r="${Math.round(260 + r() * 220)}" fill="url(#o${i})"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>` +
    [0, 1, 2].map((i) => `<radialGradient id="o${i}"><stop offset="0" stop-color="${i === 1 ? sh : glow}" stop-opacity="${dark ? 0.35 : 0.55}"/><stop offset="1" stop-color="${i === 1 ? sh : glow}" stop-opacity="0"/></radialGradient>`).join('') + `</defs><rect width="${W}" height="${H}" fill="url(#g)"/>${orbs}</svg>`;
}

/* ---------- shared scene parts ---------- */
interface Ctx { night: boolean; r: () => number; far: string; mid: string; near: string; accent: string; lit: string; ink: string; sky: string; ground: string; hz: number }
function skyline(c: Ctx, y0: number, minH: number, maxH: number, fill: string, count: number, windows: boolean, x0 = -20, x1 = W + 20): string {
  let x = x0, out = ''; const wf = c.night ? c.lit : mix(fill, '#ffffff', 0.18);
  while (x < x1) {
    const w = 38 + c.r() * 74, h = minH + c.r() * (maxH - minH); out += rect(x, y0 - h, w + 1, h + 4, fill);
    if (c.r() < 0.25) out += rect(x + w * 0.35, y0 - h - 14 - c.r() * 16, w * 0.3, 18, fill);
    if (windows) for (let wy = y0 - h + 14; wy < y0 - 10; wy += 16) for (let wx = x + 7; wx < x + w - 8; wx += 12) if (c.r() < (c.night ? 0.28 : 0.12)) out += rect(wx, wy, 5, 7, wf, c.night ? ' opacity="0.85"' : ' opacity="0.5"');
    x += w + 2 + c.r() * 8; count--;
  } return out;
}
function stars(c: Ctx, n: number): string {
  let o = ''; for (let i = 0; i < n; i++) { const x = c.r() * W, y = c.r() * (c.hz - 120), s = c.r(); o += circ(x, y, s < 0.85 ? 1.3 : 2.1, '#ffffff', ` opacity="${n1(0.35 + c.r() * 0.5)}"`); }
  for (let i = 0; i < 6; i++) { const x = 80 + c.r() * (W - 160), y = 40 + c.r() * (c.hz - 300); o += `<path d="M${n1(x)} ${n1(y - 7)}L${n1(x + 1.6)} ${n1(y - 1.6)}L${n1(x + 7)} ${n1(y)}L${n1(x + 1.6)} ${n1(y + 1.6)}L${n1(x)} ${n1(y + 7)}L${n1(x - 1.6)} ${n1(y + 1.6)}L${n1(x - 7)} ${n1(y)}L${n1(x - 1.6)} ${n1(y - 1.6)}Z" fill="#fff" opacity="0.8"/>`; }
  return o;
}
function clouds(c: Ctx, n: number): string {
  let o = ''; for (let i = 0; i < n; i++) {
    const x = 120 + (i * (W - 240)) / Math.max(1, n - 1) + (c.r() - 0.5) * 120, y = 110 + c.r() * 260, s = 0.8 + c.r() * 0.9;
    const f = c.night ? mix(c.sky, '#ffffff', 0.12) : '#ffffff'; const op = c.night ? 0.5 : 0.75;
    o += `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s)})" opacity="${op}">${rect(-70, 0, 160, 26, f, ' rx="13"')}${circ(-20, -4, 30, f)}${circ(25, -12, 38, f)}${circ(62, 2, 22, f)}</g>`;
  } return o;
}
function sunMoon(c: Ctx, x: number, y: number, col: string): string {
  const r = c.night ? 46 : 58; return `<circle cx="${x}" cy="${y}" r="${r * 3}" fill="url(#glow)" opacity="${c.night ? 0.55 : 0.8}"/>${circ(x, y, r, col)}` + (c.night ? circ(x + 16, y - 10, r * 0.82, c.sky, ' opacity="0.0"') : '');
}
function water(c: Ctx, top: number): string {
  let o = `<rect x="0" y="${top}" width="${W}" height="${H - top}" fill="url(#water)"/>`; const l = c.night ? mix(c.ground, '#ffffff', 0.25) : '#ffffff';
  for (let i = 0; i < 26; i++) { const y = top + 14 + c.r() * (H - top - 30), w = 40 + c.r() * 140, x = c.r() * W; o += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="3" rx="1.5" fill="${l}" opacity="${n1(0.12 + c.r() * 0.18)}"/>`; } return o;
}
const door = (x: number, y: number, w: number, h: number, f: string) => path(`M${x} ${y}h${w}v${-h + w / 2}a${w / 2} ${w / 2} 0 0 0 ${-w} 0Z`, f);

/* ---------- landmarks (each returns svg drawn on the horizon hz) ---------- */
type LM = (c: Ctx) => string;
const cairo: LM = (c) => {
  const s1 = mix(c.mid, '#d9a95a', c.night ? 0.12 : 0.55), s2 = mix(s1, '#000000', 0.22), hz = c.hz;
  const pyr = (cx: number, w: number, h: number) => poly([[cx - w / 2, hz], [cx, hz - h], [cx + w / 2, hz]], s1) + poly([[cx, hz - h], [cx + w / 2, hz], [cx + w * 0.08, hz]], s2);
  let o = pyr(560, 520, 330) + pyr(920, 400, 260) + pyr(1180, 230, 150);
  o += path(`M360 ${hz}c20-34 50-52 84-50c12-20 46-22 60 0c24 4 34 26 28 50Z`, mix(s1, '#000', 0.12)); // sphinx silhouette
  o += skyline(c, hz, 24, 60, c.far, 0, false, 1250, W + 20);
  const dome = (x: number, r: number, h: number) => path(`M${x - r} ${hz}v${-h}a${r} ${r} 0 0 1 ${2 * r} 0v${h}Z`, c.near) + rect(x - 2, hz - h - r - 22, 4, 22, c.near);
  const mina = (x: number, h: number) => rect(x - 7, hz - h, 14, h, c.near) + rect(x - 11, hz - h + 28, 22, 6, c.near) + path(`M${x - 7} ${hz - h}l7 -34l7 34Z`, c.near);
  o += dome(120, 44, 60) + mina(210, 240) + mina(40, 190) + dome(1340, 50, 54) + mina(1420, 250) + mina(1500, 200);
  // Cairo Tower
  o += poly([[1090, hz], [1100, hz - 240], [1130, hz - 240], [1140, hz]], c.near) + rect(1092, hz - 300, 46, 58, c.near, ' rx="6"') + rect(1112, hz - 360, 6, 62, c.near);
  return o;
};
const london: LM = (c) => {
  const hz = c.hz, t = c.near;
  let o = skyline(c, hz, 30, 90, c.far, 0, false, -20, W + 20);
  o += rect(690, hz - 400, 80, 400, t) + poly([[686, hz - 400], [774, hz - 400], [730, hz - 470]], t) + rect(724, hz - 560, 12, 92, t) + poly([[700, hz - 470], [760, hz - 470], [730, hz - 560]], t);
  o += circ(730, hz - 350, 26, c.night ? c.lit : '#f3e9c8') + circ(730, hz - 350, 26, 'none', ` stroke="${t}" stroke-width="4"`) + line(`M730 ${hz - 350}v-16M730 ${hz - 350}l11 6`, t, 3);
  o += rect(770, hz - 300, 90, 300, t) + rect(780, hz - 340, 70, 44, t);
  const ex = 1130, ey = hz - 270, R = 250; o += circ(ex, ey, R, 'none', ` stroke="${t}" stroke-width="6"`) + circ(ex, ey, R - 22, 'none', ` stroke="${t}" stroke-width="2.5" opacity="0.8"`);
  for (let i = 0; i < 16; i++) { const a = (i * Math.PI) / 8; o += line(`M${ex} ${ey}L${n1(ex + Math.cos(a) * R)} ${n1(ey + Math.sin(a) * R)}`, t, 1.8); if (i % 1 === 0) o += rect(ex + Math.cos(a) * R - 8, ey + Math.sin(a) * R - 6, 16, 12, c.accent, ' rx="4"'); }
  o += poly([[ex - 40, hz], [ex, ey], [ex + 40, hz]], 'none', ` stroke="${t}" stroke-width="6" stroke-linejoin="round"`) + circ(ex, ey, 14, t);
  return o;
};
const losangeles: LM = (c) => {
  const hz = c.hz, t = c.near, hill = mix(c.far, c.accent, 0.1);
  let o = path(`M-20 ${hz}L-20 ${hz - 140}Q200 ${hz - 330} 420 ${hz - 170}T820 ${hz - 200}T1180 ${hz - 120}T1620 ${hz - 250}L1620 ${hz}Z`, hill);
  o += path(`M-20 ${hz}Q300 ${hz - 120} 640 ${hz - 60}T1250 ${hz - 70}T1620 ${hz - 40}L1620 ${hz}Z`, c.mid);
  const palm = (x: number, h: number, lean: number) => { let p = line(`M${x} ${hz + 30}Q${x + lean * 0.5} ${hz - h * 0.5} ${x + lean} ${hz - h}`, t, 9); const cx = x + lean, cy = hz - h; for (let i = 0; i < 8; i++) { const a = -Math.PI + (i * Math.PI) / 7; const ex = cx + Math.cos(a) * 92, ey = cy + Math.sin(a) * 40 + 24; p += path(`M${cx} ${cy}Q${n1(cx + Math.cos(a) * 50)} ${n1(cy - 40 + Math.sin(a) * 20)} ${n1(ex)} ${n1(ey)}Q${n1(cx + Math.cos(a) * 50)} ${n1(cy - 12)} ${cx} ${cy}Z`, t); } return p; };
  o += palm(180, 520, 30) + palm(300, 440, -24) + palm(1380, 540, -34) + palm(1500, 420, 26) + palm(640, 360, 18);
  return o;
};
const moscow: LM = (c) => {
  const hz = c.hz, t = c.near, cols = ['#d94f4f', '#e8b04a', '#3f9d6b', '#4a7fd1', '#b04fd1'].map((x) => (c.night ? mix(x, '#10131f', 0.45) : x));
  let o = rect(0, hz - 70, W, 70, mix(c.mid, t, 0.4)); for (let x = 0; x < W; x += 36) o += rect(x, hz - 88, 22, 22, mix(c.mid, t, 0.4));
  const onion = (x: number, y: number, r: number, col: string, stripe: string) => path(`M${x - r * 0.55} ${y}C${x - r * 1.25} ${y - r * 0.9} ${x - r * 0.2} ${y - r * 1.4} ${x} ${y - r * 2.2}C${x + r * 0.2} ${y - r * 1.4} ${x + r * 1.25} ${y - r * 0.9} ${x + r * 0.55} ${y}Z`, col) + path(`M${x - r * 0.2} ${y}C${x - r * 0.6} ${y - r * 0.8} ${x - r * 0.1} ${y - r * 1.3} ${x} ${y - r * 2.1}C${x + r * 0.1} ${y - r * 1.3} ${x + r * 0.6} ${y - r * 0.8} ${x + r * 0.2} ${y}Z`, stripe, ' opacity="0.55"') + rect(x - 1.5, y - r * 2.2 - 26, 3, 28, c.accent);
  const tower = (x: number, w: number, h: number, i: number) => rect(x - w / 2, hz - 70 - h, w, h, mix(t, cols[i % 5], c.night ? 0.12 : 0.28)) + onion(x, hz - 70 - h, w * 0.62, cols[i % 5], '#ffffff');
  o += tower(800, 120, 330, 0) + tower(690, 80, 230, 1) + tower(910, 84, 220, 2) + tower(600, 70, 170, 3) + tower(1000, 74, 150, 4) + tower(740, 56, 120, 3) + tower(860, 56, 120, 1);
  const kr = 1250; o += rect(kr - 36, hz - 70 - 300, 72, 300, mix(t, '#8b2f2f', c.night ? 0.2 : 0.5)) + poly([[kr - 46, hz - 370], [kr + 46, hz - 370], [kr, hz - 520]], mix(t, '#8b2f2f', c.night ? 0.3 : 0.7)) + rect(kr - 18, hz - 430, 36, 30, c.night ? c.lit : '#f3e9c8');
  o += path(`M${kr} ${hz - 520}l8 -26l9 0l-7 -8l5 -16l-15 10l-15 -10l5 16l-7 8h9Z`, '#e2b13c');
  return o;
};
const newyork: LM = (c) => {
  const hz = c.hz, t = c.near;
  let o = skyline(c, hz, 80, 220, c.far, 0, false, -20, W + 20) + skyline(c, hz, 120, 330, c.mid, 0, true, -20, W + 20);
  const tower = (x: number, w: number, base: number, top: number) => { let p = rect(x - w / 2, hz - base, w, base, t); p += rect(x - w * 0.36, hz - base - 40, w * 0.72, 40, t); p += rect(x - w * 0.24, hz - base - 90, w * 0.48, 50, t); p += rect(x - w * 0.12, hz - base - 130, w * 0.24, 40, t); p += rect(x - 3, hz - base - 130 - top, 6, top, t); return p; };
  o += tower(800, 170, 470, 120) + tower(1010, 120, 340, 60);
  o += rect(560, hz - 300, 110, 300, t) + poly([[552, hz - 300], [678, hz - 300], [650, hz - 340], [580, hz - 340]], t) + rect(610, hz - 400, 8, 60, t);
  o += rect(1160, hz - 370, 100, 370, t) + path(`M1156 ${hz - 370}h108l-20 -60q-34 -34 -68 0Z`, t) + rect(1206, hz - 520, 6, 90, t);
  o += skyline(c, hz, 30, 170, t, 0, true, 1300, W + 20) + skyline(c, hz, 30, 150, t, 0, true, -20, 520);
  o += rect(1040, hz - 190, 18, 120, t) + path(`M1030 ${hz - 190}h38l-10 -24h-18Z`, t); // water tower
  return o;
};
const sanfrancisco: LM = (c) => {
  const hz = c.hz, red = c.night ? '#a8432f' : '#d4523a', t = c.near;
  let o = path(`M-20 ${hz}L-20 ${hz - 120}Q150 ${hz - 220} 300 ${hz - 110}T560 ${hz - 40}L560 ${hz}Z`, c.mid);
  const gx1 = 520, gx2 = 1180, top = hz - 360;
  for (const gx of [gx1, gx2]) o += rect(gx - 17, top, 14, 360, red) + rect(gx + 3, top, 14, 360, red) + rect(gx - 19, top - 8, 38, 12, red) + rect(gx - 19, top + 100, 38, 8, red) + rect(gx - 19, top + 210, 38, 8, red);
  o += rect(0, hz - 70, W, 14, red) + rect(0, hz - 56, W, 4, mix(red, '#000', 0.3));
  o += line(`M-20 ${hz - 120}Q${gx1 / 2 - 10} ${hz - 90} ${gx1 - 10} ${top}`, red, 5) + line(`M${gx1 + 10} ${top}Q${(gx1 + gx2) / 2} ${hz - 30} ${gx2 - 10} ${top}`, red, 5) + line(`M${gx2 + 10} ${top}Q${(gx2 + W) / 2 + 20} ${hz - 90} ${W + 20} ${hz - 120}`, red, 5);
  for (let x = gx1 + 30; x < gx2 - 20; x += 24) { const u = (x - gx1 - 10) / (gx2 - gx1 - 20), y = top + 4 * (u * (1 - u)) * (hz - 30 - top) * 1; o += line(`M${x} ${n1(y)}V${hz - 70}`, red, 1.6, ' opacity="0.8"'); }
  o += `<rect x="0" y="${hz - 240}" width="${W}" height="150" fill="url(#fog)"/>`;
  o += skyline(c, hz + 6, 14, 44, c.near, 0, false, 1230, W + 20);
  return o;
};
const seoul: LM = (c) => {
  const hz = c.hz, t = c.near;
  let o = path(`M-20 ${hz}L-20 ${hz - 160}Q300 ${hz - 330} 640 ${hz - 150}T1220 ${hz - 260}T1620 ${hz - 150}L1620 ${hz}Z`, c.far) + path(`M-20 ${hz}L-20 ${hz - 70}Q400 ${hz - 240} 760 ${hz - 150}T1620 ${hz - 120}L1620 ${hz}Z`, c.mid);
  o += path(`M520 ${hz}Q760 ${hz - 330} 1060 ${hz}Z`, t);
  const tx = 790, ty = hz - 275; o += `<g transform="translate(${tx} ${ty}) scale(1.6) translate(${-tx} ${-ty})">` + rect(tx - 4, ty - 160, 8, 160, t) + path(`M${tx - 18} ${ty - 20}h36l-4 -42h-28Z`, t) + rect(tx - 26, ty - 62, 52, 8, t) + path(`M${tx - 14} ${ty - 70}h28l-6 -40h-16Z`, t) + rect(tx - 2, ty - 230, 4, 70, t) + '</g>';
  const roof = (x: number, y: number, w: number) => path(`M${x - w / 2 - 28} ${y}q${w / 2 + 14} -34 ${w + 56} 0q-${w / 2 + 14} 10 -${w + 56} 0Z`, t) + rect(x - w / 2, y, w, 52, mix(t, c.lit, c.night ? 0.12 : 0.22)) + rect(x - w / 2 + 8, y + 14, w - 16, 12, c.night ? c.lit : mix(t, '#ffffff', 0.5), ' opacity="0.7"');
  o += roof(240, hz - 64, 150) + roof(420, hz - 40, 110) + roof(1210, hz - 70, 170) + roof(1400, hz - 38, 120);
  o += skyline(c, hz, 24, 120, t, 0, true, 1500, W + 20);
  return o;
};
const shanghai: LM = (c) => {
  const hz = c.hz, t = c.near, glass = c.night ? c.lit : mix(c.accent, '#ffffff', 0.4);
  let o = skyline(c, hz, 80, 240, c.far, 0, false, -20, W + 20) + skyline(c, hz, 100, 300, c.mid, 0, true, -20, W + 20);
  const px = 560; o += line(`M${px - 28} ${hz}L${px - 4} ${hz - 560}M${px + 28} ${hz}L${px + 4} ${hz - 560}`, t, 14) + circ(px, hz - 150, 60, t) + circ(px, hz - 150, 40, c.accent, ' opacity="0.55"') + circ(px, hz - 330, 40, t) + circ(px, hz - 330, 26, c.accent, ' opacity="0.55"') + circ(px, hz - 520, 20, t) + rect(px - 3, hz - 680, 6, 150, t);
  o += rect(980, hz - 520, 56, 520, t) + rect(988, hz - 560, 40, 40, t) + rect(996, hz - 610, 24, 50, t) + rect(1004, hz - 700, 8, 90, t);
  for (let y = hz - 500; y < hz - 20; y += 40) o += rect(982, y, 52, 3, glass, ' opacity="0.45"');
  o += path(`M1110 ${hz}V${hz - 480}h30l60 36v444Z`, t) + rect(1260, hz - 360, 70, 360, t) + path(`M1260 ${hz - 360}h70l-20 -40h-30Z`, t);
  o += skyline(c, hz, 20, 100, t, 0, true, 1380, W + 20) + skyline(c, hz, 20, 90, t, 0, true, -20, 380);
  return o;
};
const sydney: LM = (c) => {
  const hz = c.hz, white = c.night ? mix('#e8ecf4', c.sky, 0.25) : '#f6f3ea', sh = mix(white, c.night ? '#000' : c.mid, 0.28), t = c.near;
  let o = '';
  const sail = (x: number, w: number, h: number, flip = 1) => path(`M${x} ${hz}C${x + flip * w * 0.05} ${hz - h * 0.7} ${x + flip * w * 0.3} ${hz - h} ${x + flip * w} ${hz - h * 0.95}C${x + flip * w * 0.7} ${hz - h * 0.7} ${x + flip * w * 0.5} ${hz - h * 0.25} ${x + flip * w * 0.45} ${hz}Z`, white) + path(`M${x} ${hz}C${x + flip * w * 0.2} ${hz - h * 0.5} ${x + flip * w * 0.4} ${hz - h * 0.8} ${x + flip * w} ${hz - h * 0.95}C${x + flip * w * 0.55} ${hz - h * 0.55} ${x + flip * w * 0.42} ${hz - h * 0.2} ${x + flip * w * 0.45} ${hz}Z`, sh, ' opacity="0.55"');
  o += rect(430, hz - 20, 760, 28, mix(white, '#9aa5b5', 0.45));
  o += sail(480, 260, 190) + sail(620, 250, 250) + sail(760, 230, 300) + sail(1150, -230, 190) + sail(1030, -250, 250) + sail(910, -230, 300);
  o += sail(470, 120, 90, -1);
  const bx = 1230; o += path(`M${bx - 200} ${hz + 10}Q${bx + 120} ${hz - 420} ${bx + 440} ${hz + 10}`, 'none', ` stroke="${t}" stroke-width="16"`) + path(`M${bx - 200} ${hz + 10}Q${bx + 120} ${hz - 380} ${bx + 440} ${hz + 10}`, 'none', ` stroke="${t}" stroke-width="6"`) + rect(bx - 220, hz - 4, 700, 14, t);
  for (let x = bx - 170; x < bx + 420; x += 36) { const u = (x - (bx - 200)) / 640, y = hz + 10 - (4 * u * (1 - u)) * 400 + 10; o += line(`M${x} ${n1(y)}V${hz - 4}`, t, 2.4); }
  o += skyline(c, hz, 20, 70, c.mid, 0, false, -20, 330) + skyline(c, hz, 24, 120, t, 0, true, 1560, W + 20);
  return o;
};
const tokyo: LM = (c) => {
  const hz = c.hz, t = c.near, red = c.night ? '#c8553d' : '#e0553a', snow = c.night ? mix('#dfe6f2', c.sky, 0.3) : '#ffffff';
  let o = path(`M120 ${hz}L560 ${hz - 360}Q620 ${hz - 400} 680 ${hz - 360}L1120 ${hz}Z`, mix(c.far, c.accent, 0.25)) + path(`M470 ${hz - 275}L560 ${hz - 360}Q620 ${hz - 400} 680 ${hz - 360}L770 ${hz - 275}L720 ${hz - 290}L690 ${hz - 262}L640 ${hz - 292}L590 ${hz - 262}L560 ${hz - 288}Z`, snow);
  o += skyline(c, hz, 70, 220, c.far, 0, false, -20, W + 20) + skyline(c, hz, 90, 260, c.mid, 0, true, -20, W + 20);
  const tx = 1130, base = hz; o += poly([[tx - 80, base], [tx - 6, base - 470], [tx + 6, base - 470], [tx + 80, base]], 'none', ` stroke="${red}" stroke-width="9" stroke-linejoin="round"`) + rect(tx - 56, base - 250, 112, 22, red) + rect(tx - 32, base - 400, 64, 18, red) + rect(tx - 2, base - 560, 4, 90, red);
  for (let i = 0; i < 6; i++) o += line(`M${tx - 70 + i * 5} ${base - i * 36}L${tx + 70 - i * 5} ${base - 40 - i * 36}M${tx + 70 - i * 5} ${base - i * 36}L${tx - 70 + i * 5} ${base - 40 - i * 36}`, red, 3, ' opacity="0.85"');
  const sx = 330; o += poly([[sx - 24, hz], [sx - 10, hz - 520], [sx + 10, hz - 520], [sx + 24, hz]], t) + rect(sx - 28, hz - 470, 56, 40, t) + rect(sx - 28, hz - 360, 56, 24, t) + rect(sx - 2, hz - 640, 4, 120, t);
  o += skyline(c, hz, 30, 140, t, 0, true, -20, 230) + skyline(c, hz, 30, 130, t, 0, true, 420, 1040) + skyline(c, hz, 30, 150, t, 0, true, 1230, W + 20);
  return o;
};

/* ---------- city table ---------- */
export interface CityDef { id: string; en: string; ar: string; dayTop: string; dayBot: string; nightTop: string; nightBot: string; sun: string; groundDay: string; groundNight: string; accent: string; waterfront: boolean; lm: LM; fog?: boolean }
export const CITIES: CityDef[] = [
  { id: 'cairo', en: 'Cairo', ar: 'القاهرة', dayTop: '#6fb7e8', dayBot: '#fbe3b8', nightTop: '#0c1430', nightBot: '#3b3a5c', sun: '#ffd27a', groundDay: '#d8b87a', groundNight: '#2a2630', accent: '#e9b862', waterfront: false, lm: cairo },
  { id: 'london', en: 'London', ar: 'لندن', dayTop: '#9db5cc', dayBot: '#e6dcd2', nightTop: '#10172b', nightBot: '#3a4560', sun: '#fff1c9', groundDay: '#5d7384', groundNight: '#1b2434', accent: '#c1493d', waterfront: true, lm: london },
  { id: 'losangeles', en: 'Los Angeles', ar: 'لوس أنجلوس', dayTop: '#52a8e3', dayBot: '#ffd2a1', nightTop: '#1b1244', nightBot: '#8a4a6a', sun: '#ffb25b', groundDay: '#c99062', groundNight: '#2b1d2f', accent: '#e0705a', waterfront: false, lm: losangeles },
  { id: 'moscow', en: 'Moscow', ar: 'موسكو', dayTop: '#8fb2d6', dayBot: '#f1e1d4', nightTop: '#0e1630', nightBot: '#3a3f66', sun: '#fff0d2', groundDay: '#7c8696', groundNight: '#1c2236', accent: '#d94f4f', waterfront: false, lm: moscow },
  { id: 'newyork', en: 'New York', ar: 'نيويورك', dayTop: '#5aa0dc', dayBot: '#dfeaf2', nightTop: '#0b1127', nightBot: '#2f3d66', sun: '#fff0c4', groundDay: '#52708a', groundNight: '#17233a', accent: '#f0b84a', waterfront: true, lm: newyork },
  { id: 'sanfrancisco', en: 'San Francisco', ar: 'سان فرانسيسكو', dayTop: '#79b6e3', dayBot: '#f5e2d0', nightTop: '#141538', nightBot: '#5b4a6e', sun: '#ffd9a0', groundDay: '#4d7e9c', groundNight: '#1b2742', accent: '#d4523a', waterfront: true, lm: sanfrancisco, fog: true },
  { id: 'seoul', en: 'Seoul', ar: 'سيول', dayTop: '#7fb8e6', dayBot: '#f3dfe8', nightTop: '#120f33', nightBot: '#4a3a6b', sun: '#ffe2b0', groundDay: '#7aa085', groundNight: '#182235', accent: '#e57f9a', waterfront: false, lm: seoul },
  { id: 'shanghai', en: 'Shanghai', ar: 'شنغهاي', dayTop: '#8ab0cf', dayBot: '#e5dfe6', nightTop: '#0d0f2e', nightBot: '#43366b', sun: '#fff0cf', groundDay: '#58798f', groundNight: '#171c3a', accent: '#e86f9a', waterfront: true, lm: shanghai },
  { id: 'sydney', en: 'Sydney', ar: 'سيدني', dayTop: '#4fb0e8', dayBot: '#cfeaf5', nightTop: '#0a1736', nightBot: '#2d5578', sun: '#fff2c8', groundDay: '#2f86b5', groundNight: '#12304a', accent: '#f08a4b', waterfront: true, lm: sydney },
  { id: 'tokyo', en: 'Tokyo', ar: 'طوكيو', dayTop: '#74b5ea', dayBot: '#f7e1e1', nightTop: '#100c34', nightBot: '#5a3f78', sun: '#ffd8bd', groundDay: '#6b8ba6', groundNight: '#1a1d3b', accent: '#f08aa8', waterfront: false, lm: tokyo },
];
export function citySvg(id: string, dark: boolean): string | null {
  const d = CITIES.find((x) => x.id === id); if (!d) return null;
  const night = dark, top = night ? d.nightTop : d.dayTop, bot = night ? d.nightBot : d.dayBot, ground = night ? d.groundNight : d.groundDay;
  const r = rng(hash(id + (night ? 'n' : 'd')));
  const far = mix(bot, ground, night ? 0.35 : 0.3), mid = mix(bot, ground, night ? 0.6 : 0.55), near = night ? mix(ground, '#05060d', 0.45) : mix(ground, '#10202d', 0.55);
  const c: Ctx = { night, r, far, mid, near, accent: d.accent, lit: night ? '#ffd98a' : '#ffffff', ink: '#000', sky: bot, ground, hz: HZ };
  const sx = id === 'cairo' ? 1380 : id === 'london' ? 330 : id === 'tokyo' ? 700 : id === 'moscow' ? 330 : 1320 - ((hash(id) % 4) * 140), sy = night ? 190 : 210;
  let o = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  if (night) o += stars(c, 70);
  o += sunMoon(c, sx, sy, night ? '#f4f1e4' : d.sun) + clouds(c, night ? 3 : 4);
  // horizon haze
  o += `<rect x="0" y="${HZ - 260}" width="${W}" height="260" fill="url(#haze)"/>`;
  o += d.lm(c);
  if (d.waterfront) o += water(c, HZ) ; else o += rect(0, HZ, W, H - HZ, `url(#ground)`) + groundDetail(c);
  if (d.waterfront) o += `<rect x="0" y="${HZ}" width="${W}" height="14" fill="${near}" opacity="0.5"/>`;
  const defs = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient>` +
    `<radialGradient id="glow"><stop offset="0" stop-color="${night ? '#dfe6ff' : d.sun}" stop-opacity="0.9"/><stop offset="1" stop-color="${night ? '#dfe6ff' : d.sun}" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${bot}" stop-opacity="0"/><stop offset="1" stop-color="${bot}" stop-opacity="${night ? 0.5 : 0.7}"/></linearGradient>` +
    `<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(bot, ground, 0.55)}"/><stop offset="1" stop-color="${mix(ground, night ? '#000' : '#10202d', 0.35)}"/></linearGradient>` +
    `<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mix(ground, bot, 0.1)}"/><stop offset="1" stop-color="${mix(ground, night ? '#000' : '#10202d', 0.4)}"/></linearGradient>` +
    `<linearGradient id="fog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.6" stop-color="#fff" stop-opacity="${night ? 0.16 : 0.5}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${defs}${o}</svg>`;
}
function groundDetail(c: Ctx): string {
  let o = ''; const l = c.night ? mix(c.ground, '#ffffff', 0.12) : mix(c.ground, '#ffffff', 0.25);
  for (let i = 0; i < 14; i++) { const y = HZ + 30 + c.r() * (H - HZ - 60), w = 60 + c.r() * 220, x = c.r() * W; o += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="3" rx="1.5" fill="${l}" opacity="0.5"/>`; } return o;
}
export const SCENE_COUNT = { color: COLOR_PLATES.length * 2, city: CITIES.length * 2 };
void door; void circ; void rect;
