// Draws the fight: Orphic's forest, a stage that comes apart, two fighters and a crowd that takes sides.
// The band, the drummer and the forest are the ones from Kvlt Following.

import { rect, line, oval, poly, sheet, portrayed, portrait, icon, seated, shirtOf, skinOf, FEET } from '../kvlt/draw.js?v=29';
import { WORLDS } from '../kvlt/bands.js?v=29';
import { createDrummer } from '../kvlt/drummer.js?v=29';
import { W, H, FLOOR, PIT, COL, COLS, FALLS, WARN, FULL, CAST, edges, fallen } from './sim.js?v=1';

const D = '#07060a'; const rand = (a, b) => a + Math.random() * (b - a);
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
// Blue-green and orange stay apart for people who see few colours, and the two crowds also hold up different things.
export const TINT = { saad: '#35e0c0', sharkas: '#ff9234' }; const DEEP = { saad: '#0f6a5c', sharkas: '#8a4310' };
const LETTERS = { Y: '101101010010010', O: '111101101101111', U: '101101101101111', E: '111100110100111', X: '101101010101101', I: '111010010010111', T: '111010010010010' };
const print = (g, c, words, x, y, k = 1) => [...words].forEach((l, i) => [...LETTERS[l]].forEach((on, q) => { if (on === '1') rect(g, c, x + (i * 4 + (q % 3)) * k, y + Math.floor(q / 3) * k, k, k); }));

// Somebody in the crowd, from behind. Saad's people throw horns, Adam's hold up a lantern.
function paintFan(g, who, pose, row) {
  const up = pose ? 0 : 2; const c = TINT[who]; const hair = ['#2b2226', '#1d1a22', '#3a2a20'][row]; const skin = '#d9a883';
  rect(g, D, 5, 17, 12, 19); rect(g, row ? DEEP[who] : c, 6, 18, 10, 18); rect(g, c, 6, 18, 10, 3);
  oval(g, D, 11, 12, 5, 6); oval(g, hair, 11, 12, 4, 5); rect(g, hair, 8, 13, 7, 6);
  line(g, D, 6, 20, 3, 8 + up, 5); line(g, c, 6, 20, 3, 10 + up, 3); line(g, D, 16, 20, 19, 8 + up, 5); line(g, c, 16, 20, 19, 10 + up, 3);
  for (const x of [2, 18]) { rect(g, D, x - 1, 4 + up, 5, 6); rect(g, skin, x, 5 + up, 3, 4); }
  if (who === 'saad') for (const x of [2, 18]) { rect(g, skin, x, 2 + up, 1, 3); rect(g, skin, x + 2, 2 + up, 1, 3); }
  else { g.globalAlpha = 0.35; oval(g, c, 19, 3 + up, 5); g.globalAlpha = 1; rect(g, D, 17, up, 5, 6); rect(g, '#ffe9b0', 18, 1 + up, 3, 4); }
  if (row) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = row * 0.24; rect(g, '#060807', 0, 0, 24, 40); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}

