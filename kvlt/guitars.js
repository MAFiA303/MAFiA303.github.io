// The big guitar on every stage, after the one its band really plays. No names on them, only shapes.
// The bridge is near 0,0, the neck runs off to the left, and the low strings are on top: a lefty's
// guitar as the crowd sees it.

import { rect, poly, line, sheet, KICK_LOGO_ART, KICK_LOGO_PALETTE } from './draw.js?v=26';
import { BODIES, HEADS, inset, mirror, curve } from './bodies.js?v=26';

const D = '#07060a';
const FRETS = [3, 5, 7, 9, 12, 15, 17, 19, 21];

// Draws one guitar on its own canvas and says where the strings run.
export function makeGuitar(spec, size, angle, count) {
  const { shape = 'strat', head = 'fender', body, edge, shine, burst, grain, flame, pin, guard, shield, sticker, board = '#3a241c', dots = '#e4dccb', wood = edge, metal = '#c9ced8', pickups = ['hum', 'hum'], bridge = 'tom', knobs = [[17, 12], [24, 9]], knob = '#17151b', inlay = 'dots' } = spec;
  const cos = Math.cos(angle) * size; const sin = Math.sin(angle) * size; const W = Math.ceil(206 * size); const H = Math.ceil(150 * size); const ox = W * 0.71; const oy = H * 0.52; const [c, g] = sheet(W, H);
  const [wooden, wg] = sheet(W, H); let to = g; // the body is painted on its own, so nothing on it runs over its edge
  const at = ([x, y]) => [ox + x * cos - y * sin, oy + x * sin + y * cos]; const fill = (colour, pts) => poly(to, colour, pts.map(at)); const box = (colour, x, y, w, h) => fill(colour, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]);
  const dot = (colour, x, y, r) => fill(colour, Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * 0.628) * r, y + Math.sin(i * 0.628) * r])); const stroke = (colour, a, b, w = 1) => line(to, colour, ...at(a), ...at(b), w);
  const scaled = (pts, k, dx = 0, dy = 0) => pts.map(([x, y]) => [-2 + (x + 2) * k + dx, y * k + dy]);
  if (shape === 'octopus') {
    KICK_LOGO_ART.forEach((row, r) => [...row].forEach((ch, q) => { if (ch !== '.') box('#0a0610', -38 + q * 3.7 - 1.3, (r - 9.5) * 3.7 - 1.3, 6.4, 6.4); }));
    KICK_LOGO_ART.forEach((row, r) => [...row].forEach((ch, q) => { if (ch !== '.') box(KICK_LOGO_PALETTE[ch], -38 + q * 3.7, (r - 9.5) * 3.7, 4.1, 4.1); }));
  } else {
    const o = BODIES[shape]; fill(D, inset(o, -1.5)); to = wg; fill(edge, o); wg.globalCompositeOperation = 'source-atop'; fill(body, inset(o, 1.5));
    // A burst is darker towards the edge. Grain and flame run through the wood, and nothing leaves the body.
    if (burst) burst.forEach((colour, i) => fill(colour, scaled(o, 0.8 - i * 0.17)));
    if (grain) for (let i = 0; i < 19; i += 1) { let y = -28 + i * 3.1; for (let x = -56; x < 44; x += 7) { const next = y + Math.sin(i * 2.3 + x * 0.09) * 0.9; if ((i * 7 + x) % 5) stroke(grain, [x, y], [x + 7, next]); y = next; } }
    if (flame) for (let x = -54; x < 44; x += 4.2) for (let y = -30; y < 34; y += 5) stroke(flame, [x + Math.sin(y * 0.35 + x) * 1.6, y], [x + Math.sin((y + 5) * 0.35 + x) * 1.6, y + 5], 1);
    if (shield) { fill('#00000055', mirror([[-40, -7], [-20, -9.5], [4, -12.5], [22, -13.5], [31, -7], [34, -1]])); fill(shield, mirror([[-40, -5.5], [-20, -8], [4, -11], [22, -12], [30, -6], [32.5, -1]])); }
    // Light falls on the upper edge, shadow on the lower one.
    const rim = inset(o, 3); rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; if (q[0] > p[0] && p[1] < -5) stroke(shine, p, q, 1); }); const low = inset(o, 0.8); low.forEach((p, i) => { const q = low[(i + 1) % low.length]; if (q[0] < p[0] && p[1] > 5) stroke('#00000066', p, q, 2); });
    if (pin) for (const d of [4, 7]) { const loop = inset(o, d); loop.forEach((p, i) => stroke(pin, p, loop[(i + 1) % loop.length])); }
    if (sticker) { dot('#2a1410', 20, -13, 4.4); dot('#a8703c', 20, -13, 3.6); box('#f0d0a0', 18.4, -13.4, 3.6, 3); box(D, 18.8, -14.6, 1, 1); box(D, 21, -14.6, 1, 1); } // the little monkey
    to = g; g.drawImage(wooden, 0, 0);
    if (guard) { const plate = { strat: curve([[-34, 5], [-26, 6], [-14, -9], [2, -11], [6, -8], [3, 9], [12, 11], [27, 13], [24, 19], [10, 20], [-6, 15.5], [-18, 13.5], [-30, 17], [-38, 18], [-37, 12]]) }[shape]; fill(D, plate.map(([x, y]) => [x * 1.03, y * 1.05])); fill(guard, plate); }
  }
  // Neck, frets, inlays and headstock
  const nw = 4.4 + Math.max(0, count - 4) * 0.35; const end = -26; box(D, -105, -nw - 1.3, 105 + end, nw * 2 + 2.6);
  if (head !== 'none') { const h = HEADS[head]; for (let i = 0; i < Math.min(9, count); i += 1) { const [x, y] = h.row(i); box(D, x - 1.6, y - 1.6, 3.4, 4.4); box(metal, x - 0.8, y - 0.9, 1.9, 2.7); } fill(D, h.at.map(([x, y]) => [x + (x < -110 ? -1.4 : 0), y * 1.13])); fill(wood, h.at); } else { box(D, -108, -nw - 1.3, 4, nw * 2 + 2.6); box(metal, -107, -nw, 3, nw * 2); }
  box(board, -104, -nw, 104 + end, nw * 2); const fret = (i) => -103 + 103 * (1 - 2 ** (-i / 12)); for (let i = 1; fret(i) < end; i += 1) box(metal, fret(i), -nw, 0.8, nw * 2);
  for (const i of FRETS) { const x = (fret(i) + fret(i - 1)) / 2 + 0.4; if (x > end - 1) continue;
    if (inlay === 'dots') { if (i === 12) { box(dots, x - 0.9, -2.8, 2, 2); box(dots, x - 0.9, 1, 2, 2); } else box(dots, x - 0.9, -1, 2, 2); }
    if (inlay === 'cross') { box(dots, x - 0.5, -2.8, 1.1, 5.6); box(dots, x - 1.6, -1.6, 3.3, 1.1); }
    if (inlay === 'birds') { stroke(dots, [x - 1.6, 1.4], [x, -0.6]); stroke(dots, [x, -0.6], [x + 1.6, -1.8]); box(dots, x - 0.4, -0.8, 1.2, 1.4); }
    if (inlay === 'teeth') fill(dots, [[x - 1.7, -nw + 0.8], [x + 1.7, nw - 0.8], [x - 1.7, nw - 0.8]]);
    if (inlay === 'circle' && i === 12) { dot(dots, x, 0, 3); dot(board, x, 0, 1.7); }
  }
  box('#efeadd', -104, -nw, 1.6, nw * 2);
  // Pickups: a pair, or three on a pickguard
  const sp = nw * 1.05 + 1.2; const places = pickups.length > 2 ? [-20.5, -11, -1.5] : [-21.5, -4.5];
  pickups.forEach((kind, i) => {
    const x = places[i]; const w = kind === 'rail' || kind === 'single' ? 4.2 : 8.2;
    if (kind === 'single') { box(D, x - 0.6, -sp - 0.6, w + 1.2, sp * 2 + 1.2); box('#f4f1ea', x, -sp, w, sp * 2); for (let q = 0; q < count; q += 1) box('#77727e', x + 1.6, (count === 1 ? 0 : (q / (count - 1)) * 2 - 1) * nw * 0.8 - 0.5, 1, 1); return; }
    if (kind === 'rail') { box(D, x - 0.6, -sp - 0.6, w + 1.2, sp * 2 + 1.2); box('#1d1b21', x, -sp, w, sp * 2); box('#a4a8b2', x + 0.9, -sp + 1, 0.8, sp * 2 - 2); box('#a4a8b2', x + 2.6, -sp + 1, 0.8, sp * 2 - 2); return; }
    if (kind === 'chrome') { box(D, x - 0.8, -sp - 1.4, w + 1.6, sp * 2 + 2.8); box('#8f95a1', x, -sp - 0.6, w, sp * 2 + 1.2); box('#d9dde4', x + 0.7, -sp, w - 2.6, sp * 2); box('#fff', x + 1.4, -sp + 0.8, 1.2, sp * 2 - 3); return; }
    box(D, x - 1, -sp - 1.4, w + 2, sp * 2 + 2.8); if (kind === 'emg') { box('#26232b', x, -sp - 0.4, w, sp * 2 + 0.8); box('#3b3742', x, -sp - 0.4, w, 1); return; }
    for (const q of [0, 4.2]) { box('#2b2830', x + q, -sp, 3.8, sp * 2); for (let n = 0; n < count; n += 1) box('#b9bdc7', x + q + 1.4, (count === 1 ? 0 : (n / (count - 1)) * 2 - 1) * nw * 0.8 - 0.5, 1, 1); }
  });
  // Bridge and knobs
  if (bridge === 'tom') { box(D, 5.4, -sp - 3, 3.8, sp * 2 + 6); box(metal, 6.2, -sp - 2.2, 2.2, sp * 2 + 4.4); box(D, 12.4, -sp - 3.6, 4.6, sp * 2 + 7.2); box(metal, 13.2, -sp - 2.8, 3, sp * 2 + 5.6); box('#fff', 13.2, -sp - 2.8, 1, sp * 2 + 5.6); }
  if (bridge === 'hard') { box(D, 5.4, -sp - 1.6, 9.4, sp * 2 + 3.2); box('#6d727d', 6.2, -sp - 0.8, 7.8, sp * 2 + 1.6); for (let q = 0; q < count; q += 1) { const y = (count === 1 ? 0 : (q / (count - 1)) * 2 - 1) * nw; box('#d9dde4', 7, y - 0.6, 4.6, 1.2); } }
  if (bridge === 'floyd') { box(D, 4.6, -sp - 2.4, 11.4, sp * 2 + 4.8); box('#50545e', 5.4, -sp - 1.6, 9.8, sp * 2 + 3.2); box(metal, 6.4, -sp, 4.4, sp * 2); for (let q = 0; q < count; q += 1) dot('#e4e6ea', 13.4, (count === 1 ? 0 : (q / (count - 1)) * 2 - 1) * nw, 0.9); stroke(D, [13, sp + 0.6], [33, sp + 8], 3); stroke(metal, [13, sp + 0.6], [32, sp + 7.6]); }
  if (shape !== 'octopus') for (const [x, y] of knobs) { dot(D, x, y, 3); dot(knob, x, y, 2.2); box('#ffffff88', x - 0.6, y - 1.4, 1.2, 1.2); }
  const strings = Array.from({ length: count }, (_, i) => { const k = count === 1 ? 0 : (i / (count - 1)) * 2 - 1; const w = nw * 0.82; return { a: at([-103, k * w]).map((v, j) => v - [ox, oy][j]), b: at([8, k * (w + 0.9)]).map((v, j) => v - [ox, oy][j]) }; });
  return { c, ox, oy, strings, pick: at([-10, 0]).map((v, j) => v - [ox, oy][j]) };
}
