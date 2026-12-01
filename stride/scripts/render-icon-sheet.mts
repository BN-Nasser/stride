/**
 * render-icon-sheet.mts - renders the shared icon set to an SVG contact sheet.
 * Usage (from repo root): tsx scripts/render-icon-sheet.mts [out.svg] [--dark]
 * Zero deps beyond tsx (already used for shared tests).
 */
import { writeFileSync } from 'node:fs';
import { ICONS, iconSvg } from '../packages/shared/src/icons/icons';

const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'icon-sheet.svg';
const dark = process.argv.includes('--dark');
const bg = dark ? '#14161d' : '#f5f6f8', fg = dark ? '#e8eaf0' : '#23252d', accent = '#4f8ff7';
const cols = 8, cell = 96, pad = 24, labelH = 26;
const rows = Math.ceil(ICONS.length / cols);
const W = cols * cell + pad * 2, H = rows * (cell + labelH) + pad * 2 + 30;
let body = `<rect width="${W}" height="${H}" fill="${bg}"/>`;
body += `<text x="${pad}" y="${pad - 4}" font-family="Arial" font-size="15" fill="${fg}" font-weight="bold">Stride icon set (${ICONS.length})</text>`;
ICONS.forEach((def, i) => {
  const cx = pad + (i % cols) * cell, cy = pad + 14 + Math.floor(i / cols) * (cell + labelH);
  const svg = iconSvg(def, { size: 44, stroke: fg });
  body += `<g transform="translate(${cx + (cell - 44) / 2},${cy + (cell - 44) / 2 - 4})">${svg.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
  body += `<text x="${cx + cell / 2}" y="${cy + cell + 6}" font-family="Arial" font-size="11" fill="${fg}" text-anchor="middle" opacity="0.85">${def.id}</text>`;
});
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`);
console.log(`wrote ${out} (${W}x${H}, ${ICONS.length} icons)`);