export function createView(canvas, still = () => false) {
  canvas.width = W; canvas.height = H; const g = canvas.getContext('2d'); const w = WORLDS.orphic; const drums = createDrummer();
  let t = 0; let shake = 0; let flash = 0; let sparks = []; let falling = []; let pops = new Float32Array(COLS); let hops = new Float32Array(COLS); const spin = [0, 0]; let small = false; let drummerY = 0; let drummerV = 0; let dark = 0; const [night, n] = sheet(W, H);
  const [back, b] = sheet(W, H); w.back(b, W, FLOOR + 24, seeded(4711)); rect(b, '#080b0a', 0, FLOOR + 20, W, H); b.globalAlpha = 0.42; rect(b, '#050706', 0, 0, W, H); b.globalAlpha = 1;
  const fans = {}; for (const who of Object.keys(CAST)) for (const pose of [0, 1]) for (const row of [0, 1, 2]) { const [c, f] = sheet(24, 40); paintFan(f, who, pose, row); fans[`${who} ${pose} ${row}`] = c; }
  const burst = (x, y, many, tints, speed = 90, life = 0.6) => { if (still()) many = Math.min(many, 4); for (let i = 0; i < many && sparks.length < 240; i += 1) { const a = rand(0, 6.3); const v = rand(0.2, 1) * speed; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: rand(0.3, 1) * life, c: tints[Math.floor(Math.random() * tints.length)], z: Math.random() > 0.6 ? 2 : 1 }); } };
  // What never changes is painted once.
  const once = (w2, h2, paint) => { const [c, q] = sheet(w2, h2); paint(q); return c; };
  const faces = Object.fromEntries(Object.keys(CAST).map((id) => [id, once(26, 26, (q) => q.drawImage(portrait(id), 0, 0, 26, 26))])); const pick = once(17, 17, (q) => q.drawImage(icon('pick'), 0, 0, 17, 17));
  const amp = (g, x, y) => { rect(g, D, x, y, 24, 25); rect(g, '#1b1a1f', x + 1, y + 1, 22, 23); for (const [a, q] of [[7, 7], [17, 7], [7, 18], [17, 18]]) { oval(g, D, x + a, y + q, 4); oval(g, '#2d2b33', x + a, y + q, 3); oval(g, D, x + a, y + q, 1); } };
  const board = (g, x, y) => { const [top, low, edge] = ['#3a332a', '#231f1b', w.ui.acc]; rect(g, D, x, y, 36, H - y); rect(g, top, x, y, 36, 5); rect(g, edge, x, y, 36, 1); rect(g, low, x + 1, y + 6, 34, 13); for (let i = 0; i < 3; i += 1) rect(g, D, x + 3 + i * 11, y + 8, 8, 9); rect(g, '#141210', x + 1, y + 20, 34, H - y - 20); line(g, '#2c2620', x + 3, y + 24, x + 32, H - 4, 2); line(g, '#2c2620', x + 32, y + 24, x + 3, H - 4, 2); };
  const amps = once(48, 50, (q) => { for (const x of [0, 24]) for (const y of [0, 25]) amp(q, x, y); rect(q, w.ui.acc, 0, 0, 48, 1); }); const boards = once(36, H - FLOOR, (q) => { q.translate(0, -FLOOR); board(q, 0, FLOOR); }); const piece = (x, y) => g.drawImage(boards, x, y);
  const truss = once(74, 9, (q) => { rect(q, D, 0, 0, 74, 9); rect(q, '#5a605c', 1, 1, 72, 2); rect(q, '#3b403d', 1, 6, 72, 2); for (let x = 3; x < 71; x += 8) line(q, '#4a504c', x, 3, x + 5, 6); rect(q, w.ui.acc, 1, 1, 72, 1); });

  function crowd(s, dt) {
    const [a, z] = edges(s); for (let c = 0; c < COLS; c += 1) { pops[c] = Math.max(0, pops[c] - dt * 3); hops[c] = Math.max(0, hops[c] - dt * 2.6); }
    for (let row = 0; row < 3; row += 1) for (let c = 0; c < COLS; c += 1) {
      const x = c * COL + COL / 2 + (row % 2 ? 4 : -1) + ((c * 7 + row * 5) % 3) - 1; if (x > a - 4 && x < z + 4) continue;
      const who = s.who[s.fans[c]]; const p = c * 1.7 + row * 2.1; const jump = still() ? 0 : Math.max(0, Math.sin(t * 7 + p)) * 3 + Math.sin(hops[c] * Math.PI) * 11; const pose = Math.sin(t * 5 + p) > 0 || hops[c] > 0.3 ? 1 : 0; const y = PIT - 3 + row * 15 - jump;
      g.drawImage(fans[`${who} ${pose} ${row}`], Math.round(x) - 11, Math.round(y)); if (pops[c] > 0.4) { g.globalAlpha = (pops[c] - 0.4) * 1.4; g.globalCompositeOperation = 'lighter'; g.drawImage(fans[`${who} ${pose} ${row}`], Math.round(x) - 11, Math.round(y)); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    }
  }
  // They lean, stretch and tumble, but are never mirrored: Saad is left-handed whichever way he runs.
  function fighter(s, i, dt, me) {
    const p = s.p[i]; const id = s.who[i]; const c = CAST[id]; let turn = 0; let sx = 1; let sy = 1; let lift = 0; let reach = 0; const going = Math.abs(p.vx) > 0.4; spin[i] = Math.max(0, spin[i] - dt * 3.2);
    if (p.carried) { turn = (p.x < W / 2 ? -1 : 1) * (1.45 + Math.sin(t * 9) * 0.08); lift = 9 + Math.sin(t * 12) * 2; } else if (p.stun) turn = Math.sign(p.vx || 1) * (0.35 + (30 - Math.min(30, p.stun)) * 0.09); else if (p.swing) {
      const k = p.swing - c.wind; if (k <= 0) { turn = -0.38 * p.face * (p.swing / c.wind); reach = -3 * p.face; } else if (k <= c.open + 2) { turn = 0.5 * p.face; reach = 8 * p.face; } else { const q = 1 - (k - c.open - 2) / c.rest; turn = 0.5 * p.face * q; reach = 8 * p.face * q; }
    } else if (!p.ground) { sy = 1 + Math.max(-0.06, Math.min(0.09, -p.vy * 0.014)); sx = 2 - sy; turn = p.vx * 0.05 + (spin[i] > 0 ? spin[i] * Math.PI * 2 * -p.face : 0); } else if (going) { turn = Math.sign(p.vx) * 0.11; lift = Math.abs(Math.sin(t * 17)) * 2.5; } else lift = 0;
    if (p.root) reach += Math.sin(t * 50) * 1.5;
    const pic = portrayed(id, { t, face: !!(p.stun || p.solo || p.carried), strum: p.solo ? t * 30 : t * 6, nod: p.ground && !going ? Math.sin(t * 7) * 1.2 : 0, step: going && p.ground ? Math.floor(t * 12) % 3 : p.ground ? 0 : 2 });
    if (p.ground) { g.globalAlpha = 0.4; oval(g, '#000', p.x, p.y, 15, 2); g.globalAlpha = 1; }
    if (p.solo) { g.globalAlpha = 0.18 + Math.sin(t * 20) * 0.06; oval(g, TINT[id], p.x, p.y - 26, 26, 34); g.globalAlpha = 1; }
    g.save(); g.translate(Math.round(p.x + reach), Math.round(p.y - lift - 24)); g.rotate(turn); g.scale(sx, sy); g.imageSmoothingEnabled = false; if (p.safe && !p.stun && Math.floor(t * 20) % 2) g.globalAlpha = 0.6; g.drawImage(pic, -pic.width / 2, 24 - FEET); g.restore();
    if (p.swing > c.wind && p.swing <= c.wind + c.open + 3) { // the sweep of the guitar
      const k = (p.swing - c.wind) / (c.open + 3); const r = c.reach + 4; g.save(); g.translate(p.x, p.y - 25); g.scale(p.face, 1); g.beginPath(); g.ellipse(0, 0, r, r * 0.95, 0, -1.5 + k * 0.9, 0.2 + k * 1.1); g.ellipse(-4, 2, r * 0.62, r * 0.6, 0, 0.2 + k * 1.1, -1.5 + k * 0.9, true); g.closePath(); g.globalAlpha = 0.9 - k * 0.6; g.fillStyle = TINT[id]; g.fill(); g.restore(); g.globalAlpha = 1;
    }
    if (me === i) { const y = p.y - (p.carried ? 34 : 68); if (small) { poly(g, D, [[p.x - 9, y - 2], [p.x + 9, y - 2], [p.x, y + 10]]); poly(g, TINT[id], [[p.x - 7, y - 1], [p.x + 7, y - 1], [p.x, y + 8]]); } else { rect(g, D, p.x - 7, y - 1, 13, 7); print(g, '#fff', 'YOU', Math.round(p.x) - 6, Math.round(y)); poly(g, TINT[id], [[p.x - 4, y + 7], [p.x + 4, y + 7], [p.x, y + 11]]); } }
  }
  function head(s, i) { // who they are, how many rounds they have, and how much of a solo
    const id = s.who[i]; const x = i ? W - 36 : 8; const p = s.p[i]; const full = p.charge >= FULL; rect(g, D, x - 1, 7, 30, 30); rect(g, full && Math.floor(t * 6) % 2 ? '#fff' : TINT[id], x, 8, 28, 28); rect(g, '#10140f', x + 1, 9, 26, 26); g.drawImage(faces[id], x + 1, 9);
    for (let k = 0; k < 3; k += 1) { const px = i ? x - 20 - k * 17 : x + 32 + k * 17; g.globalAlpha = s.score[i] > k ? 1 : 0.25; g.drawImage(pick, px, 9); g.globalAlpha = 1; }
    const len = 50; const bx = i ? x - 5 - len : x + 33; rect(g, D, bx - 1, 29, len + 2, 6); rect(g, '#2a2f2b', bx, 30, len, 4); const q = Math.round(len * (p.solo ? p.solo / CAST[id].solo : p.charge / FULL)); rect(g, full ? '#fff' : TINT[id], i ? bx + len - q : bx, 30, q, 4);
  }

  return {
    set small(v) { small = v; }, // where letters would be too small, an arrow says who you are
    beat(name) { drums.hit(name); },
    // What the rules say has just happened.
    event(what, who, x, y, s, k = 0) {
      const tint = who >= 0 ? TINT[s.who[who]] : w.ui.acc; const c = Math.floor(x / COL); const near = (far, n) => { for (let q = Math.max(0, c - far); q <= Math.min(COLS - 1, c + far); q += 1) hops[q] = Math.max(hops[q], n - Math.abs(q - c) * 0.06); };
      if (what === 'jump' || what === 'land') burst(x, y, 5, ['#6b6458', '#4a443c'], 40, 0.4);
      if (what === 'flip') { spin[who] = 1; burst(x, y, 6, [tint, '#fff'], 50, 0.35); }
      if (what === 'hurt') { burst(x, y, 14 + k * 5, ['#fff', TINT[s.who[1 - who]], '#ffe9b0'], 130 + k * 16, 0.6); shake = Math.max(shake, 2 + k); }
      if (what === 'fan') pops[Math.max(0, Math.min(COLS - 1, c))] = 1; if (what === 'throw') { near(5, 1); burst(x, y, 16, [tint, '#fff'], 110, 0.5); } if (what === 'caught' || what === 'tug') near(3, 0.6);
      if (what === 'solo') { flash = 0.5; shake = 6; burst(x, y - 26, 40, [tint, '#fff'], 170, 0.9); } if (what === 'grab') { shake = 4; burst(x, y, 14, ['#b8c9a0', '#6b7a58'], 70); } if (what === 'hand') burst(x, y, 10, ['#6b6458', '#3a332a'], 80, 0.5);
      if (what === 'crack') shake = 3; if (what === 'fall') { shake = 9; const from = 132 + who * 36; for (const px of [from, 348 - 36 - who * 36]) { falling.push({ x: px, y: FLOOR, v: 0, a: 0, r: rand(-0.6, 0.6) }); burst(px + 18, FLOOR + 8, 26, ['#6b6458', '#3a332a', w.ui.acc], 120, 0.9); } near(COLS, 1); if (who === 2) drummerV = 0.01; }
      if (what === 'point') { flash = 0.8; shake = 10; burst(x, y - 10, 70, [TINT[s.who[who]], '#fff', w.ui.acc], 210, 1.2); near(COLS, 1); } if (what === 'over') near(COLS, 1);
    },
    // `me` is who sits at this device, or -1 when both do.
    draw(s, dt, me = -1) {
      t += dt; shake = Math.max(0, shake - dt * 22); flash = Math.max(0, flash - dt * 2.4); drums.step(dt); const lost = fallen(s); const [a, z] = edges(s); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
      if (shake > 0.5 && !still()) g.setTransform(1, 0, 0, 1, Math.round(rand(-shake, shake) / 2), Math.round(rand(-shake, shake) / 2));
      g.drawImage(back, 0, 0); g.save(); g.globalAlpha = 0.6; g.beginPath(); g.rect(0, 0, W, FLOOR + 20); g.clip(); w.live(g, W, FLOOR + 24, still() ? 0 : t, {}); g.restore(); g.globalAlpha = 1;
      if (s.round === 0) { drummerY = 0; drummerV = 0; } if (drummerV) { drummerV += dt * 500; drummerY += drummerV * dt; }
      if (drummerY < 160) { drums.draw(g, W / 2, FLOOR - 62 + drummerY, still(), { id: 'qais', body: (c, x, y) => seated(c, 'qais', x, y), shirt: shirtOf('qais'), skin: skinOf('qais') }); g.globalAlpha = 0.3; rect(g, '#060807', W / 2 - 92, FLOOR - 70 + drummerY, 184, 90); g.globalAlpha = 1; }
      const next = FALLS[lost]; const loose = next && s.round > next - WARN && s.phase === 'fight'; const wob = () => (loose && !still() ? Math.round(rand(-1, 1)) : 0);
      if (lost < 1) for (const x of [138, 294]) g.drawImage(amps, x + wob(), 126);
      if (lost < 2) { const q = lost === 1 ? wob() : 0; line(g, '#3b403d', 212, 0, 212 + q, 84); line(g, '#3b403d', 268, 0, 268 + q, 84); g.drawImage(truss, 203 + q, 83); }
      for (let x = a, k = 0; x < z; x += 36, k += 1) piece(x + (loose && (x === a || x === z - 36) ? wob() : 0), FLOOR + (loose && (x === a || x === z - 36) ? Math.abs(wob()) : 0));
      falling = falling.filter((f) => { f.v += dt * 420; f.y += f.v * dt; f.a += f.r * dt; g.save(); g.translate(f.x + 18, f.y); g.rotate(f.a); rect(g, D, -18, 0, 36, 24); rect(g, '#3a332a', -18, 0, 36, 5); rect(g, w.ui.acc, -18, 0, 36, 1); rect(g, '#231f1b', -17, 6, 34, 16); g.restore(); return f.y < H + 40; });
      for (const x of [2, W - 26]) { rect(g, D, x - 1, 186, 26, 13); rect(g, '#1f8f4a', x, 187, 24, 11); print(g, '#eafff0', 'EXIT', x + 4, 190); }
      for (const h of s.hands) { const k = h.k < 24 ? 0 : Math.min(1, (h.k - 24) / 5) * (h.k > 78 ? (86 - h.k) / 8 : 1); if (h.k < 24) { for (let i = 0; i < 4; i += 1) rect(g, '#8a8270', h.x + rand(-11, 11), h.y - rand(0, 5), 2, 2); } else for (const d of [-7, 7]) { const y = h.y - 17 * k; line(g, D, h.x + d, h.y, h.x + d * 0.6, y, 5); line(g, '#a9b894', h.x + d, h.y, h.x + d * 0.6, y, 3); rect(g, D, h.x + d * 0.6 - 4, y - 5, 8, 6); rect(g, '#c3d1ad', h.x + d * 0.6 - 3, y - 4, 6, 4); } }
      const order = s.p[0].carried ? [0, 1] : [1, 0]; const mine = me < 0 ? order : [1 - me, me]; // your own is drawn on top
      for (const i of mine) fighter(s, i, dt, me);
      for (const o of s.notes) { const y = o.y + Math.sin(t * 8 + o.x) * 2; g.globalAlpha = Math.min(1, o.left / 20); const c = TINT.saad; oval(g, D, o.x - 1, y + 2, 4, 3); oval(g, c, o.x - 1, y + 2, 3, 2); rect(g, D, o.x + 1, y - 9, 3, 12); rect(g, c, o.x + 2, y - 8, 1, 10); rect(g, c, o.x + 2, y - 8, 4, 2); g.globalAlpha = 1; }
      crowd(s, dt);
      const lamp = s.p.findIndex((p, i) => p.solo && s.who[i] === 'sharkas'); dark += ((lamp >= 0 ? 1 : 0) - dark) * Math.min(1, dt * 6);
      if (dark > 0.02) { // the lights are out, less so for whoever put them out
        const A = s.p[lamp >= 0 ? lamp : s.who.indexOf('sharkas')]; n.globalCompositeOperation = 'source-over'; n.globalAlpha = 1; n.clearRect(0, 0, W, H); rect(n, '#030405', 0, 0, W, H); n.globalCompositeOperation = 'destination-out'; n.globalAlpha = 0.34; for (let k = 4; k; k -= 1) { oval(n, '#000', A.x - 14, A.y - 20, 14 + k * 13); for (const p of s.p) oval(n, '#000', p.x, p.y - 24, 6 + k * 8); }
        g.globalAlpha = dark * (me < 0 ? 0.8 : s.who[me] === 'sharkas' ? 0.55 : 0.93); g.drawImage(night, 0, 0); g.globalAlpha = dark; for (let c = 0; c < COLS; c += 1) { const x = c * COL + COL / 2; if (s.who[s.fans[c]] === 'sharkas' && (x < a || x > z)) rect(g, '#ffd98a', x + 6, PIT + Math.round(Math.sin(t * 5 + c * 1.7)), 2, 3); } g.globalAlpha = 1;
      }
      sparks = sparks.filter((p) => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 240 * dt; if (p.life > 0) rect(g, p.c, p.x, p.y, p.z, p.z); return p.life > 0; });
      if (flash > 0 && !still()) { g.globalAlpha = flash * 0.35; rect(g, '#fff', 0, 0, W, H); g.globalAlpha = 1; }
      g.setTransform(1, 0, 0, 1, 0, 0); head(s, 0); head(s, 1);
    },
    clear() { sparks = []; falling = []; pops = new Float32Array(COLS); hops = new Float32Array(COLS); dark = 0; drummerY = 0; drummerV = 0; },
  };
}
