// One world per band: colours, backdrop, guitar, drum pattern and a melody written for this game.

import { rect, line, oval, poly, mark, sign } from './draw.js?v=29';
import { rider } from './riders.js?v=29';

const IMPACT = "Impact, 'Haettenschweiler', 'HelveticaNeue-CondensedBlack', 'AvenirNextCondensed-Heavy', 'Roboto Condensed', 'Arial Narrow', sans-serif";
const SERIF = "'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";
const MONO = "ui-monospace, 'SF Mono', Menlo, Consolas, 'Roboto Mono', monospace";
const WIDE = "'Avenir Next', 'Futura', 'Century Gothic', 'Trebuchet MS', sans-serif";

const sky = (g, w, h, stops) => { const n = stops.length - 1; for (let y = 0; y < h; y += 1) { const k = (y / h) * n; const i = Math.min(n, Math.floor(k + ((y % 2) * 0.35))); rect(g, stops[i], 0, y, w, 1); } };
const stars = (g, w, h, r, n, c = '#fff') => { for (let i = 0; i < n; i += 1) { g.globalAlpha = 0.25 + r() * 0.75; rect(g, c, r() * w, r() * h); } g.globalAlpha = 1; };
const ridge = (g, c, w, h, base, bump, r, step = 9) => { const pts = [[0, h]]; for (let x = 0; x <= w + step; x += step) pts.push([x, base - r() * bump]); pts.push([w + step, h]); poly(g, c, pts); };
const pine = (g, x, y, s, c, snow) => { for (let i = 0; i < 5; i += 1) { const w = (i + 1.4) * s; poly(g, c, [[x, y - s * (11 - i * 2.2)], [x + w, y - s * (6.4 - i * 2)], [x - w, y - s * (6.4 - i * 2)]]); if (snow) poly(g, snow, [[x, y - s * (11 - i * 2.2)], [x + w * 0.3, y - s * (9.4 - i * 2.1)], [x, y - s * (8.9 - i * 2.1)], [x - w * 0.35, y - s * (9.2 - i * 2.1)]]); } rect(g, c, x - 1, y - s * 2, 2, s * 2); };
const bare = (g, c, x, y, len, a, r, d = 0) => { const x2 = x + Math.cos(a) * len; const y2 = y + Math.sin(a) * len; line(g, c, x, y, x2, y2, d < 2 ? 2 : 1); if (d < 5) for (const s of [-1, 1]) bare(g, c, x2, y2, len * (0.62 + r() * 0.2), a + s * (0.3 + r() * 0.4), r, d + 1); };
const glow = (g, c, x, y, rad, k = 0.16) => { for (let i = 3; i > 0; i -= 1) { g.globalAlpha = k; oval(g, c, x, y, (rad * i) / 3); } g.globalAlpha = 1; };
// On a tall stage whatever hangs in the sky hangs below the score, not behind it.
const drop = (h) => (h > 180 ? Math.round(h * 0.26) : 0);
const dial = (w, h) => (drop(h) ? [w / 2, drop(h) + 56] : [w / 2 + 70, 52]);
const ridgeLine = (g, w, y) => { for (let x = 0; x < w; x += 3) rect(g, '#0c110f', x, y + Math.round(Math.sin(x * 0.09) * 1.5), 3, 4); };
const blink = (t, i, every = 1) => Math.sin(t * every + i * 7.3) > 0.2;

