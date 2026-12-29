// The five horsemen. Four of them have horses.

import { rect, line, oval, poly } from './draw.js?v=29';
import { album } from './album.js?v=29';
import { drawVan } from './crowd.js?v=29';

const D = '#120405';
// White, red, black and pale, as it is written. What each of them carries is one of the five things.
const COATS = [['#ece6da', '#a89f94'], ['#c4281c', '#7a120d'], ['#2c2530', '#120d14'], ['#a9bd8c', '#66785a']];

// A gallop is sixteen pictures long, a turn of the wheels eight.
const ride = album(90);
// n is who, x and y are on the ground below them, and everybody faces right.
export function rider(g, n, x, y, size, t) {
  g.imageSmoothingEnabled = false; const turn = Math.PI * 2;
  if (n === 4) { const k = Math.floor((t * 14) / (Math.PI / 8)) % 8; g.drawImage(ride(`van ${k}`, 160, 72, (v) => { v.translate(52, 66); drawVan(v, '#8a1a12', (k * Math.PI) / 8); }), Math.round(x - 52 * size), Math.round(y - 66 * size - Math.abs(Math.sin(t * 13)) * 2), Math.round(160 * size), Math.round(72 * size)); return; }
  const k = Math.floor(((t * 11 + n * 1.7) / turn) * 16) % 16; if (size === 1) { horseman(g, n, Math.round(x), Math.round(y), size, (k / 16) * turn); return; } // the big ones pass only once
  const X = Math.ceil(64 * size); const Y = Math.ceil(134 * size);
  g.drawImage(ride(`${n} ${size} ${k}`, X * 2, Y + 8, (p) => horseman(p, n, X, Y, size, (k / 16) * turn)), Math.round(x) - X, Math.round(y) - Y);
}
function horseman(g, n, x, y, size, beat) {
  const bob = Math.sin(beat) * 3; const at = ([a, b]) => [x + a * size, y + (b + bob) * size]; const P = (c, ...pts) => poly(g, c, pts.map(at)); const L = (c, a, b, w) => line(g, c, ...at(a), ...at(b), Math.max(1, Math.round(w * size))); const [coat, shade] = COATS[n];
  const flick = (i) => Math.sin(beat * 2 + i * 2.1 + n) * 3;
  // Legs, tail and mane; the last two are on fire
  for (const [hx, q, c] of [[-17, 0.4, shade], [17, 2.4, shade], [-21, 0, coat], [22, 2, coat]]) { const a = Math.sin(beat + q) * 0.9; const knee = [hx + Math.sin(a) * 11, -20 + Math.cos(a) * 9]; const b = a - 0.5 - Math.cos(beat + q) * 0.5; const hoof = [knee[0] + Math.sin(b) * 11, knee[1] + Math.cos(b) * 10]; L(D, [hx, -24], knee, 6); L(D, knee, hoof, 5); L(c, [hx, -24], knee, 4); L(c, knee, hoof, 3); }
  P('#ff5a1f', [-26, -34], [-44, -40 + flick(1)], [-58, -30 + flick(2)], [-46, -30], [-54, -20 + flick(3)], [-30, -26]); P('#ffd23f', [-26, -33], [-42, -35 + flick(2)], [-32, -28]);
  P(D, [-30, -32], [-24, -39], [8, -38], [20, -44], [28, -60], [36, -67], [42, -61], [54, -51], [52, -44], [40, -44], [32, -32], [26, -20], [-20, -19], [-30, -24]); P(coat, [-27, -32], [-22, -37], [9, -36], [22, -42], [30, -58], [36, -63], [40, -59], [51, -50], [50, -46], [39, -46], [30, -33], [24, -22], [-18, -21], [-27, -25]); P(shade, [-26, -26], [24, -26], [22, -22], [-18, -21]);
  P('#ff5a1f', [34, -65], [28, -76 + flick(4)], [22, -62], [14, -66 + flick(5)], [16, -52], [6, -52 + flick(6)], [12, -40], [24, -46]); P('#ffd23f', [30, -62], [24, -66 + flick(5)], [18, -52], [14, -44], [23, -48]);
  L('#ffe14a', [40, -56], [41, -55], 3);
  // The rider: a cloak, a skull, and an arm in the air
  P(D, [-6, -36], [-26, -44 + flick(7)], [-20, -58 + flick(8)], [-6, -72], [8, -72], [14, -50], [10, -34]); P('#3a1216', [-4, -38], [-22, -46 + flick(7)], [-16, -57 + flick(8)], [-5, -69], [6, -69], [11, -50], [8, -37]);
  const [sx, sy] = at([3, -78]); const r = Math.max(2, Math.round(7 * size)); oval(g, D, sx, sy, r + 1); oval(g, '#efe8d6', sx, sy, r); rect(g, '#efe8d6', sx - r * 0.5, sy + r * 0.6, r * 1.3, r * 0.6); rect(g, D, sx - r * 0.45, sy - r * 0.2, r * 0.5, r * 0.55); rect(g, D, sx + r * 0.3, sy - r * 0.2, r * 0.5, r * 0.55); rect(g, '#ff3b1f', sx - r * 0.25, sy, 1, 1); rect(g, '#ff3b1f', sx + r * 0.5, sy, 1, 1);
  const up = -96 + Math.sin(beat) * 4; L(D, [8, -64], [18, -82], 5); L('#3a1216', [8, -64], [18, -82], 3); L('#efe8d6', [17, -81], [18, -84], 4);
  if (n === 0) { L(D, [18, -84], [24, up - 22], 4); L('#8a5a34', [18, -84], [24, up - 22], 2); L(D, [23, up - 20], [26, up - 30], 6); L('#ffd23f', [24, up - 22], [26, up - 29], 4); P(D, [14, -92], [22, -92], [26, -70], [19, -80], [9, -72]); P('#ffd23f', [15, -90], [21, -90], [23, -74], [19, -83], [12, -76]); }
  if (n === 1) { L('#c9ced8', [18, -70], [18, -122], 2); const w = flick(9); P(D, [18, -124], [44, -120 + w], [42, -98 + w], [18, -100]); P('#ffd23f', [19, -122], [42, -118 + w], [40, -100 + w], [19, -102]); P(D, [30, -118 + w], [32, -112 + w], [38, -111 + w], [33, -108 + w], [35, -102 + w], [30, -106 + w], [25, -102 + w], [27, -108 + w], [22, -111 + w], [28, -112 + w]); }
  if (n === 2) { P(D, [8, -112], [30, -112], [34, -102], [19, -80], [4, -102]); P('#ff6a5a', [10, -110], [28, -110], [31, -102], [19, -84], [7, -102]); P('#ffd9d0', [11, -109], [17, -109], [13, -103], [9, -103]); }
  if (n === 3) { const a = beat; L('#c9ced8', [18, -84], [18 + Math.cos(a) * 24, -98 + Math.sin(a) * 12], 1); const [ox, oy] = at([18 + Math.cos(a) * 24, -98 + Math.sin(a) * 12]); oval(g, D, ox, oy, 7 * size + 1); oval(g, '#7dff6a', ox, oy, 7 * size); oval(g, D, ox, oy, 3 * size); }
}
