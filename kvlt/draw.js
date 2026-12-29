// Pixel drawing: shapes with hard edges, shop icons and guitar heroes. The big guitars are in guitars.js.

import { drawLine, KICK_LOGO_ART, KICK_LOGO_PALETTE } from './drummer.js?v=29';
import { BODIES, inset, smooth } from './bodies.js?v=29';
import { sheet, album } from './album.js?v=29';

export { KICK_LOGO_ART, KICK_LOGO_PALETTE, smooth };

export const rect = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const line = (g, c, x0, y0, x1, y1, size = 1) => drawLine(g, x0, y0, x1, y1, c, size);
export function oval(g, c, cx, cy, rx, ry = rx) {
  g.fillStyle = c; cx = Math.round(cx); cy = Math.round(cy);
  for (let y = -Math.floor(ry); y <= ry; y += 1) {
    const x = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.3)) ** 2)));
    g.fillRect(cx - x, cy + y, x * 2 + 1, 1);
  }
}
// A filled polygon, one row of pixels at a time, so edges stay crisp at any angle.
export function poly(g, c, pts) {
  g.fillStyle = c;
  let lo = Infinity; let hi = -Infinity;
  for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  for (let y = Math.floor(lo); y <= Math.ceil(hi); y += 1) {
    const xs = []; const m = y + 0.5;
    for (let i = 0; i < pts.length; i += 1) {
      const a = pts[i]; const b = pts[(i + 1) % pts.length];
      if ((a[1] <= m) !== (b[1] <= m)) xs.push(a[0] + ((m - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) { const x = Math.round(xs[i]); const w = Math.round(xs[i + 1]) - x; if (w > 0) g.fillRect(x, y, w, 1); }
  }
}
export { sheet };

/* ---------- The mafium skull-octopus ---------- */

export function mark(g, x, y, size = 1, ink = null, sway = null) {
  KICK_LOGO_ART.forEach((row, r) => {
    const dx = sway ? Math.round(sway(r)) : 0;
    for (let c = 0; c < row.length; c += 1) if (row[c] !== '.') rect(g, ink || KICK_LOGO_PALETTE[row[c]], x + (c - 10) * size + dx * (c < 10 ? -1 : 1), y + (r - 10) * size, size, size);
  });
}

// Orphic's sign: a broken ring with a blade of light down the middle.
export function sign(g, x, y, r, ink) {
  for (let j = -Math.ceil(r * 1.25); j <= r * 1.25; j += 1) {
    const blade = Math.round(r * 0.19 * Math.max(0, 1 - Math.abs(j) / (r * 1.28)) ** 0.55); if (blade > 0 || Math.abs(j) < r * 1.2) rect(g, ink, x - blade, y + j, blade * 2 + 1, 1);
    if (Math.abs(j) > r || Math.abs(j - r * 0.24) < Math.max(0.6, r * 0.07)) continue;
    const out = r * 0.96 * Math.sqrt(1 - (j / r) ** 2); const inn = Math.abs(j) < r * 0.93 ? r * 0.7 * Math.sqrt(1 - (j / (r * 0.93)) ** 2) : 0; const wide = Math.max(1, Math.round(out - inn));
    rect(g, ink, x - Math.round(out), y + j, wide, 1); rect(g, ink, x + Math.round(out) - wide + 1, y + j, wide, 1);
  }
}

/* ---------- Guitar heroes: kind little caricatures ---------- */

const DEVIN = { hair: '#c9b48c', cut: 'bald', beard: '#a98d5e', beardLen: 2 };
const LOOKS = {
  // Orphic
  saad: { lefty: true, hair: '#1f1714', cut: 'curly', grey: '#46332a', half: ['#128a5c', '#35c98a'], shirt: '#2a2831', pendant: true, tongue: true, axe: ['gates', '#d39a26', '#14100a', 'stripes'], skin: '#ecbf98' },
  sharkas: { hair: '#17110f', cut: 'short', beard: '#17110f', beardLen: 3, fur: '#3d3531', shirt: '#24232b', coat: true, lantern: true, axe: ['explorer', '#7d2f1c'], skin: '#e6b48c' },
  clem: { hair: '#2a1a16', cut: 'curly', grey: '#5c3a2c', shirt: '#2c2433', dress: '#54455e', lips: '#8a2438', pendant: true, mic: true, skin: '#efc6a2' },
  bursheh: { hair: '#1f1815', cut: 'tied', bun: '#43352d', beard: '#1d1613', beardLen: 7, flowing: '#7c736a', shirt: '#434a5c', vest: '#5a7399', bass: true, voice: true, axe: ['super', '#6a4228'], skin: '#e6b48c' },
  qais: { hair: '#241a16', cut: 'short', crop: '#3d2d25', beard: '#241a16', beardLen: 0, shirt: '#1b1b22', skin: '#e2ae84', kit: true },
  // Between the Buried and Me
  tommy: { hair: '#4a3222', cut: 'short', beard: '#4a3222', beardLen: 3, shirt: '#26242c', badge: '#8f95a6', keys: '#2a2c38' },
  paul: { hair: '#77706a', cut: 'slick', beard: '#77706a', beardLen: 1, shirt: '#2a2c34', bare: true, axe: ['super', '#eceaf0'] },
  dan: { hair: '#3a2a20', cut: 'short', beard: '#3a2a20', cutBeard: 'tache', shirt: '#3f5a3a', bass: true, axe: ['super', '#4a3226'] },
  // Immortal
  abbath: { hair: '#0d0d12', cut: 'long', paint: true, shirt: '#121218', spikes: true, axe: ['vee', '#1b1d26', '#c3ccd8', 'pin'], skin: '#eef0f2' },
  apollyon: { hair: '#17131a', cut: 'long', puff: true, paint: true, shirt: '#1c1b22', spikes: true, bass: true, axe: ['explorer', '#2a2c38'], skin: '#eef0f2' },
  // Devin Townsend, several times
  devin: { ...DEVIN, shirt: '#8a5cff', coffee: true, axe: ['storm', '#342e46'] },
  devin2: { ...DEVIN, shirt: '#2f8f8a', mic: true }, devin3: { ...DEVIN, shirt: '#c98a2a', bass: true, axe: ['super', '#4ce3e8'] }, devin4: { ...DEVIN, shirt: '#b03a6a', keys: '#e8e4da' },
  // Meshuggah
  jens: { hair: '#3a2c22', cut: 'bald', beard: '#3a2c22', beardLen: 1, shirt: '#1d1d24', mic: true },
  fredrik: { hair: '#a19c94', cut: 'slick', beard: '#e4e1da', beardLen: 6, shirt: '#1d1d24', bare: true, axe: ['iceman', '#3f3c39'] },
  marten: { hair: '#2a1c16', cut: 'long', puff: true, beard: '#9a948c', beardLen: 2, shirt: '#1d1d24', bare: true, axe: ['super', '#34312f'] },
  dick: { hair: '#7a5a3a', cut: 'short', beard: '#6a4528', beardLen: 3, shirt: '#1d1d24', bare: true, bass: true, axe: ['super', '#5a4632'] },
  // Opeth
  mikael: { hair: '#6a4a2e', cut: 'long', puff: true, beard: '#6a4a2e', cutBeard: 'tache', shades: true, shirt: '#1d1b20', axe: ['prs', '#f1ede3'] },
  akesson: { hair: '#5a3626', cut: 'long', puff: true, shirt: '#1d1d24', axe: ['tele', '#7a4426'] },
  mendez: { hair: '#2a2220', cut: 'bald', beard: '#2a2220', beardLen: 1, shirt: '#1d1d24', bare: true, bass: true, axe: ['strat', '#eceaf0'], skin: '#dba67c' },
  svalberg: { hair: '#9a7650', cut: 'long', beard: '#9a7650', beardLen: 1, shirt: '#26242c', badge: '#b9b2a4', keys: '#b8262e' },
  // Gojira
  joe: { hair: '#1f1714', cut: 'slick', beard: '#4a3a30', cutBeard: 'handle', shirt: '#1d1d24', badge: '#eceae4', bare: true, axe: ['tele', '#8f5430'] },
  christian: { hair: '#2a1d16', cut: 'long', beard: '#3a2a20', beardLen: 2, shirt: '#24262e', badge: '#6a7a8a', bare: true, axe: ['vee', '#34343e'] },
  jeanmi: { hair: '#17110f', cut: 'short', beard: '#17110f', beardLen: 2, shirt: '#1d1d24', bare: true, bass: true, axe: ['strat', '#efece2'] },
  // Dream Theater
  john: { hair: '#1c1512', cut: 'long', beard: '#1c1512', beardLen: 8, shirt: '#3a2a20', buff: true, axe: ['majesty', '#7a6fc4'], skin: '#e0ae86' },
  labrie: { hair: '#a8845a', cut: 'long', beard: '#8a6a48', beardLen: 1, shirt: '#1d1d24', badge: '#d8c9a4', ink: true, mic: true },
  myung: { hair: '#1a1414', cut: 'long', shirt: '#1d1d24', bare: true, bass: true, axe: ['super', '#2f4a9a'], skin: '#ecc39a' },
  rudess: { hair: '#eceae4', cut: 'bald', beard: '#eceae4', beardLen: 7, glasses: true, shirt: '#1d1d24', keys: '#26262e' },
  // Megadeth
  dave: { hair: '#d9743a', cut: 'long', wave: true, puff: true, shirt: '#1d1d24', axe: ['vee', '#b9c0ca'] },
  teemu: { hair: '#3a261c', cut: 'long', shirt: '#22222a', axe: ['explorer', '#2a6ab0'] },
  lomenzo: { hair: '#c4b698', cut: 'long', puff: true, beard: '#c4b698', beardLen: 4, shirt: '#1d1d24', badge: '#c2202f', bare: true, bass: true, axe: ['explorer', '#8a7a5a'] },
  // Avenged Sevenfold
  shadows: { hair: '#17110f', cut: 'short', cap: '#1d1d26', shades: true, shirt: '#3a3f5c', check: '#5a6290', ink: true, mic: true },
  syn: { hair: '#17100e', cut: 'spikes', shirt: '#5a2a2c', axe: ['gates', '#1a171c', '#d9a533', 'pin'] },
  zacky: { lefty: true, hair: '#17110f', cut: 'slick', shirt: '#22242c', ink: true, axe: ['sg', '#26364a'] },
  johnny: { hair: '#17110f', cut: 'mohawk', shirt: '#2a2a32', badge: '#c9ced8', ink: true, bass: true, axe: ['super', '#24222a'] },
  // Iron Maiden
  bruce: { hair: '#b4aca2', cut: 'slick', shirt: '#23242e', mic: true },
  steve: { hair: '#7a5236', cut: 'long', puff: true, shirt: '#1d1d24', bare: true, bass: true, axe: ['strat', '#f2f0ea', '#7a1f3a'] },
  murray: { hair: '#c9b48c', cut: 'long', puff: true, shirt: '#3a3560', bare: true, axe: ['strat', '#9a4a1c', '#f4f1ea'] },
  adrian: { hair: '#4a3428', cut: 'long', beard: '#6a5444', beardLen: 1, band: '#3f3f4c', shirt: '#1d1d24', bare: true, axe: ['strat', '#f4f2ee', '#17151b'] },
  janick: { hair: '#efe4c6', cut: 'long', puff: true, shirt: '#1d1d24', badge: '#3a8ac0', bare: true, axe: ['strat', '#3a5a8a'] },
  // Black Sabbath, as they started
  ozzy: { hair: '#2f201a', cut: 'long', shirt: '#33243a', cross: true, mic: true },
  tony: { lefty: true, hair: '#15110f', cut: 'long', puff: true, beard: '#15110f', cutBeard: 'tache', shirt: '#17151c', cross: true, axe: ['sg', '#a01a28'] },
  geezer: { hair: '#3a261c', cut: 'long', puff: true, beard: '#3a261c', cutBeard: 'handle', shirt: '#5a3a24', bass: true, axe: ['strat', '#b06a2a', '#17151b'] },
  // Metallica
  james: { hair: '#a8a296', cut: 'slick', beard: '#a8a296', cutBeard: 'handle', shirt: '#17171c', vest: '#2f4668', axe: ['explorer', '#f2efe6'], ink: true },
  kirk: { hair: '#3a3032', cut: 'curly', grey: '#8a8284', shirt: '#23222c', axe: ['super', '#1b1a20'], skin: '#d9a273' },
  rob: { hair: '#17110f', cut: 'tied', beard: '#2a2220', beardLen: 1, shirt: '#1d1d24', badge: '#eceae4', bare: true, bass: true, axe: ['super', '#c4ccd8'], skin: '#c98f64' },
};

function headOf(g, x, y, k, { face }) {
  const skin = k.skin || '#f0c8a4'; const dark = '#0b0910'; const hair = k.hair;
  const long = k.cut === 'long' || k.cut === 'curly';
  // Hair can be two colours, split down the middle: `half` is the left side as the crowd sees it.
  const lock = (c, a, b, w, h) => { rect(g, c, a, b, w, h); if (k.half && a < x) rect(g, c === hair ? k.half[0] : k.half[1], a, b, Math.min(w, x - a), h); };
  // Hair behind the head
  if (long) {
    const w = k.puff || k.cut === 'curly' ? 11 : 9; const len = k.cut === 'curly' ? 18 : 23;
    rect(g, dark, x - w - 1, y + 1, w * 2 + 2, len + 1); lock(hair, x - w, y + 2, w * 2, len - 1);
    if (k.wave || k.cut === 'curly') for (let i = 0; i < 6; i += 1) { lock(k.grey || '#f08a4a', x - w + (i % 2), y + 5 + i * 3, 2, 1); rect(g, k.grey || '#f08a4a', x + w - 3 - (i % 2), y + 4 + i * 3, 2, 1); }
  }
  if (k.cut === 'tied') { rect(g, dark, x - 2, y - 4, 5, 5); rect(g, hair, x - 1, y - 3, 3, 4); }
  if (k.bun) { rect(g, dark, x - 5, y - 6, 10, 7); rect(g, hair, x - 4, y - 5, 8, 5); rect(g, k.bun, x - 3, y - 5, 4, 1); rect(g, k.bun, x, y - 3, 3, 1); rect(g, '#8a3a3a', x - 3, y, 6, 1); }
  rect(g, dark, x - 8, y, 16, 16); rect(g, skin, x - 7, y + 3, 14, 12);
  if (k.paint) {
    rect(g, '#0b0910', x - 6, y + 6, 5, 4); rect(g, '#0b0910', x + 1, y + 6, 5, 4); rect(g, '#0b0910', x - 5, y + 10, 2, 3); rect(g, '#0b0910', x + 3, y + 10, 2, 3);
    rect(g, '#fff', x - 4, y + 7); rect(g, '#fff', x + 3, y + 7); rect(g, '#0b0910', x - 3, y + 13, 6, 1);
  } else if (k.shades) { rect(g, dark, x - 7, y + 7, 14, 1); rect(g, dark, x - 6, y + 7, 5, 3); rect(g, dark, x + 1, y + 7, 5, 3); rect(g, '#6a7a9a', x - 5, y + 7, 2, 1); rect(g, '#6a7a9a', x + 2, y + 7, 2, 1); } else if (face) {
    rect(g, dark, x - 5, y + 8, 3, 1); rect(g, dark, x + 2, y + 8, 3, 1); rect(g, dark, x - 5, y + 6, 3, 1); rect(g, dark, x + 2, y + 6, 3, 1);
  } else { rect(g, dark, x - 5, y + 7, 2, 3); rect(g, dark, x + 3, y + 7, 2, 3); rect(g, '#fff', x - 5, y + 7); rect(g, '#fff', x + 3, y + 7); }
  const mouth = y + 12;
  if (k.beard) {
    if (k.cutBeard === 'tache') rect(g, k.beard, x - 4, mouth - 1, 8, 2);
    else if (k.cutBeard === 'handle') { rect(g, k.beard, x - 4, mouth - 1, 8, 1); rect(g, k.beard, x - 5, mouth - 1, 2, 5); rect(g, k.beard, x + 3, mouth - 1, 2, 5); } else {
      rect(g, dark, x - 7, mouth, 14, 4 + k.beardLen); rect(g, k.beard, x - 7, mouth - 1, 14, 4); rect(g, k.beard, x - 6, mouth + 3, 12, Math.max(0, k.beardLen - 1)); rect(g, k.beard, x - 4, mouth + 2 + k.beardLen, 8, 1);
    }
  }
  if (!k.paint) { if (face) { rect(g, '#5a1420', x - 2, mouth, 4, 3); rect(g, '#fff', x - 2, mouth, 4, 1); } else rect(g, k.lips || '#8a4a3a', x - 2, mouth + 1, 4, k.lips ? 2 : 1); }
  if (k.tongue) { rect(g, '#5a1420', x - 3, mouth, 6, 2); rect(g, '#e85a72', x - 1, mouth + 1, 3, 4); rect(g, '#b83a54', x, mouth + 1, 1, 3); }
  // Hair on top
  if (k.cut === 'bald') { rect(g, '#fff4e0', x - 4, y + 1, 4, 1); rect(g, skin, x - 6, y + 1, 12, 3); } else {
    lock(hair, x - 7, y + 1, 14, 3);
    if (long) { lock(hair, x - 8, y + 3, 3, 9); rect(g, hair, x + 5, y + 3, 3, 9); lock(hair, x - 1, y + 3, 2, 1); }
    if (k.crop) { rect(g, dark, x - 7, y - 3, 14, 4); rect(g, hair, x - 6, y - 2, 12, 4); for (let i = 0; i < 6; i += 1) rect(g, k.crop, x - 6 + i * 2, y - 2 + (i % 2), 1, 2); rect(g, hair, x - 7, y + 4, 1, 4); rect(g, hair, x + 6, y + 4, 1, 4); if (!face) { rect(g, hair, x - 6, y + 5, 4, 1); rect(g, hair, x + 2, y + 5, 4, 1); } }
    if (k.bun) { for (let i = 0; i < 4; i += 1) rect(g, k.bun, x - 6 + i * 4, y + 1, 1, 3); rect(g, hair, x - 7, y + 4, 1, 5); rect(g, hair, x + 6, y + 4, 1, 5); }
    if (k.cut === 'slick') rect(g, '#cfc9bc', x - 5, y + 1, 7, 1);
    if (k.cut === 'curly') for (let i = 0; i < 7; i += 1) lock(i % 2 ? hair : k.grey, x - 9 + i * 3, y - 1 + (i % 2), 2, 3);
    if (k.cut === 'mohawk') { rect(g, skin, x - 7, y + 1, 14, 3); rect(g, dark, x - 3, y - 6, 6, 8); rect(g, hair, x - 2, y - 5, 4, 9); }
    if (k.cut === 'spikes') for (let i = 0; i < 6; i += 1) { rect(g, hair, x - 8 + i * 3, y - 2 - (i % 3), 2, 6 + (i % 3)); }
  }
  if (k.hat) { rect(g, dark, x - 11, y + 1, 22, 3); rect(g, k.hat, x - 10, y + 1, 20, 2); rect(g, dark, x - 7, y - 5, 14, 7); rect(g, k.hat, x - 6, y - 4, 12, 5); rect(g, '#c98a3a', x - 6, y, 12, 1); }
  if (k.band) rect(g, k.band, x - 8, y + 2, 16, 3);
  if (k.cap) { rect(g, dark, x - 9, y - 2, 18, 7); rect(g, k.cap, x - 8, y - 1, 16, 4); rect(g, '#4a4a5c', x - 9, y + 3, 18, 1); }
  if (k.glasses) { rect(g, dark, x - 6, y + 6, 5, 4); rect(g, dark, x + 1, y + 6, 5, 4); rect(g, '#7ab0c8', x - 5, y + 7, 3, 2); rect(g, '#7ab0c8', x + 2, y + 7, 3, 2); rect(g, dark, x - 1, y + 7, 2, 1); }
  // A tall fur hat, a little wider at the top
  if (k.fur) { rect(g, dark, x - 10, y - 6, 20, 11); rect(g, k.fur, x - 9, y - 5, 18, 5); rect(g, k.fur, x - 8, y, 16, 4); for (let i = 0; i < 14; i += 1) rect(g, i % 3 ? '#6e6059' : '#1d1715', x - 8 + ((i * 5) % 16), y - 4 + ((i * 3) % 7), 1, 2); rect(g, '#83736a', x - 9, y - 5, 18, 1); }
}

// A long dark coat with silver tubes across the chest
function coat(g, x, y, floor) {
  for (const d of [-7, 2]) for (let i = 0; i < 3; i += 1) { rect(g, '#e4e6ea', x + d + i * 2, y, 1, 3); rect(g, '#7c808c', x + d + i * 2, y + 3, 1, 1); }
  if (floor) { rect(g, '#0b0910', x - 9, y + 11, 18, 8); rect(g, '#24232b', x - 8, y + 11, 7, 7); rect(g, '#24232b', x + 1, y + 11, 7, 7); rect(g, '#c9ced8', x - 8, y + 9, 16, 1); }
}

// Someone on the drum stool: head, shirt and shoulders. `y` is the top of the drummer's box.
export function seated(g, id, x, y) {
  const k = LOOKS[id]; const dark = '#0b0910';
  rect(g, dark, x - 14, y + 31, 28, 22); rect(g, k.shirt, x - 13, y + 32, 26, 20); rect(g, '#2b2b35', x - 12, y + 32, 24, 1); rect(g, k.skin, x - 3, y + 28, 6, 5);
  sign(g, x, y + 37, 4, '#d8d9dc'); headOf(g, x, y + 13, k, { face: false });
}
export const skinOf = (id) => LOOKS[id].skin || '#f0c8a4'; export const shirtOf = (id) => LOOKS[id].shirt;
// Impact and its cousins are heavy as they are. A phone without them has a condensed font that must be asked for in bold.
let weight = 0;
export function heavy(g) {
  const wide = (names) => { g.font = `40px ${names}monospace`; return g.measureText('SLAYER').width; };
  if (!weight) weight = wide("Impact, 'Haettenschweiler', 'HelveticaNeue-CondensedBlack', 'AvenirNextCondensed-Heavy', ") === wide('') ? 800 : 400; return weight;
}
export const strumsAt = (id) => (LOOKS[id].lefty ? 1 : -1); // the side the strumming hand is on, seen from the crowd

// Full figure; x is the middle, y is the floor. Drawn left-handed: seen from the
// crowd, a lefty's neck points left. Right-handers are the mirror image.
export function hero(g, id, x, y, pose) { const c = portrayed(id, pose); g.drawImage(c, Math.round(x) - c.width / 2, Math.round(y) - FEET); }
// The same as a picture, painted once for each way somebody can stand there. Every movement is a
// whole number of dots, so there are only so many of them. The feet are FEET dots from the top.
export const FEET = 58; const people = album(420);
export function portrayed(id, { strum = 0, nod = 0, face = false, t = 0, step = 0 } = {}) {
  const k = LOOKS[id]; const wave = (at, far) => Math.round(Math.sin(at) * far) || 0; const hit = Math.sin(strum);
  const p = { up: Math.round(nod) || 0, face, step, a: 0, b: 0 };
  if (k.kit) p.a = Math.sign(hit || 1) * (1 + (Math.abs(hit) > 0.6) + (Math.abs(hit) > 0.7)); else if (k.keys) { p.a = wave(strum, 4); p.b = wave(strum * 1.3 + 2, 4); } else if (k.mic) p.a = wave(strum * 0.5, 3); else { p.a = wave(strum, 3); p.b = wave(strum * 1.7, 1); }
  p.sway = k.lantern ? wave(t * 2, 1.5) : 0;
  const mid = k.lantern ? 44 : 34; // a lantern shines further than anybody reaches
  return people(`${id} ${Object.values(p)}`, mid * 2, FEET + 10, (g) => { if (!k.lefty && !k.kit) { g.translate(mid * 2, 0); g.scale(-1, 1); } (k.kit ? behindKit : figure)(g, id, mid, FEET, p); });
}
function figure(g, id, x, y, { up, face, step, a, b, sway }) {
  const k = LOOKS[id]; const dark = '#0b0910'; const skin = k.skin || '#f0c8a4';
  const wide = k.buff ? 2 : 0;
  rect(g, dark, x - 8 - step, y - 14, 7, 14); rect(g, dark, x + 1 + step, y - 14, 7, 14);
  rect(g, '#1d1f2c', x - 7 - step, y - 14, 5, 11); rect(g, '#1d1f2c', x + 2 + step, y - 14, 5, 11); rect(g, '#e8e4da', x - 8 - step, y - 2, 6, 1); rect(g, '#e8e4da', x + 2 + step, y - 2, 6, 1);
  headOf(g, x, y - 43 + up, k, { face });
  const top = y - 28 + Math.min(1, up);
  rect(g, dark, x - 9 - wide, top, 18 + wide * 2, 15); rect(g, k.shirt, x - 8 - wide, top + 1, 16 + wide * 2, 13);
  if (k.dress) {
    // A long patterned dress with a silver belt
    for (let j = 0; j < 14; j += 1) { const w = 9 + Math.floor(j / 4); rect(g, dark, x - w - 1, y - 15 + j, w * 2 + 2, 1); rect(g, k.shirt, x - w, y - 15 + j, w * 2, 1); }
    for (let i = 0; i < 18; i += 1) rect(g, k.dress, x - 9 + ((i * 7) % 18), top + 4 + ((i * 5) % 22), 2, 1);
    for (let i = 0; i < 6; i += 1) rect(g, i % 2 ? '#8d92a0' : '#e4e6ea', x - 8 + i * 3, top + 12, 2, 2);
    rect(g, skin, x - 4, top + 1, 8, 2); rect(g, skin, x - 2, top + 3, 4, 1);
  }
  if (k.pendant) { rect(g, '#c9ced8', x - 3, top + 1); rect(g, '#c9ced8', x + 2, top + 1); rect(g, '#c9ced8', x - 2, top + 2, 1, 2); rect(g, '#c9ced8', x + 1, top + 2, 1, 2); rect(g, '#fff', x - 1, top + 4, 2, 2); }
  if (k.coat) coat(g, x, top + 3, y);
  if (k.vest) { rect(g, k.vest, x - 8, top + 1, 4, 13); rect(g, k.vest, x + 4, top + 1, 4, 13); }
  if (k.cross) { rect(g, '#e8e4da', x - 1, top + 1, 2, 5); rect(g, '#e8e4da', x - 2, top + 2, 4, 1); }
  if (k.spikes) for (let i = 0; i < 3; i += 1) { rect(g, '#c9ced8', x - 11, top + 1 + i * 3, 3, 1); rect(g, '#c9ced8', x + 8, top + 1 + i * 3, 3, 1); }
  if (k.flowing) {
    // A beard down to the belt, narrowing as it goes, with a few grey hairs
    for (let j = 0; j < 14; j += 1) { const w = 7 - Math.floor(j / 2.6); rect(g, dark, x - w - 1, top - 1 + j, w * 2 + 2, 2); rect(g, k.beard, x - w, top - 1 + j, w * 2, 1); }
    for (const [a, b] of [[-3, 0], [-2, 2], [-3, 3], [-1, 6], [2, 1], [2, 4], [1, 7], [0, 9]]) rect(g, k.flowing, x + a, top + b, 1, 2);
  } else if (k.beardLen > 5) { rect(g, dark, x - 6, top - 1, 12, 4); rect(g, k.beard, x - 5, top - 1, 10, 3); rect(g, k.beard, x - 3, top + 2, 6, 1); }
  if (k.badge) { rect(g, k.badge, x - 4, top + 4, 8, 4); rect(g, k.shirt, x - 2, top + 5, 1, 2); rect(g, k.shirt, x + 1, top + 5, 1, 2); }
  if (k.check) for (let i = 0; i < 3; i += 1) { rect(g, k.check, x - 7 + i * 6, top + 1, 1, 13); rect(g, k.check, x - 8, top + 3 + i * 4, 16, 1); }
  const sleeve = k.buff || k.ink || k.bare ? skin : k.shirt;
  if (k.keys) {
    const ky = y - 18; const play = a; const other = b;
    line(g, dark, x - 11, ky + 5, x + 9, y - 1, 2); line(g, dark, x + 11, ky + 5, x - 9, y - 1, 2);
    line(g, sleeve, x - 9, top + 3, x - 9 + other, ky - 2, 3); line(g, sleeve, x + 9, top + 3, x + 7 + play, ky - 2, 3);
    rect(g, dark, x - 18, ky - 1, 36, 8); rect(g, k.keys, x - 17, ky, 34, 6); rect(g, '#f4f2ea', x - 15, ky + 1, 30, 3); for (let i = 0; i < 10; i += 1) if (i % 7 !== 2 && i % 7 !== 6) rect(g, dark, x - 13 + i * 3, ky + 1, 1, 2);
    rect(g, skin, x - 11 + other, ky - 2, 4, 3); rect(g, skin, x + 6 + play, ky - 2, 4, 3); return;
  }
  if (k.mic) {
    const fist = a;
    line(g, sleeve, x + 9, top + 4, x + 11, top + 1, 3); rect(g, skin, x + 6, top - 1, 5, 4); rect(g, dark, x + 2, top - 4, 5, 5); rect(g, '#c9ced8', x + 3, top - 3, 3, 3);
    line(g, sleeve, x - 9, top + 3, x - 15, top - 1 + fist, 3); rect(g, skin, x - 18, top - 4 + fist, 4, 4); return;
  }
  if (k.lantern || k.voice) { rect(g, '#9aa0ac', x + 15, y - 31, 1, 31); rect(g, '#9aa0ac', x + 11, y - 1, 9, 1); line(g, '#9aa0ac', x + 15, y - 30, x + 8, y - 31); rect(g, dark, x + 4, y - 33, 5, 4); rect(g, '#c9ced8', x + 5, y - 32, 3, 2); } // his microphone
  // Guitar and arms. The guitar has the outline of the real one, a quarter of the size.
  const [shape, colour, trim, kind] = k.axe; const gy = y - 15; const nx = x - (k.bass ? 21 : 15); const ny = gy - (k.bass ? 13 : 10); // a bass has a longer neck
  const turn = Math.atan2(gy - ny, x + 5 - nx); const at = (pts) => pts.map(([q, r]) => { const u = q * 0.25; const v = r * 0.29; return [x + 6 + u * Math.cos(turn) - v * Math.sin(turn), gy + 1 + u * Math.sin(turn) + v * Math.cos(turn)]; });
  const o = BODIES[shape]; poly(g, dark, at(inset(o, -4.5))); poly(g, colour, at(o)); if (trim) { if (kind === 'pin') { poly(g, trim, at(inset(o, 4))); poly(g, colour, at(inset(o, 8))); } else if (kind === 'stripes') for (const q of [-8, 8]) { const [from, to] = at([[-24, q * 1.3], [30, q * 1.5]]); line(g, trim, ...from, ...to); } else poly(g, trim, at([[-32, 4], [-14, -8], [4, -9], [4, 9], [24, 13], [12, 20], [-8, 14], [-34, 17]])); }
  line(g, dark, x + 3, gy, nx, ny, 3); line(g, '#5a3a26', x + 3, gy, nx, ny, 2); rect(g, dark, nx - 4, ny - 4, 6, 6); rect(g, shape === 'strat' || shape === 'tele' ? '#dcb878' : colour, nx - 3, ny - 3, 4, 4);
  for (const [q, metal, thick] of [[-17, '#17151b', 2], [-2, '#17151b', 2], [11, '#d9dde4', 1]]) { const [from, to] = at([[q, -7], [q, 7]]); line(g, metal, ...from, ...to, thick); }
  const hand = a;
  line(g, k.vest || sleeve, x + 9 + wide, top + 3, x + 6, gy + hand, 3); rect(g, skin, x + 4, gy + hand - 1, 4, 3);
  line(g, sleeve, x - 9 - wide, top + 3, x - 11, gy - 7, 3); rect(g, skin, x - 13 + b, gy - 11, 4, 4);
  if (k.lantern) {
    const lx = nx - 2 + sway; const ly = ny + 11; line(g, '#c9ced8', nx - 2, ny, lx, ly - 5);
    for (let i = 3; i; i -= 1) { g.globalAlpha = 0.13; oval(g, '#ffce6a', lx, ly, i * 7); } g.globalAlpha = 1;
    rect(g, dark, lx - 4, ly - 5, 9, 12); rect(g, '#8d8672', lx - 3, ly - 4, 7, 2); rect(g, '#ffce6a', lx - 3, ly - 2, 7, 6); rect(g, '#fff6d8', lx - 1, ly - 1, 3, 4); rect(g, '#8d8672', lx - 3, ly + 4, 7, 2);
  }
  if (k.ink) { rect(g, '#4a6a8a', x - 10, top + 6, 2, 3); }
  if (k.coffee) { rect(g, dark, x - 16, y - 7, 6, 7); rect(g, '#fff', x - 15, y - 6, 4, 5); rect(g, '#5a3420', x - 15, y - 6, 4, 1); }
}

// A drummer out front, behind a kit small enough for one spotlight.
function behindKit(g, id, x, y, { up, face, a }) { // a is how high the right hand is, from -3 to 3; the left one does the opposite
  const k = LOOKS[id]; const dark = '#0b0910'; const hit = [a, -a];
  const drum = (cx, cy, rx, h, shell) => { rect(g, dark, cx - rx - 1, cy, rx * 2 + 3, h + 2); rect(g, shell, cx - rx, cy, rx * 2 + 1, h); rect(g, '#ffffff33', cx - rx + 1, cy, 2, h); oval(g, dark, cx, cy, rx + 1, 3); oval(g, '#f2efe6', cx, cy, rx, 2); };
  for (const [i, d] of [[0, -1], [1, 1]]) { const tilt = hit[i] < -2 ? 1 : 0; line(g, '#8a8f9a', x + d * 24, y - 32, x + d * 23, y); line(g, '#8a8f9a', x + d * 23, y - 4, x + d * 27, y); oval(g, dark, x + d * 24, y - 32 + tilt, 8, 2); oval(g, '#ffd23f', x + d * 24, y - 33 + tilt, 7, 1); rect(g, '#fff4c0', x + d * 24 - 3, y - 34 + tilt, 4, 1); }
  rect(g, dark, x - 10, y - 29, 20, 22); rect(g, k.shirt, x - 9, y - 28, 18, 20); rect(g, '#34343f', x - 9, y - 28, 18, 1); sign(g, x, y - 22, 3, '#d8d9dc');
  headOf(g, x, y - 44 + up, k, { face });
  drum(x - 20, y - 14, 7, 6, '#8a2a2f'); drum(x + 20, y - 15, 7, 11, '#8a2a2f'); for (const q of [-25, -15, 15, 25]) rect(g, '#8a8f9a', x + q, y - 5, 1, 5);
  oval(g, dark, x, y - 9, 10); oval(g, '#8a2a2f', x, y - 9, 9); oval(g, '#f2efe6', x, y - 9, 8); sign(g, x, y - 9, 5, dark);
  for (const [i, d] of [[0, -1], [1, 1]]) { // one hand up at the cymbal while the other one is down on a drum
    const high = hit[i] > 0; const hx = x + d * (high ? 15 : 14); const hy = y - (high ? 31 : 20); line(g, dark, x + d * 9, y - 25, hx, hy + 1, 4); line(g, k.shirt === '#1b1b22' ? '#3a3a48' : k.shirt, x + d * 9, y - 26, x + d * 12, (y - 26 + hy) / 2, 3); line(g, k.skin, x + d * 12, (y - 26 + hy) / 2, hx, hy, 2); rect(g, k.skin, hx - 1, hy - 1, 3, 3);
    const tx = x + d * 22; const ty = high ? y - 38 : y - 16; line(g, dark, hx, hy + 1, tx, ty + 1, 1); line(g, '#ffe0a8', hx, hy, tx, ty, 1); if (hit[i] < -1) for (const q of [-4, 0, 4]) rect(g, '#fff', tx + q, ty - 4 - (q ? 0 : 2), 1, 2);
  }
}

// Head and shoulders on a 28 × 28 canvas, for the shop and the solo bar.
export function portrait(id) {
  const [c, g] = sheet(28, 28); const k = LOOKS[id];
  rect(g, '#0b0910', 3, 22, 22, 6); rect(g, k.shirt, 4, 23, 20, 5);
  if (k.vest) { rect(g, k.vest, 4, 23, 5, 5); rect(g, k.vest, 19, 23, 5, 5); }
  headOf(g, 14, 6, k, { face: false });
  if (k.beardLen > 5) { rect(g, k.beard, 8, 21, 12, 4); rect(g, k.beard, 10, 25, 8, 1); }
  return c;
}

/* ---------- Shop icons, 24 × 24 ---------- */

const D = '#0b0910';
const digit = (g, c, n, x, y) => [...{ 1: '26227', 3: '71317', 6: '74757' }[n]].forEach((row, j) => { for (let q = 0; q < 3; q += 1) if (Number(row) & (4 >> q)) rect(g, c, x + q, y + j); });
const ICONS = {
  mum(g) { oval(g, D, 12, 9, 8, 8); oval(g, '#b9b2c4', 12, 8, 7, 6); oval(g, '#f0c8a4', 12, 11, 5, 5); rect(g, D, 9, 10, 2, 2); rect(g, D, 13, 10, 2, 2); rect(g, '#c2202f', 10, 14, 4, 1); rect(g, D, 3, 8, 3, 6); rect(g, D, 18, 8, 3, 6); rect(g, '#ff4d6d', 4, 9, 2, 4); rect(g, '#ff4d6d', 18, 9, 2, 4); rect(g, D, 4, 18, 16, 6); rect(g, '#7a4ad0', 5, 19, 14, 5); },
  tape(g) { rect(g, D, 1, 4, 22, 16); rect(g, '#3a3a44', 2, 5, 20, 14); rect(g, '#e8e4da', 4, 6, 16, 5); rect(g, D, 6, 8, 12, 1); rect(g, D, 6, 12, 12, 5); oval(g, '#e8e4da', 8, 14, 2); oval(g, '#e8e4da', 15, 14, 2); rect(g, D, 8, 14); rect(g, D, 15, 14); },
  list(g) { oval(g, D, 12, 12, 11); oval(g, '#1ed760', 12, 12, 10); for (const [y, w] of [[7, 13], [11, 11], [15, 8]]) { rect(g, D, 12 - w / 2, y, w, 2); rect(g, D, 11 - w / 2, y + 1, 2, 2); rect(g, D, 11 + w / 2, y + 1, 2, 2); } },
  merch(g) { poly(g, D, [[7, 1], [17, 1], [24, 7], [20, 12], [18, 11], [18, 23], [6, 23], [6, 11], [4, 12], [0, 7]]); poly(g, '#26232e', [[8, 2], [16, 2], [22, 7], [20, 10], [17, 9], [17, 22], [7, 22], [7, 9], [4, 10], [2, 7]]); mark(g, 12, 13, 0.55, '#ff549c'); },
  van(g) { rect(g, D, 1, 5, 22, 14); rect(g, '#8a8f9a', 2, 6, 16, 11); rect(g, '#b5542a', 2, 12, 20, 5); rect(g, '#8a8f9a', 18, 9, 4, 3); rect(g, '#7fd0ff', 15, 7, 4, 4); rect(g, '#2a2833', 4, 7, 9, 4); rect(g, '#ffd23f', 21, 13, 2, 2); oval(g, D, 6, 18, 3); oval(g, D, 17, 18, 3); rect(g, '#8a8f9a', 6, 18); rect(g, '#8a8f9a', 17, 18); },
  qc(g) { rect(g, D, 1, 3, 22, 18); rect(g, '#33343c', 2, 4, 20, 16); rect(g, D, 3, 5, 12, 7); rect(g, '#37d6ff', 4, 6, 3, 2); rect(g, '#ff4d8d', 8, 6, 3, 2); rect(g, '#7dff6a', 4, 9, 3, 2); rect(g, '#ffd23f', 8, 9, 3, 2); rect(g, '#fff', 12, 6, 2, 1); for (let i = 0; i < 4; i += 1) { oval(g, '#0b0910', 5 + i * 5, 16, 2); rect(g, ['#ff4d6d', '#ffd23f', '#7dff6a', '#37d6ff'][i], 5 + i * 5, 16); } oval(g, '#c9ced8', 19, 8, 2); },
  studio(g) { rect(g, D, 2, 2, 9, 20); rect(g, '#5a3a26', 3, 3, 7, 18); oval(g, D, 6, 7, 2); oval(g, D, 6, 15, 3); rect(g, '#c9ced8', 6, 15); rect(g, D, 13, 1, 8, 13); oval(g, '#c9ced8', 17, 6, 3, 5); for (let y = 2; y < 11; y += 2) rect(g, '#6a6f7a', 14, y, 7, 1); rect(g, '#6a6f7a', 16, 13, 2, 8); rect(g, '#6a6f7a', 13, 21, 9, 1); },
  label(g) { rect(g, D, 3, 1, 18, 22); rect(g, '#f2ead6', 4, 2, 16, 20); for (let y = 5; y < 15; y += 2) rect(g, '#a89f88', 6, y, y % 4 ? 12 : 9, 1); rect(g, '#c2202f', 6, 18, 7, 1); oval(g, '#c2202f', 16, 18, 3); rect(g, '#7a1018', 15, 17, 2, 2); },
  fest(g) { poly(g, D, [[0, 14], [7, 3], [17, 3], [24, 14]]); poly(g, '#c2202f', [[2, 13], [8, 4], [11, 4], [9, 13]]); poly(g, '#f2ead6', [[9, 13], [11, 4], [13, 4], [15, 13]]); poly(g, '#c2202f', [[15, 13], [13, 4], [16, 4], [22, 13]]); rect(g, '#5a3a20', 1, 17, 22, 6); for (let x = 2; x < 22; x += 3) rect(g, D, x, 14 + (x % 2), 2, 5); rect(g, '#ffd23f', 11, 1, 2, 2); },
  tour(g) { oval(g, D, 12, 12, 11); oval(g, '#2f7fd0', 12, 12, 10); poly(g, '#4fc06a', [[5, 6], [11, 4], [12, 9], [8, 13], [5, 11]]); poly(g, '#4fc06a', [[13, 12], [19, 10], [20, 15], [15, 20], [13, 16]]); line(g, '#ffd23f', 3, 17, 12, 8); line(g, '#ffd23f', 12, 8, 21, 9); rect(g, '#ff4d6d', 11, 7, 3, 3); },
  choir(g) { poly(g, D, [[7, 23], [5, 14], [9, 10], [8, 5], [12, 1], [16, 5], [15, 10], [19, 14], [17, 23]]); oval(g, '#a8562a', 12, 17, 6, 5); oval(g, '#a8562a', 12, 8, 4, 4); rect(g, D, 11, 2, 2, 16); rect(g, '#f2ead6', 12, 4, 1, 15); line(g, '#f2ead6', 2, 6, 22, 15); },
  volcano(g) { poly(g, D, [[0, 23], [8, 9], [16, 9], [24, 23]]); poly(g, '#5a3a3a', [[2, 22], [9, 10], [15, 10], [22, 22]]); poly(g, '#ff6a2a', [[9, 10], [15, 10], [14, 16], [12, 14], [11, 20], [10, 14]]); rect(g, '#ffd23f', 11, 5, 2, 5); rect(g, '#ff6a2a', 8, 3, 2, 2); rect(g, '#ff6a2a', 15, 2, 2, 2); rect(g, '#ffd23f', 12, 1, 1, 2); },
  moon(g) { oval(g, D, 12, 12, 11); oval(g, '#d9dbe2', 12, 12, 10); oval(g, '#aeb2be', 8, 8, 3); oval(g, '#aeb2be', 16, 13, 2); oval(g, '#aeb2be', 9, 17, 2); rect(g, D, 14, 3, 1, 6); rect(g, '#c2202f', 15, 3, 5, 3); },
  hole(g) { oval(g, '#ff8a2a', 12, 12, 11, 4); oval(g, '#ffd23f', 12, 12, 9, 7); oval(g, '#ff8a2a', 12, 12, 8, 7); oval(g, D, 12, 12, 6); rect(g, '#ffe9a8', 3, 13, 18, 1); },
  viking(g) { rect(g, D, 11, 0, 2, 17); rect(g, D, 3, 2, 18, 12); for (let i = 0; i < 4; i += 1) rect(g, i % 2 ? '#f2ead6' : '#c2202f', 4 + i * 4, 3, 4, 10); poly(g, D, [[0, 9], [4, 9], [5, 16], [19, 16], [20, 8], [24, 8], [23, 19], [18, 24], [6, 24], [1, 19]]); poly(g, '#9a6434', [[1, 11], [3, 11], [4, 17], [20, 17], [21, 10], [23, 10], [22, 19], [18, 23], [6, 23], [2, 19]]); for (let i = 0; i < 4; i += 1) { oval(g, D, 6 + i * 4, 18, 2); rect(g, i % 2 ? '#c9ced8' : '#ffd23f', 5 + i * 4, 17, 3, 3); } rect(g, D, 21, 11); },
  dino(g) { poly(g, D, [[1, 5], [7, 1], [17, 1], [24, 5], [24, 14], [15, 16], [14, 24], [1, 24]]); poly(g, '#5fae4a', [[2, 6], [7, 2], [17, 2], [23, 6], [23, 9], [13, 9], [13, 23], [2, 23]]); poly(g, '#4a8f3a', [[12, 12], [22, 11], [22, 13], [14, 15], [12, 15]]); for (let x = 14; x < 23; x += 3) { rect(g, '#fff', x, 9, 2, 2); rect(g, '#fff', x + 1, 11, 1, 1); } rect(g, D, 13, 4, 3, 3); rect(g, '#ffd23f', 14, 4, 2, 2); rect(g, D, 21, 5); rect(g, D, 13, 17, 7, 3); rect(g, '#5fae4a', 13, 18, 5, 1); rect(g, '#5fae4a', 18, 16, 1, 2); rect(g, '#5fae4a', 20, 16, 1, 2); for (const y of [6, 11, 16]) rect(g, '#b8e08a', 2, y, 2, 2); },
  kraken(g) { for (const [c, w] of [[D, 5], ['#7a3fd0', 3]]) { line(g, c, 7, 19, 2, 13, w); line(g, c, 2, 13, 3, 5, w); line(g, c, 17, 19, 21, 13, w); line(g, c, 21, 13, 20, 5, w); line(g, c, 9, 20, 7, 23, w); line(g, c, 15, 20, 17, 23, w); } oval(g, D, 12, 11, 7, 9); oval(g, '#8f52e6', 12, 11, 6, 8); oval(g, '#b98cff', 10, 6, 2, 2); for (const x of [9, 15]) { oval(g, '#fff', x, 13, 2); rect(g, D, x, 13, 2, 2); } for (const [x, y] of [[2, 9], [3, 13], [20, 9], [20, 13]]) rect(g, '#e0b8ff', x, y); line(g, '#ffd23f', 0, 1, 6, 5, 2); line(g, '#ffd23f', 23, 1, 17, 5, 2); },
  // Lucky things
  clover(g) { line(g, D, 12, 12, 16, 23, 4); line(g, '#2f8f3a', 12, 12, 16, 22, 2); for (const [x, y] of [[12, 6], [6, 12], [18, 12], [12, 17]]) { oval(g, D, x, y, 5); } for (const [x, y, c] of [[12, 17, '#3fae4a'], [6, 12, '#5fd06a'], [18, 12, '#5fd06a'], [12, 6, '#7dff6a']]) { oval(g, c, x, y, 4); rect(g, '#2f8f3a', x, y); } rect(g, '#eaffe0', 10, 4, 2, 2); },
  sock(g) { poly(g, D, [[6, 0], [17, 0], [17, 11], [23, 16], [21, 23], [11, 23], [6, 17]]); poly(g, '#e8e4da', [[7, 1], [16, 1], [16, 12], [22, 17], [20, 22], [12, 22], [7, 16]]); for (const y of [3, 6, 9]) rect(g, y === 6 ? '#3f9a5a' : '#c2202f', 7, y, 9, 2); rect(g, '#c2202f', 18, 17, 4, 4); oval(g, D, 11, 17, 2); rect(g, '#f0c8a4', 10, 16, 2, 2); for (const [x, y] of [[1, 5], [2, 10], [1, 15]]) { rect(g, '#8fae4a', x, y, 2, 1); rect(g, '#8fae4a', x + 1, y - 1, 2, 1); } },
  wood(g) { oval(g, D, 13, 16, 10, 7); oval(g, '#7a4a26', 13, 16, 9, 6); oval(g, D, 13, 13, 10, 7); oval(g, '#d9a066', 13, 13, 9, 6); oval(g, '#a8703c', 13, 13, 6, 4); oval(g, '#d9a066', 13, 13, 5, 3); oval(g, '#a8703c', 13, 13, 2, 1); line(g, D, 1, 1, 11, 11, 4); line(g, '#fff0c8', 1, 1, 10, 10, 2); oval(g, D, 11, 11, 3); oval(g, '#ffd23f', 11, 11, 2); for (const [x, y] of [[17, 6], [20, 9], [13, 4]]) rect(g, '#fff', x, y, 2, 1); },
  cat(g) { poly(g, D, [[2, 0], [9, 5], [15, 5], [22, 0], [23, 13], [18, 21], [6, 21], [1, 13]]); poly(g, '#2b2735', [[3, 3], [8, 7], [16, 7], [21, 3], [22, 13], [17, 20], [7, 20], [2, 13]]); for (const x of [6, 14]) { rect(g, '#c8ff5a', x, 10, 4, 3); rect(g, D, x + 2, 10, 1, 3); } rect(g, '#ff8aa8', 11, 14, 2, 1); poly(g, D, [[7, 15], [17, 15], [12, 24]]); poly(g, '#ffd23f', [[8, 16], [16, 16], [12, 23]]); rect(g, '#fff4c0', 10, 17, 2, 1); for (const y of [13, 16]) { rect(g, '#8a8496', 0, y, 4, 1); rect(g, '#8a8496', 20, y, 4, 1); } },
  foot(g) { rect(g, D, 3, 9, 18, 15); rect(g, '#3f7ab0', 4, 10, 16, 13); rect(g, '#ff4d6d', 11, 12, 2, 2); for (const x of [6, 16]) { rect(g, D, x, 12, 3, 3); rect(g, '#c9ced8', x + 1, 12, 1, 2); } oval(g, D, 12, 12, 5, 8); oval(g, '#cdb79c', 12, 12, 4, 7); rect(g, '#f2e6d4', 10, 14, 5, 4); rect(g, '#a08a70', 10, 16, 1, 3); rect(g, '#a08a70', 13, 16, 1, 3); rect(g, D, 9, 2, 7, 4); rect(g, '#ffd23f', 10, 3, 5, 2); oval(g, '#c9ced8', 12, 1, 2, 1); },
  friday(g) { rect(g, D, 1, 2, 22, 21); rect(g, '#f2ead6', 2, 3, 20, 19); rect(g, '#c2202f', 2, 3, 20, 5); for (const x of [6, 17]) { rect(g, D, x, 0, 2, 5); rect(g, '#c9ced8', x, 1, 1, 3); } for (const [n, x] of [[1, 5], [3, 13]]) [...{ 1: '26227', 3: '71317' }[n]].forEach((row, j) => { for (let q = 0; q < 3; q += 1) if (Number(row) & (4 >> q)) rect(g, '#17111a', x + q * 2, 10 + j * 2, 2, 2); }); },
  dice(g) { poly(g, D, [[0, 8], [9, 3], [14, 13], [5, 18]]); poly(g, '#c2202f', [[1, 8], [9, 4], [13, 13], [5, 17]]); for (const [x, y] of [[4, 9], [8, 7], [5, 12], [9, 10], [7, 15], [10, 13]]) rect(g, '#fff', x, y); rect(g, D, 10, 10, 14, 14); rect(g, '#f2efe6', 11, 11, 12, 12); for (const x of [13, 19]) for (const y of [12, 16, 20]) rect(g, D, x, y, 2, 2); },
  mirror(g) { rect(g, D, 9, 15, 6, 9); rect(g, '#c98a1c', 10, 16, 4, 7); oval(g, D, 12, 8, 9, 8); oval(g, '#ffd23f', 12, 8, 8, 7); oval(g, '#a8d8ea', 12, 8, 6, 5); line(g, D, 8, 4, 12, 8); line(g, D, 12, 8, 10, 13); line(g, D, 12, 8, 17, 6); line(g, D, 12, 8, 16, 11); rect(g, '#fff', 8, 6, 2, 1); rect(g, '#fff', 13, 4, 2, 1); },
  fingers(g) { line(g, D, 7, 15, 17, 2, 5); line(g, '#cf9468', 7, 15, 17, 2, 3); line(g, D, 16, 15, 6, 2, 5); line(g, '#f0c8a4', 16, 15, 6, 2, 3); rect(g, '#fff4ea', 5, 1, 2, 2); rect(g, '#fff4ea', 17, 1, 2, 2); rect(g, D, 4, 14, 16, 8); rect(g, '#f0c8a4', 5, 15, 14, 6); rect(g, '#cf9468', 9, 16, 1, 3); rect(g, '#cf9468', 14, 16, 1, 3); rect(g, D, 5, 20, 14, 4); rect(g, '#c2202f', 6, 21, 12, 2); },
  beast(g) { rect(g, D, 3, 0, 18, 24); rect(g, '#7a1420', 4, 1, 16, 23); rect(g, '#5a0c16', 6, 14, 12, 8); rect(g, D, 5, 4, 14, 8); rect(g, '#ffd23f', 6, 5, 12, 6); for (let i = 0; i < 3; i += 1) digit(g, '#5a0c16', 6, 6 + i * 4, 5); oval(g, '#ffd23f', 17, 17, 1); rect(g, '#ff8a2a', 4, 23, 16, 1); },
  // People with offers
  ink(g) { rect(g, D, 1, 9, 13, 7); rect(g, '#c9ced8', 2, 10, 11, 5); oval(g, D, 6, 7, 4); oval(g, '#ff4d6d', 6, 7, 3); oval(g, D, 6, 17, 4); oval(g, '#ff4d6d', 6, 17, 3); poly(g, D, [[13, 9], [19, 11], [19, 14], [13, 16]]); rect(g, '#8a8f9a', 14, 11, 4, 3); line(g, '#c9ced8', 19, 12, 23, 12); rect(g, '#17111a', 21, 14, 3, 3); rect(g, '#17111a', 19, 18, 2, 2); rect(g, '#17111a', 22, 20, 2, 3); },
  doctor(g) { rect(g, D, 1, 5, 22, 17); rect(g, '#f2efe6', 2, 6, 20, 15); rect(g, D, 8, 1, 8, 5); rect(g, '#c9ced8', 9, 2, 6, 4); rect(g, '#f2efe6', 10, 4, 4, 2); rect(g, '#c2202f', 10, 8, 4, 11); rect(g, '#c2202f', 7, 11, 10, 4); },
  wizard(g) { poly(g, D, [[3, 14], [9, 9], [15, 0], [18, 3], [16, 9], [21, 14]]); poly(g, '#4a3fb0', [[6, 13], [10, 10], [15, 2], [16, 4], [15, 10], [19, 13]]); rect(g, '#ffd23f', 12, 7, 2, 2); rect(g, '#ffd23f', 9, 11, 1, 1); rect(g, '#ffd23f', 15, 11, 1, 1); rect(g, D, 1, 13, 22, 3); rect(g, '#4a3fb0', 2, 14, 20, 1); rect(g, D, 6, 15, 12, 9); rect(g, '#f0c8a4', 7, 16, 10, 4); rect(g, D, 9, 17, 2, 2); rect(g, D, 13, 17, 2, 2); poly(g, '#e8e4da', [[7, 19], [17, 19], [15, 24], [9, 24]]); },
  goat(g) { for (const [c, w] of [[D, 4], ['#b9a68a', 2]]) { line(g, c, 8, 8, 4, 5, w); line(g, c, 4, 5, 2, 1, w); line(g, c, 15, 8, 19, 5, w); line(g, c, 19, 5, 21, 1, w); } poly(g, D, [[1, 9], [22, 9], [18, 15], [16, 22], [8, 22], [6, 15]]); poly(g, '#e8e4da', [[7, 7], [17, 7], [16, 14], [14, 21], [10, 21], [8, 14]]); poly(g, '#d8b8a8', [[2, 10], [7, 10], [7, 13]]); poly(g, '#d8b8a8', [[22, 10], [17, 10], [17, 13]]); for (const x of [9, 14]) { rect(g, '#ffd23f', x, 11, 2, 2); rect(g, D, x, 12, 2, 1); } rect(g, '#ff9ab5', 10, 18, 4, 2); rect(g, '#e8e4da', 11, 22, 2, 2); },
  tooth(g) { poly(g, D, smooth([[4, 3], [12, 4], [20, 3], [22, 11], [18, 23], [14, 15], [10, 15], [6, 23], [2, 11]], 4)); poly(g, '#fff', smooth([[5, 5], [12, 6], [19, 5], [20, 11], [17, 20], [15, 13], [9, 13], [7, 20], [4, 11]], 4)); poly(g, D, [[14, 6], [19, 6], [17, 12]]); poly(g, '#ffd23f', [[15, 7], [18, 7], [17, 10]]); rect(g, '#cfe6ff', 6, 7, 2, 4); },
  book(g) { rect(g, D, 3, 1, 18, 22); rect(g, '#2f5f4a', 4, 2, 16, 20); rect(g, '#1f4434', 4, 2, 3, 20); rect(g, '#f2ead6', 7, 19, 13, 2); rect(g, '#ffd23f', 9, 5, 9, 1); rect(g, '#ffd23f', 9, 15, 9, 1); mark(g, 13, 10, 0.4, '#ffd23f'); },
  parcel(g) { rect(g, D, 1, 4, 22, 19); rect(g, '#b98a54', 2, 5, 20, 17); rect(g, '#e8d2a4', 10, 5, 4, 17); rect(g, '#e8d2a4', 2, 12, 20, 3); rect(g, '#fff', 15, 16, 6, 4); rect(g, D, 16, 17, 4, 1); rect(g, D, 16, 19, 2, 1); line(g, '#8fae4a', 6, 3, 4, 0); line(g, '#8fae4a', 11, 3, 12, 0); line(g, '#8fae4a', 17, 3, 19, 0); },
  pot(g) { rect(g, D, 2, 9, 20, 13); rect(g, '#6a6f7e', 3, 10, 18, 11); rect(g, D, 0, 11, 3, 4); rect(g, D, 21, 11, 3, 4); oval(g, D, 12, 9, 10, 3); oval(g, '#c2502a', 12, 9, 9, 2); rect(g, '#ffd23f', 8, 8, 2, 1); rect(g, '#7dff6a', 14, 9, 2, 1); rect(g, '#8f95a6', 4, 12, 2, 7); for (const x of [7, 12, 17]) { rect(g, '#d8dbe2', x, 3, 1, 3); rect(g, '#d8dbe2', x + 1, 1, 1, 3); } },
  cloud(g) { for (const [x, y, r] of [[7, 9, 6], [14, 7, 7], [19, 11, 5]]) oval(g, D, x, y, r); for (const [x, y, r] of [[7, 9, 5], [14, 7, 6], [19, 11, 4]]) oval(g, '#8a90a4', x, y, r); oval(g, '#b4bacb', 12, 5, 3, 2); poly(g, D, [[11, 12], [17, 12], [14, 16], [18, 16], [9, 24], [11, 18], [8, 18]]); poly(g, '#ffd23f', [[12, 13], [15, 13], [12, 17], [15, 17], [11, 21], [13, 17], [10, 17]]); },
  ghost(g) { poly(g, D, smooth([[3, 22], [3, 9], [12, 0], [21, 9], [21, 22]], 5)); poly(g, '#dfe6f4', smooth([[5, 21], [5, 9], [12, 2], [19, 9], [19, 21]], 5)); for (const x of [4, 9, 14, 19]) rect(g, D, x, 20, 2, 4); oval(g, D, 9, 9, 1, 2); oval(g, D, 15, 9, 1, 2); oval(g, D, 12, 14, 2, 3); rect(g, '#c2202f', 5, 6, 14, 1); },
  bass(g) { line(g, D, 9, 15, 21, 3, 5); line(g, '#5a3a26', 9, 15, 21, 3, 3); rect(g, D, 18, 0, 6, 6); rect(g, '#d29a34', 19, 1, 4, 4); oval(g, D, 7, 17, 7, 6); oval(g, '#d29a34', 7, 17, 6, 5); oval(g, '#f2ead6', 8, 16, 2); line(g, '#e8e4da', 5, 18, 20, 3); rect(g, D, 3, 19, 3, 2); },
  mic(g) { line(g, D, 10, 13, 3, 22, 6); line(g, '#3a3d48', 10, 13, 3, 22, 4); oval(g, D, 15, 8, 8); oval(g, '#c9ced8', 15, 8, 7); for (let i = -6; i < 7; i += 3) { rect(g, '#8a8f9a', 15 + i, 3, 1, 11); rect(g, '#8a8f9a', 10, 8 + i, 11, 1); } rect(g, '#fff', 11, 4, 3, 2); rect(g, '#ff4d6d', 7, 15, 2, 2); },
  coin(g) { for (const y of [18, 13, 8]) { oval(g, D, 11, y, 10, 5); oval(g, '#c98a1c', 11, y, 9, 4); oval(g, '#ffd23f', 11, y - 1, 9, 3); } rect(g, '#fff4c0', 6, 6, 4, 1); rect(g, '#8a5a10', 10, 5, 3, 1); rect(g, '#8a5a10', 9, 7, 3, 1); rect(g, '#8a5a10', 10, 9, 3, 1); rect(g, D, 20, 1, 3, 3); rect(g, '#ffd23f', 21, 2); },
  bat(g) { poly(g, D, [[0, 4], [7, 7], [10, 5], [14, 5], [17, 7], [24, 4], [23, 15], [18, 14], [12, 22], [6, 14], [1, 15]]); poly(g, '#4a3a6a', [[1, 6], [7, 8], [10, 11], [8, 14], [5, 13], [2, 13]]); poly(g, '#4a3a6a', [[23, 6], [17, 8], [14, 11], [16, 14], [19, 13], [22, 13]]); oval(g, '#6a5590', 12, 11, 4, 5); rect(g, D, 9, 3, 2, 4); rect(g, D, 14, 3, 2, 4); rect(g, '#ff5a5a', 10, 9, 1, 2); rect(g, '#ff5a5a', 13, 9, 1, 2); rect(g, '#fff', 11, 13, 1, 2); rect(g, '#fff', 13, 13, 1, 2); },
  flask(g) { poly(g, D, [[8, 0], [16, 0], [16, 8], [23, 20], [21, 24], [3, 24], [1, 20], [8, 8]]); poly(g, '#cfe6ff', [[10, 2], [14, 2], [14, 9], [21, 20], [20, 22], [4, 22], [3, 20], [10, 9]]); poly(g, '#7dff6a', [[7, 14], [17, 14], [21, 20], [20, 22], [4, 22], [3, 20]]); rect(g, D, 7, 0, 10, 2); rect(g, '#eaffe0', 8, 17, 2, 2); rect(g, '#eaffe0', 13, 19, 2, 2); rect(g, '#2f8f3a', 15, 16, 2, 2); rect(g, '#7dff6a', 12, 10, 2, 2); },
  chat(g) { poly(g, D, [[1, 3], [3, 1], [21, 1], [23, 3], [23, 15], [21, 17], [12, 17], [5, 23], [6, 17], [3, 17], [1, 15]]); poly(g, '#f2efe6', [[2, 3], [21, 2], [22, 4], [22, 15], [11, 16], [7, 20], [8, 16], [2, 15]]); for (const x of [6, 11, 16]) rect(g, '#c2202f', x, 8, 3, 3); },
  skull(g) { oval(g, D, 12, 10, 11, 10); rect(g, D, 5, 15, 14, 9); oval(g, '#e8e2d0', 12, 10, 10, 9); rect(g, '#e8e2d0', 6, 16, 12, 7); oval(g, D, 8, 11, 3); oval(g, D, 16, 11, 3); rect(g, '#ff5a1f', 7, 11, 2, 2); rect(g, '#ff5a1f', 15, 11, 2, 2); poly(g, D, [[12, 13], [14, 17], [10, 17]]); for (const x of [8, 11, 14]) rect(g, D, x, 19, 1, 4); rect(g, '#fff', 7, 4, 4, 1); },
  tie(g) { rect(g, D, 1, 1, 22, 22); rect(g, '#2f3a55', 2, 2, 20, 20); poly(g, '#f2efe6', [[6, 2], [18, 2], [12, 16]]); poly(g, D, [[9, 1], [15, 1], [14, 6], [17, 18], [12, 23], [7, 18], [10, 6]]); poly(g, '#c2202f', [[10, 2], [14, 2], [13, 6], [16, 17], [12, 21], [8, 17], [11, 6]]); rect(g, '#7a1018', 10, 6, 4, 1); rect(g, '#ff5a6a', 11, 10, 1, 6); },
  scales(g) { rect(g, D, 11, 1, 3, 20); rect(g, '#ffd23f', 12, 2, 1, 18); rect(g, D, 2, 4, 20, 3); rect(g, '#ffd23f', 3, 5, 18, 1); for (const x of [5, 19]) { line(g, '#c9ced8', x, 6, x - 4, 14); line(g, '#c9ced8', x, 6, x + 4, 14); oval(g, D, x, 15, 5, 3); oval(g, '#c98a1c', x, 15, 4, 2); } rect(g, D, 6, 20, 13, 4); rect(g, '#c98a1c', 7, 21, 11, 2); },
  string(g) { oval(g, D, 12, 12, 10); oval(g, '#ffd23f', 12, 12, 9); oval(g, D, 12, 12, 7); oval(g, '#1a1822', 12, 12, 6); oval(g, '#c9ced8', 12, 12, 4); oval(g, '#1a1822', 12, 12, 3); line(g, '#ffd23f', 12, 3, 22, 1); },
  pedal(g) { rect(g, D, 4, 1, 16, 22); rect(g, '#ff6a1a', 5, 2, 14, 20); oval(g, D, 8, 6, 2); oval(g, D, 15, 6, 2); rect(g, '#fff', 8, 4, 1, 2); rect(g, '#fff', 16, 5, 1, 1); rect(g, '#7dff6a', 11, 10, 2, 2); oval(g, D, 12, 17, 4); oval(g, '#c9ced8', 12, 17, 3); },
  squeal(g) { oval(g, D, 12, 13, 10, 9); oval(g, '#ff9ab5', 12, 13, 9, 8); poly(g, D, [[3, 2], [10, 5], [4, 11]]); poly(g, D, [[21, 2], [14, 5], [20, 11]]); poly(g, '#ff7a9c', [[4, 4], [8, 6], [5, 9]]); poly(g, '#ff7a9c', [[20, 4], [16, 6], [19, 9]]); rect(g, D, 7, 9, 2, 3); rect(g, D, 15, 9, 2, 3); oval(g, D, 12, 16, 4, 3); oval(g, '#ff7a9c', 12, 16, 3, 2); rect(g, D, 10, 15, 1, 2); rect(g, D, 13, 15, 1, 2); },
  drums(g) { oval(g, D, 12, 13, 10); oval(g, '#94a3b8', 12, 13, 9); oval(g, '#f2efe6', 12, 13, 8); mark(g, 12, 13, 0.6, '#ff549c'); line(g, '#fde68a', 1, 1, 9, 9, 2); line(g, '#fde68a', 22, 1, 15, 8, 2); },
  umlaut(g) { rect(g, D, 3, 1, 18, 22); rect(g, '#c2202f', 5, 2, 5, 5); rect(g, '#c2202f', 14, 2, 5, 5); oval(g, '#f2efe6', 12, 15, 7, 7); oval(g, D, 12, 15, 3, 4); },
  paint(g) { oval(g, D, 12, 12, 10, 11); oval(g, '#f2f3f5', 12, 12, 9, 10); poly(g, D, [[4, 7], [11, 10], [9, 17], [6, 13]]); poly(g, D, [[20, 7], [13, 10], [15, 17], [18, 13]]); rect(g, '#fff', 7, 10, 2, 1); rect(g, '#fff', 15, 10, 2, 1); rect(g, D, 8, 19, 8, 1); rect(g, D, 7, 18); rect(g, D, 16, 18); },
  smoke(g) { rect(g, D, 1, 14, 12, 9); rect(g, '#4a4d5a', 2, 15, 10, 7); rect(g, '#ff4d6d', 4, 17, 2, 2); rect(g, D, 12, 16, 3, 4); for (const [x, y, r] of [[17, 17, 3], [19, 11, 4], [13, 7, 4], [18, 4, 3], [8, 9, 3]]) oval(g, '#c9ced8', x, y, r); },
  fire(g) { poly(g, D, [[12, 0], [18, 8], [21, 7], [22, 16], [17, 23], [7, 23], [2, 16], [4, 9], [8, 11]]); poly(g, '#ff5a1f', [[12, 3], [17, 10], [20, 10], [20, 16], [16, 22], [8, 22], [4, 16], [5, 12], [9, 14]]); poly(g, '#ffd23f', [[12, 11], [16, 17], [13, 22], [10, 22], [8, 17]]); },
  pick(g) { poly(g, D, smooth([[2, 4], [12, 0], [22, 4], [19, 15], [12, 24], [5, 15]], 4)); poly(g, '#ffd23f', smooth([[4, 5], [12, 2], [20, 5], [17, 14], [12, 21], [7, 14]], 4)); rect(g, '#fff4c0', 8, 5, 4, 2); mark(g, 12, 10, 0.4, '#7a4a00'); },
  stick(g) { line(g, D, 3, 21, 19, 5, 5); oval(g, D, 19, 5, 4); line(g, '#ffd23f', 3, 21, 18, 6, 3); line(g, '#fff4c0', 5, 18, 16, 7, 1); oval(g, '#ffe98a', 19, 5, 3); rect(g, '#fff', 18, 3, 2, 2); line(g, '#c98a1c', 5, 21, 8, 18, 1); },
  diamond(g) { line(g, D, 2, 22, 15, 9, 5); line(g, '#5fc4f4', 2, 22, 14, 10, 3); line(g, '#eafcff', 4, 19, 12, 11, 1); poly(g, D, [[16, 0], [22, 0], [24, 6], [17, 15], [9, 7], [11, 1]]); poly(g, '#8fe8ff', [[13, 2], [21, 2], [23, 6], [17, 13], [11, 7]]); poly(g, '#eafcff', [[13, 2], [17, 2], [15, 6], [11, 6]]); poly(g, '#3f9ad8', [[19, 7], [23, 7], [17, 13]]); rect(g, '#fff', 3, 3, 1, 5); rect(g, '#fff', 1, 5, 5, 1); rect(g, '#fff', 20, 18, 1, 3); rect(g, '#fff', 19, 19, 3, 1); },
  pit(g) { oval(g, D, 12, 12, 11); oval(g, '#2f7a3a', 12, 12, 10); oval(g, D, 12, 12, 6); oval(g, '#7dff6a', 12, 12, 2); for (const [x, y, u, v] of [[12, 1, 18, 4], [23, 12, 20, 18], [12, 23, 6, 20], [1, 12, 4, 6]]) { line(g, '#b8ff9a', x, y, u, v, 2); } rect(g, '#b8ff9a', 17, 5, 3, 3); rect(g, '#b8ff9a', 17, 17, 3, 3); rect(g, '#b8ff9a', 4, 17, 3, 3); rect(g, '#b8ff9a', 4, 4, 3, 3); },
  star(g) { poly(g, D, [[12, 0], [16, 7], [24, 9], [18, 15], [20, 23], [12, 19], [4, 23], [6, 15], [0, 9], [8, 7]]); poly(g, '#ffd23f', [[12, 3], [15, 9], [21, 10], [16, 14], [18, 20], [12, 17], [6, 20], [8, 14], [3, 10], [9, 9]]); rect(g, '#fff4c0', 10, 8, 3, 2); },
  ear(g) { poly(g, D, smooth([[7, 3], [16, 1], [21, 8], [17, 16], [13, 23], [7, 21], [8, 14], [4, 10]], 4)); poly(g, '#f0c8a4', smooth([[8, 5], [15, 3], [19, 8], [15, 15], [12, 21], [9, 19], [10, 13], [6, 10]], 4)); oval(g, '#c98a6a', 13, 8, 3); oval(g, D, 12, 11, 3); oval(g, '#ffb02a', 12, 11, 2); },
  ufo(g) { poly(g, '#7dff6a', [[8, 14], [16, 14], [21, 24], [3, 24]]); oval(g, D, 12, 7, 6, 6); oval(g, '#9fe8ff', 12, 7, 5, 5); oval(g, D, 12, 11, 11, 4); oval(g, '#8a8f9a', 12, 11, 10, 3); for (const x of [4, 9, 14, 19]) rect(g, '#ff4d8d', x, 11, 2, 1); rect(g, '#2f9a3a', 10, 5, 4, 4); rect(g, D, 10, 6); rect(g, D, 13, 6); },
  vest(g) { poly(g, D, [[5, 1], [9, 3], [15, 3], [19, 1], [22, 9], [20, 23], [4, 23], [2, 9]]); poly(g, '#3f5f8f', [[6, 3], [11, 8], [11, 22], [5, 22], [3, 9]]); poly(g, '#3f5f8f', [[18, 3], [13, 8], [13, 22], [19, 22], [21, 9]]); rect(g, '#c2202f', 5, 10, 4, 3); rect(g, '#ffd23f', 15, 10, 4, 3); rect(g, '#f2efe6', 5, 15, 5, 4); rect(g, '#7dff6a', 14, 15, 5, 4); },
  cup(g) { rect(g, D, 5, 1, 14, 12); rect(g, D, 1, 3, 22, 7); rect(g, '#ffd23f', 6, 2, 12, 10); rect(g, '#ffd23f', 2, 4, 3, 4); rect(g, '#ffd23f', 19, 4, 3, 4); rect(g, '#fff4c0', 7, 3, 2, 7); rect(g, D, 9, 12, 6, 7); rect(g, '#c98a1c', 10, 12, 4, 6); rect(g, D, 5, 18, 14, 5); rect(g, '#c98a1c', 6, 19, 12, 3); },
  horns(g) { rect(g, D, 4, 1, 5, 14); rect(g, D, 16, 1, 5, 14); rect(g, D, 4, 10, 17, 13); rect(g, '#f0c8a4', 5, 2, 3, 13); rect(g, '#f0c8a4', 17, 2, 3, 13); rect(g, '#f0c8a4', 5, 11, 15, 11); rect(g, D, 9, 10, 1, 6); rect(g, D, 12, 10, 1, 6); rect(g, D, 16, 10, 1, 6); rect(g, D, 7, 17, 9, 1); rect(g, '#17171c', 5, 20, 15, 3); rect(g, '#c9ced8', 7, 21, 1, 1); rect(g, '#c9ced8', 12, 21, 1, 1); rect(g, '#c9ced8', 17, 21, 1, 1); },
};
// The mouse on the stage: a big plectrum that points like an arrow, with a white rim so that it
// stands out on every backdrop. `k` is how many real dots there are to a dot of the page.
export const TIP = 4; // where in the picture it points, in page dots
export function plectrum(tint, k) {
  const [c, g] = sheet(26, 26); const o = [12.5, 12.5]; const shape = (s, at = 0) => smooth([[1, 1], [11, 2.6], [20, 6], [23.4, 10.6], [20.4, 20.4], [10.6, 23.4], [6, 20], [2.6, 11]].map(([x, y]) => [o[0] + (x - o[0]) * s + at, o[1] + (y - o[1]) * s + at]), 5);
  poly(g, D, shape(1.09)); poly(g, '#fff', shape(0.98)); poly(g, D, shape(0.74, 0.6)); poly(g, tint, shape(0.66, 0.7)); rect(g, D, 0, 0, 4, 4); rect(g, '#fff', 1, 1, 4, 4); mark(g, 14, 14, 0.5, D);
  const [big, b] = sheet(56 * k, 56 * k); b.imageSmoothingEnabled = false; b.shadowColor = '#000'; b.shadowBlur = 6 * k; b.drawImage(c, 0, 0, 52 * k, 52 * k); return big.toDataURL();
}
// A black cat on its way across the stage with a golden pick in its mouth. f is the step.
export function prowl(g, f) {
  const fur = '#3a3448'; g.clearRect(0, 0, 24, 24);
  const legs = f ? [[4, 2], [7, 7], [13, 11], [16, 17]] : [[4, 5], [7, 5], [13, 14], [16, 14]];
  for (const [c, w] of [[D, 4], [fur, 2]]) { line(g, c, 4, 11, 1, 7, w); line(g, c, 1, 7, 3, 2, w); for (const [a, b] of legs) line(g, c, a + 1, 15, b + 1, 21, w); }
  rect(g, D, 2, 9, 17, 9); rect(g, fur, 3, 10, 15, 7); rect(g, '#544c68', 4, 10, 12, 1); for (const [a, b] of legs) line(g, fur, a + 1, 15, b + 1, 21, 2);
  poly(g, D, [[14, 3], [17, 5], [20, 5], [23, 3], [24, 13], [14, 13]]); rect(g, fur, 15, 6, 8, 6); rect(g, fur, 15, 4, 2, 2); rect(g, fur, 21, 4, 2, 2); rect(g, '#c8ff5a', 17, 8, 2, 2); rect(g, '#c8ff5a', 21, 8, 2, 2); rect(g, D, 18, 8, 1, 2); rect(g, D, 22, 8, 1, 2);
  poly(g, D, [[15, 11], [24, 11], [19, 20]]); poly(g, '#ffd23f', [[16, 12], [23, 12], [19, 18]]); rect(g, '#fff4c0', 18, 12, 2, 1);
}
export function icon(name) {
  const [c, g] = sheet(24, 24);
  ICONS[name](g);
  return c;
}