// `cast` is who stands on that stage, `spots` where (from the middle, from the back of the floor),
// and `drummer` who takes the stool there (else the Oddmeter drummer). The garage and the last stage have no cast: your own heroes play there.
export const NAMES = {
  clem: 'Clem', bursheh: 'Bursheh', qais: 'Qais',
  tommy: 'Tommy Rogers', paul: 'Paul Waggoner', dan: 'Dan Briggs', abbath: 'Abbath', apollyon: 'Apollyon', devin2: 'another Devin', devin3: 'a third Devin', devin4: 'one of the Devins',
  jens: 'Jens Kidman', fredrik: 'Fredrik Thordendal', marten: 'Mårten Hagström', dick: 'Dick Lövgren', akesson: 'Fredrik Åkesson', mendez: 'Martín Méndez', svalberg: 'Joakim Svalberg', joe: 'Joe Duplantier', christian: 'Christian Andreu', jeanmi: 'Jean-Michel Labadie',
  labrie: 'James LaBrie', myung: 'John Myung', rudess: 'Jordan Rudess', dave: 'Dave Mustaine', teemu: 'Teemu Mäntysaari', lomenzo: 'James LoMenzo', shadows: 'M. Shadows', syn: 'Synyster Gates', zacky: 'Zacky Vengeance', johnny: 'Johnny Christ',
  bruce: 'Bruce Dickinson', steve: 'Steve Harris', murray: 'Dave Murray', adrian: 'Adrian Smith', janick: 'Janick Gers', ozzy: 'Ozzy', tony: 'Tony Iommi', geezer: 'Geezer Butler', kirk: 'Kirk Hammett', rob: 'Robert Trujillo',
};
export const WORLDS = {
  // Not a band: what every stage turns into while all five things run at once. Whoever was playing plays on.
  doomsday: {
    name: 'The Apocalypse', head: IMPACT, ui: { bg: '#0e0302', panel: '#210806', raise: '#38110b', line: '#8f2c1b', ink: '#fff3e6', dim: '#e2a792', acc: '#ff5232', on: '#1d0400' },
    lights: ['#ff5232', '#ffb02a', '#fff1c0'], fire: ['#4a0600', '#d1240a', '#ff8a1f', '#fff6c4'], floor: ['#2a100c', '#1b0906', '#ff6a1f'],
    guitar: { shape: 'vee', head: 'vee', body: '#1b0906', edge: '#ff5232', shine: '#ffb02a', pin: '#ff8a1f', board: '#120605', dots: '#ffd23f', pickups: ['emg', 'emg'], bridge: 'floyd', knobs: [[22, 17], [28, 21]] },
    tune: { root: 40, notes: [0, 1, 6, 7, 6, 1] }, bpm: 176, beat: 'kskskskskskskskc', blast: true,
    back(g, w, h, r) {
      sky(g, w, h, ['#0c0204', '#2a0507', '#5c0c0b', '#a5230e', '#ff6a1a']); const c = w / 2; const y = Math.max(h * 0.42, drop(h) + 44); const big = Math.min(46, h * 0.36);
      // A black sun, right behind the drummer
      glow(g, '#ffb02a', c, y, big * 1.7, 0.13); oval(g, '#fff1c0', c, y, big + 3); oval(g, '#ffb02a', c, y, big + 1); oval(g, '#0c0204', c, y, big - 1);
      for (let i = 0; i < 26; i += 1) { const a = (i / 26) * Math.PI * 2; const l = big + 6 + r() * 12; line(g, i % 3 ? '#ffb02a' : '#fff1c0', c + Math.cos(a) * (big + 3), y + Math.sin(a) * (big + 3), c + Math.cos(a) * l, y + Math.sin(a) * l); }
      ridge(g, '#4a0d0a', w, h, h - 20, 22, r, 12);
      // What is left of the last town that asked for an encore
      for (let i = 0; i < 16; i += 1) { const x = (i / 15) * w; if (Math.abs(x - c) < 50) continue; const tall = 18 + r() * 38; const wide = 7 + r() * 9; poly(g, '#170504', [[x, h], [x, h - tall], [x + wide * 0.4, h - tall * (0.75 + r() * 0.35)], [x + wide * 0.6, h - tall * 0.8], [x + wide, h - tall * (0.6 + r() * 0.5)], [x + wide, h]]); if (r() > 0.4) rect(g, '#ff8a1f', x + wide * 0.4, h - tall * 0.5, 2, 3); }
      rect(g, '#170504', 0, h - 5, w, 5);
    },
    // The stage floor has come apart, and it glows underneath.
    ground(g, w, y0, h, r) { for (let i = 0; i < 9; i += 1) { let x = r() * w; let y = y0 + 6 + r() * (h - y0) * 0.6; for (let j = 0; j < 7; j += 1) { const x2 = x + (r() - 0.5) * 34; const y2 = y + 3 + r() * 9; line(g, '#7a1606', x, y, x2, y2, 3); line(g, j % 2 ? '#ff6a1f' : '#ffb02a', x, y, x2, y2); x = x2; y = y2; } } },
    live(g, w, h, t) {
      // They ride round and round for as long as it lasts, the van at the back.
      const long = w + 420; for (let n = 0; n < 5; n += 1) { const x = ((t * 74 - n * 62 - (n > 3 ? 26 : 0)) % long + long) % long - 70; if (x < w + 50) rider(g, n, x, h - 14 - (n % 2) * 5, 0.52, t); }
      for (let i = 0; i < 3; i += 1) { const k = (t * 0.55 + i * 0.37) % 1; const s = Math.floor(t * 0.55 + i * 0.37) * 7 + i * 3; const x0 = (s * 61) % w; if (k < 0.4) { const q = k / 0.4; const x = x0 + q * 46; const y = q * (h - 12); line(g, '#ff8a1f', x - 14, y - 26, x, y, 3); line(g, '#fff1c0', x - 7, y - 13, x, y, 2); oval(g, '#fff1c0', x, y, 2); } else if (k < 0.6) { g.globalAlpha = (0.6 - k) * 4; oval(g, '#ffb02a', x0 + 46, h - 12, (k - 0.4) * 90, (k - 0.4) * 40); g.globalAlpha = 1; } }
      for (let i = 0; i < 40; i += 1) { const k = (t * (0.12 + (i % 5) * 0.04) + i * 0.137) % 1; g.globalAlpha = Math.sin(k * Math.PI); rect(g, ['#ff5232', '#ffb02a', '#fff1c0'][i % 3], (i * 71.3 + Math.sin(t * 2 + i) * 9) % w, h - k * h, i % 4 ? 1 : 2, i % 4 ? 1 : 2); } g.globalAlpha = 1;
    },
  },
  garage: {
    head: IMPACT, ui: { bg: '#0d0b0c', panel: '#1b1718', raise: '#2a2324', line: '#4a3d3a', ink: '#f2e9dc', dim: '#b3a493', acc: '#ffb02a', on: '#1a1008' },
    lights: ['#ffc56a'], fire: ['#5a1a08', '#d9480f', '#ffb02a', '#fff1c0'], floor: ['#2a2422', '#1c1817', '#3a302b'],
    guitar: { shape: 'strat', head: 'fender', wood: '#d8b06c', body: '#7a3216', edge: '#2a1109', shine: '#e8a05a', burst: ['#b8602a', '#e2a44c'], guard: '#e8dcc0', pickups: ['single', 'single', 'single'], bridge: 'hard', knobs: [[13, 15], [20, 16]], knob: '#efe6d2' },
    tune: { root: 45, notes: [0, 3, 5, 7, 5, 3] }, bpm: 112, beat: 'k.h.s.h.k.k.s.h.',
    back(g, w, h, r) {
      rect(g, '#241d1c', 0, 0, w, h);
      for (let y = 0; y < h; y += 7) for (let x = -((y / 7) % 2) * 8; x < w; x += 16) rect(g, r() > 0.8 ? '#332826' : '#2b2220', x, y, 15, 6);
      rect(g, '#141010', w / 2 - 92, 18, 184, h); for (let i = 0; i < 6; i += 1) { rect(g, i % 2 ? '#38302f' : '#3e3533', w / 2 - 89, 21 + i * 21, 178, 19); for (let k = 0; k < 6; k += 1) rect(g, '#2c2524', w / 2 - 84 + k * 29, 24 + i * 21, 24, 12); }
      // Shelf of paint, washing machine, bike, a poster of nobody
      rect(g, '#5a3f2a', 4, 62, 44, 3); [['#c2202f', 6], ['#2f7fd0', 17], ['#4fc06a', 28], ['#e8dcc0', 38]].forEach(([c, x]) => { rect(g, '#0b0910', x - 1, 51, 9, 11); rect(g, c, x, 53, 7, 8); rect(g, '#c9ced8', x, 52, 7, 1); });
      rect(g, '#0b0910', 7, h - 38, 32, 38); rect(g, '#d9dbe2', 8, h - 37, 30, 36); rect(g, '#aeb2be', 8, h - 37, 30, 6); rect(g, '#c2202f', 32, h - 35, 3, 2);
      rect(g, '#0b0910', w - 44, 40, 34, 44); rect(g, '#d9d2c4', w - 43, 41, 32, 42); mark(g, w - 27, 58, 1.3, '#17171c'); rect(g, '#17171c', w - 39, 76, 24, 3);
      for (const x of [w - 38, w - 14]) { oval(g, '#0b0910', x, h - 10, 10); oval(g, '#2b2220', x, h - 10, 8); line(g, '#6a6f7a', x - 8, h - 10, x + 8, h - 10); line(g, '#6a6f7a', x, h - 18, x, h - 2); } line(g, '#c2202f', w - 38, h - 10, w - 28, h - 24, 2); line(g, '#c2202f', w - 28, h - 24, w - 14, h - 10, 2); line(g, '#c2202f', w - 32, h - 26, w - 18, h - 27, 2);
    },
    live(g, w, h, t) {
      const a = t * 5; oval(g, '#0b0910', 23, h - 17, 11); oval(g, '#5a7a9a', 23, h - 17, 9); for (let i = 0; i < 3; i += 1) rect(g, ['#17171c', '#26232e', '#c2202f'][i], 21 + Math.cos(a + i * 2) * 5, h - 19 + Math.sin(a + i * 2) * 5, 5, 4);
      const on = Math.sin(t * 1.3) > -0.97; const x = w / 2 - 104 + Math.sin(t * 1.1) * 2; line(g, '#0b0910', w / 2 - 104, 0, x, 34); if (on) glow(g, '#ffd98a', x, 38, 26, 0.12); oval(g, on ? '#fff1c0' : '#6a5a3a', x, 38, 3, 4);
    },
  },
  orphic: {
    cast: ['saad', 'clem', 'sharkas', 'bursheh'], drummer: 'qais', spots: { saad: [-98, 14], clem: [-62, 27], sharkas: [0, 27], bursheh: [98, 14] },
    head: SERIF, weight: 700, ui: { bg: '#080b0a', panel: '#121715', raise: '#1f2724', line: '#46544d', ink: '#f3f5ef', dim: '#a9b5ac', acc: '#f3cf7c', on: '#191205' },
    lights: ['#f3cf7c', '#9fb0a6'], fire: ['#3a1d06', '#a85a12', '#f0b23c', '#fff3cf'], floor: ['#181d1b', '#0f1312', '#28312d'],
    guitar: { shape: 'headless', head: 'none', body: '#7a4a16', edge: '#17110a', shine: '#f0c070', burst: ['#b87422', '#e8a93a'], board: '#241710', dots: '#fff0c0', pickups: ['hum', 'hum'], bridge: 'hard', knobs: [[18, 12]] },
    tune: { root: 40, notes: [0, 7, 3, 8, 7, 2, 3, 0] }, bpm: 58, slow: true, beat: 'c.k.s...k.k.s...',
    back(g, w, h, r) {
      sky(g, w, h, ['#070a09', '#0d1312', '#18211e', '#2a3732', '#44534b']); const c = w / 2;
      // Fog and far trees
      for (let i = 0; i < 16; i += 1) { const x = r() * w; const tw = 2 + r() * 4; g.globalAlpha = 0.5; rect(g, '#1a2420', x, 0, tw, h); g.globalAlpha = 1; }
      // The glowing gate, grown out of two old trees
      const gw = Math.min(58, w * 0.2); const top = 22; const door = (k) => [[c - gw * k, h], [c - gw * k, h * 0.5], [c - gw * k * 0.62, top + 26 - k * 8], [c, top + 8 - k * 12], [c + gw * k * 0.62, top + 26 - k * 8], [c + gw * k, h * 0.5], [c + gw * k, h]];
      glow(g, '#f0a830', c, h * 0.5, gw * 2.1, 0.09); poly(g, '#0a0d0b', door(1.22)); poly(g, '#7a4710', door(0.98)); poly(g, '#c07a1c', door(0.86)); poly(g, '#eeb04a', door(0.66)); poly(g, '#ffdf98', door(0.4));
      for (const s of [-1, 1]) {
        for (let i = 0; i < 9; i += 1) line(g, i % 2 ? '#141a17' : '#0a0d0b', c + s * (gw * 1.12 + i * 1.5), h, c + s * (gw * (1.02 + Math.sin(i) * 0.1) + i), h * 0.44, 2);
        for (let i = 0; i < 6; i += 1) line(g, '#0a0d0b', c + s * gw * (1.1 - i * 0.05), h * 0.62 - i * 7, c + s * gw * (0.45 - i * 0.07), h * 0.36 - i * 3, 1);
        bare(g, '#0a0d0b', c + s * gw * 1.15, h * 0.5, 20, -Math.PI / 2 + s * 0.5, r); bare(g, '#0c100e', c + s * (gw + 74), h, 34, -Math.PI / 2 - s * 0.12, r);
      }
      ridge(g, '#0a0d0c', w, h, h - 8, 7, r, 8);
    },
    live(g, w, h, t) {
      const c = w / 2; const far = Math.min(150, w / 2 - 20); const gate = c - Math.min(58, w * 0.2) * 1.1;
      g.globalAlpha = 0.1 + Math.sin(t * 0.8) * 0.03; oval(g, '#fff3cf', c - far, drop(h) + 34, 22); g.globalAlpha = 0.92; sign(g, Math.round(c - far), drop(h) + 34, 13, '#f4f6f1'); g.globalAlpha = 1;
      // The voyager walks into the light with a lantern and three cats, in no hurry
      const walk = (t * 5 + 30) % (gate + 70); const x = walk - 10; const fade = Math.max(0, Math.min(1, (gate + 14 - x) / 14)); const y = Math.round(h * 0.62); g.globalAlpha = 0.9; ridgeLine(g, gate, y); g.globalAlpha = 1; const bob = Math.round(Math.abs(Math.sin(t * 2.2)));
      g.globalAlpha = 0.14 * fade; for (let i = 3; i; i -= 1) oval(g, '#ffce6a', x + 9, y - 9, i * 6); g.globalAlpha = fade;
      poly(g, '#040605', [[x - 5, y + 1], [x - 3, y - 12 - bob], [x, y - 17 - bob], [x + 3, y - 12 - bob], [x + 5, y + 1]]); line(g, '#040605', x + 2, y - 11 - bob, x + 9, y - 13 - bob); rect(g, '#ffe9b0', x + 8, y - 11 - bob, 3, 4);
      for (let i = 0; i < 3; i += 1) { const q = x - 14 - i * 9; g.globalAlpha = Math.max(0, Math.min(1, (gate + 8 - q) / 14)); const p = Math.round(Math.sin(t * 5 + i * 2)); rect(g, '#040605', q, y - 4, 6, 3); rect(g, '#040605', q + 5, y - 6, 3, 3); rect(g, '#040605', q + 5, y - 7); rect(g, '#040605', q + 7, y - 7); rect(g, '#040605', q - 1, y - 8 + (i % 2), 1, 4); rect(g, '#040605', q + (p > 0 ? 1 : 0), y - 1, 1, 2); rect(g, '#040605', q + 4 + (p > 0 ? 0 : 1), y - 1, 1, 2); rect(g, '#f3cf7c', q + 7, y - 5); }
      g.globalAlpha = 0.1; for (let i = 0; i < 6; i += 1) oval(g, '#c9d6cd', ((t * (3 + i) + i * 83) % (w + 180)) - 90, h - 10 - i * 9, 80, 6); g.globalAlpha = 1;
      for (let i = 0; i < 12; i += 1) { const k = (t * 0.06 + i * 0.137) % 1; g.globalAlpha = Math.sin(k * Math.PI) * 0.8; rect(g, '#ffce6a', (i * 71.3) % w + Math.sin(t + i) * 7, h - k * h * 0.9, 1, 1); } g.globalAlpha = 1;
    },
  },
  btbam: {
    cast: ['tommy', 'paul', 'dan'],
    head: WIDE, weight: 800, ui: { bg: '#050a1a', panel: '#0c1433', raise: '#14204c', line: '#33498f', ink: '#eef3ff', dim: '#9fb0dd', acc: '#ff6fae', on: '#22061a' },
    lights: ['#4c8dff', '#ff6fae', '#7dffcf'], fire: ['#0b1d6a', '#2f63ff', '#ff6fae', '#fff'], floor: ['#101a44', '#0a1130', '#1b2a66'],
    guitar: { shape: 'super', head: 'point', body: '#e6e2da', edge: '#7d7a78', wood: '#e6e2da', shine: '#fff', grain: '#b3aca2', board: '#4a2e22', pickups: ['hum', 'hum'], bridge: 'floyd', knobs: [[20, 15], [26, 11]] },
    tune: { root: 47, notes: [0, 7, 14, 15, 12, 10, 7, 3, 5, 12, 14, 10] }, bpm: 138, beat: 'k.kss.k.hk.s.h',
    back(g, w, h, r) {
      rect(g, '#0b1440', 0, 0, w, h);
      for (let y = 4; y < h; y += 14) for (let x = (y % 28 ? 0 : 9); x < w; x += 18) { rect(g, '#13205c', x, y, 6, 6); rect(g, '#1b2c78', x + 2, y + 2, 2, 2); }
      rect(g, '#070d2c', 0, h - 26, w, 26); rect(g, '#2a3f9a', 0, h - 27, w, 1);
      // Hotel corridor doors: every room number is a time signature
      const c = w / 2; [-122, -92, 92, 122, -152, 152, -182, 182].forEach((d, i) => { const x = c + d; rect(g, '#050a20', x - 12, 46, 24, h - 46); rect(g, i % 3 === 0 ? '#7a2a5a' : '#24388a', x - 10, 48, 20, h - 48); rect(g, '#0b1440', x - 7, 54, 14, 20); rect(g, '#0b1440', x - 7, 80, 14, h - 86); rect(g, '#ffd23f', x + 6, 82, 2, 2); });
      const elev = c; rect(g, '#050a20', elev - 40, 36, 80, h); rect(g, '#33469a', elev - 37, 40, 36, h); rect(g, '#33469a', elev + 1, 40, 36, h); for (let i = 0; i < 9; i += 1) rect(g, '#ffd23f', elev - 22 + i * 5, 38, 2, 1);
      if (r() > 2) stars(g, w, h, r, 1);
    },
    live(g, w, h, t) {
      const c = w / 2; const on = Math.sin(t * 2.1) > -0.9; const sign = (ch, x, y, col) => { const F = { H: ['101', '101', '111', '101', '101'], O: ['111', '101', '101', '101', '111'], T: ['111', '010', '010', '010', '010'], E: ['111', '100', '110', '100', '111'], L: ['100', '100', '100', '100', '111'] }[ch]; F.forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') rect(g, col, x + i * 2, y + j * 2, 2, 2); })); };
      [...'HOTEL'].forEach((ch, i) => { const lit = on && !(i === 0 && Math.sin(t * 7) > 0.4); sign(ch, c - 126 + i * 9, 24, lit ? '#ff6fae' : '#4a2348'); }); if (on) glow(g, '#ff6fae', c - 104, 29, 28, 0.07);
      const k = Math.floor((Math.sin(t * 0.6) * 0.5 + 0.5) * 8); rect(g, '#ff4d6d', c - 22 + k * 5, 37, 2, 3);
      [-122, -92, 92, 122, -152, 152].forEach((d, i) => { if (Math.floor(t / 1.7 + i * 1.3) % 5 === 0) { g.globalAlpha = 0.8; rect(g, ['#7dffcf', '#ffd23f', '#ff6fae'][i % 3], c + d - 7, 54, 14, 20); g.globalAlpha = 1; rect(g, '#050a20', c + d - 2, 62, 4, 12); oval(g, '#050a20', c + d, 60, 3); } });
    },
  },
  immortal: {
    cast: ['abbath', 'apollyon'],
    head: IMPACT, ui: { bg: '#06080d', panel: '#0f141d', raise: '#192130', line: '#3b4a63', ink: '#f4f8ff', dim: '#a3b2c9', acc: '#9fd0ff', on: '#071019' },
    lights: ['#cfe6ff', '#6aa8ff'], fire: ['#12305a', '#3f86d9', '#bfe4ff', '#fff'], floor: ['#c9d6e6', '#a9bace', '#e8f1fb'],
    guitar: { shape: 'vee', head: 'vee', body: '#15161d', edge: '#3b3f4c', shine: '#aeb8c8', pin: '#c3ccd8', board: '#14141a', dots: '#e6edf5', pickups: ['emg', 'emg'], bridge: 'floyd', knobs: [[22, 17], [28, 21]] },
    tune: { root: 45, notes: [0, 7, 8, 7, 3, 7, 2, 7] }, bpm: 176, beat: 'kskskskskskskskc', blast: true,
    back(g, w, h, r) {
      sky(g, w, h, ['#04060b', '#070c16', '#0c1524', '#142238', '#1f3350']); stars(g, w, h * 0.5, r, 60);
      const y = drop(h); oval(g, '#dfeaf7', w * 0.5 + 52, y + 40, 13); oval(g, '#b7c8dd', w * 0.5 + 48, y + 37, 3); oval(g, '#b7c8dd', w * 0.5 + 57, y + 45, 2);
      ridge(g, '#1c2a40', w, h, y + 86, 44, r, 22); ridge(g, '#2d4260', w, h, y + 112, 34, r, 15);
      for (let i = 0; i < 26; i += 1) { const x = (i / 25) * w; const near = Math.abs(x - w / 2) / (w / 2); pine(g, x + r() * 8, h + 4 - (1 - near) * 10, 3 + near * 5 + r() * 2, '#0b131f', '#c9dcf0'); }
      rect(g, '#e8f1fb', 0, h - 5, w, 5);
    },
    live(g, w, h, t) { for (let i = 0; i < 70; i += 1) { const s = 9 + (i % 5) * 7; const y = (t * s + i * 37) % (h + 60); rect(g, i % 4 ? '#dfeaf7' : '#fff', (i * 53 + Math.sin(t * 0.8 + i) * 9 + t * 6) % w, y, i % 6 ? 1 : 2, i % 6 ? 1 : 2); } },
  },
  devin: {
    cast: ['devin', 'devin2', 'devin3', 'devin4'],
    head: WIDE, weight: 800, ui: { bg: '#0d0618', panel: '#1a0d30', raise: '#28154a', line: '#5a3796', ink: '#fbf3ff', dim: '#bfa6e0', acc: '#ff8ae0', on: '#2a0a28' },
    lights: ['#ff8ae0', '#8a5cff', '#5ce1ff', '#ffd23f'], fire: ['#3a0f7a', '#a03cff', '#ff8ae0', '#fff'], floor: ['#22103f', '#170a2c', '#371c62'],
    guitar: { shape: 'storm', head: 'bird', body: '#262230', edge: '#6c6480', shine: '#b9aede', flame: '#453e58', board: '#17131c', dots: '#ff8ae0', inlay: 'circle', pickups: ['emg', 'emg'], bridge: 'hard', knobs: [[20, 15], [27, 10]] },
    tune: { root: 48, notes: [0, 7, 12, 16, 14, 12, 7, 11] }, bpm: 124, beat: 'k.k.s...k.kks...',
    back(g, w, h, r) {
      sky(g, w, h, ['#0a0418', '#160830', '#2a0f52', '#4a1a7a', '#7a2f9a']); stars(g, w, h * 0.8, r, 120);
      for (let i = 0; i < 9; i += 1) { g.globalAlpha = 0.1; oval(g, ['#ff8ae0', '#5ce1ff', '#8a5cff'][i % 3], r() * w, 20 + r() * 60, 20 + r() * 34, 6 + r() * 10); } g.globalAlpha = 1;
      const y = drop(h); oval(g, '#ffb35c', w / 2 + 100, y + 50, 14); oval(g, '#ffd98a', w / 2 + 96, y + 46, 7); poly(g, '#ff8ae0', [[w / 2 + 74, y + 56], [w / 2 + 126, y + 44], [w / 2 + 128, y + 47], [w / 2 + 76, y + 59]]);
      // The biggest cup of coffee in the omniverse
      const x = w / 2 - 104; g.save(); g.translate(0, h - 150); rect(g, '#0b0618', x - 20, 68, 40, 46); rect(g, '#0b0618', x - 30, 76, 12, 24); rect(g, '#f4efff', x - 18, 70, 36, 42); rect(g, '#f4efff', x - 28, 78, 10, 4); rect(g, '#f4efff', x - 28, 78, 4, 20); rect(g, '#f4efff', x - 28, 95, 10, 4); rect(g, '#cdbfe6', x + 11, 70, 7, 42); rect(g, '#5a2f1a', x - 16, 70, 32, 5); poly(g, '#ff4d8d', [[x, 100], [x - 9, 90], [x - 5, 85], [x, 89], [x + 5, 85], [x + 9, 90]]); g.restore();
      for (const s of [-1, 1]) for (let i = 0; i < 4; i += 1) for (let j = 0; j < 3; j += 1) { const ax = w / 2 + s * (98 + i * 26) - 12; const ay = h - 22 - j * 20; if (s < 0 && j > 0 && i < 2) continue; rect(g, '#0b0618', ax, ay, 24, 19); rect(g, '#2a1550', ax + 1, ay + 1, 22, 4); rect(g, '#1c0e38', ax + 1, ay + 6, 22, 12); for (let k = 0; k < 5; k += 1) rect(g, k % 2 ? '#ff8ae0' : '#5ce1ff', ax + 3 + k * 4, ay + 2, 2, 1); }
    },
    live(g, w, h, t) { const x = w / 2 - 104; for (let i = 0; i < 9; i += 1) { const k = (t * 0.3 + i / 9) % 1; g.globalAlpha = 0.4 * (1 - k); oval(g, '#fff', x + Math.sin(t * 2 + i * 2) * (3 + k * 8), h - 85 - k * 34, 2 + k * 5); } g.globalAlpha = 1; for (let i = 0; i < 18; i += 1) if (blink(t, i, 2)) rect(g, '#fff', (i * 83) % w, (i * 31) % 70, 2, 2); },
  },
  meshuggah: {
    cast: ['fredrik', 'marten', 'dick', 'jens'],
    head: MONO, weight: 800, ui: { bg: '#0a0c08', panel: '#151a10', raise: '#20281a', line: '#48573a', ink: '#eef3e2', dim: '#a9b792', acc: '#c6f24e', on: '#10160a' },
    lights: ['#c6f24e', '#ff8a2a'], fire: ['#1c2a08', '#5f8a1a', '#c6f24e', '#fbffe0'], floor: ['#1b2116', '#11160d', '#2c3622'],
    guitar: { shape: 'iceman', head: 'point', body: '#33312f', edge: '#7d786f', shine: '#8d877e', grain: '#4d4945', board: '#33211a', dots: '#d9d2c4', pickups: ['hum', 'hum'], bridge: 'hard', knobs: [[22, 15]] },
    tune: { root: 41, notes: [0, 0, 7, 0, 0, 3, 0, 5, 0, 0, 7, 3] }, bpm: 116, beat: 'kk.kk.s.kk.kk.k.s.kk.k.',
    back(g, w, h, r) {
      rect(g, '#10140c', 0, 0, w, h); for (let y = 0; y < h; y += 12) for (let x = 0; x < w; x += 12) { rect(g, r() > 0.86 ? '#26301b' : '#171d11', x, y, 11, 11); if (r() > 0.9) rect(g, '#5a4a22', x + 3, y + 3, 5, 5); }
      for (const [x, y, s] of [[w / 2 - 112, 74, 34], [w / 2 + 112, 74, 34], [w / 2, 58, 44]]) { oval(g, '#0a0c08', x, y, s + 4); oval(g, '#1c2415', x, y, s + 2); oval(g, '#0d110a', x, y, s - 8); }
      for (let i = 0; i < 8; i += 1) { rect(g, '#2c3622', 0, 8 + i * 17, w, 1); }
    },
    live(g, w, h, t) {
      // Three wheels that never agree: 23, 16 and 5 steps
      const gear = (x, y, s, teeth, sp) => { for (let i = 0; i < teeth; i += 1) { const a = (i / teeth) * Math.PI * 2 + t * sp; rect(g, '#5a6b45', x + Math.cos(a) * (s + 1) - 2, y + Math.sin(a) * (s + 1) - 2, 5, 5); } };
      const step = t * 7.7; const ring = (x, y, s, n) => { for (let i = 0; i < n; i += 1) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; const on = Math.floor(step) % n === i; rect(g, on ? '#f4ffd0' : '#4b5c34', x + Math.cos(a) * s - 1, y + Math.sin(a) * s - 1, on ? 4 : 2, on ? 4 : 2); } };
      gear(w / 2 - 112, 74, 34, 18, 0.35); gear(w / 2 + 112, 74, 34, 18, -0.35); gear(w / 2, 58, 44, 24, 0.22);
      ring(w / 2 - 112, 74, 22, 16); ring(w / 2 + 112, 74, 22, 5); ring(w / 2, 58, 32, 23); rect(g, '#ff8a2a', w / 2 - 3, 24, 6, 2);
    },
  },
  opeth: {
    cast: ['mikael', 'akesson', 'svalberg', 'mendez'],
    head: SERIF, weight: 800, ui: { bg: '#0f0a07', panel: '#1d1410', raise: '#2c1f17', line: '#5f4230', ink: '#f8ecdb', dim: '#c0a487', acc: '#e8893a', on: '#1c0e05' },
    lights: ['#ffb366', '#c94a2a'], fire: ['#4a1408', '#b83a12', '#f0a03a', '#ffeebf'], floor: ['#2a1c12', '#1b120c', '#45301f'],
    guitar: { shape: 'prs', head: 'bird', body: '#f1ede3', edge: '#a39a8a', wood: '#f1ede3', shine: '#fff', board: '#3f271b', dots: '#f4ead2', inlay: 'birds', pickups: ['hum', 'hum'], bridge: 'hard', knobs: [[18, 14], [25, 10]] },
    tune: { root: 50, notes: [0, 3, 7, 14, 12, 7, 3, 7, -2, 5, 10, 12, 10, 5] }, bpm: 92, beat: 'k..h..s..h..k.kh..s..h.k',
    back(g, w, h, r) {
      sky(g, w, h, ['#160b10', '#2c1218', '#5a1f1c', '#94391e', '#c9632a']); const y = drop(h); oval(g, '#ffe2ae', w / 2 - 64, y + 52, 20); oval(g, '#ffcf8a', w / 2 - 69, y + 48, 5); oval(g, '#ffcf8a', w / 2 - 57, y + 60, 4);
      ridge(g, '#3a1712', w, h, h - 32, 14, r, 18);
      // The old house on the hill
      const x = w / 2 + 104; poly(g, '#120806', [[x - 44, h], [x - 24, h - 26], [x + 30, h - 26], [x + 60, h]]); rect(g, '#120806', x - 20, h - 74, 40, 50); poly(g, '#120806', [[x - 25, h - 72], [x, h - 96], [x + 25, h - 72]]); rect(g, '#120806', x + 14, h - 98, 12, 40); poly(g, '#120806', [[x + 11, h - 97], [x + 20, h - 116], [x + 29, h - 97]]); rect(g, '#120806', x - 14, h - 98, 5, 16);
      for (const [d, s] of [[-128, 24], [-96, 17], [-160, 20], [150, 22], [70, 13]]) bare(g, '#120806', w / 2 + d, h, s, -Math.PI / 2, r);
      rect(g, '#1c0e0a', 0, h - 6, w, 6);
    },
    live(g, w, h, t) { const x = w / 2 + 104; const f = Math.sin(t * 11) + Math.sin(t * 7.3) > -1.2; for (const [a, b] of [[-13, -62], [4, -62], [-13, -44], [17, -84]]) rect(g, f || a > 0 ? '#ffc45c' : '#c9782a', x + a, h + b, 6, 9); for (let i = 0; i < 26; i += 1) { const k = (t * (0.06 + (i % 4) * 0.02) + i * 0.173) % 1; rect(g, ['#e8893a', '#c94a2a', '#ffc45c'][i % 3], (i * 61 + Math.sin(t * 1.4 + i) * 16 + k * 50) % w, k * h, 3, Math.sin(t * 5 + i) > 0 ? 2 : 1); } },
  },
  gojira: {
    cast: ['joe', 'christian', 'jeanmi'],
    head: IMPACT, ui: { bg: '#04100f', panel: '#0a1f22', raise: '#113036', line: '#2c6168', ink: '#eafcf8', dim: '#94c0bf', acc: '#5ff0c8', on: '#04201a' },
    lights: ['#5ff0c8', '#4aa8ff'], fire: ['#053a4a', '#0f9aa0', '#5ff0c8', '#f0fff8'], floor: ['#123038', '#0b2026', '#1e4a52'],
    guitar: { shape: 'tele', head: 'fender', wood: '#d8b06c', body: '#8f5430', edge: '#4c2814', shine: '#d9976a', grain: '#74401f', board: '#1a161a', pickups: ['hum', 'hum'], bridge: 'hard', knobs: [[20, 14]] },
    tune: { root: 43, notes: [0, 0, 7, 12, 0, 0, 10, 7] }, bpm: 108, beat: 'k.kkk.s.kkk.k.s.',
    back(g, w, h, r) {
      sky(g, w, h, ['#031018', '#062634', '#0a4350', '#1a6a6c', '#4a9a86']); stars(g, w, 50, r, 40); const y = Math.max(92, drop(h) + 56); oval(g, '#ffe9b0', w / 2, y, 26); oval(g, '#fff6d8', w / 2, y, 20);
      ridge(g, '#0c3a42', w, h, h - 34, 40, r, 24); ridge(g, '#08282e', w, h, h - 14, 26, r, 16);
      for (let i = 0; i < 9; i += 1) rect(g, i % 2 ? '#1a6a6c' : '#0f4a50', 0, h - 9 + i, w, 1);
    },
    live(g, w, h, t) {
      const whale = (x, y, s, d) => { const f = Math.sin(t * 1.6 + s) * 4 * s; const P = (c, pts) => poly(g, c, pts.map(([a, b]) => [x + a * s * d, y + b * s])); P('#04161c', [[-34, 0], [-26, -9], [-4, -13], [18, -8], [33, -2 + f / s / 2], [44, -11 + f / s], [42, -2 + f / s], [46, 6 + f / s], [32, 3 + f / s / 2], [14, 8], [-14, 10], [-30, 7]]); P('#cfe6e0', [[-31, 3], [-10, 5], [10, 5], [-6, 9], [-26, 7]]); P('#04161c', [[-8, 5], [2, 6], [-2, 18 + f / s], [-10, 15 + f / s]]); rect(g, '#fff', x - 24 * s * d, y - 1 * s, 1, 1); };
      const X = (sp, o) => ((t * sp + o) % (w + 220)) - 110; whale(w - X(9, 40), 44 + Math.sin(t * 0.7) * 5, 1, 1); whale(X(6, 180), 74 + Math.sin(t * 0.5 + 2) * 4, 0.6, -1); whale(w - X(13, 250), 26, 0.4, 1);
    },
  },
  dream: {
    cast: ['john', 'myung', 'labrie', 'rudess'],
    head: SERIF, weight: 800, ui: { bg: '#0b0714', panel: '#181027', raise: '#261a3d', line: '#54407f', ink: '#f8f2ff', dim: '#b9a8d8', acc: '#b98cff', on: '#160a2a' },
    lights: ['#b98cff', '#ff5a7a', '#ffd98a'], fire: ['#2a0f5a', '#7a3cff', '#d9b8ff', '#fff'], floor: ['#3a2030', '#271422', '#583048'],
    guitar: { shape: 'majesty', head: 'four', body: '#6a5fae', edge: '#2c2650', wood: '#2f2b46', shine: '#d6ccff', shield: '#3a3560', board: '#15121c', dots: '#d9d2f0', pickups: ['hum', 'hum'], bridge: 'floyd', knobs: [[19, 13], [26, 10]] },
    tune: { root: 47, notes: [0, 3, 7, 10, 14, 15, 14, 10, 7, 5, 8, 12, 15, 12, 8, 5] }, bpm: 132, beat: 'k.hks.kh.ks.hk.sc',
    back(g, w, h, r) {
      rect(g, '#160b1c', 0, 0, w, h);
      for (const s of [-1, 1]) for (let j = 0; j < 3; j += 1) { const y = 38 + j * 30; const x0 = w / 2 + s * 92; rect(g, '#3a2414', Math.min(x0, x0 + s * 110), y + 14, 110, 8); rect(g, '#c98a3a', Math.min(x0, x0 + s * 110), y + 13, 110, 1); for (let i = 0; i < 12; i += 1) { oval(g, '#2a1a2e', x0 + s * (6 + i * 9), y + 8, 4, 5); rect(g, '#6a3a1a', x0 + s * (6 + i * 9) - 2, y + 17, 3, 3); } }
      rect(g, '#1d1030', w / 2 - 84, 12, 168, h); oval(g, '#1d1030', w / 2, 14, 84, 14);
      for (const s of [-1, 1]) for (let i = 0; i < 7; i += 1) rect(g, i % 2 ? '#8a1428' : '#b01c34', w / 2 + s * (78 - i * 4) - 2, 8, 4, h - 8 - i * 11);
      for (let i = 0; i < 17; i += 1) { oval(g, i % 2 ? '#b01c34' : '#8a1428', w / 2 - 80 + i * 10, 14, 6, 10); } rect(g, '#d9a24a', w / 2 - 86, 24, 172, 2);
      const [x, y] = dial(w, h); rect(g, '#d9a24a', x - 1, 26, 2, y - 48); oval(g, '#0b0714', x, y, 25); oval(g, '#d9a24a', x, y, 23); oval(g, '#f4ead2', x, y, 20); for (let i = 0; i < 17; i += 1) { const a = (i / 17) * Math.PI * 2; rect(g, '#2a1a2e', x + Math.cos(a) * 17, y + Math.sin(a) * 17, 2, 2); }
      if (r() > 2) return;
    },
    live(g, w, h, t) { const k = Math.floor(t * 2.2); const a = (k / 17) * Math.PI * 2 - Math.PI / 2; const [cx, y] = dial(w, h); line(g, '#2a1a2e', cx, y, cx + Math.cos(a) * 15, y + Math.sin(a) * 15, 2); const b = -t * 0.5; line(g, '#b01c34', cx, y, cx + Math.cos(b) * 10, y + Math.sin(b) * 10, 2); rect(g, '#2a1a2e', cx - 1, y - 1, 3, 3); for (const s of [-1, 1]) for (let i = 0; i < 6; i += 1) { const x = w / 2 + s * (100 + i * 14); const f = blink(t, i, 9) ? 1 : 0; rect(g, '#f4ead2', x, 31, 2, 5); rect(g, '#ffd98a', x, 28 - f, 2, 2 + f); } },
  },
  megadeth: {
    cast: ['dave', 'teemu', 'lomenzo'],
    head: IMPACT, ui: { bg: '#0b0d06', panel: '#191d0c', raise: '#272d12', line: '#5b6a22', ink: '#f7f9e2', dim: '#b8bf86', acc: '#f2d024', on: '#1a1604' },
    lights: ['#f2d024', '#7dff3a'], fire: ['#3a2a04', '#c96a0a', '#f2d024', '#ffffdc'], floor: ['#33301a', '#232110', '#4a4626'],
    guitar: { shape: 'vee', head: 'hockey', body: '#b4bac4', edge: '#666c78', wood: '#1b1c22', shine: '#fff', board: '#17151a', dots: '#eef0f4', inlay: 'teeth', pickups: ['hum', 'hum'], bridge: 'tom', knobs: [[20, 16], [26, 19], [32, 22]] },
    tune: { root: 45, notes: [0, 3, 5, 7, 10, 7, 5, 3] }, bpm: 168, beat: 'k.s.k.s.kks.k.sc',
    back(g, w, h, r) {
      sky(g, w, h, ['#121804', '#26300a', '#4a5210', '#8a7a18', '#d99a2a']); oval(g, '#fff0a0', w / 2 + 6, Math.max(96, drop(h) + 50), 18); 
      for (let i = 0; i < 30; i += 1) { const x = (i / 30) * w; const bh = 16 + r() * 40; const bw = 8 + r() * 8; rect(g, '#1a1c0a', x, h - bh, bw, bh); if (r() > 0.4) poly(g, '#1a1c0a', [[x, h - bh], [x + bw * 0.4, h - bh - 9 * r()], [x + bw, h - bh]]); for (let k = 0; k < 4; k += 1) if (r() > 0.6) rect(g, '#d9b82a', x + 2 + r() * (bw - 4), h - bh + 4 + r() * bh, 1, 2); }
      for (const [d, s] of [[-116, 1], [-84, 0.8], [118, 1.1]]) { const x = w / 2 + d; poly(g, '#0f1106', [[x - 20 * s, h], [x - 12 * s, h - 40 * s], [x - 14 * s, h - 66 * s], [x + 14 * s, h - 66 * s], [x + 12 * s, h - 40 * s], [x + 20 * s, h]]); rect(g, '#c2202f', x - 14 * s, h - 60 * s, 28 * s, 3); }
    },
    live(g, w, h, t) { for (const [d, s] of [[-116, 1], [-84, 0.8], [118, 1.1]]) for (let i = 0; i < 6; i += 1) { const k = (t * 0.12 + i / 6) % 1; g.globalAlpha = 0.5 * (1 - k); oval(g, '#9fd84a', w / 2 + d + k * 26 + Math.sin(t + i) * 2, h - 68 * s - k * 50, 4 + k * 11, 3 + k * 7); } g.globalAlpha = 0.16; for (const s of [-1, 1]) { const a = -Math.PI / 2 + Math.sin(t * 0.7 + s) * 0.6; const x = w / 2 + s * 60; poly(g, '#f2ffb0', [[x, h], [x + Math.cos(a - 0.07) * 170, h + Math.sin(a - 0.07) * 170], [x + Math.cos(a + 0.07) * 170, h + Math.sin(a + 0.07) * 170]]); } g.globalAlpha = 1; },
  },
  a7x: {
    cast: ['syn', 'zacky', 'johnny', 'shadows'],
    head: IMPACT, ui: { bg: '#0b0507', panel: '#1a0c10', raise: '#2a141a', line: '#66303a', ink: '#fdf1ea', dim: '#c9a29c', acc: '#e0a52e', on: '#1c1004' },
    lights: ['#ff3b3b', '#e0a52e'], fire: ['#3a0508', '#b01620', '#e0a52e', '#fff2c8'], floor: ['#2b1519', '#1c0d10', '#46232a'],
    guitar: { shape: 'gates', head: 'book', body: '#141116', edge: '#4a3f36', shine: '#8d8294', pin: '#d9a533', board: '#151216', dots: '#e0a52e', pickups: ['hum', 'hum'], bridge: 'floyd', knobs: [[20, 15], [26, 11]] },
    tune: { root: 50, notes: [0, 7, 12, 15, 14, 12, 11, 7, 8, 12, 15, 12] }, bpm: 128, beat: 'kkk.s.kkkkk.s.c.',
    back(g, w, h, r) {
      sky(g, w, h, ['#0a0306', '#1c060b', '#380a12', '#5c1018', '#7a1a1e']); const m = drop(h); glow(g, '#ff3b3b', w / 2 + 70, m + 48, 38, 0.08); oval(g, '#e03a34', w / 2 + 70, m + 48, 21); oval(g, '#c22a28', w / 2 + 63, m + 43, 5); oval(g, '#c22a28', w / 2 + 77, m + 56, 4);
      const tower = (x, tw, th) => { rect(g, '#12060a', x - tw / 2, h - th, tw, th); poly(g, '#12060a', [[x - tw / 2 - 3, h - th], [x, h - th - tw * 1.6], [x + tw / 2 + 3, h - th]]); for (let y = h - th + 8; y < h - 20; y += 18) { rect(g, '#e0a52e', x - 1, y, 3, 7); } };
      for (const [d, tw, th] of [[-124, 22, 70], [-96, 14, 94], [-154, 16, 86], [126, 24, 66], [98, 13, 88], [156, 16, 90]]) tower(w / 2 + d, tw, th); rect(g, '#12060a', 0, h - 34, w / 2 - 78, 34); rect(g, '#12060a', w / 2 + 78, h - 34, w, 34);
      for (let x = 0; x < w; x += 7) { rect(g, '#241015', x, h - 22, 1, 22); poly(g, '#241015', [[x - 2, h - 22], [x, h - 27], [x + 2, h - 22]]); } if (r() > 2) return;
    },
    live(g, w, h, t) { for (let i = 0; i < 11; i += 1) { const x = ((t * (14 + (i % 4) * 6) + i * 67) % (w + 40)) - 20; const y = 26 + (i * 29) % 70 + Math.sin(t * 2 + i) * 9; const f = Math.sin(t * 16 + i * 2) > 0 ? -3 : 2; const s = 1 + (i % 3) * 0.5; poly(g, '#0b0305', [[x - 8 * s, y + f], [x - 4 * s, y - 1], [x, y + 1], [x + 4 * s, y - 1], [x + 8 * s, y + f], [x + 3 * s, y + 3], [x, y + 4 * s], [x - 3 * s, y + 3]]); } },
  },
  maiden: {
    cast: ['steve', 'murray', 'adrian', 'janick', 'bruce'],
    head: IMPACT, ui: { bg: '#080b1a', panel: '#121834', raise: '#1d264e', line: '#45558f', ink: '#fdf6e3', dim: '#b9b8c4', acc: '#ffb938', on: '#211404' },
    lights: ['#ffb938', '#5aa0ff'], fire: ['#4a1a04', '#d95a0a', '#ffb938', '#fff4d0'], floor: ['#7a5a2e', '#5a4020', '#9a7640'],
    guitar: { shape: 'strat', head: 'fender', wood: '#dcb878', body: '#4a200e', edge: '#140a06', shine: '#c9804a', burst: ['#a8581c', '#e0963a'], guard: '#f4f1ea', board: '#3a241c', pickups: ['rail', 'rail', 'rail'], bridge: 'floyd', knobs: [[17, 15], [23, 15]], knob: '#f4f1ea' },
    tune: { root: 45, notes: [0, 3, 7, 3, -2, 2, 5, 2, -4, 0, 3, 7, 5, 3] }, bpm: 160, beat: 'k.kks.kkk.kks.kc',
    back(g, w, h, r) {
      sky(g, w, h, ['#050a22', '#0c1640', '#1f2a62', '#5a4460', '#c97a3a']); stars(g, w, 70, r, 70);
      const pyr = (x, y, s, a, b) => { poly(g, a, [[x, y - s], [x + s * 0.3, y], [x - s, y]]); poly(g, b, [[x, y - s], [x + s, y], [x + s * 0.3, y]]); for (let i = 6; i < s; i += 6) line(g, '#00000022', x - i, y - s + i, x + i, y - s + i); };
      pyr(w / 2 - 108, h, 72, '#d9a24a', '#8a5a26'); pyr(w / 2 + 120, h, 84, '#e0aa50', '#94622a'); pyr(w / 2 + 30, h, 56, '#b98238', '#6a4420'); rect(g, '#c9924a', 0, h - 7, w, 7);
      const x = w / 2 - 66; rect(g, '#6a4420', x - 14, h - 13, 34, 13); rect(g, '#d9a24a', x - 16, h - 30, 14, 18); rect(g, '#3a5fb0', x - 18, h - 28, 3, 14); rect(g, '#3a5fb0', x - 4, h - 28, 3, 14); rect(g, '#2a1a10', x - 13, h - 24, 2, 2); rect(g, '#2a1a10', x - 8, h - 24, 2, 2);
    },
    live(g, w, h, t) {
      const x = ((t * 22) % (w + 260)) - 80; const y = drop(h) + 34 + Math.sin(t) * 3; const P = (c, p) => poly(g, c, p.map(([a, b]) => [x + a, y + b])); P('#0b1020', [[-32, -10], [-24, -10], [-16, -2], [24, -3], [32, 1], [24, 5], [-24, 4]]); P('#f2efe6', [[-23, -1], [23, -2], [29, 1], [23, 3], [-22, 3]]); P('#c2202f', [[-31, -9], [-25, -9], [-18, -1], [-24, 0]]); P('#0b1020', [[-4, 2], [6, 2], [-6, 12], [-11, 12]]); for (let i = 0; i < 9; i += 1) rect(g, '#2a4a9a', x - 14 + i * 4, y, 2, 1); mark(g, x - 27, y - 5, 0.3, '#fff');
      const z = (t * 0.45) % 1; if (z < 0.05) { const s = Math.floor(t * 0.45); const bx = (s * 97) % w; let px = bx; for (let i = 0; i < 8; i += 1) { const nx = px + ((s * 13 + i * 29) % 17) - 8; line(g, '#eaf4ff', px, i * 11, nx, i * 11 + 11, 2); px = nx; } }
    },
  },
  sabbath: {
    cast: ['tony', 'geezer', 'ozzy'],
    head: SERIF, weight: 800, ui: { bg: '#09060d', panel: '#150f1c', raise: '#221a2d', line: '#4d3c61', ink: '#f2edf7', dim: '#b0a3bf', acc: '#a67bd6', on: '#12081c' },
    lights: ['#a67bd6', '#7f9a7a'], fire: ['#24103a', '#6a3a9a', '#c0a0e0', '#fff'], floor: ['#1f1a24', '#15111a', '#332b3b'],
    guitar: { shape: 'sg', head: 'book', body: '#8d1522', edge: '#430810', wood: '#17131a', shine: '#e06a72', grain: '#74101b', board: '#3a231c', pickups: ['chrome', 'chrome'], bridge: 'tom', knobs: [[16, 13], [22, 15], [23, 9], [29, 11]], sticker: true },
    tune: { root: 42, notes: [0, 3, 5, 3, 0, -2, 0, 5] }, bpm: 66, slow: true, beat: 'k...s..kk.k.s...',
    back(g, w, h, r) {
      sky(g, w, h, ['#09070d', '#120e18', '#1f1928', '#322a3c', '#4a4050']); 
      // Watermill
      const x = w / 2 - 110; rect(g, '#100b15', x - 26, h - 62, 52, 62); poly(g, '#0a070e', [[x - 32, h - 60], [x, h - 88], [x + 32, h - 60]]); rect(g, '#c98a3a', x - 14, h - 46, 7, 8); rect(g, '#0a070e', x - 11, h - 46, 1, 8);
      for (const [d, s] of [[-150, 20], [92, 24], [138, 18]]) bare(g, '#0a070e', w / 2 + d, h, s, -Math.PI / 2, r);
      for (let i = 0; i < 10; i += 1) { const gx = w / 2 + 84 + i * 16; const gh = 11 + r() * 9; if (i % 3 === 1) { rect(g, '#5a5264', gx - 1, h - gh - 5, 3, gh + 5); rect(g, '#5a5264', gx - 5, h - gh - 1, 11, 3); } else { oval(g, '#5a5264', gx, h - gh, 5); rect(g, '#5a5264', gx - 5, h - gh, 11, gh); rect(g, '#3a3444', gx - 2, h - gh, 5, 1); } }
      rect(g, '#0a070e', 0, h - 4, w, 4);
      const b = w / 2 + 62; const y = Math.round(h * 0.45); rect(g, '#0a070e', b - 12, y - 4, 3, h - y); rect(g, '#0a070e', b + 10, y - 4, 3, h - y); poly(g, '#0a070e', [[b - 16, y - 2], [b, y - 16], [b + 17, y - 2]]);
    },
    live(g, w, h, t) {
      const x = w / 2 - 78; for (let i = 0; i < 8; i += 1) { const a = t * 0.5 + (i / 8) * Math.PI * 2; line(g, '#2a2134', x, h - 20, x + Math.cos(a) * 20, h - 20 + Math.sin(a) * 20, 2); const a2 = a + Math.PI / 4; line(g, '#2a2134', x + Math.cos(a) * 20, h - 20 + Math.sin(a) * 20, x + Math.cos(a2) * 20, h - 20 + Math.sin(a2) * 20, 2); }
      const s = Math.sin(t * 1.1) * 6; const b = w / 2 + 62; const y = Math.round(h * 0.45); poly(g, '#c9a24a', [[b - 3 + s * 0.2, y], [b + 4 + s * 0.2, y], [b + 9 + s, y + 16], [b - 8 + s, y + 16]]); rect(g, '#6a4a1a', b + s * 1.3 - 1, y + 16, 3, 4);
      g.globalAlpha = 0.45; for (let i = 0; i < 60; i += 1) { const k = (t * 1.5 + i * 0.127) % 1; const rx = (i * 47 - k * 14) % w; line(g, '#8f86a8', rx, k * h, rx - 1, k * h + 5); } g.globalAlpha = 0.12; for (let i = 0; i < 5; i += 1) oval(g, '#d9d0e6', ((t * (4 + i) + i * 90) % (w + 160)) - 80, h - 8 - i * 4, 70, 7); g.globalAlpha = 1;
    },
  },
  metallica: {
    cast: ['james', 'kirk', 'rob'],
    head: IMPACT, ui: { bg: '#05070b', panel: '#0f131b', raise: '#1a202c', line: '#465266', ink: '#ffffff', dim: '#aab4c4', acc: '#4fc3ff', on: '#03131d' },
    lights: ['#ffffff', '#4fc3ff', '#ff5a2a'], fire: ['#4a0f04', '#e0480a', '#ffb02a', '#ffffff'], floor: ['#1a1d25', '#101218', '#2c313c'],
    guitar: { shape: 'explorer', head: 'hockey', body: '#f3f0e8', edge: '#8b8880', wood: '#17161b', shine: '#fff', board: '#2c1b15', pickups: ['emg', 'emg'], bridge: 'tom', knobs: [[24, 14], [30, 18], [36, 22]] },
    tune: { root: 45, notes: [0, 7, 10, 12, 15, 12, 10, 7] }, bpm: 144, beat: 'kk.ks.kkkk.ks.c.',
    back(g, w, h, r) {
      sky(g, w, h, ['#030408', '#070a12', '#0c1220']);
      for (let row = 0; row < 11; row += 1) { const y = 26 + row * 9; rect(g, row % 2 ? '#0e1420' : '#121a2a', 0, y, w, 9); for (let x = 0; x < w; x += 3) { rect(g, r() > 0.5 ? '#1c2536' : '#263148', x + (row % 2), y + 3 + r() * 3, 2, 3); if (r() > 0.93) rect(g, '#eaf4ff', x, y + 2 + r() * 4); } }
      rect(g, '#05070b', 0, 12, w, 9); for (let x = 0; x < w; x += 9) { line(g, '#5a6476', x, 12, x + 9, 20); line(g, '#5a6476', x + 9, 12, x, 20); } rect(g, '#8a94a6', 0, 11, w, 1); rect(g, '#8a94a6', 0, 20, w, 1);
      for (const s of [-1, 1]) { const x = w / 2 + s * 118; rect(g, '#05070b', x - 26, 28, 52, 40); rect(g, '#10263a', x - 24, 30, 48, 36); }
    },
    live(g, w, h, t, e) {
      for (const s of [-1, 1]) { const x = w / 2 + s * 118; for (let i = 0; i < 12; i += 1) { const v = Math.abs(Math.sin(t * 6 + i * 1.7)) * (8 + e.heat * 24); rect(g, i % 3 ? '#4fc3ff' : '#fff', x - 22 + i * 4, 64 - v, 3, v); } }
      for (let i = 0; i < 40; i += 1) if (blink(t, i, 3)) rect(g, '#fff', (i * 59) % w, 30 + (i * 23) % 90, 2, 2);
      g.globalAlpha = 0.5; for (let i = 0; i < 6; i += 1) { const a = Math.PI / 2 + Math.sin(t * 0.9 + i * 1.1) * 0.9; const x = (w / 7) * (i + 1); line(g, i % 2 ? '#4fc3ff' : '#ff5a2a', x, 21, x + Math.cos(a) * 130, 21 + Math.sin(a) * 130); } g.globalAlpha = 1;
    },
  },
  mafium: {
    head: IMPACT, ui: { bg: '#0a0610', panel: '#170c24', raise: '#25133a', line: '#5c2f7d', ink: '#fff2fa', dim: '#c7a3d4', acc: '#ff549c', on: '#25041a' },
    lights: ['#ff549c', '#8222c4', '#ffe4f6'], fire: ['#3e1068', '#b01872', '#ff549c', '#ffe4f6'], floor: ['#241236', '#180b26', '#3e1f5a'],
    guitar: { shape: 'octopus', head: 'book', body: '#e61c5d', edge: '#6420d8', wood: '#6420d8', shine: '#ff549c', board: '#160a20', dots: '#ff549c', pickups: ['hum', 'hum'], bridge: 'tom' },
    tune: { root: 50, notes: [0, 7, 12, 14, 15, 19, 15, 14, 12, 7, 8, 12] }, bpm: 140, beat: 'kkk.s.kk.kkks.kk.sc',
    back(g, w, h, r) {
      sky(g, w, h, ['#07030f', '#140722', '#2a0d44', '#4a1560', '#7a1c6a']); stars(g, w, h, r, 150, '#ffe4f6'); for (let i = 0; i < 12; i += 1) { g.globalAlpha = 0.07; oval(g, i % 2 ? '#ff549c' : '#6420d8', r() * w, 30 + r() * 80, 26 + r() * 40, 8 + r() * 14); } g.globalAlpha = 1;
      oval(g, '#b01872', w / 2 + 132, 62, 8); oval(g, '#ff549c', w / 2 + 130, 60, 4);
      for (let i = 0; i < 10; i += 1) rect(g, i % 2 ? '#3e1068' : '#5a1a78', 0, h - 10 + i, w, 1);
    },
    // The octopus fills the sky: eyes over the drummer, arms around the amps.
    live(g, w, h, t) {
      const k = Math.round(Math.min(w / 24, h / 9)); const y = Math.round(Math.max(h * 0.5, 47 + k * 3.6) + Math.sin(t * 1.2) * 3);
      mark(g, Math.round(w / 2), y, k, null, (r) => (r > 10 ? Math.sin(t * 2.4 - r * 0.5) * (r - 9) * 1.1 : 0));
      g.globalAlpha = 0.65 + Math.sin(t * 3) * 0.35; for (const x of [-2.8, 2.4]) { rect(g, '#ff549c', Math.round(w / 2 + x * k), y - k * 4, Math.round(k * 1.4), k); rect(g, '#ffe4f6', Math.round(w / 2 + (x + 0.35) * k), Math.round(y - k * 3.8), Math.round(k * 0.7), Math.round(k * 0.6)); } g.globalAlpha = 1;
    },
  },
};
