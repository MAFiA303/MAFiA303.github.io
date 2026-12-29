// The live show. One low-resolution canvas holds the backdrop, band, guitar,
// crowd and mothership; a second, sharp one holds the flying numbers.

import { rect, line, oval, poly, sheet, mark, hero, portrayed, FEET, seated, shirtOf, skinOf, strumsAt, heavy } from './draw.js?v=28';
import { album } from './album.js?v=28';
import { WORLDS } from './bands.js?v=28';
import { makeGuitar } from './guitars.js?v=28';
import { createDrummer } from './drummer.js?v=28';
import { createCrowd } from './crowd.js?v=28';
import { createGoths } from './goths.js?v=28';
import { rider } from './riders.js?v=28';

const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function createStage({ box, canvas, fx, still }) {
  const g = canvas.getContext('2d'); const f = fx.getContext('2d');
  const drums = createDrummer();
  let W = 1; let H = 1; let s = 3; let VW = 280; let VH = 240; let floor = 150; let dpr = 1;
  // The look, and whose band stands in it.
  let world = 'garage'; let people = 'garage'; let back = null; let guitar = null; let gsize = 1; let strings = 1;
  let band = { drummer: false, heroes: [], amps: 0, mum: false };
  let t = 0; let ring = []; let sparks = []; let floats = []; let shake = 0; let kick = 0; let flash = 0; let lane = null; // on a phone: the gap between the multiplier box and the dial
  let bolts = []; let boltIn = 0; let strumAt = 9; let effects = {}; let ufo = null; let beamed = [];
  let fire = null; let lastTap = null;
  let solo = null; let star = null; // who should be in the middle of the stage, and who is, with how far up they are
  const crowd = createCrowd({
    still, burst: (...at) => burst(...at), shake: (n) => { shake = Math.max(shake, n); },
    say: (x, y, words, more) => shout(...fromV(x, y), words, more),
  });

  const goths = createGoths({ still, say: (x, y, words, more) => shout(...fromV(x, y), words, more) });

  /* ---------- Things drawn once ---------- */

  function amp(c, x, y, tint) {
    rect(c, '#07060a', x - 13, y - 22, 26, 22); rect(c, '#1d1a22', x - 12, y - 21, 24, 20); rect(c, tint, x - 12, y - 21, 24, 1);
    for (const [a, b] of [[-6, -15], [6, -15], [-6, -6], [6, -6]]) { oval(c, '#07060a', x + a, y + b, 4); oval(c, '#33303a', x + a, y + b, 2); }
  }
  function paintBack() {
    const w = WORLDS[world]; const [c, b] = sheet(VW, VH);
    w.back(b, VW, floor, seeded(world.length * 7919 + 31));
    // Floor boards, then the front edge of the stage
    const [top, low, edge] = w.floor; rect(b, low, 0, floor, VW, VH - floor); rect(b, edge, 0, floor, VW, 1);
    for (let y = floor + 1, i = 0; y < VH; i += 1) { const h = 3 + i * 2; rect(b, i % 2 ? low : top, 0, y, VW, h); for (let x = (i % 2) * 20 - 10; x < VW; x += 46 + i * 5) rect(b, '#00000055', x, y, 1, h); y += h; }
    w.ground?.(b, VW, floor, VH, seeded(4711));
    const tint = w.lights[0]; const cx = VW / 2;
    for (const d of [-1, 1]) for (let i = 0; i < 2; i += 1) for (let j = 0; j < Math.min(3, band.amps - i * 2); j += 1) amp(b, cx + d * (101 + i * 27), floor + 6 - j * 21, tint);
    back = c;
  }
  function paintGuitar() {
    gsize = Math.min(1.1, (VW * (W < 480 ? 0.64 : 0.56)) / 183, (VH * 0.38) / 95);
    guitar = makeGuitar(WORLDS[world].guitar, gsize, 0.2, strings); ring = guitar.strings.map(() => 0);
    const [c, q] = sheet(guitar.c.width, guitar.c.height); q.drawImage(guitar.c, 0, 0); guitar.strings.forEach((_, i) => string(q, i, guitar.ox, guitar.oy, 0)); guitar.quiet = c; // with all strings at rest
  }
  // One string from the bridge at x, y. `far` is how wide it swings right now.
  function string(c, i, x, y, far, bright) {
    const { a, b } = guitar.strings[i]; const n = guitar.strings.length; const low = i < n * 0.55; const tint = bright ? '#fff' : low ? (i % 2 ? '#a9823f' : '#dcb968') : i % 2 ? '#aeb3c0' : '#f4f5f8'; let px = x + a[0]; let py = y + a[1];
    for (let k = 1; k <= 14; k += 1) { const q = k / 14; const v = far && Math.sin(q * Math.PI) * far * Math.sin(t * 90 + i * 2 + q * 9); const x2 = x + a[0] + (b[0] - a[0]) * q; const y2 = y + a[1] + (b[1] - a[1]) * q + v; line(c, tint, px, py, x2, y2); px = x2; py = y2; }
  }
  const bridge = () => ({ x: Math.round(VW / 2 + 42 * gsize), y: Math.round(floor + 49 + 6 * gsize) });
  const foot = () => Math.min(VH - 16, floor + 112); // where a soloist stands
  // Where a pick lands then: on the strings, at the singer's microphone, or on one of the drums.
  const hands = () => { const c = Math.round(VW / 2); return star.id === 'clem' ? [c, foot() - 60] : star.id === 'qais' ? [c + pickOne([-40, 0, 40]), foot() - 30] : [c + strumsAt(star.id) * 20, foot() - 30]; };
  // Room for goths: both sides of the soloist, clear of the multiplier box and the dial on a phone. The best places go first.
  function gothSpots() {
    const c = VW / 2; const f = foot(); const spots = [];
    for (const [d, end] of [[1, lane ? lane.to / s - 4 : VW - 14], [-1, lane ? lane.from / s + 6 : 14]]) {
      const wide = Math.abs(end - c) - 47; if (wide < 0) continue; // two rows, the back one half a step further out
      for (const [row, start] of [[0, 0], [1, Math.min(13, wide)]]) for (let q = start; q <= wide && q < 90; q += 26) spots.push([Math.round(c + d * (47 + q)), f - (row ? 31 : 12) - (d < 0 ? 3 : 0), q + row * 4 + (d < 0 ? 1 : 0)]);
    }
    return spots.sort((a, b) => a[2] - b[2]).slice(0, 12);
  }

  // `sky` is the height of the score on a phone, in page pixels: there everything has to fit below it.
  function resize(sky = 0) {
    laid += 1; const r = getComputedStyle(box); W = Math.max(1, parseFloat(r.width)); H = Math.max(1, parseFloat(r.height)); dpr = Math.min(3, window.devicePixelRatio || 1);
    // Whole screen dots keep the pixels even. A phone's dots are too small to see, so it may use quarters and fill its width.
    const step = sky ? dpr * 4 : dpr; s = Math.max(sky ? 0.75 : 1, Math.floor(Math.min(W / 250, sky ? (H - sky) / 176 : H / 222) * step) / step);
    VW = Math.ceil(W / s); VH = Math.ceil(H / s);
    // On a phone the drummer's head comes right below the score. Elsewhere the band stands just above the middle, so the guitar sits in it. Tall windows get a deeper crowd.
    floor = sky ? Math.round(sky / s) + 54 : Math.min(VH - 114, Math.round(VH * 0.45)); crowd.size(VW, VH, 3 + Math.max(0, Math.floor((VH - floor - 122) / 13)));
    canvas.width = VW; canvas.height = VH; canvas.style.width = `${VW * s}px`; canvas.style.height = `${VH * s}px`;
    const k = Math.min(2, dpr); fx.width = Math.round(W * k); fx.height = Math.round(H * k); f.setTransform(k, 0, 0, k, 0, 0);
    const fw = Math.ceil(VW / 2); const [fc, fg] = sheet(fw, 34); fire = { w: fw, h: 34, a: new Uint8Array(fw * 34), c: fc, g: fg, img: fg.createImageData(fw, 34), lit: false }; fire.dots = new Uint32Array(fire.img.data.buffer); paintFlames();
    paintBack(); paintGuitar();
  }
  let flames = new Uint32Array(36); // the 36 heats as finished colours, transparent to white-hot
  function paintFlames() { const stops = WORLDS[world].fire.map(rgb); const bytes = new Uint8ClampedArray(flames.buffer); for (let i = 0; i < 36; i += 1) { const k = (i / 35) * (stops.length - 1); const j = Math.min(stops.length - 2, Math.floor(k)); bytes.set([...stops[j].map((v, q) => v + (stops[j + 1][q] - v) * (k - j)), i < 5 ? i * 40 : 255], i * 4); } }

  /* ---------- Settings from the game ---------- */

  function setWorld(id, whose = id) { people = whose; if (id === world && back) return; world = id; crowd.dress(WORLDS[id].ui.acc); paintFlames(); paintBack(); paintGuitar(); }
  function setBand(next) { const amps = band.amps; band = { ...band, ...next }; if (band.amps !== amps && back) paintBack(); }
  function setStrings(n) { if (n === strings) return; strings = n; if (guitar) paintGuitar(); }
  /* ---------- Reactions ---------- */

  const toV = (x, y) => [x / s, y / s];
  const fromV = (x, y) => [x * s, y * s];
  function burst(x, y, n, big, tints = [...WORLDS[world].lights, '#fff']) {
    if (still()) n = Math.min(n, 4);
    for (let i = 0; i < n && sparks.length < 260; i += 1) { const a = rand(0, 6.3); const v = rand(20, big ? 150 : 80); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rand(0.3, big ? 1.1 : 0.6), c: pickOne(tints), z: big && Math.random() > 0.5 ? 2 : 1 }); }
  }
  function float(x, y, words, { size = 18, color = '#fff', life = 1, rise = 60, even = false, room = 0 } = {}) {
    const q = { x, y, words: String(words), size, color, life, full: life, rise, even, room }; floats.push(q); if (floats.length > 60) floats.shift(); return q;
  }
  // The words of one float: how big, how wide and where, with the box and the dial left alone. That is
  // measured once, and again only when the gap for them has changed.
  const heads = heavy(f); let laid = 0; const font = (size) => `${heads} ${size}px ${WORLDS.garage.head}`;
  function fit(q) {
    if (q.laid === laid) return q.fitted;
    const { from, to } = lane && q.y > lane.top && q.y - q.rise - q.size < lane.bottom ? lane : { from: 0, to: W }; const room = q.room || to - from - 12;
    const measure = (size) => { f.font = font(size); return f.measureText(q.words).width; };
    let size = Math.round(q.size * 2) / 2; let wide = measure(size); if (wide > room) { size *= room / wide; wide = measure(size); }
    q.laid = laid; q.fitted = { size, wide, x: Math.max(from + 6 + wide / 2, Math.min(to - 6 - wide / 2, q.x)) }; return q.fitted;
  }
  // Letters with an outline are slow to paint, so all words are painted once and then moved about as pictures.
  const labels = album(48); let inked = false;
  function write(q, y) {
    const { size, wide, x } = fit(q); const k = fx.width / W; const edge = Math.max(4, size / 5); const w = wide + edge * 2; const up = size * 1.1;
    const c = labels(`${q.words} ${size.toFixed(1)} ${q.color} ${k}`, w * k, size * 1.5 * k, (p) => { p.scale(k, k); p.font = font(size); p.textAlign = 'center'; p.lineJoin = 'round'; p.lineWidth = edge; p.strokeStyle = '#07060a'; p.strokeText(q.words, w / 2, up); p.fillStyle = q.color; p.fillText(q.words, w / 2, up); });
    f.drawImage(c, Math.round((x - w / 2) * k) / k, Math.round((y - up) * k) / k, c.width / k, c.height / k);
  }
  // What somebody down there shouts. It keeps off the soloist: to the side, or on a phone at their
  // feet. Where another shout still hangs, it goes a line higher.
  function shout(x, y, words, more) {
    if (star && lane) y = H - 8; else if (star && Math.abs(x / s - VW / 2) < 74) x = (VW / 2 + (x > W / 2 ? 74 : -74)) * s;
    const q = float(x, y, words, { size: 15, life: 1.8, rise: 6, ...more }); q.shout = true;
    for (let i = 0; i < 4; i += 1) {
      const at = fit(q); const near = floats.filter((o) => { if (!o.shout || o === q) return false; const it = fit(o); return Math.abs(it.x - at.x) < (it.wide + at.wide) / 2 + 6 && Math.abs(o.y - q.y) < Math.max(o.size, q.size) + 3; });
      if (!near.length) return; if (i === 3) for (const o of near) o.life = 0; else { q.y = Math.min(...near.map((o) => o.y)) - Math.max(q.size, 15) - 3; q.laid = -1; }
    }
  }
  // x and y in page pixels; without them the pick lands on the strings.
  const LUCK = ['#7dff6a', '#3fae4a', '#eaffe0']; const ICE = ['#8fe8ff', '#eafcff', '#3f9ad8'];
  function pluck(x, y, heat, squeal, lucky, finger) {
    const b = bridge(); const at = star ? hands() : [b.x + guitar.pick[0], b.y + guitar.pick[1]];
    const [vx, vy] = x == null ? [at[0] + rand(-12, 12), at[1] + rand(-3, 3)] : toV(x, y);
    strumAt = 0; lastTap = finger ? { x: vx, y: vy, t: 0 } : null;
    ring = ring.map((v, i) => Math.max(v, still() ? 0.35 : 1 - i * 0.03)); kick = Math.max(kick, 0.6 + heat * 0.4); crowd.hop(0.4 + heat);
    burst(vx, vy, squeal ? 40 : 4 + Math.round(heat * 7) + (lucky ? 5 : 0), squeal, lucky ? LUCK : undefined);
    if (squeal) { flash = 0.5; shake = Math.max(shake, 5); } else shake = Math.max(shake, heat * 1.6);
    return fromV(vx, vy);
  }
  const effect = (name, seconds, data = {}) => { effects[name] = { left: seconds, full: seconds, ...data }; };

  /* ---------- Drawing ---------- */

  function light2(c, pts) { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.fill(); }
  function beams(env) {
    const { lights } = WORLDS[world]; const n = 6; const power = (0.05 + env.heat * 0.1 + (env.boost ? 0.07 : 0) + Math.max(0, env.combo - 1) * 0.035) * (env.hush ? 0.15 : 1);
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i += 1) {
      const x = ((i + 0.5) / n) * VW; const a = Math.PI / 2 + (still() ? (i - 2.5) * 0.12 : Math.sin(t * (0.5 + env.heat * 1.6) + i * 1.3) * 0.5); const len = floor + 26;
      g.globalAlpha = power * (still() ? 1 : 0.7 + 0.3 * Math.sin(t * 3 + i * 2)); light2(lights[i % lights.length], [[x - 1, 0], [x + 1, 0], [x + Math.cos(a - 0.12) * len, Math.sin(a - 0.12) * len], [x + Math.cos(a + 0.12) * len, Math.sin(a + 0.12) * len]]);
    }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  }

  // Four things at once bring lightning. At five the horsemen come: see doomsday in bands.js.
  function storm(dt, e, cx, tint) {
    if (e.combo > 3 && !still() && (boltIn -= dt) < 0) { boltIn = rand(0.35, 1); let x = rand(VW * 0.05, VW * 0.95); const pts = [[x, 0]]; for (let y = 0; y < floor;) { y += rand(8, 20); x += rand(-13, 13); pts.push([x, Math.min(floor, y)]); } bolts.push({ pts, left: 0.2 }); burst(x, floor, 10); }
    bolts = bolts.filter((b) => { b.left -= dt; g.globalAlpha = Math.min(1, b.left / 0.12); for (const [c, w] of [[tint, 3], ['#fff', 1]]) for (let i = 1; i < b.pts.length; i += 1) line(g, c, ...b.pts[i - 1], ...b.pts[i], w); g.globalAlpha = 1; return b.left > 0; });
  }

  // The fire climbs 48 times a second on every screen, whatever the pace of the pictures.
  let burn = 0; let dice = 1;
  function pyro(power, dt) {
    if (power <= 0 && !fire.lit) return;
    burn = Math.min(0.1, burn + dt); while (burn >= 1 / 48) { burn -= 1 / 48; climbFire(power); }
    g.imageSmoothingEnabled = false; g.drawImage(fire.c, 0, VH - 76, VW, 76);
  }
  function climbFire(power) {
    const { a, w, h, img, dots } = fire; let any = 0;
    for (let x = 0; x < w; x += 1) { const d = Math.abs(x / w - 0.5) * 2; const lick = 0.55 + 0.45 * Math.sin(x * 0.31 + t * 3.1) * Math.sin(x * 0.083 - t * 1.7); a[(h - 1) * w + x] = Math.min(35, Math.max(0, power * (0.28 + d * d * 1.1) * (6 + 34 * lick))); }
    for (let i = w; i < a.length; i += 1) {
      const v = a[i]; any |= v; const x = i % w;
      // One roll of the dice says how far a flame drifts and how much it cools.
      dice = (Math.imul(dice, 1103515245) + 12345) | 0; const side = ((dice >>> 16) & 255) % 3 - 1; const cool = (((dice >>> 8) & 255) < 205 ? 1 : 0) + ((dice >>> 24) < 102 ? 1 : 0);
      a[i - w + (x + side < 0 || x + side >= w ? 0 : side)] = v > cool ? v - cool : 0;
    }
    fire.lit = any > 0; for (let i = 0; i < a.length; i += 1) dots[i] = flames[a[i] > 35 ? 35 : a[i]]; fire.g.putImageData(img, 0, 0);
  }

  function mum(heat) {
    const x = Math.round(VW * 0.24); const y = VH - 6 - (still() ? 0 : Math.abs(Math.sin(t * 4)) * (1 + heat * 3));
    rect(g, '#7a4ad0', x - 6, y - 2, 12, 12); oval(g, '#b9b2c4', x, y - 8, 5, 5); rect(g, '#f0c8a4', x - 3, y - 7, 7, 5);
    rect(g, '#6a4a2a', x + 9, y - 14, 2, 18); rect(g, '#0b0910', x - 3, y - 26, 28, 13); rect(g, '#fff6e0', x - 2, y - 25, 26, 11);
    // "MY SON" spelled small
    const F = { M: ['101', '111', '101', '101', '101'], Y: ['101', '101', '010', '010', '010'], B: ['110', '101', '110', '101', '110'], A: ['010', '101', '111', '101', '101'] };
    [...'MY', ' ', ...'BABY'].forEach((ch, i) => { if (F[ch]) F[ch].forEach((row, j) => [...row].forEach((v, q) => { if (v === '1') rect(g, '#c2202f', x + 0 + i * 3.4 + q - 1, y - 22 + j); })); });
  }

  const hover = () => 58 + Math.max(0, floor - 110) * 0.4; // sky height for the ship and the whale, below the score
  const shipX = () => VW / 2 + (still() ? 0 : Math.sin(t * 0.9) * 10);
  function ship(u) {
    const x = Math.round(shipX()); const y = Math.round(-46 + u.in * (46 + hover()) - u.out * (92 + hover())); const wob = u.hurt > 0 ? rand(-3, 3) : 0;
    if (u.in > 0.95 && !u.out) {
      // Down to the boards for somebody at the side of the stage, into the crowd for everyone else.
      const bx = u.victimX; const by = u.victimY || VH - 12; g.globalAlpha = 0.22 + (still() ? 0 : 0.08 * Math.sin(t * 14)); const wide = u.victimY ? 6 : 0; poly(g, '#7dff6a', [[x - 13 - wide, y + 8], [x + 13 + wide, y + 8], [bx + 30 + wide, by], [bx - 30 - wide, by]]); if (wide) oval(g, '#7dff6a', bx, by, 36, 5); g.globalAlpha = 0.3; poly(g, '#d8ffd0', [[x - 6, y + 8], [x + 6, y + 8], [bx + 12, by], [bx - 12, by]]); g.globalAlpha = 1;
      if (!u.victimY) for (let i = 0; i < 7; i += 1) { const k = ((still() ? 0.5 : t * 0.35) + i / 7) % 1; const px = bx + Math.sin(i * 9 + t * 2) * 20 * (1 - k) + (x - bx) * k; const py = VH - 14 - (VH - 24 - y) * k; rect(g, '#0f0c14', px - 2, py, 5, 7); rect(g, '#0f0c14', px - 1, py - 4, 4, 4); rect(g, '#0f0c14', px - 5, py - 1, 3, 1); rect(g, '#0f0c14', px + 3, py - 1, 3, 1); }
    }
    const X = x + wob; oval(g, '#07060a', X, y - 12, 30, 20); oval(g, '#8fe8ff', X, y - 12, 28, 18); oval(g, '#d5f8ff', X - 9, y - 19, 9, 5);
    for (const [d, e] of [[-13, 0], [0, -3], [13, 0]]) { oval(g, '#2f9a3a', X + d, y - 9 + e, 5, 6); rect(g, '#07060a', X + d - 3, y - 10 + e, 2, 3); rect(g, '#07060a', X + d + 2, y - 10 + e, 2, 3); }
    oval(g, '#07060a', X, y, 74, 13); oval(g, '#6a6f7e', X, y - 1, 72, 11); oval(g, '#8f95a6', X, y - 4, 64, 6); oval(g, '#4a4e5c', X, y + 5, 46, 5);
    for (let i = 0; i < 13; i += 1) { const a = (i / 12) * 2 - 1; const on = Math.floor(t * 8 + i) % 3 === 0; rect(g, on ? '#fff' : ['#ff4d8d', '#ffd23f', '#7dff6a'][i % 3], X + a * 62 - 1, y + 2 + (1 - a * a) * 5, 4, 3); }
    mark(g, X, y - 1, 0.45, '#2c2f3a');
  }

  // Lights out: only the lantern, whoever holds it and the eyes of the dead can be seen.
  let dark = null;
  let light = 0; // grows from a small circle to the whole crowd
  function night(k, x, y) {
    if (!dark || dark[0].width !== VW || dark[0].height !== VH) dark = sheet(VW, VH); const [c, d] = dark; const flick = still() ? 0 : Math.sin(t * 11) * 1.5 + Math.sin(t * 7.3) * 1.5;
    d.globalCompositeOperation = 'source-over'; d.globalAlpha = 1; d.clearRect(0, 0, VW, VH); rect(d, '#04030a', 0, 0, VW, VH); d.globalCompositeOperation = 'destination-out'; d.globalAlpha = 0.3;
    for (let i = 5; i; i -= 1) { const r = i * (17 + light * 17); oval(d, '#000', x, y + light * 14, r + flick, r * 0.94 + flick); oval(d, '#000', VW / 2, foot() - 52, 14 + i * 8, 34 + i * 7); }
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.9 * k; g.drawImage(c, 0, 0); g.restore(); // the dark stays put when the stage shakes
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.07 * k; for (let i = 4; i; i -= 1) oval(g, '#ff9a3a', x, y + light * 14, i * (15 + light * 16) + flick); g.globalCompositeOperation = 'source-over'; g.globalAlpha = k; crowd.eyes(g); g.globalAlpha = 1;
  }

  // An empty ring, one dot thick.
  function ring2(c, x, y, rx, ry) { const n = Math.ceil((rx + ry) * 1.6); for (let i = 0; i < n; i += 1) { const a = (i / n) * Math.PI * 2; rect(g, c, x + Math.cos(a) * rx, y + Math.sin(a) * ry); } }
  let onStage = [];
  function figure(id, x, y, o) { hero(g, id, x, y, { t, ...o }); }

  function frame(dt, env) {
    env = { combo: 0, wild: 0, ...env };
    t += still() ? dt * 0.25 : dt;
    strumAt += dt; kick = Math.max(0, kick - dt * 6); flash = Math.max(0, flash - dt * 2); shake = Math.max(0, shake - dt * 14);
    for (const k of Object.keys(effects)) { effects[k].left -= dt; if (effects[k].left <= 0) delete effects[k]; }
    ring = ring.map((v) => Math.max(0, v - dt * 1.6)); drums.step(dt);
    const w = WORLDS[world]; const who = WORLDS[people]; const e = { ...env, hush: !!effects.hush || !!effects.lantern }; const cx = Math.round(VW / 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (shake > 0.4 && !still()) g.setTransform(1, 0, 0, 1, Math.round(rand(-shake, shake) / 2), Math.round(rand(-shake, shake) / 2));
    g.drawImage(back, 0, 0); g.save(); g.beginPath(); g.rect(0, 0, VW, floor); g.clip(); w.live(g, VW, floor, t, e); g.restore();
    if (effects.wall) { const rows = Math.ceil((1 - effects.wall.left / effects.wall.full) * 8); for (let j = 0; j < rows; j += 1) for (let i = 0; i < Math.ceil(VW / 27) + 1; i += 1) amp(g, i * 27 + (j % 2) * 13, floor + 8 - j * 21, w.lights[(i + j) % w.lights.length]); }
    beams(e); storm(dt, e, cx, w.lights[0]);
    // Whoever solos comes up through the floor while the guitar goes down, and afterwards the other way round.
    if (star && star.id !== solo) { star.k -= still() ? 1 : dt * 5; if (star.k <= 0) star = null; }
    if (star) star.k = star.id === solo ? Math.min(1, star.k + (still() ? 1 : dt * 3)) : star.k; else if (solo) { star = { id: solo, k: 0 }; burst(cx, foot(), 30, true); }
    const risen = star ? 1 - (1 - star.k) ** 3 : 0;
    const lifted = ufo && ufo.in > 0.95 && !ufo.out ? ufo.pull : 0; const lift = (id) => (ufo?.victim === id ? lifted * (floor - 2 - hover()) : 0);
    if ((band.drummer || who.drummer) && !(star && star.id === who.drummer)) { const up = lift('drummer'); if (!(ufo?.lost && ufo.victim === 'drummer')) drums.draw(g, cx, floor - 62 - Math.round(up), still(), who.drummer && { id: who.drummer, body: (c, x, y) => seated(c, who.drummer, x, y), shirt: shirtOf(who.drummer), skin: skinOf(who.drummer) }); } else { // his place, with nobody in it
      rect(g, '#0b0e17', cx - 40, floor - 4, 80, 18); rect(g, w.floor[2], cx - 39, floor - 3, 78, 11); rect(g, '#475569', cx - 1, floor - 16, 3, 14); rect(g, '#7a2a2a', cx - 7, floor - 19, 15, 4);
    }
    const slots = [-104, 104, -132, 132, -162, 162, -192, 192].filter((d) => Math.abs(d) < VW / 2 - 8);
    const nod = still() ? 0 : Math.max(0, Math.sin(t * (4 + e.heat * 7))) * (1 + e.heat * 2);
    // Two each side of the drums and one out in front, or one each side and two in front.
    const sides = slots.map((d) => [cx + d, floor + 14]); const near = slots.slice(0, 4).map((d) => [cx + d - Math.sign(d) * 6, floor + 14]); const front = [cx - 62, floor + 27];
    const places = slots.length < 4 ? [...near, front, [cx + 62, floor + 27]] : who.cast ? [...near, front] : sides;
    onStage = (who.cast || band.heroes).slice(0, places.length); const spot = (id, i) => (who.spots ? [cx + who.spots[id][0], floor + who.spots[id][1]] : places[i]);
    onStage.map((id, i) => ({ id, i, at: spot(id, i) })).sort((a, b) => a.at[1] - b.at[1]).forEach(({ id, i, at: [x, y] }) => { if (id === star?.id || (ufo?.lost && ufo.victim === id)) return; if (Math.abs(x - cx) < 40) x += Math.round(62 * risen); // makes room for the soloist
      const up = lift(id); if (ufo?.victim === id) { ufo.victimX = x; ufo.victimY = y + 3; } figure(id, up ? x + (shipX() - x) * Math.min(1, up / 14) * Math.min(1, (up + 18) / (y - 5 - hover())) : x, y + (i % 2) - up, { nod, strum: t * (id === 'saad' ? 24 : 9) + i, face: up > 0 }); });
    if (ufo?.victim === 'drummer' || ufo?.victim === 'crowd') ufo.victimX = ufo.victim === 'crowd' ? VW * 0.24 : cx;
    pyro(e.hush ? 0 : Math.max(0, e.heat - 0.45) * 1.3 + (e.boost ? 0.3 : 0) + Math.max(0, e.combo - 2) * 0.25 + (effects.pyro ? 0.9 : 0), dt);
    // Across the whole stage, once, when the fifth thing starts.
    if (effects.riders && !still()) { const q = effects.riders.full - effects.riders.left; for (let n = 0; n < 5; n += 1) rider(g, n, q * (VW + 520) / effects.riders.full - 60 - n * 92 - (n > 3 ? 30 : 0), floor + 62 - (n % 2) * 6, 1, t); }
    if (goths.busy) { goths.stand(gothSpots(), cx, foot()); goths.step(dt); goths.draw(g, false, foot()); }
    if (effects.drop) { const k = 1 - effects.drop.left / effects.drop.full; g.globalAlpha = 0.5 * (1 - k); for (const q of [0, 0.22, 0.44]) if (k > q) ring2(w.lights[0], cx, foot() - 4, 20 + (k - q) * VW * 0.8, 5 + (k - q) * 50); g.globalAlpha = 1; }
    if (star) {
      const y = foot(); const c = portrayed(star.id, { face: true, t, strum: t * 26, nod: still() ? 0 : Math.sin(t * 12) * 2, step: 2 });
      g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.28 * risen; light2(w.lights[0], [[cx - 3, 0], [cx + 3, 0], [cx + 46, y + 2], [cx - 46, y + 2]]); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; oval(g, '#00000066', cx, y, 34, 5);
      // Every pick makes them jump a little.
      const pop = still() ? 1 : 1 + kick * 0.06; g.save(); g.beginPath(); g.rect(0, 0, VW, y + 2); g.clip(); g.translate(cx, y); g.scale(pop, pop); g.imageSmoothingEnabled = false; g.drawImage(c, -c.width, -2 - FEET * 2 + Math.round((1 - risen) * 112), c.width * 2, c.height * 2); g.restore();
    }
    if (effects.voice && star) for (let i = 0; i < 4; i += 1) { const k = ((still() ? 0.4 : t * 0.8) + i / 4) % 1; g.globalAlpha = 0.55 * (1 - k); ring2(i % 2 ? '#fff' : w.lights[0], cx, foot() - 64, 12 + k * 96, 9 + k * 70); g.globalAlpha = 1; }
    if (effects.glass) { const { left, full } = effects.glass; const k = 1 - left / full; const r = seeded(77); for (let i = 0; i < 54; i += 1) { const x = r() * VW + (r() - 0.5) * 60 * k; const y = -10 + r() * floor * 0.7 + k * k * VH * (0.7 + r() * 0.6); const a = r() * 6 + k * 7 * (r() - 0.5); const z = 2 + r() * 4; poly(g, i % 3 ? '#cfeaff' : '#fff', [[x + Math.cos(a) * z, y + Math.sin(a) * z], [x + Math.cos(a + 2) * z, y + Math.sin(a + 2) * z], [x + Math.cos(a + 4) * z * 0.6, y + Math.sin(a + 4) * z * 0.6]]); } }
    if (effects.whale) { const k = 1 - effects.whale.left / effects.whale.full; const x = VW + 90 - k * (VW + 200); const y = hover() + 12 + Math.sin(t * 1.4) * 6; const wag = Math.sin(t * 3) * 8; const P = (c, p) => poly(g, c, p.map(([a, b]) => [x + a, y + b])); P('#07181e', [[-84, 0], [-66, -24], [-10, -34], [44, -20], [82, -4 + wag / 2], [112, -30 + wag], [106, -4 + wag], [116, 16 + wag], [80, 8 + wag / 2], [36, 22], [-34, 28], [-74, 18]]); P('#2a6f7e', [[-80, -1], [-64, -21], [-10, -31], [42, -18], [30, 2], [-40, 4]]); P('#d9efe8', [[-78, 6], [-26, 12], [28, 10], [-14, 24], [-66, 16]]); for (let i = 0; i < 6; i += 1) line(g, '#8fb8b0', -70 + x + i * 14, y + 9 + i * 0.6, -64 + x + i * 13, y + 18); P('#07181e', [[-22, 12], [6, 14], [-6, 48 - wag], [-24, 40 - wag]]); rect(g, '#fff', x - 58, y - 4, 4, 3); rect(g, '#07060a', x - 57, y - 4, 2, 3); }
    if (ufo) ship(ufo);
    // The guitar, unless a soloist has taken its place
    if (risen < 1) {
    const b = bridge(); const jig = still() ? 0 : Math.round(Math.sin(strumAt * 60) * kick * 2.4); const ox = b.x + jig; const oy = b.y + Math.round(kick * 2 + risen * 130) - (still() ? 0 : Math.round(Math.sin(t * 1.7) * 1.4));
    // It swells a little under each pick.
    const pop = still() ? 1 : 1 + kick * 0.07; const px0 = ox - 43 * gsize; const py0 = oy - 6 * gsize; g.save(); g.translate(px0, py0); g.scale(pop, pop); g.translate(-px0, -py0);
    const rings = ring.some((v) => v > 0.02); g.drawImage(rings ? guitar.c : guitar.quiet, ox - guitar.ox, oy - guitar.oy);
    if (rings) { const n = ring.length; ring.forEach((v, i) => string(g, i, ox, oy, v * (2.2 + e.heat * 1.6) * Math.min(1, 4 / n), v > 0.6 && n < 6)); }
    g.restore();
    }
    if (effects.notes && star) for (let i = 0; i < 3; i += 1) { const [x, y] = hands(); burst(x + rand(-34, 34), y + rand(-12, 8), 1); }
    if (goths.busy) goths.draw(g, true, foot());
    // Sparks, the audience, mum
    sparks = sparks.filter((p) => { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; if (p.life > 0) rect(g, p.c, p.x, p.y, p.z, p.z); return p.life > 0; });
    crowd.step(dt, { heat: e.heat, pit: e.pit, busy: !!ufo || goths.on > 0, goths: goths.on > 0 }); crowd.draw(g, { wild: e.wild });
    if (band.mum) mum(e.heat);
    if (!effects.lantern) light = 0; else { const { left, full, wide = 0 } = effects.lantern; light = still() ? wide : light + (wide - light) * Math.min(1, dt * 2.5); night(Math.min(1, (full - left) / 0.7, left / 0.5), cx + 34, foot() - 28); }
    if (effects.hush) { g.globalAlpha = 0.55; rect(g, '#05030a', 0, 0, VW, VH); g.globalAlpha = 1; }
    if (flash > 0 && !still()) { g.globalAlpha = flash * 0.5; rect(g, '#fff', 0, 0, VW, VH); g.globalAlpha = 1; }
    // A finger hides what it hits, so a pick shows where the last tap landed. The mouse has one of its own.
    if (lastTap) lastTap.t += dt;
    const p = lastTap && lastTap.t < 0.35 ? lastTap : null;
    if (p) { const dip = strumAt < 0.12 ? Math.sin((strumAt / 0.12) * Math.PI) * 7 : 0; const x = Math.round(p.x); const y = Math.round(p.y + dip); poly(g, '#07060a', [[x - 9, y - 17], [x, y - 20], [x + 9, y - 17], [x + 7, y - 7], [x, y + 2], [x - 7, y - 7]]); poly(g, w.ui.acc, [[x - 7, y - 16], [x, y - 18], [x + 7, y - 16], [x + 5, y - 7], [x, y], [x - 5, y - 7]]); rect(g, '#ffffffaa', x - 4, y - 15, 3, 2); }
    // Sharp text on top
    floats = floats.filter((q) => (q.life -= dt) > 0); if (inked) f.clearRect(0, 0, W, H); inked = floats.length > 0;
    for (const words of [false, true]) for (const q of floats) { // numbers first, so they never cover the words
      if (words !== q.rise < 30) continue; const k = 1 - q.life / q.full; const y = Math.min(H - 5, q.y - (still() ? 0 : q.rise * (q.even ? k : 1 - (1 - k) ** 2)));
      f.globalAlpha = Math.min(1, q.life / (q.full * 0.35)); write(q, y);
    }
    f.globalAlpha = 1;
  }

  return {
    resize, frame, setWorld, setBand, setStrings, pluck, burst, effect, float, shout, crowd,
    setCrowd(n, crew, guests) { crowd.hire(crew, guests); crowd.fill(n); },
    burstAt(x, y, n, big, how) { burst(...toV(x, y), n, big, how === 'ice' ? ICE : how ? LUCK : undefined); },
    goths(n) { goths.bring(n); },
    beat(name) { drums.hit(name); if (name === 'kick') crowd.hop(0.5); },
    setSolo(id) { solo = id; },
    setUfo(u) { ufo = u; },
    shake(n) { shake = Math.max(shake, n); }, flash() { flash = 1; },
    clear() { effects = {}; solo = null; star = null; ufo = null; floats = []; sparks = []; bolts = []; beamed = []; crowd.clear(); goths.clear(); },
    get lane() { return lane; }, set lane(v) { lane = v; laid += 1; },
    get size() { return { W, H }; }, get edge() { return (floor + 16) * s; }, // where the front of the stage is, for whoever walks along it
    get head() { return (foot() - 96) * s; }, get feet() { return (foot() - 14) * s; }, get aside() { return star ? 40 * s : 0; }, // a soloist: top, bottom and half as wide
    get goth() { return goths.on > 0; }, get beamed() { return beamed; }, get cast() { return onStage; },
    get guitarBox() { const b = bridge(); return { x: (b.x - 135 * gsize) * s, y: (b.y - 48 * gsize) * s, w: Math.min(W, 184 * gsize * s), h: 84 * gsize * s }; },
    // The guitar and the soloist who takes its place.
    get tapBox() { const b = this.guitarBox; const x = Math.min(b.x, (VW / 2 - 44) * s); const y = Math.min(b.y, (foot() - 108) * s); return { x, y, w: Math.max(b.x + b.w, (VW / 2 + 44) * s) - x, h: Math.max(b.y + b.h, foot() * s) - y }; },
  };
}
