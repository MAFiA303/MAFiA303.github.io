// Pixel drawing: shapes with hard edges, shop icons, guitars and guitar heroes.

import { drawLine, KICK_LOGO_ART, KICK_LOGO_PALETTE } from './drummer.js?v=25';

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
export function smooth(pts, n = 6) {
  const out = []; const k = pts.length;
  for (let i = 0; i < k; i += 1) {
    const [a, b, c, d] = [pts[(i + k - 1) % k], pts[i], pts[(i + 1) % k], pts[(i + 2) % k]];
    for (let j = 0; j < n; j += 1) {
      const t = j / n; const u = t * t; const v = u * t;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * v)));
    }
  }
  return out;
}
export function sheet(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d')]; }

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

/* ---------- Guitars. The bridge is at 0,0 and the neck runs off to the left. ---------- */

const mirror = (pts) => [...pts, ...[...pts].reverse().map(([x, y]) => [x, -y])];
const BODIES = {
  super: smooth([[-33, -7], [-45, -18], [-39, -23], [-26, -17], [-12, -16], [4, -20], [20, -22], [31, -13], [33, 1], [30, 15], [18, 23], [2, 20], [-12, 15], [-24, 17], [-35, 21], [-37, 15], [-28, 7]]),
  tele: smooth([[-31, -7], [-32, -14], [-23, -20], [-10, -16], [5, -18], [21, -22], [32, -13], [34, 0], [32, 14], [20, 22], [4, 18], [-10, 15], [-21, 18], [-33, 20], [-36, 14], [-27, 8]]),
  single: smooth([[-27, -8], [-28, -17], [-17, -20], [-4, -16], [8, -20], [24, -23], [34, -11], [34, 11], [24, 23], [8, 20], [-6, 15], [-18, 18], [-31, 17], [-33, 10], [-24, 7]]),
  sg: smooth([[-30, -6], [-43, -18], [-33, -19], [-20, -14], [4, -16], [22, -21], [33, -12], [34, 0], [33, 12], [22, 21], [4, 16], [-20, 14], [-33, 19], [-42, 17], [-28, 6]]),
  v: mirror([[-30, -7], [-18, -10], [36, -36], [42, -28], [15, -1]]),
  explorer: [[-28, -7], [-30, -13], [-43, -28], [-31, -32], [4, -18], [40, -28], [47, -20], [30, 2], [45, 23], [36, 31], [0, 18], [-22, 20], [-28, 7]],
  bat: [[-30, -7], [-38, -16], [-49, -31], [-34, -25], [-18, -17], [2, -18], [25, -31], [33, -25], [28, -8], [31, 6], [40, 27], [27, 25], [6, 18], [-14, 17], [-31, 26], [-45, 30], [-34, 14], [-28, 7]],
  axe: mirror([[-27, -6], [-14, -9], [-8, -22], [-12, -36], [8, -31], [28, -37], [25, -20], [20, -8], [34, -5]]),
  headless: smooth([[-30, -7], [-46, -16], [-44, -24], [-30, -20], [-13, -14], [6, -17], [24, -24], [36, -20], [29, -8], [25, 1], [31, 11], [38, 22], [26, 25], [8, 18], [-8, 13], [-20, 17], [-34, 23], [-40, 16], [-28, 7]]),
};
const HEADS = {
  inline: [[-103, -4], [-106, -8], [-126, -9], [-130, -4], [-124, 1], [-108, 5], [-103, 4]],
  point: [[-103, -4], [-108, -7], [-134, -12], [-126, -2], [-112, 7], [-103, 4]],
  three: mirror([[-103, -4], [-107, -8], [-126, -9], [-127, -4]]),
  vee: mirror([[-103, -4], [-107, -7], [-131, -10], [-122, -1]]),
  none: mirror([[-103, -4], [-107, -4], [-107, -1]]),
};

// Draws one guitar on its own canvas and says where the strings run.
export function makeGuitar({ shape = 'super', head = 'inline', body, edge, shine, neck = '#2a1c18', dots = '#d9d2c4', metal = '#c9ced8', stripes, plate, burst }, size, angle, count) {
  const cos = Math.cos(angle) * size; const sin = Math.sin(angle) * size;
  const W = Math.ceil(200 * size); const H = Math.ceil(150 * size); const ox = W * 0.7; const oy = H * 0.52;
  const [c, g] = sheet(W, H);
  const at = ([x, y]) => [ox + x * cos - y * sin, oy + x * sin + y * cos];
  const fill = (colour, pts) => poly(g, colour, pts.map(at));
  const box = (colour, x, y, w, h) => fill(colour, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const scaled = (pts, k, dx = 0, dy = 0) => { const mx = -2; return pts.map(([x, y]) => [mx + (x - mx) * k + dx, y * k + dy]); };
  if (shape === 'octopus') {
    KICK_LOGO_ART.forEach((row, r) => [...row].forEach((ch, q) => { if (ch !== '.') box('#0a0610', -38 + q * 3.7 - 1.3, (r - 9.5) * 3.7 - 1.3, 6.4, 6.4); }));
    KICK_LOGO_ART.forEach((row, r) => [...row].forEach((ch, q) => { if (ch !== '.') box(KICK_LOGO_PALETTE[ch], -38 + q * 3.7, (r - 9.5) * 3.7, 4.1, 4.1); }));
  } else {
    const o = BODIES[shape];
    fill('#07060a', scaled(o, 1.06)); fill(edge, o); fill(body, scaled(o, 0.93));
    if (burst) fill(burst, scaled(o, 0.66));
    if (stripes) for (const y of [-15, -11, -8, 8, 11, 15]) box(stripes, -24, y - 0.7, 50, 1.4);
    if (plate) fill(plate, [[-14, 7], [10, 7], [22, 14], [6, 18], [-12, 13]]);
    fill(shine, scaled(o, 0.93).slice(2, 5).concat(scaled(o, 0.84).slice(2, 5).reverse()));
  }
  // Neck, frets, headstock
  const nw = 4.2 + Math.max(0, count - 6) * 0.5;
  box('#07060a', -105, -nw - 1.3, 84, nw * 2 + 2.6);
  const hd = HEADS[head]; fill('#07060a', hd.map(([x, y]) => [x + (x < -110 ? -1.4 : 0), y * 1.18])); fill(shape === 'octopus' ? '#6420d8' : edge, hd);
  box(neck, -104, -nw, 82, nw * 2);
  for (let i = 1, x = 0; i < 20; i += 1) { x = 103 * (1 - 2 ** (-i / 12)); box(metal, -103 + x, -nw, 0.9, nw * 2); if ([3, 5, 7, 9, 12, 15, 17].includes(i)) { const px = -103 + 103 * (1 - 2 ** (-(i - 0.5) / 12)); box(dots, px - 0.4, -1.3, 2.4, 2.6); } }
  box('#efeadd', -104, -nw, 1.6, nw * 2);
  if (head !== 'none') for (let i = 0; i < Math.min(8, count); i += 1) box(metal, -110 - i * 2.5, head === 'inline' || head === 'point' ? -10 - i * 0.3 : i % 2 ? 8 : -10, 1.7, 2.6);
  // Pickups, bridge, knobs
  const sp = nw * 1.05 + 1.2;
  for (const x of [-18, -5]) { box('#07060a', x - 0.8, -sp - 0.8, 8.2, sp * 2 + 1.6); box('#26232c', x, -sp, 6.6, sp * 2); box(metal, x + 1.4, -sp + 1, 1.1, sp * 2 - 2); box(metal, x + 4.2, -sp + 1, 1.1, sp * 2 - 2); }
  box('#07060a', 5, -sp - 0.5, 7, sp * 2 + 1); box(metal, 6, -sp, 5, sp * 2);
  if (shape !== 'octopus') { box('#07060a', 14, 10, 4.6, 4.6); box(metal, 15, 11, 2.6, 2.6); box('#07060a', 22, 7, 4.6, 4.6); box(metal, 23, 8, 2.6, 2.6); }
  const strings = Array.from({ length: count }, (_, i) => {
    const k = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; const w = nw * 0.82;
    return { a: at([-103, k * w]).map((v, j) => v - [ox, oy][j]), b: at([8, k * (w + 0.9)]).map((v, j) => v - [ox, oy][j]) };
  });
  return { c, ox, oy, strings, pick: at([-10, 0]).map((v, j) => v - [ox, oy][j]) };
}

/* ---------- Guitar heroes: kind little caricatures ---------- */

const DEVIN = { hair: '#c9b48c', cut: 'bald', beard: '#a98d5e', beardLen: 2 };
const LOOKS = {
  // Orphic
  saad: { lefty: true, hair: '#1f1714', cut: 'curly', grey: '#46332a', half: ['#128a5c', '#35c98a'], shirt: '#2a2831', pendant: true, tongue: true, axe: ['bat', '#c98a1c', '#14100a'], skin: '#ecbf98' },
  sharkas: { hair: '#17110f', cut: 'short', beard: '#17110f', beardLen: 3, fur: '#3d3531', shirt: '#24232b', coat: true, lantern: true, axe: ['explorer', '#7d2f1c', '#ffce6a'], skin: '#e6b48c' },
  clem: { hair: '#2a1a16', cut: 'curly', grey: '#5c3a2c', shirt: '#2c2433', dress: '#54455e', lips: '#8a2438', pendant: true, mic: true, skin: '#efc6a2' },
  bursheh: { hair: '#1f1815', cut: 'tied', bun: '#43352d', beard: '#1d1613', beardLen: 7, flowing: '#7c736a', shirt: '#434a5c', vest: '#5a7399', bass: true, axe: ['super', '#6a4228'], skin: '#e6b48c' },
  qais: { hair: '#241a16', cut: 'short', crop: '#3d2d25', beard: '#241a16', beardLen: 0, shirt: '#1b1b22', skin: '#e2ae84' },
  // Between the Buried and Me
  tommy: { hair: '#4a3222', cut: 'short', beard: '#4a3222', beardLen: 3, shirt: '#26242c', badge: '#8f95a6', keys: '#2a2c38' },
  paul: { hair: '#77706a', cut: 'slick', beard: '#77706a', beardLen: 1, shirt: '#2a2c34', bare: true, axe: ['super', '#eceaf0'] },
  dan: { hair: '#3a2a20', cut: 'short', beard: '#3a2a20', cutBeard: 'tache', shirt: '#3f5a3a', bass: true, axe: ['super', '#34343c'] },
  // Immortal
  abbath: { hair: '#0d0d12', cut: 'long', paint: true, shirt: '#121218', spikes: true, axe: ['v', '#20222c'], skin: '#eef0f2' },
  apollyon: { hair: '#17131a', cut: 'long', puff: true, paint: true, shirt: '#1c1b22', spikes: true, bass: true, axe: ['explorer', '#2a2c38'], skin: '#eef0f2' },
  // Devin Townsend, several times
  devin: { ...DEVIN, shirt: '#8a5cff', coffee: true, axe: ['v', '#ff7ad9'] },
  devin2: { ...DEVIN, shirt: '#2f8f8a', mic: true }, devin3: { ...DEVIN, shirt: '#c98a2a', bass: true, axe: ['super', '#4ce3e8'] }, devin4: { ...DEVIN, shirt: '#b03a6a', keys: '#e8e4da' },
  // Meshuggah
  jens: { hair: '#3a2c22', cut: 'bald', beard: '#3a2c22', beardLen: 1, shirt: '#1d1d24', mic: true },
  fredrik: { hair: '#a19c94', cut: 'slick', beard: '#e4e1da', beardLen: 6, shirt: '#1d1d24', bare: true, axe: ['explorer', '#8a8258'] },
  marten: { hair: '#2a1c16', cut: 'long', puff: true, beard: '#9a948c', beardLen: 2, shirt: '#1d1d24', bare: true, axe: ['super', '#4a4850'] },
  dick: { hair: '#7a5a3a', cut: 'short', beard: '#6a4528', beardLen: 3, shirt: '#1d1d24', bare: true, bass: true, axe: ['explorer', '#2a2a32'] },
  // Opeth
  mikael: { hair: '#6a4a2e', cut: 'long', puff: true, beard: '#6a4a2e', cutBeard: 'tache', shades: true, shirt: '#1d1b20', axe: ['single', '#8ac23a'] },
  akesson: { hair: '#5a3626', cut: 'long', puff: true, shirt: '#1d1d24', axe: ['single', '#b05a22'] },
  mendez: { hair: '#2a2220', cut: 'bald', beard: '#2a2220', beardLen: 1, shirt: '#1d1d24', bare: true, bass: true, axe: ['super', '#eceaf0'], skin: '#dba67c' },
  svalberg: { hair: '#9a7650', cut: 'long', beard: '#9a7650', beardLen: 1, shirt: '#26242c', badge: '#b9b2a4', keys: '#b8262e' },
  // Gojira
  joe: { hair: '#1f1714', cut: 'slick', beard: '#4a3a30', cutBeard: 'handle', shirt: '#1d1d24', badge: '#eceae4', bare: true, axe: ['tele', '#eceaf0'] },
  christian: { hair: '#2a1d16', cut: 'long', beard: '#3a2a20', beardLen: 2, shirt: '#24262e', badge: '#6a7a8a', bare: true, axe: ['v', '#34343e'] },
  jeanmi: { hair: '#17110f', cut: 'short', beard: '#17110f', beardLen: 2, shirt: '#1d1d24', bare: true, bass: true, axe: ['super', '#efece2'] },
  // Dream Theater
  john: { hair: '#1c1512', cut: 'long', beard: '#1c1512', beardLen: 8, shirt: '#3a2a20', buff: true, axe: ['super', '#dfe0ea'], skin: '#e0ae86' },
  labrie: { hair: '#a8845a', cut: 'long', beard: '#8a6a48', beardLen: 1, shirt: '#1d1d24', badge: '#d8c9a4', ink: true, mic: true },
  myung: { hair: '#1a1414', cut: 'long', shirt: '#1d1d24', bare: true, bass: true, axe: ['super', '#d8362e'], skin: '#ecc39a' },
  rudess: { hair: '#eceae4', cut: 'bald', beard: '#eceae4', beardLen: 7, glasses: true, shirt: '#1d1d24', keys: '#26262e' },
  // Megadeth
  dave: { hair: '#d9743a', cut: 'long', wave: true, puff: true, shirt: '#1d1d24', axe: ['v', '#d98a2a'] },
  teemu: { hair: '#3a261c', cut: 'long', shirt: '#22222a', axe: ['explorer', '#2a6ab0'] },
  lomenzo: { hair: '#c4b698', cut: 'long', puff: true, beard: '#c4b698', beardLen: 4, shirt: '#1d1d24', badge: '#c2202f', bare: true, bass: true, axe: ['super', '#8a7a5a'] },
  // Avenged Sevenfold
  shadows: { hair: '#17110f', cut: 'short', cap: '#1d1d26', shades: true, shirt: '#3a3f5c', check: '#5a6290', ink: true, mic: true },
  syn: { hair: '#17100e', cut: 'spikes', shirt: '#5a2a2c', axe: ['bat', '#1d1a1c', '#c9a24a'] },
  zacky: { lefty: true, hair: '#17110f', cut: 'slick', shirt: '#22242c', ink: true, axe: ['single', '#26364a'] },
  johnny: { hair: '#17110f', cut: 'mohawk', shirt: '#2a2a32', badge: '#c9ced8', ink: true, bass: true, axe: ['super', '#d98a2a'] },
  // Iron Maiden
  bruce: { hair: '#b4aca2', cut: 'slick', shirt: '#23242e', mic: true },
  steve: { hair: '#7a5236', cut: 'long', puff: true, shirt: '#1d1d24', bare: true, bass: true, axe: ['super', '#f2f0ea'] },
  murray: { hair: '#c9b48c', cut: 'long', puff: true, shirt: '#3a3560', bare: true, axe: ['super', '#a4b0e0'] },
  adrian: { hair: '#4a3428', cut: 'long', beard: '#6a5444', beardLen: 1, band: '#3f3f4c', shirt: '#1d1d24', bare: true, axe: ['super', '#4a7ab8'] },
  janick: { hair: '#efe4c6', cut: 'long', puff: true, shirt: '#1d1d24', badge: '#3a8ac0', bare: true, axe: ['super', '#3a5a8a'] },
  // Black Sabbath, as they started
  ozzy: { hair: '#2f201a', cut: 'long', shirt: '#33243a', cross: true, mic: true },
  tony: { lefty: true, hair: '#15110f', cut: 'long', puff: true, beard: '#15110f', cutBeard: 'tache', shirt: '#17151c', cross: true, axe: ['sg', '#7a1420'] },
  geezer: { hair: '#3a261c', cut: 'long', puff: true, beard: '#3a261c', cutBeard: 'handle', shirt: '#5a3a24', bass: true, axe: ['super', '#d29a34'] },
  // Metallica
  james: { hair: '#a8a296', cut: 'slick', beard: '#a8a296', cutBeard: 'handle', shirt: '#17171c', vest: '#2f4668', axe: ['explorer', '#f2efe6'], ink: true },
  kirk: { hair: '#3a3032', cut: 'curly', grey: '#8a8284', shirt: '#23222c', axe: ['single', '#e0a52a'], skin: '#d9a273' },
  rob: { hair: '#17110f', cut: 'tied', beard: '#2a2220', beardLen: 1, shirt: '#1d1d24', badge: '#eceae4', bare: true, bass: true, axe: ['super', '#3a9a5a'], skin: '#c98f64' },
};

function headOf(g, x, y, k, { face, t = 0 }) {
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
export function hero(g, id, x, y, pose = {}) {
  x = Math.round(x);
  if (LOOKS[id].lefty) { figure(g, id, x, y, pose); return; }
  g.save(); g.translate(x * 2, 0); g.scale(-1, 1); figure(g, id, x, y, pose); g.restore();
}
function figure(g, id, x, y, { strum = 0, nod = 0, face = false, t = 0, step = 0 }) {
  const k = LOOKS[id]; const dark = '#0b0910'; const skin = k.skin || '#f0c8a4';
  y = Math.round(y); const up = Math.round(nod);
  const wide = k.buff ? 2 : 0;
  rect(g, dark, x - 8 - step, y - 14, 7, 14); rect(g, dark, x + 1 + step, y - 14, 7, 14);
  rect(g, '#1d1f2c', x - 7 - step, y - 14, 5, 11); rect(g, '#1d1f2c', x + 2 + step, y - 14, 5, 11); rect(g, '#e8e4da', x - 8 - step, y - 2, 6, 1); rect(g, '#e8e4da', x + 2 + step, y - 2, 6, 1);
  headOf(g, x, y - 43 + up, k, { face, t });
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
    const ky = y - 18; const play = Math.round(Math.sin(strum) * 4); const other = Math.round(Math.sin(strum * 1.3 + 2) * 4);
    line(g, dark, x - 11, ky + 5, x + 9, y - 1, 2); line(g, dark, x + 11, ky + 5, x - 9, y - 1, 2);
    line(g, sleeve, x - 9, top + 3, x - 9 + other, ky - 2, 3); line(g, sleeve, x + 9, top + 3, x + 7 + play, ky - 2, 3);
    rect(g, dark, x - 18, ky - 1, 36, 8); rect(g, k.keys, x - 17, ky, 34, 6); rect(g, '#f4f2ea', x - 15, ky + 1, 30, 3); for (let i = 0; i < 10; i += 1) if (i % 7 !== 2 && i % 7 !== 6) rect(g, dark, x - 13 + i * 3, ky + 1, 1, 2);
    rect(g, skin, x - 11 + other, ky - 2, 4, 3); rect(g, skin, x + 6 + play, ky - 2, 4, 3); return;
  }
  if (k.mic) {
    const fist = Math.round(Math.sin(strum * 0.5) * 3);
    line(g, sleeve, x + 9, top + 4, x + 11, top + 1, 3); rect(g, skin, x + 6, top - 1, 5, 4); rect(g, dark, x + 2, top - 4, 5, 5); rect(g, '#c9ced8', x + 3, top - 3, 3, 3);
    line(g, sleeve, x - 9, top + 3, x - 15, top - 1 + fist, 3); rect(g, skin, x - 18, top - 4 + fist, 4, 4); return;
  }
  if (k.lantern) { rect(g, '#9aa0ac', x + 15, y - 31, 1, 31); rect(g, '#9aa0ac', x + 11, y - 1, 9, 1); line(g, '#9aa0ac', x + 15, y - 30, x + 8, y - 31); rect(g, dark, x + 4, y - 33, 5, 4); rect(g, '#c9ced8', x + 5, y - 32, 3, 2); } // his microphone
  // Guitar and arms
  const [shape, colour, stripe] = k.axe; const gy = y - 15;
  const nx = x - (k.bass ? 21 : 15); const ny = gy - (k.bass ? 13 : 10); // a bass has a longer neck
  line(g, dark, x + 5, gy, nx, ny, 3); line(g, '#5a3a26', x + 5, gy, nx, ny, 2); rect(g, colour, nx - 3, ny - 3, 4, 4);
  if (shape === 'v' || shape === 'bat') { poly(g, dark, [[x - 1, gy - 4], [x + 15, gy - 8], [x + 8, gy + 1], [x + 14, gy + 9], [x - 1, gy + 4]]); poly(g, colour, [[x, gy - 3], [x + 13, gy - 6], [x + 7, gy + 1], [x + 12, gy + 7], [x, gy + 3]]); } else if (shape === 'explorer') { poly(g, dark, [[x - 4, gy - 8], [x + 4, gy - 4], [x + 15, gy - 5], [x + 9, gy + 9], [x - 2, gy + 5]]); poly(g, colour, [[x - 3, gy - 6], [x + 4, gy - 3], [x + 13, gy - 4], [x + 8, gy + 7], [x - 1, gy + 4]]); } else { oval(g, dark, x + 5, gy + 1, 8, 6); oval(g, colour, x + 5, gy + 1, 7, 5); rect(g, dark, x + 3, gy - 6, 3, 2); }
  if (stripe) { rect(g, stripe, x + 1, gy - 2, 10, 1); rect(g, stripe, x + 1, gy + 2, 10, 1); }
  rect(g, '#c9ced8', x + 3, gy - 1, 1, 4); rect(g, '#c9ced8', x + 6, gy - 1, 1, 4);
  const hand = Math.round(Math.sin(strum) * 3);
  line(g, k.vest || sleeve, x + 9 + wide, top + 3, x + 6, gy + hand, 3); rect(g, skin, x + 4, gy + hand - 1, 4, 3);
  line(g, sleeve, x - 9 - wide, top + 3, x - 11, gy - 7, 3); rect(g, skin, x - 13 + (Math.round(Math.sin(strum * 1.7)) || 0), gy - 11, 4, 4);
  if (k.lantern) {
    const lx = nx - 2 + Math.round(Math.sin(t * 2) * 1.5); const ly = ny + 11; line(g, '#c9ced8', nx - 2, ny, lx, ly - 5);
    for (let i = 3; i; i -= 1) { g.globalAlpha = 0.13; oval(g, '#ffce6a', lx, ly, i * 7); } g.globalAlpha = 1;
    rect(g, dark, lx - 4, ly - 5, 9, 12); rect(g, '#8d8672', lx - 3, ly - 4, 7, 2); rect(g, '#ffce6a', lx - 3, ly - 2, 7, 6); rect(g, '#fff6d8', lx - 1, ly - 1, 3, 4); rect(g, '#8d8672', lx - 3, ly + 4, 7, 2);
  }
  if (k.ink) { rect(g, '#4a6a8a', x - 10, top + 6, 2, 3); }
  if (k.coffee) { rect(g, dark, x - 16, y - 7, 6, 7); rect(g, '#fff', x - 15, y - 6, 4, 5); rect(g, '#5a3420', x - 15, y - 6, 4, 1); }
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
  cat(g) { poly(g, D, [[2, 0], [9, 5], [15, 5], [22, 0], [23, 13], [18, 21], [6, 21], [1, 13]]); poly(g, '#2b2735', [[3, 3], [8, 7], [16, 7], [21, 3], [22, 13], [17, 20], [7, 20], [2, 13]]); for (const x of [6, 14]) { rect(g, '#c8ff5a', x, 10, 4, 3); rect(g, D, x + 2, 10, 1, 3); } rect(g, '#ff8aa8', 11, 14, 2, 1); poly(g, D, [[7, 15], [17, 15], [12, 24]]); poly(g, '#ffd23f', [[8, 16], [16, 16], [12, 23]]); rect(g, '#fff4c0', 10, 17, 2, 1); for (const y of [13, 16]) { rect(g, '#8a8496', 0, y, 4, 1); rect(g, '#8a8496', 20, y, 4, 1); } },
  foot(g) { rect(g, D, 3, 9, 18, 15); rect(g, '#3f7ab0', 4, 10, 16, 13); rect(g, '#ff4d6d', 11, 12, 2, 2); for (const x of [6, 16]) { rect(g, D, x, 12, 3, 3); rect(g, '#c9ced8', x + 1, 12, 1, 2); } oval(g, D, 12, 12, 5, 8); oval(g, '#cdb79c', 12, 12, 4, 7); rect(g, '#f2e6d4', 10, 14, 5, 4); rect(g, '#a08a70', 10, 16, 1, 3); rect(g, '#a08a70', 13, 16, 1, 3); rect(g, D, 9, 2, 7, 4); rect(g, '#ffd23f', 10, 3, 5, 2); oval(g, '#c9ced8', 12, 1, 2, 1); },
  friday(g) { rect(g, D, 1, 2, 22, 21); rect(g, '#f2ead6', 2, 3, 20, 19); rect(g, '#c2202f', 2, 3, 20, 5); for (const x of [6, 17]) { rect(g, D, x, 0, 2, 5); rect(g, '#c9ced8', x, 1, 1, 3); } for (const [n, x] of [[1, 5], [3, 13]]) [...{ 1: '26227', 3: '71317' }[n]].forEach((row, j) => { for (let q = 0; q < 3; q += 1) if (Number(row) & (4 >> q)) rect(g, '#17111a', x + q * 2, 10 + j * 2, 2, 2); }); },
  dice(g) { poly(g, D, [[0, 8], [9, 3], [14, 13], [5, 18]]); poly(g, '#c2202f', [[1, 8], [9, 4], [13, 13], [5, 17]]); for (const [x, y] of [[4, 9], [8, 7], [5, 12], [9, 10], [7, 15], [10, 13]]) rect(g, '#fff', x, y); rect(g, D, 10, 10, 14, 14); rect(g, '#f2efe6', 11, 11, 12, 12); for (const x of [13, 19]) for (const y of [12, 16, 20]) rect(g, D, x, y, 2, 2); },
  mirror(g) { rect(g, D, 9, 15, 6, 9); rect(g, '#c98a1c', 10, 16, 4, 7); oval(g, D, 12, 8, 9, 8); oval(g, '#ffd23f', 12, 8, 8, 7); oval(g, '#a8d8ea', 12, 8, 6, 5); line(g, D, 8, 4, 12, 8); line(g, D, 12, 8, 10, 13); line(g, D, 12, 8, 17, 6); line(g, D, 12, 8, 16, 11); rect(g, '#fff', 8, 6, 2, 1); rect(g, '#fff', 13, 4, 2, 1); },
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
  pit(g) { oval(g, D, 12, 12, 11); oval(g, '#2f7a3a', 12, 12, 10); oval(g, D, 12, 12, 6); oval(g, '#7dff6a', 12, 12, 2); for (const [x, y, u, v] of [[12, 1, 18, 4], [23, 12, 20, 18], [12, 23, 6, 20], [1, 12, 4, 6]]) { line(g, '#b8ff9a', x, y, u, v, 2); } rect(g, '#b8ff9a', 17, 5, 3, 3); rect(g, '#b8ff9a', 17, 17, 3, 3); rect(g, '#b8ff9a', 4, 17, 3, 3); rect(g, '#b8ff9a', 4, 4, 3, 3); },
  star(g) { poly(g, D, [[12, 0], [16, 7], [24, 9], [18, 15], [20, 23], [12, 19], [4, 23], [6, 15], [0, 9], [8, 7]]); poly(g, '#ffd23f', [[12, 3], [15, 9], [21, 10], [16, 14], [18, 20], [12, 17], [6, 20], [8, 14], [3, 10], [9, 9]]); rect(g, '#fff4c0', 10, 8, 3, 2); },
  ear(g) { poly(g, D, smooth([[7, 3], [16, 1], [21, 8], [17, 16], [13, 23], [7, 21], [8, 14], [4, 10]], 4)); poly(g, '#f0c8a4', smooth([[8, 5], [15, 3], [19, 8], [15, 15], [12, 21], [9, 19], [10, 13], [6, 10]], 4)); oval(g, '#c98a6a', 13, 8, 3); oval(g, D, 12, 11, 3); oval(g, '#ffb02a', 12, 11, 2); },
  ufo(g) { poly(g, '#7dff6a', [[8, 14], [16, 14], [21, 24], [3, 24]]); oval(g, D, 12, 7, 6, 6); oval(g, '#9fe8ff', 12, 7, 5, 5); oval(g, D, 12, 11, 11, 4); oval(g, '#8a8f9a', 12, 11, 10, 3); for (const x of [4, 9, 14, 19]) rect(g, '#ff4d8d', x, 11, 2, 1); rect(g, '#2f9a3a', 10, 5, 4, 4); rect(g, D, 10, 6); rect(g, D, 13, 6); },
  vest(g) { poly(g, D, [[5, 1], [9, 3], [15, 3], [19, 1], [22, 9], [20, 23], [4, 23], [2, 9]]); poly(g, '#3f5f8f', [[6, 3], [11, 8], [11, 22], [5, 22], [3, 9]]); poly(g, '#3f5f8f', [[18, 3], [13, 8], [13, 22], [19, 22], [21, 9]]); rect(g, '#c2202f', 5, 10, 4, 3); rect(g, '#ffd23f', 15, 10, 4, 3); rect(g, '#f2efe6', 5, 15, 5, 4); rect(g, '#7dff6a', 14, 15, 5, 4); },
  cup(g) { rect(g, D, 5, 1, 14, 12); rect(g, D, 1, 3, 22, 7); rect(g, '#ffd23f', 6, 2, 12, 10); rect(g, '#ffd23f', 2, 4, 3, 4); rect(g, '#ffd23f', 19, 4, 3, 4); rect(g, '#fff4c0', 7, 3, 2, 7); rect(g, D, 9, 12, 6, 7); rect(g, '#c98a1c', 10, 12, 4, 6); rect(g, D, 5, 18, 14, 5); rect(g, '#c98a1c', 6, 19, 12, 3); },
  horns(g) { rect(g, D, 4, 1, 5, 14); rect(g, D, 16, 1, 5, 14); rect(g, D, 4, 10, 17, 13); rect(g, '#f0c8a4', 5, 2, 3, 13); rect(g, '#f0c8a4', 17, 2, 3, 13); rect(g, '#f0c8a4', 5, 11, 15, 11); rect(g, D, 9, 10, 1, 6); rect(g, D, 12, 10, 1, 6); rect(g, D, 16, 10, 1, 6); rect(g, D, 7, 17, 9, 1); rect(g, '#17171c', 5, 20, 15, 3); rect(g, '#c9ced8', 7, 21, 1, 1); rect(g, '#c9ced8', 12, 21, 1, 1); rect(g, '#c9ced8', 17, 21, 1, 1); },
};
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
export const ICON_NAMES = Object.keys(ICONS);
