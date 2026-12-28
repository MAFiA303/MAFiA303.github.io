// The audience. Everyone you hire sends their own people, from mums to aliens,
// and now and then they all do something together.

import { rect, line, oval, poly, sheet, mark } from './draw.js?v=26';
import { CREW } from './economy.js?v=26';
import { picture as gothGirl, LOOKS as GOTHS } from './goths.js?v=26';

const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const D = '#0b0912'; const SKIN = ['#f0c8a4', '#d9a273', '#9a6644'];

/* ---------- What each of them looks like. 0,0 is between the shoulders. ---------- */

const torso = (g, c, w = 6, legs = '#262938') => { rect(g, c, -4, 0, 9, 1); rect(g, c, -w, 1, w * 2 + 1, 19); rect(g, legs, -5, 20, 5, 13); rect(g, legs, 1, 20, 5, 13); };
const face = (g, skin, y = 0) => { rect(g, skin, -3, -8 + y, 7, 8); rect(g, D, -2, -5 + y, 1, 2); rect(g, D, 2, -5 + y, 1, 2); };
const horns = (g, c, x, y) => { rect(g, c, x, y, 6, 4); rect(g, c, x, y - 4, 1, 4); rect(g, c, x + 5, y - 4, 1, 4); };
const up = (g, sleeve, skin, x = 5) => { rect(g, sleeve, x, -8, 3, 11); rect(g, skin, x - 1, -12, 5, 4); };
const FONT = { A: '25755', C: '34443', E: '74647', G: '34553', H: '55755', I: '72227', M: '57755', N: '65555', O: '25552', R: '65655', S: '34216', T: '72222', W: '55775', Y: '55222', 1: '26227', '[': '64446', ']': '31113' };
const print = (g, c, words, x, y) => [...words].forEach((ch, i) => { if (FONT[ch]) [...FONT[ch]].forEach((row, j) => { for (let q = 0; q < 3; q += 1) if (Number(row) & (4 >> q)) rect(g, c, x + i * 4 + q, y + j); }); });

// Each has a body, and sometimes parts that glow in the dark. f is the pose, v the variety.
const LOOK = {
  mum: {
    body(g, f, v) {
      const c = ['#8a5ae0', '#d0587f', '#2f9a95'][v]; const hair = ['#c4bdce', '#8a5a3a', '#e6dcc4'][v];
      torso(g, c); rect(g, '#fff6e0', -3, 1, 7, 2); oval(g, hair, 0, -12, 2, 2); oval(g, hair, 0, -6, 5, 5); face(g, SKIN[v % 2], 1); rect(g, '#fff', -3, -5, 3, 3); rect(g, '#fff', 1, -5, 3, 3); rect(g, D, -2, -4); rect(g, D, 2, -4); rect(g, '#c2202f', -1, -1, 3, 1);
      if (f) { line(g, c, 6, 2, 9, -7, 3); rect(g, SKIN[v % 2], 8, -10, 3, 3); line(g, '#8a5a34', 9, -9, 9, -13); line(g, '#8a5a34', 10, -10, 15, -13); rect(g, '#6a3a1c', 7, -20, 10, 8); rect(g, '#ffd23f', 11, -17, 2, 2); } else { rect(g, c, 6, 2, 3, 9); line(g, '#4a2a14', 8, 8, 11, 12); rect(g, '#6a3a1c', 7, 11, 10, 8); rect(g, '#ffd23f', 11, 14, 2, 2); }
    },
  },
  tape: {
    poses: 3,
    body(g, f) { const k = f - 1; rect(g, '#5a3a26', -2, -4, 5, 36); for (const [y, w, h, c] of [[4, 12, 17, '#1f5232'], [-7, 10, 15, '#28673d'], [-17, 7, 14, '#348049']]) poly(g, c, [[-w + k, y], [w + 1 + k, y], [k * 2 + 1, y - h]]); rect(g, '#5fae6a', -6 + k, -4, 3, 1); rect(g, '#5fae6a', 2 + k, -13, 3, 1); },
    glow(g, f) { const k = f - 1; rect(g, '#ffe9a8', -4 + k, -5, 2, 3); rect(g, '#ffe9a8', 3 + k, -5, 2, 3); rect(g, D, -2 + k, 0, 5, 1); },
  },
  list: {
    body(g, f, v) { torso(g, '#2b2f3a'); rect(g, '#1ed760', -2, 6, 5, 1); rect(g, '#1ed760', -1, 8, 3, 1); rect(g, ['#5a3a26', '#1f1714', '#a8764a'][v], -4, -10 + f, 9, 5); rect(g, SKIN[v], -3, -7 + f, 7, 7); rect(g, D, -2, -4 + f, 2, 1); rect(g, D, 2, -4 + f, 2, 1); rect(g, '#1ed760', -5, -13 + f, 11, 2); rect(g, '#1ed760', -7, -11 + f, 3, 8); rect(g, '#1ed760', 5, -11 + f, 3, 8); rect(g, '#0f8a3c', -7, -8 + f, 1, 3); rect(g, '#0f8a3c', 7, -8 + f, 1, 3); },
  },
  merch: {
    body(g, f, v, acc) { torso(g, acc, 7); mark(g, 0, 9, 0.5, D); face(g, SKIN[(v + 1) % 3]); rect(g, D, -4, -11, 9, 4); rect(g, acc, -4, -9, 9, 1); rect(g, acc, 6, -7, 4, 10); const x = 4 + f * 3; rect(g, acc, x, -19, 9, 12); rect(g, acc, x, -28, 2, 9); rect(g, acc, x + 7, -28, 2, 9); rect(g, D, x + 2, -14, 5, 1); rect(g, D, x + 4, -19, 1, 4); },
  },
  van: {
    body(g, f, v) { torso(g, '#ff7a1f'); rect(g, '#f4f1a0', -6, 5, 13, 2); rect(g, '#f4f1a0', -4, 1, 2, 12); rect(g, '#f4f1a0', 3, 1, 2, 12); face(g, SKIN[v]); rect(g, '#4a2f20', -3, -2, 7, 3); rect(g, '#2c3a5a', -4, -11, 9, 4); rect(g, '#2c3a5a', -6, -8, 5, 1); line(g, '#ff7a1f', -6, 3, f ? -10 : -7, -5, 3); line(g, '#ff7a1f', 7, 3, f ? 11 : 8, -5, 3); },
    glow(g, f) { line(g, '#ff5a4a', f ? -11 : -7, -7, f ? -18 : -3, -18, 2); line(g, '#ff5a4a', f ? 12 : 8, -7, f ? 19 : 4, -18, 2); },
  },
  // Every capture is the same man.
  qc: {
    body(g, f) { torso(g, '#30323e'); rect(g, SKIN[0], -7, 6, 15, 3); rect(g, '#30323e', -1, 6, 3, 3); face(g, SKIN[0], f); rect(g, '#5a3a22', -4, -3 + f, 9, 4); rect(g, SKIN[0], -1, -2 + f, 3, 1); rect(g, '#3a5a8a', -4, -11 + f, 9, 5); rect(g, '#e8e4da', -1, -8 + f, 3, 1); rect(g, D, -3, -6 + f, 3, 2); rect(g, D, 1, -6 + f, 3, 2); rect(g, D, -1, -6 + f, 3, 1); },
    glow(g) { ['#ff4d6d', '#ffd23f', '#7dff6a', '#37d6ff'].forEach((c, i) => rect(g, c, -4 + i * 2, 3)); },
  },
  // Listens to the snare. Shakes his head.
  studio: {
    body(g, f, v) { const k = f * 2 - 1; torso(g, ['#5d6172', '#6a5a4a', '#4a6a5f'][v]); rect(g, SKIN[v % 2], 5, 6, 5, 3); rect(g, '#f2efe6', 9, 3, 5, 6); rect(g, D, 9, 3, 5, 1); rect(g, ['#4a3426', '#8a8f9a', '#2a1f1a'][v], -4 + k, -10, 9, 10); rect(g, SKIN[v % 2], -3 + k * 2, -7, 6, 4); rect(g, D, -2 + k * 2, -6, 1, 2); rect(g, D, 1 + k * 2, -6, 1, 2); rect(g, '#23232c', -5 + k, -12, 11, 2); rect(g, '#c2202f', -6 + k, -10, 3, 7); rect(g, '#c2202f', 5 + k, -10, 3, 7); },
  },
  label: {
    body(g, f, v) { torso(g, ['#23252f', '#3a3f55', '#4a4038'][v]); poly(g, '#f2efe6', [[-3, 0], [4, 0], [1, 8]]); rect(g, '#c2202f', 0, 1, 1, 9); face(g, SKIN[v]); rect(g, ['#2a1f1a', '#b9b2a4', '#17110f'][v], -4, -10, 9, 4); rect(g, D, -3, -5, 7, 2); rect(g, '#23252f', 6, f ? -8 : -2, 3, 11); const y = f ? -24 : -16; rect(g, '#f2ead6', 4, y, 10, 13); for (let i = 0; i < 4; i += 1) rect(g, '#a89f88', 6, y + 2 + i * 2, i % 2 ? 4 : 6, 1); rect(g, '#c2202f', 9, y + 10, 4, 2); },
  },
  fest: {
    body(g, f, v, acc) { torso(g, '#6a4a2c'); for (const [x, y] of [[-5, 4], [1, 3], [4, 9], [-2, 11]]) rect(g, '#8a6a44', x, y, 3, 2); rect(g, '#7a5836', -3, -8, 7, 8); rect(g, '#fff', -2, -5, 2, 2); rect(g, '#fff', 2, -5, 2, 2); rect(g, '#fff', -1, -1, 3, 1); if (v === 1) for (let i = 0; i < 4; i += 1) rect(g, ['#ff7ab0', '#ffd23f', '#fff', '#7ad0ff'][i], -4 + i * 2, -10, 2, 2); else { rect(g, '#a8ad6a', -4, -12, 9, 4); rect(g, '#8a8f52', -6, -8, 13, 1); }
      if (v !== 1) { rect(g, '#c9ced8', 8, -40, 1, 52); rect(g, '#7a5836', 6, -2, 4, 4); const k = f ? 1 : -1; poly(g, D, [[9, -40], [20, -39 + k], [20, -26 - k], [9, -27]]); horns(g, acc, 11, -31); } else up(g, '#6a4a2c', '#7a5836'); },
  },
  tour: {
    body(g, f, v) { const [a, b] = [['WRONG', 'CITY'], ['HI', '[CITY]'], ['MY 1ST', 'GIG']][v]; const w = Math.max(a.length, b.length) * 4 + 3; const y = -31 + f; torso(g, ['#3f5f8f', '#8a3f4a', '#4f7a4a'][v]); face(g, SKIN[v]); rect(g, ['#1f1714', '#d9a24a', '#5a3a26'][v], -4, -10, 9, 3); rect(g, SKIN[v], -8, -16, 3, 18); rect(g, SKIN[v], 6, -16, 3, 18); rect(g, '#fff6e0', -w / 2, y, w, 15); print(g, '#c2202f', a, -(a.length * 4 - 1) / 2 + 0.5, y + 2); print(g, D, b, -(b.length * 4 - 1) / 2 + 0.5, y + 8); },
  },
  choir: {
    body(g, f, v) {
      if (v === 2) { poly(g, '#3f8a6a', [[-5, 0], [6, 0], [10, 31], [-9, 31]]); rect(g, '#ffd23f', -4, 2, 9, 1); face(g, SKIN[0]); rect(g, D, -1, -2, 3, f ? 3 : 1); rect(g, '#f0d070', -6, -5, 2, 14); rect(g, '#f0d070', 5, -5, 2, 14); rect(g, '#9aa0b0', -4, -12, 9, 5); rect(g, '#ffd23f', -4, -8, 9, 1); poly(g, '#f2ead6', [[-4, -9], [-9, -18], [-7, -10]]); poly(g, '#f2ead6', [[5, -9], [10, -18], [8, -10]]); return; }
      torso(g, '#1d1e29'); poly(g, '#f2efe6', [[-3, 0], [4, 0], [2, 11], [-1, 11]]); rect(g, '#fff', -2, 0, 5, 2); face(g, SKIN[v]); rect(g, ['#e4e0d6', '#2a1f1a'][v], -4, -11, 9, 4); rect(g, ['#e4e0d6', '#2a1f1a'][v], -5, -9, 2, 7); oval(g, '#b5622e', -9, 0, 3, 3); oval(g, '#b5622e', -5, 1, 2, 3); line(g, '#4a2a14', -11, -1, -17, -4, 2); line(g, '#f2ead6', f ? -13 : -8, -9, f ? -2 : -10, f ? 6 : 8); rect(g, '#1d1e29', 5, 2, 3, 8);
    },
  },
  volcano: {
    body(g, f) { torso(g, '#b52a22', 6, '#8f1f1a'); rect(g, '#7a1512', -3, 4, 7, 1); rect(g, '#7a1512', -3, 8, 7, 1); rect(g, '#d23a2c', -4, -8, 9, 8); rect(g, '#f2ead6', -6, -13, 2, 6); rect(g, '#f2ead6', 5, -13, 2, 6); rect(g, D, -2, -2, 5, 1); rect(g, '#fff', -1, -2); rect(g, '#fff', 1, -2); const y = f ? -4 : 0; rect(g, '#b52a22', 7, y - 4, 3, 8); rect(g, '#c9ced8', 11, y - 26, 1, 34); rect(g, '#c9ced8', 8, y - 26, 7, 1); for (const x of [8, 11, 14]) rect(g, '#c9ced8', x, y - 30, 1, 5); },
    glow(g, f) { rect(g, '#ffe14a', -3, -6, 2, 2); rect(g, '#ffe14a', 2, -6, 2, 2); poly(g, '#ff8a2a', [[-4, -8], [5, -8], [f ? 3 : -1, -17]]); poly(g, '#ffd23f', [[-2, -8], [3, -8], [f ? 1 : 0, -13]]); },
  },
  moon: {
    body(g, f, v) {
      if (v === 2) { torso(g, '#e6e8ee', 7, '#c9ccd6'); rect(g, '#c2202f', -5, 5, 4, 2); rect(g, '#2f7fd0', 1, 5, 4, 2); oval(g, '#e6e8ee', 0, -6, 7, 7); rect(g, '#e6e8ee', f ? 7 : 6, f ? -10 : -4, 4, 12); return; }
      const c = ['#3f9a3a', '#6a4fb0'][v]; torso(g, c, 4, c); oval(g, c, 0, -8, 6, 7); line(g, c, -3, -14, -6, -19); line(g, c, 3, -14, 6, -19); for (const x of f ? [-9, 7] : [-9]) { rect(g, c, x, -10, 3, 12); horns(g, c, x - 2, -14); } if (!f) rect(g, c, 5, 2, 3, 9);
    },
    glow(g, f, v) { if (v === 2) { oval(g, '#ffb84a', 0, -6, 4, 4); rect(g, '#fff4c0', -3, -9, 2, 2); return; } oval(g, D, -3, -7, 2, 3); oval(g, D, 3, -7, 2, 3); rect(g, '#fff', -4, -9); rect(g, '#fff', 2, -9); rect(g, ['#b8ff9a', '#ff9af0'][v], -7, -20, 2, 2); rect(g, ['#b8ff9a', '#ff9af0'][v], 6, -20, 2, 2); },
  },
  // Stood too close to the amp.
  hole: {
    poses: 3,
    body(g, f, v) { const wave = (y) => Math.round(Math.sin(y * 0.2 + f * 1.6) * 2.4); for (let y = -32; y < 32; y += 1) rect(g, y < -22 ? SKIN[v] : ['#7a4ad0', '#c0507a', '#3f7ab0'][v], wave(y) - 1, y, 4, 1); const x = wave(-32); rect(g, SKIN[v], x - 2, -40, 6, 9); rect(g, ['#2a1f1a', '#d9a24a', '#8a2a2a'][v], x - 3, -43, 8, 4); rect(g, D, x - 1, -37, 1, 3); rect(g, D, x + 2, -37, 1, 3); rect(g, D, x, -32, 2, 2); line(g, SKIN[v], wave(-14) + 2, -14, 12, -26 + f); line(g, SKIN[v], wave(-12) - 1, -12, -11, -22 - f); },
  },
  // Real helmets have no horns. They checked.
  viking: {
    body(g, f, v) {
      const hair = ['#e08a3a', '#d9c48c', '#8a4226'][v]; torso(g, '#5a4632', 7, '#3a2f26'); for (let x = -7; x < 8; x += 3) rect(g, '#a08a68', x, 1, 2, 3); rect(g, '#2a1f16', -7, 13, 15, 2); rect(g, '#ffd23f', -1, 13, 3, 2);
      face(g, SKIN[0]); rect(g, hair, -4, -3, 9, 6); rect(g, hair, -3, 3, 7, 3); rect(g, hair, -1, 6, 3, 4); rect(g, '#5a1420', -1, -2, 3, 1); rect(g, hair, -5, -7, 2, 9); rect(g, hair, 4, -7, 2, 9);
      rect(g, '#9aa0ac', -4, -12, 9, 5); rect(g, '#c9ced8', -3, -14, 7, 2); rect(g, '#c9ced8', 0, -9, 1, 4); rect(g, '#6a6f7e', -4, -8, 9, 1);
      if (f) { line(g, '#5a4632', 8, 3, 11, -8, 3); rect(g, SKIN[0], 10, -12, 4, 4); poly(g, '#f2ead6', [[9, -13], [16, -14], [18, -22], [13, -17]]); rect(g, '#ffd23f', 9, -14, 7, 2); } else { rect(g, '#5a4632', 8, 2, 3, 9); rect(g, SKIN[0], 8, 11, 3, 3); }
      const c = ['#c2202f', '#2f6fb0', '#3f8a4a'][v]; oval(g, D, -8, 9, 8); oval(g, c, -8, 9, 7); rect(g, '#f2ead6', -9, 3, 2, 13); rect(g, '#f2ead6', -14, 8, 13, 2); oval(g, '#c9ced8', -8, 9, 2);
    },
  },
  // Regulars from the Jurassic, and the people who came much later.
  dino: {
    body(g, f, v) {
      if (v === 1) {
        const c = '#6aa84a'; poly(g, c, [[-3, 18], [-14, 25], [-3, 25]]); torso(g, '#1d1d24', 6, c); mark(g, 0, 9, 0.42, '#f2efe6'); rect(g, c, -3, -8, 6, 9); rect(g, c, -4, -15, 9, 8); rect(g, c, 3, -13, 9, f ? 4 : 5); if (f) { rect(g, c, 3, -7, 8, 2); rect(g, '#8a2438', 4, -9, 7, 2); } for (let x = 5; x < 12; x += 2) rect(g, '#fff', x, -9 + (f ? 0 : 1)); rect(g, '#ffe14a', 1, -13, 2, 2); rect(g, D, 2, -13, 1, 2);
        for (let y = -15; y < 0; y += 4) rect(g, '#c8e08a', -5, y, 2, 2); line(g, c, 5, 5, 10, f ? 2 : 6, 2); rect(g, c, 10, f ? 0 : 5, 1, 2); return;
      }
      torso(g, '#c98a4a', 6, SKIN[1]); for (const [x, y] of [[-5, 4], [0, 7], [4, 3], [-2, 13], [3, 15]]) rect(g, '#6a3a1c', x, y, 2, 2); poly(g, SKIN[1], [[2, 0], [7, 0], [7, 7]]); face(g, SKIN[1]); const hair = v ? '#7a4a2a' : '#2a1f1a'; rect(g, hair, -6, -12, 13, 5); rect(g, hair, -6, -8, 3, 11); rect(g, hair, 4, -8, 3, 11); if (!v) rect(g, hair, -3, -2, 7, 5);
      if (v) { rect(g, '#f2ead6', -8, -14, 16, 2); rect(g, '#f2ead6', -9, -15, 2, 4); rect(g, '#f2ead6', 7, -15, 2, 4); } const y = f ? -10 : 0; line(g, SKIN[1], 7, 3, 9, y, 3); line(g, '#7a4a2a', 9, y, 13, y - 13, 3); oval(g, '#8a5a34', 14, y - 17, 3, 5); rect(g, '#f2ead6', 12, y - 19); rect(g, '#f2ead6', 16, y - 16);
    },
  },
  // It’s not a hat.
  kraken: {
    body(g, f, v) {
      const c = ['#ffc62a', '#e0662a', '#3f7ab0'][v]; torso(g, c, 7, '#23303a'); rect(g, '#00000033', 0, 1, 1, 19); for (const y of [5, 10, 15]) rect(g, '#f2efe6', 2, y); face(g, SKIN[v], 1); if (v !== 1) { rect(g, '#d8d2c4', -4, -2, 9, 4); rect(g, '#d8d2c4', -3, 2, 7, 1); }
      const o = ['#8f52e6', '#d0407a', '#2f9a95'][v]; oval(g, o, 0, -14, 6, 6); rect(g, '#fff', -4, -14, 3, 3); rect(g, '#fff', 2, -14, 3, 3); rect(g, D, -3, -13, 1, 2); rect(g, D, 3, -13, 1, 2); for (let i = 0; i < 4; i += 1) { const x = -7 + i * 5; const k = (i + f) % 2 ? 2 : -2; line(g, o, x, -9, x + k, -5, 2); line(g, o, x + k, -5, x + k * 0.5, -2 + (i % 3), 2); }
      line(g, c, -8, 3, f ? -12 : -9, f ? -6 : 9, 3); line(g, c, 8, 3, f ? 9 : 13, f ? 9 : -6, 3);
    },
  },
  // Only when Adam asks.
  dead: {
    body(g, f) {
      const b = '#d9d2bc'; const s = '#a39c86'; rect(g, b, -1, 0, 3, 20); for (let i = 0; i < 4; i += 1) { rect(g, i % 2 ? s : b, -6 + i, 2 + i * 3, 13 - i * 2, 2); } rect(g, b, -4, 18, 9, 3); for (const x of [-4, 3]) { rect(g, b, x, 21, 2, 6); rect(g, s, x, 27); rect(g, b, x, 28, 2, 6); }
      rect(g, b, -5, -11, 11, 8); rect(g, b, -4, -12, 9, 1); rect(g, b, -3, -3, 7, 3); rect(g, D, -4, -8, 3, 3); rect(g, D, 2, -8, 3, 3); rect(g, D, 0, -5, 1, 1); for (const x of [-2, 0, 2]) rect(g, D, x, -2, 1, 2); rect(g, '#4a4436', -5, -13, 4, 2);
      for (const [d, h] of [[-1, f], [1, 1 - f]]) { const x = d > 0 ? 7 : -7; if (h) { line(g, b, x, 2, x + d * 4, -6, 2); line(g, b, x + d * 4, -6, x + d * 2, -16, 2); horns(g, b, x + d * 2 - 2, -20); } else { line(g, b, x, 2, x + d * 4, 8, 2); line(g, b, x + d * 4, 8, x + d * 7, 2, 2); } }
    },
    glow(g) { rect(g, '#ffce6a', -3, -7, 2, 2); rect(g, '#ffce6a', 3, -7, 2, 2); },
  },
};
// Plain fans stay in the dark, with a rim of stage light.
const PLAIN = { horns: 1, fist: 1, hair: 5, phone: 1, plain: 1 };
function plain(g, tone, f, how, acc) {
  torso(g, tone, 6, tone); rect(g, tone, -3, -8, 7, 8);
  if (how === 'hair') { const w = [-5, -2, 0, 2, 5][f]; rect(g, tone, -5 + w, -9, 11, 5); rect(g, tone, -5 + w * 2, -5, 3, 7); rect(g, tone, 3 + w * 2, -5, 3, 7); }
  g.globalAlpha = 0.5; rect(g, acc, -3, -9, 6, 1); rect(g, acc, -6, 0, 3, 1); g.globalAlpha = 1;
  if (how === 'horns') { rect(g, tone, 5, -12, 3, 14); horns(g, tone, 4, -15); } else if (how === 'fist') { rect(g, tone, 5, -12, 3, 14); rect(g, tone, 4, -15, 5, 4); } else if (how === 'phone') { rect(g, tone, 5, -10, 3, 12); rect(g, tone, 3, -16, 6, 7); rect(g, '#cfe6ff', 4, -15, 4, 5); }
}

/* ---------- The van ---------- */

export function drawVan(g, paint, turn) {
  g.globalAlpha = 0.16; poly(g, '#ffe9a8', [[45, -17], [104, -30], [104, 2]]); g.globalAlpha = 1;
  rect(g, D, -40, -57, 21, 15); rect(g, '#34343e', -39, -56, 19, 13); for (const x of [-34, -25]) { oval(g, D, x, -50, 4); oval(g, '#5a5a66', x, -50, 2); } // an amp, a coffin case and a drum on the roof
  poly(g, D, [[-16, -42], [-14, -51], [10, -51], [14, -46], [12, -42]]); poly(g, '#7a4a2a', [[-14, -43], [-12, -50], [9, -50], [12, -46], [11, -43]]); oval(g, D, 22, -48, 7); oval(g, '#c9ced8', 22, -48, 6); oval(g, '#f2efe6', 22, -48, 4);
  rect(g, D, -46, -42, 74, 38); poly(g, D, [[27, -42], [45, -22], [47, -21], [47, -4], [27, -4]]); rect(g, '#c3c8d2', -45, -41, 72, 22); poly(g, '#c3c8d2', [[27, -41], [43, -21], [27, -21]]); rect(g, paint, -45, -20, 91, 15); rect(g, '#ffffff44', -45, -20, 91, 2);
  poly(g, '#8fdcff', [[27, -38], [30, -38], [41, -23], [27, -23]]); rect(g, '#23242e', -40, -37, 22, 13); rect(g, '#23242e', -15, -37, 22, 13); rect(g, '#8fdcff', 11, -37, 12, 13); rect(g, '#d9a273', -33, -32, 6, 7); rect(g, '#5a3a26', -34, -35, 8, 4); rect(g, D, -31, -30); rect(g, D, -29, -30);
  rect(g, '#f0c8a4', 14, -32, 7, 8); rect(g, '#2a1f1a', 13, -36, 9, 5); rect(g, D, 18, -30, 1, 2); rect(g, '#f0c8a4', 8, -48, 3, 16); horns(g, '#f0c8a4', 6, -52);
  mark(g, -16, -12, 0.65, '#f2efe6'); rect(g, D, 10, -16, 5, 1); rect(g, '#ffe14a', 43, -17, 4, 5); rect(g, '#c2202f', -46, -17, 3, 6); rect(g, '#8a8f9a', -47, -6, 95, 2);
  for (const x of [-28, 27]) { oval(g, D, x, -7, 8); oval(g, '#9aa0ac', x, -7, 4); line(g, D, x - Math.cos(turn) * 4, -7 - Math.sin(turn) * 4, x + Math.cos(turn) * 4, -7 + Math.sin(turn) * 4); }
}

/* ---------- Bigger guests. They all face right; 0,0 is on the ground. ---------- */

function drawShip(g, pull, wave) {
  rect(g, D, -5, -78, 4, 66); rect(g, D, -34, -79, 62, 4); poly(g, D, [[-34, -76], [28, -76], [33, -56], [27, -33], [-33, -33], [-27, -56]]);
  for (let i = 0; i < 6; i += 1) { const x = -32 + i * 10; poly(g, i % 2 ? '#f2ead6' : '#c2202f', [[x, -75], [x + 10, -75], [x + 14, -56], [x + 9, -34], [x - 1, -34], [x + 5, -56]]); } mark(g, 0, -56, 1.15, D);
  for (let i = 0; i < 5; i += 1) { const x = -38 + i * 17; rect(g, D, x - 1, -29 - pull, 9, 12); rect(g, SKIN[0], x, -23 - pull, 7, 5); rect(g, ['#e08a3a', '#d9c48c', '#8a4226'][i % 3], x, -19 - pull, 7, 5); rect(g, '#9aa0ac', x, -28 - pull, 7, 4); }
  poly(g, D, [[-75, -40], [-66, -42], [-62, -24], [-50, -16], [44, -16], [57, -26], [59, -46], [68, -54], [80, -50], [80, -43], [69, -41], [68, -22], [54, 2], [-54, 2], [-72, -16]]); poly(g, '#8a5a30', [[-73, -38], [-67, -40], [-64, -22], [-50, -14], [45, -14], [59, -25], [61, -45], [68, -52], [78, -48], [78, -45], [67, -43], [66, -22], [53, 0], [-53, 0], [-70, -17]]);
  rect(g, '#5a3a1c', -54, -7, 110, 1); rect(g, '#5a3a1c', -58, -12, 118, 1); rect(g, '#ffe14a', 68, -49, 2, 2); rect(g, '#f2ead6', 72, -44, 2, 2); rect(g, '#f2ead6', 76, -44, 2, 2);
  for (let i = 0; i < 6; i += 1) { const x = -45 + i * 17; oval(g, D, x, -13, 7); oval(g, ['#c2202f', '#ffd23f', '#2f6fb0'][i % 3], x, -13, 6); oval(g, '#e4e6ea', x, -13, 2); const a = Math.sin(wave) * 9; line(g, D, x + 8, -11, x + 4 - a, 14, 3); line(g, '#c98a4a', x + 8, -11, x + 4 - a, 14); rect(g, '#c98a4a', x + 2 - a, 11, 4, 6); }
}
function drawRex(g, walk) {
  const c = '#5f8f3f'; const low = '#3f6a2c'; const bob = Math.round(Math.abs(Math.sin(walk)) * 3); const leg = (x, k, tint) => { const up2 = Math.max(0, Math.sin(k)) * 9; const fwd = Math.cos(k) * 9; poly(g, D, [[x - 11, -36], [x + 10, -36], [x + 7 + fwd * 0.4, -14 - up2], [x + 5 + fwd, -3 - up2], [x + 15 + fwd, 1 - up2], [x + 15 + fwd, 4 - up2], [x - 5 + fwd, 4 - up2], [x - 3 + fwd * 0.5, -16 - up2]]); poly(g, tint, [[x - 9, -35], [x + 8, -35], [x + 5 + fwd * 0.4, -14 - up2], [x + 2 + fwd, -1 - up2], [x + 13 + fwd, 1 - up2], [x + 13 + fwd, 3 - up2], [x - 3 + fwd, 3 - up2], [x - 1 + fwd * 0.5, -16 - up2]]); };
  leg(2, walk + Math.PI, low); g.save(); g.translate(0, -bob);
  poly(g, D, [[-84, -34], [-52, -52], [-24, -64], [4, -66], [12, -84], [16, -98], [30, -104], [52, -100], [58, -90], [57, -80], [34, -74], [30, -56], [22, -36], [6, -26], [-20, -28], [-48, -38]]); poly(g, c, [[-79, -35], [-50, -50], [-23, -62], [6, -64], [14, -84], [18, -96], [30, -102], [50, -98], [56, -90], [55, -86], [32, -84], [28, -57], [20, -37], [5, -28], [-20, -30], [-48, -40]]);
  poly(g, D, [[30, -84], [54, -84], [52, -74], [31, -72]]); poly(g, low, [[30, -79], [51, -79], [50, -75], [31, -74]]); for (let x = 34; x < 55; x += 5) { rect(g, '#fff', x, -86, 3, 3); rect(g, '#fff', x + 1, -83); } rect(g, '#ffe14a', 31, -97, 4, 4); rect(g, D, 33, -96, 2, 3);
  poly(g, '#3f5f8f', [[-22, -61], [5, -64], [12, -62], [22, -52], [19, -37], [5, -29], [-18, -31]]); rect(g, '#f2efe6', -14, -53, 9, 8); mark(g, -10, -49, 0.35, D); rect(g, '#c2202f', -1, -57, 7, 6); rect(g, '#ffd23f', 0, -46, 8, 5); rect(g, '#7dff6a', -13, -41, 7, 5); // his battle vest
  const wag = Math.sin(walk * 5) * 2; for (const [c2, w] of [[D, 5], [c, 3]]) { line(g, c2, 20, -52, 28, -50 + wag, w); line(g, c2, 28, -50 + wag, 31, -55 + wag, w); } for (let x = -70; x < 0; x += 11) rect(g, '#a8c86a', x, -48 + (x + 70) * -0.18, 4, 3);
  g.restore(); leg(-8, walk, c);
}
// One arm out of the floor. snap is how hard it is throwing somebody.
function drawArm(g, x, y, high, sway, snap) {
  const n = 22; const at = (i) => { const u = i / n; return [x + Math.sin(sway + u * 3.6) * u * 15 + snap * u * u * 26, y - u * high * (1 - snap * 0.25) + (u > 0.8 ? (u - 0.8) * high * 0.5 : 0), 8 * (1 - u) + 2]; };
  for (let i = 0; i <= n; i += 1) { const [a, b, r] = at(i); oval(g, D, a, b, r + 1); } for (let i = 0; i <= n; i += 1) { const [a, b, r] = at(i); oval(g, i % 4 ? '#7a3fd0' : '#6a34ba', a, b, r); if (i % 2 && r > 2) { rect(g, '#e8c8ff', a + r * 0.45, b, 2, 2); } }
}

/* ---------- The crowd itself ---------- */

const WIDE = 48; const TALL = 82; const FOOT = 46; // one person's picture, and where the shoulders sit in it
const PER = { mum: 1, tape: 1, list: 2, merch: 2, van: 1, qc: 3, studio: 1, label: 2, fest: 6, tour: 3, choir: 6, volcano: 5, moon: 8, hole: 5, viking: 6, dino: 3, kraken: 4 }; // people who come with one of each

export function createCrowd({ still, say, burst, shake }) {
  let VW = 280; let VH = 240; let rows = 3; let acc = '#ffb02a'; let t = 0; let pace = 0; let heat = 0; let hop = 0;
  let people = []; let mixed = ''; let crew = {}; let acts = []; let bits = []; let wait = 7; let lastId = ''; let calledIn = 0; let calm = 0; let dead = []; let risen = 0; let gothic = 0; // while Saad plays, plain fans turn out to be goths
  const deep = () => rows > 8; const depth = () => Math.min(1, Math.max(0, (rows - 3) / 12)); const between = (a, b) => a + (b - a) * depth();

  const pictures = new Map();
  function picture(kind, how, v, f, tone) {
    const key = `${kind} ${how} ${v} ${f} ${tone}`; let c = pictures.get(key); if (c) return c;
    let g; [c, g] = sheet(WIDE, TALL); const [body, b] = sheet(WIDE, TALL); b.translate(WIDE / 2, FOOT); g.translate(WIDE / 2, FOOT);
    if (kind === 'fan') plain(g, ['#0c0a11', '#1c1826', '#2b2538'][tone], f, how, acc); else {
      const look = LOOK[kind]; look.body(b, f, v, acc);
      const [shade, k] = sheet(WIDE, TALL); k.drawImage(body, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = D; k.fillRect(0, 0, WIDE, TALL);
      g.setTransform(1, 0, 0, 1, 0, 0); for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(shade, x, y);
      b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = [0.18, 0.42, 0.58][tone]; b.fillStyle = '#1a1526'; b.fillRect(0, 0, WIDE, TALL); g.drawImage(body, 0, 0);
      g.translate(WIDE / 2, FOOT); look.glow?.(g, f, v, acc);
    }
    pictures.set(key, c); return c;
  }

  function fill(n) {
    n = Math.min(70, Math.max(0, Math.round(n))); n = rows > 3 ? (n > 45 ? n + Math.round(((n - 45) / 25) * 15 * (rows - 3)) : n) : Math.min(45, n); const early = !people.length;
    people.length = Math.min(people.length, n);
    while (people.length < n) { const i = people.length; people.push({ x: (i * 0.6180339) % 1, row: i < 45 ? i % 3 : 3 + (Math.floor((i - 45) / 15) % (rows - 3)), kind: 'fan', how: pickOne(['horns', 'horns', 'fist', 'hair', 'hair', 'phone', 'plain']), v: 0, p: Math.random() * 7, h: rand(0, 3), born: early ? 1 : 0, air: null }); }
    const key = `${n} ${rows} ${JSON.stringify(crew)}`; if (key !== mixed) { mixed = key; mix(early); }
  }
  // Who is in tonight. The more you own of something, the more of its people come.
  function mix(early) {
    const pull = CREW.map((c, i) => ({ id: c.id, most: (crew[c.id] || 0) * PER[c.id] - (c.id === 'mum' ? 1 : 0) + (c.id === 'moon' ? crew.guests || 0 : 0), w: Math.log2((crew[c.id] || 0) + 1) * (1 + i * 0.12) + (c.id === 'moon' ? (crew.guests || 0) * 0.5 : 0) })).filter((x) => x.w > 0 && x.most > 0);
    const sum = pull.reduce((a, x) => a + x.w, 0); const room = people.length * Math.min(0.52, 0.2 + pull.length * 0.07); const quota = Object.fromEntries(pull.map((x) => [x.id, Math.min(x.most, x.id === 'tour' ? (rows > 5 ? 5 : 2) : 99, Math.max(1, Math.round((x.w / sum) * room)))]));
    const here = {}; for (const c of people) (here[c.kind] ||= []).push(c); const free = here.fan || [];
    for (const id of Object.keys(here)) if (id !== 'fan') while (here[id].length > (quota[id] || 0)) { const c = here[id].pop(); c.kind = 'fan'; free.push(c); }
    for (const id of Object.keys(quota)) for (let n = here[id]?.length || 0; n < quota[id] && free.length; n += 1) { const c = free.splice(Math.floor(Math.random() * free.length), 1)[0]; c.kind = id; c.v = n % 3; c.born = early ? 1 : 0; }
  }

  /* ---------- Things they do together ---------- */

  const swell = (a, k = 0.8) => Math.min(ease(a.t / k), ease((a.full - a.t) / k)); // opens, stays open, closes
  const bit = (x, y, vx, vy, c, z = 2, life = 1, more = {}) => { if (bits.length < 320) bits.push({ x, y, vx, vy, c, z, life, full: life, fall: 150, ...more }); };
  const throwUp = (c, high, dir = 0) => { high *= deep() ? 1 : 0.6; if (!c.air) c.air = { t: 0, full: 0.55 + high / 90, high, spin: pickOne([-1, 1]) * (high > 24 ? 1 : 0), dx: dir * rand(8, 26) }; };
  const shoutAt = (a, words, every = 2.4) => { if (a.t >= (a.next ?? 0.6)) { a.next = a.t + every; say(a.x + rand(-20, 20), a.y - 34, pickOne(words)); } };

  // A circle opens and they run around in it.
  function pit(kind, n, { spin = 2.5, full = 9, words = [], hold = false, dust = '#6a5a4a' } = {}) {
    const rx = between(62, Math.min(84, VW * 0.29)); const ry = between(5, 24); const near = between(40, 66); const run = Math.min(Math.round(between(9, 14)), 4 + Math.round(Math.log2(n + 1)));
    return {
      id: kind, space: true, hold, full, x: VW * rand(0.42, 0.64), y: VH - between(27, rand(86, 106)), a: rand(0, 6), k: 0,
      step(dt) { this.k = this.hold ? ease(this.t / 0.8) : swell(this); this.a += dt * spin * (0.8 + heat * 0.8); if (words.length) shoutAt(this, words); if (this.k > 0.6 && Math.random() < dt * 14) { const q = rand(0, 6.3); bit(this.x + Math.cos(q) * rx * 0.7, this.y + 30 + Math.sin(q) * ry * 0.7, rand(-9, 9), rand(-16, -4), dust, 2, 0.6, { fall: 0 }); } },
      move(c) { const dx = (c.px - this.x) / (rx * this.k + 0.01); const h = (c.py > this.y ? near : ry) * this.k + 0.01; const dy = (c.py - this.y) / h; const d = Math.hypot(dx, dy); if (d < 1) { const q = d < 0.02 ? c.p : Math.atan2(dy, dx); c.px = this.x + Math.cos(q) * rx * this.k; c.py = this.y + Math.sin(q) * h; } },
      under(g) { g.globalAlpha = 0.55 * this.k; oval(g, '#000', this.x, this.y + 32, rx * this.k, (ry + 4) * this.k); g.globalAlpha = 1; },
      cast(list) { if (this.k < 0.25) return; for (let i = 0; i < run; i += 1) { const a = this.a + (i / run) * Math.PI * 2; const r = (i % 3 === 0 ? 0.42 : 0.74) * this.k; const y = this.y + Math.sin(a) * ry * r; list.push({ kind, how: 'hair', v: i % 3, px: this.x + Math.cos(a) * rx * r, py: y - Math.abs(Math.sin(t * 11 + i)) * 4, z: y, flip: Math.sin(a) > 0, f: Math.floor(t * 7 + i) % (kind === 'fan' ? 5 : LOOK[kind].poses || 2), tone: 0 }); } },
    };
  }

  const ACTS = {
    mum: (n) => n >= 5 && pit('mum', n, { words: ['HAVE YOU EATEN?', 'THAT’S MY BABY!', 'ELBOWS IN, DARLING!', 'WASH THAT SHIRT!', 'WHO WANTS SOUP?'] }),
    tape: (n) => n >= 5 && pit('tape', n, { spin: 0.9, full: 11, words: ['THE FOREST MOVES', 'CREAK', 'SLOWEST PIT EVER'], dust: '#4a7a44' }),
    choir: (n) => n >= 5 && pit('choir', n, { words: ['TUXEDO PIT', 'MIND THE STRADIVARIUS!', 'BRAVO!'] }),
    // Everyone holds up a phone. The band earns nothing.
    list: () => ({ id: 'list', full: 6, x: VW / 2, y: VH - 24, step() { calm = Math.max(calm, 0.7 * swell(this)); if (this.t >= (this.next ?? 0.8)) { this.next = this.t + 0.7; const c = pickOne(people); if (c) say(c.px, c.py - 20, '+€0.003', { color: '#1ed760', size: 13 }); } }, move(c, i) { if (c.kind === 'fan' && this.t > 0.2 + (i % 9) * 0.08 && this.t < this.full - (i % 7) * 0.1) c.howNow = 'phone'; } }),
    // Free shirts, by air.
    merch: (n) => ({ id: 'merch', full: 5, x: VW * 0.3, y: VH - 40, left: 6 + Math.min(16, Math.round(Math.log2(n + 1) * 2)), step(dt) { shoutAt(this, ['FREE SHIRT! (€45)', 'ONLY SIZE S LEFT'], 2.6); this.g = (this.g || 0) + dt * 6; while (this.g > 1 && this.left > 0) { this.g -= 1; this.left -= 1; const d = this.left % 2 ? 1 : -1; const high = deep() ? 215 : 118; bit(d > 0 ? 6 : VW - 6, VH - high, d * rand(30, VW * 0.62), rand(-46, -10), acc, 1, rand(1.3, 2.3), { shirt: true, fall: deep() ? 105 : 70 }); } } }),
    van(n) {
      const cars = n >= 100 ? 3 : n >= 25 ? 2 : 1; const dir = pickOne([-1, 1]); const speed = 112; const big = deep(); const y = VH - (big ? rand(52, 92) : 27); const at = (i, s) => (dir > 0 ? -60 - i * 128 + s * speed : VW + 60 + i * 128 - s * speed); let hit = 0;
      return {
        id: 'van', space: true, full: (VW + 130 + cars * 128) / speed, x: VW / 2, y,
        step(dt) { this.lead = at(0, this.t); this.x = Math.max(30, Math.min(VW - 30, this.lead)); shoutAt(this, ['SORRY!', 'NO BRAKES!', 'LOAD-IN IS AT FIVE!', 'WE’RE LATE!'], 1.3); for (let i = 0; i < cars; i += 1) if (Math.random() < dt * 16) bit(at(i, this.t) - dir * 48, y + rand(20, 27), -dir * rand(5, 20), rand(-14, -4), '#5a5866', 3, 0.7, { fall: -10 }); },
        move(c) { if (c.air) return; for (let i = 0; i < cars; i += 1) { const x = at(i, this.t); const by = Math.abs(c.px - x); if (Math.abs(c.px - x - dir * 24) < 26 && Math.abs(c.py - y) < (big ? 17 : 34)) { if ((c.p * 13) % 1 < 0.6) { throwUp(c, rand(36, 92), dir); if ((hit += 1) % 4 === 1) burst(c.px, c.py - 6, 6); } else c.lift -= 24; } else if (by < 66 && c.py > y && c.py < y + 64) c.lift -= 30 * ease((66 - by) / 34); } },
        cast(list) { for (let i = 0; i < cars; i += 1) list.push({ z: y + 3, draw: (g) => { g.save(); g.translate(Math.round(at(i, this.t)), Math.round(y + 33 - Math.abs(Math.sin(this.t * 17 + i)) * 2)); g.scale(dir, 1); drawVan(g, ['#c9592a', '#2f6fb0', '#5f8a3a'][i], this.t * 14); g.restore(); } }); },
      };
    },
    // One capture gets everywhere.
    qc: () => ({ id: 'qc', full: 7, x: VW * rand(0.3, 0.7), y: VH - 30, step() { this.r = Math.min(ease(this.t / 1.4), ease((this.full - this.t) / 1.4)) * VW * 1.1; if (!this.said && this.t > 1) { this.said = true; say(this.x, this.y - 30, '2,000 CAPTURES'); } }, move(c) { if (Math.hypot(c.px - this.x, (c.py - this.y) * 1.6) < this.r) { c.kindNow = 'qc'; c.sync = true; } } }),
    // Silence, please. Then one snare hit.
    studio: () => ({ id: 'studio', full: 5.4, x: VW * 0.7, y: VH - 26, step() { if (this.t < 3.6) calm = 1; else if (!this.hit) { this.hit = true; hop = 1; for (const c of people) if (Math.random() < 0.7) throwUp(c, rand(8, 20)); burst(VW / 2, VH - 30, 20, true); say(VW / 2, VH - 60, 'AGAIN', { size: 22 }); } if (!this.said && this.t > 0.4) { this.said = true; say(this.x, this.y - 20, 'QUIET. SNARE CHECK', { life: 2.6 }); } } }),
    // The money never lands on the band.
    label: () => ({ id: 'label', full: 7, x: VW * 0.5, y: VH - 40, step(dt) { shoutAt(this, ['RECOUPABLE!', 'THAT’S AN ADVANCE', 'SIGN HERE'], 2.6); this.g = (this.g || 0) + dt * 30; while (this.g > 1) { this.g -= 1; if (this.t < this.full - 2) bit(rand(0, VW), VH - (deep() ? 200 : 88), rand(-10, 10), rand(24, 54), pickOne(['#8fd07a', '#b4e89a', '#6fb05f']), 4, 4.6, { fall: 4, note: true }); } } }),
    // The crowd splits down the middle, waits, and meets again.
    fest: (n) => n >= 5 && ({
      id: 'fest', space: true, full: 6, x: VW / 2, y: VH - 30,
      step() { this.gap = this.t < 3.4 ? ease(this.t / 2) * VW * 0.2 : VW * 0.2 * (1 - ease((this.t - 3.4) / 0.3)); if (!this.said && this.t > 0.7) { this.said = true; say(this.x, this.y - 34, 'WALL OF DEATH', { size: 20, life: 2 }); } if (!this.polite && this.t > 2.5) { this.polite = true; say(this.x, this.y - 12, 'please be nice', { size: 13 }); } if (!this.hit && this.t > 3.66) { this.hit = true; shake(6); for (let i = 0; i < 3; i += 1) burst(this.x + rand(-20, 20), VH - rand(10, deep() ? 150 : 30), 26, true); for (const c of people) if (Math.abs(c.px - this.x) < 46) throwUp(c, rand(18, 60)); } },
      move(c) { const d = c.px - this.x; c.px = this.x + (d < 0 ? -1 : 1) * (this.gap + Math.abs(d) * (1 - this.gap / (VW / 2 + 5))); if (this.t > 2 && this.t < 3.5) c.px += Math.sin(t * 40 + c.p * 9) * 0.8; },
    }),
    tour: () => ({ id: 'tour', full: 10, x: 0, y: VH - 40, step(dt) { this.x = -20 + (VW + 40) * (this.t / this.full); const q = (this.t * 0.95) % 1; this.high = 4 * q * (1 - q); this.a = (this.a || 0) + dt * 1.6; if (!this.said && this.t > 2) { this.said = true; say(this.x, VH - 70, 'HELLO, [CITY NAME]!'); } }, move(c) { if (Math.abs(c.px - this.x) < 20 && this.high < 0.3) c.lift = 5; },
      over(g) { const y = VH - (deep() ? 58 : 34) - this.high * 34; oval(g, D, this.x, y, 15); oval(g, '#2f7fd0', this.x, y, 14); for (const [q, h, w] of [[0, -4, 6], [1.9, 3, 5], [3.4, -5, 4], [4.8, 6, 5]]) { const k = Math.cos(this.a + q); if (k > 0) oval(g, '#4fc06a', this.x + Math.sin(this.a + q) * 11, y + h, w * k, 4); } rect(g, '#ffffffaa', this.x - 8, y - 9, 4, 2); } }),
    // Vents open between the fans.
    volcano: (n) => { const many = Math.min(5, 2 + Math.floor(Math.log10(n + 1) * 1.6)); const vents = Array.from({ length: many }, (_, i) => ({ x: VW * ((i + rand(0.25, 0.75)) / many), y: VH - (deep() ? rand(20, 120) : 4) })); return { id: 'volcano', full: 6.5, x: vents[0].x, y: vents[0].y, step(dt) { if (!this.said && this.t > 0.5) { this.said = true; say(VW / 2, VH - 60, 'PYRO INCLUDED'); } if (this.t < this.full - 1.2) for (const [i, w] of vents.entries()) { w.g = (w.g || 0) + dt * 46; if (Math.sin(this.t * 2.2 + i * 2) < -0.35) w.g = 0; while (w.g > 1) { w.g -= 1; bit(w.x + rand(-4, 4), w.y + 14, rand(-30, 30), rand(-190, -90), pickOne(['#ff5a1f', '#ff8a2a', '#ffd23f', '#ffe9a8']), pickOne([2, 3, 4]), rand(0.8, 1.5)); } } },
      under(g) { const k = swell(this); g.globalAlpha = 0.85 * k; for (const w of vents) { oval(g, '#ff5a1f', w.x, w.y + 16, 15 * k, 5 * k); oval(g, '#ffd23f', w.x, w.y + 16, 9 * k, 3 * k); } g.globalAlpha = 1; }, move(c) { for (const w of vents) if (Math.abs(c.px - w.x) < 14 && c.py > w.y - 8 && c.py < w.y + 34) c.px += (c.px < w.x ? -13 : 13) * swell(this); } }; },
    // Everyone lets go of the ground.
    moon: () => ({ id: 'moon', full: 10, x: VW / 2, y: VH - 40, step() { this.k = swell(this, 1.6); calm = Math.max(calm, this.k * 0.8); if (!this.said && this.t > 1) { this.said = true; say(this.x, this.y - 30, 'ZERO G', { size: 20 }); } }, move(c) { const q = (c.p * 1.37) % 1; c.lift += this.k * (6 + q * (deep() ? 70 : 34) * (1 - 0.8 * Math.min(1, c.row / rows))) * (0.65 + 0.35 * Math.sin(t * 1.1 + c.p * 3)); if (q > 0.45) c.tilt += this.k * Math.sin(t * 0.7 + c.p * 5) * 0.8; } }),
    // It eats the middle of the crowd, then thinks again.
    hole: () => ({
      id: 'hole', space: true, full: 8, x: VW * rand(0.4, 0.62), y: deep() ? VH - 78 : VH - 16,
      step(dt) { this.k = Math.min(ease(this.t / 1.6), ease((this.full - 1.4 - this.t) / 0.5)); this.a = (this.a || 0) + dt * 4; if (!this.said && this.t > 0.8) { this.said = true; say(this.x, this.y - 40, 'WHO TURNED IT UP?'); } if (!this.out && this.t > this.full - 1.2) { this.out = true; shake(7); burst(this.x, this.y, 40, true); say(this.x, this.y - 40, 'BURP', { size: 22 }); for (const c of people) if (c.eaten) { c.eaten = false; throwUp(c, rand(30, 90)); } } },
      move(c) { if (this.out) return; const dx = c.px - this.x; const dy = (c.py - this.y) * 1.7; const d = Math.hypot(dx, dy); const reach = 78; if (d > reach) return; const k = Math.min(1, Math.max(0, this.t - 1 - (d / reach) * 2.6) / 1.5); if (k <= 0) { c.px -= dx * 0.08 * this.k; return; } const q = Math.atan2(dy, dx) + k * 5; const r = d * (1 - k); c.px = this.x + Math.cos(q) * r; c.py = this.y + (Math.sin(q) * r) / 1.7; c.size = 1 - k * 0.85; c.tilt = k * 4; c.eaten = true; if (k >= 1) c.gone = true; },
      under(g) { const r = this.k * (deep() ? 34 : 30); if (r < 1) return; const h = deep() ? 0.5 : 0.36; for (const [q, c] of [[1.3, '#7a2ad0'], [1.18, '#ff8a2a'], [1.07, '#ffe9a8']]) oval(g, c, this.x, this.y + 6, r * q, r * q * h); oval(g, '#000', this.x, this.y + 6, r, r * h); for (let i = 0; i < 9; i += 1) { const q = this.a + i * 0.7; rect(g, '#fff4c0', this.x + Math.cos(q) * r * 1.2, this.y + 6 + Math.sin(q) * r * 1.2 * h, 2, 1); } },
    }),
    // The whole crowd rows, and a longship sails over their heads.
    viking() {
      const dir = pickOne([-1, 1]); const speed = 44; const y = VH - (deep() ? rand(50, 84) : 14); const every = 1.25;
      return {
        id: 'viking', space: true, full: (VW + 176) / speed, x: VW / 2, y,
        step() { this.at = dir > 0 ? -88 + this.t * speed : VW + 88 - this.t * speed; this.x = Math.max(34, Math.min(VW - 34, this.at)); this.beat = (this.t / every) * Math.PI * 2; if (this.t >= (this.next ?? 0.6)) { this.next = this.t + every; this.n = (this.n || 0) + 1; say(this.x, y - 60, this.n % 4 ? 'ROW!' : pickOne(['WHO’S STEERING?', 'IS THIS IKEA?', 'VALHALLA, NEXT LEFT']), { size: 17, life: 1.1 }); } },
        move(c) { const k = swell(this, 0.7); c.sync = true; c.tilt += dir * 0.2 * k * Math.sin(this.beat); c.px += dir * 5 * k * Math.sin(this.beat); if (c.kind === 'fan') c.howNow = 'fist'; },
        cast(list) { list.push({ z: y + 4, draw: (g) => { g.save(); g.translate(Math.round(this.at), Math.round(y - 14 + Math.sin(this.beat) * 2)); g.scale(dir, 1); drawShip(g, Math.max(0, Math.sin(this.beat)) * 3, this.beat); g.restore(); } }); },
      };
    },
    // He came for the drums. He can't clap.
    dino() {
      const dir = pickOne([-1, 1]); const speed = 40; const y = VH - (deep() ? rand(40, 76) : 6); const size = deep() ? 1 : 0.82; const pace2 = 5.2;
      return {
        id: 'dino', space: true, full: (VW + 180) / speed, x: VW / 2, y,
        step() { this.at = dir > 0 ? -90 + this.t * speed : VW + 90 - this.t * speed; this.x = Math.max(34, Math.min(VW - 34, this.at)); shoutAt(this, ['ROAR!', 'HE CAN’T CLAP!', 'TINY ARMS UP!', 'WHO LET REX IN?'], 2); const foot = Math.floor((this.t * pace2) / Math.PI); if (foot !== this.foot) { this.foot = foot; if (this.at > 0 && this.at < VW) { shake(5); hop = Math.max(hop, 0.9); for (let i = 0; i < 7; i += 1) bit(this.at + rand(-16, 22), y + 6, rand(-26, 26), rand(-22, -6), '#7a6a5a', 3, 0.7, { fall: 30 }); for (const c of people) if (Math.abs(c.px - this.at) < 44 && Math.abs(c.py + 30 - y) < 34 && Math.random() < 0.6) throwUp(c, rand(16, 50), dir); } } },
        move(c) { if (!c.air && Math.abs(c.px - this.at) < 30 && Math.abs(c.py + 30 - y) < 20) c.px += (c.px < this.at ? -1 : 1) * 14; },
        cast(list) { list.push({ z: y - 26, draw: (g) => { g.save(); g.translate(Math.round(this.at), Math.round(y)); g.scale(dir * size, size); g.imageSmoothingEnabled = false; drawRex(g, this.t * pace2); g.restore(); } }); },
      };
    },
    // Arms come up through the floor. They mostly want to high-five.
    kraken(n) {
      const many = Math.min(6, 3 + Math.floor(Math.log10(n + 1) * 1.4)); const high = deep() ? 96 : 62; const arms = Array.from({ length: many }, (_, i) => ({ x: VW * ((i + rand(0.3, 0.7)) / many), y: VH - (deep() ? rand(4, 84) : 2), p: rand(0, 6), next: rand(1.4, 3.4), snap: 0, side: pickOne([-1, 1]) }));
      return {
        id: 'kraken', full: 9, x: arms[0].x, y: VH - 50, step(dt) { this.k = swell(this, 1); shoutAt(this, ['EIGHT HIGH FIVES!', 'IT ONLY WANTED A HUG', 'WHO PULLED THE PLUG?'], 2.8); for (const a of arms) { a.snap = Math.max(0, a.snap - dt * 2.2); if (this.t > a.next && this.t < this.full - 1.6) { a.next = this.t + rand(1.3, 2.6); a.snap = 1; burst(a.x, a.y - 14, 8); for (const c of people) if (Math.abs(c.px - a.x) < 22 && Math.abs(c.py + 30 - a.y) < 26) throwUp(c, rand(40, 96), a.side); } } },
        move(c) { for (const a of arms) if (!c.air && Math.abs(c.px - a.x) < 9 && Math.abs(c.py + 30 - a.y) < 10) c.px += (c.px < a.x ? -9 : 9) * this.k; },
        under(g) { g.globalAlpha = 0.8; for (const a of arms) { oval(g, '#0c2234', a.x, a.y + 2, 17 * this.k, 6 * this.k); oval(g, '#1f5a7a', a.x, a.y + 1, 12 * this.k, 3 * this.k); } g.globalAlpha = 1; },
        cast(list) { for (const a of arms) list.push({ z: a.y - 28, draw: (g) => drawArm(g, a.x, a.y, high * this.k, t * 1.7 + a.p, a.snap * a.side) }); },
      };
    },
  };

  function begin(id, hold) {
    if (still() || (!hold && people.length < 8)) return false; const n = crew[id] || 0;
    const a = hold ? pit(pickOne(['mum', 'tape', 'choir', 'volcano', 'moon'].filter((k) => crew[k] >= 5)) || 'fan', 60, { hold: true, spin: 3 }) : n && ACTS[id]?.(n); if (!a) return false;
    if (acts.length > 1 || (a.space && acts.some((x) => x.space))) { if (!hold) return false; acts = acts.filter((x) => !x.space); }
    a.t = 0; acts.push(a); if (!hold) lastId = id; return true;
  }

  // The dead: they climb out among the living while Adam plays, and lie down again after.
  function raise(n) { risen = Math.min(40, n); while (dead.length < risen) { const i = dead.length; dead.push({ x: (0.33 + i * 0.6180339) % 1, deep: (i * 0.7548777) % 1, up: 0, p: rand(0, 6) }); } }
  const wakeDead = (dt) => { dead.forEach((c, i) => { c.up = Math.max(0, Math.min(1, c.up + (i < risen ? dt * 1.5 : -dt * 1.2))); }); if (!risen && dead.every((c) => c.up <= 0)) dead = []; };

  function step(dt, env) {
    if (still()) { acts = []; bits = []; for (const c of people) { c.born = 1; c.air = null; } wakeDead(9); return; } wakeDead(dt);
    t += dt; heat = env.heat; gothic = Math.max(0, Math.min(1, gothic + (env.goths ? dt * 0.5 : -dt * 0.8))); hop = Math.max(0, hop - dt * 2); calm = Math.max(0, calm - dt * 3); pace += dt * (5 + heat * 5); calledIn -= dt;
    const circle = acts.find((a) => a.hold); if (env.pit && !circle) begin('', true); else if (!env.pit && circle) { circle.hold = false; circle.t = 1; circle.full = 1.9; }
    for (const a of acts) { a.t += dt; a.step?.(dt); } acts = acts.filter((a) => a.hold || a.t < a.full); if (!acts.length) for (const c of people) c.eaten = false;
    if (!env.busy && !acts.length && (wait -= dt) < 0) { const open = CREW.map((c) => c.id).filter((id) => crew[id] && (id !== lastId || Object.keys(crew).length < 3)); wait = open.length && begin(pickOne(open)) ? rand(7, 13) : 1.5; }
    for (const c of people) { if (c.born < 1) c.born = Math.min(1, c.born + dt * 2.2); if (c.air && (c.air.t += dt) >= c.air.full) c.air = null; }
    bits = bits.filter((b) => { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.fall * dt; if (b.note) b.x += Math.sin(b.life * 5 + b.full + b.vy) * 0.5; return b.life > 0 && b.y < VH + 8; });
  }

  // How each kind moves: how high they jump, and how fast they change pose.
  const JUMP = { tape: 0.25, studio: 0, label: 0.35, moon: 1.9, hole: 0.5, list: 0.5 }; const TEMPO = { tape: 0.25, studio: 0.4, moon: 0.4, hole: 0.5, label: 0.35, fest: 0.8 };
  function stamp(g, c) {
    const y = Math.round(c.py); const x = Math.round(c.px); const img = picture(c.kind, c.how, c.v, c.f, c.tone);
    if (!c.tilt && !c.flip && (c.size ?? 1) === 1) { g.drawImage(img, x - WIDE / 2, y - FOOT); return; }
    g.save(); g.translate(x, y - (c.tilt ? 4 : 0)); if (c.tilt) g.rotate(c.tilt); g.scale((c.flip ? -1 : 1) * (c.size ?? 1), c.size ?? 1); g.imageSmoothingEnabled = false; g.drawImage(img, -WIDE / 2, (c.tilt ? 4 : 0) - FOOT); g.restore();
  }
  function draw(g, { wild = 0 } = {}) {
    const quiet = still(); const list = []; const back = Math.max(1, rows - 1);
    people.forEach((c, i) => {
      const r = Math.min(c.row, rows - 1); c.px = c.x * (VW + 10) - 5; c.py = VH - 1 - (r < 3 ? r * 4 : 8 + (r - 2) * 13) - c.h; c.lift = 0; c.tilt = 0; c.size = 1; c.kindNow = c.kind; c.howNow = c.how; c.sync = c.kind === 'qc'; c.gone = false;
      for (const a of acts) a.move?.(c, i); if (c.gone) return; const p = c.sync ? 0 : c.p; const kind = c.kindNow;
      const jump = quiet ? 0 : Math.max(0, Math.sin(pace + p)) * (1 + heat * 6 + hop * 3 + wild * 4) * (JUMP[kind] ?? 1) * (1 - calm); let { py } = c; const z = c.air ? VH + 50 : py;
      if (c.born < 1) py += (1 - ease(c.born)) * 34; else if (c.air) { const k = c.air.t / c.air.full; py -= 4 * c.air.high * k * (1 - k); c.px += c.air.dx * Math.sin(k * Math.PI); c.tilt += c.air.spin * k * Math.PI * 2; }
      const poses = kind === 'fan' ? PLAIN[c.howNow] : LOOK[kind].poses || 2; const beat = quiet || calm > 0.6 ? 0.5 : Math.sin(pace * (TEMPO[kind] || 0.6) + p * 2); const f = poses === 1 ? 0 : poses === 5 ? (quiet || calm > 0.6 ? 2 : Math.round(2 + Math.sin(pace * 1.1 + p) * (0.6 + heat * 1.6))) : poses === 3 ? Math.round(1 + beat) : beat > 0 ? 1 : 0;
      const tone = Math.min(2, Math.round((r / back) * 2));
      if (kind === 'fan' && (i * 7) % 12 < gothic * 8) { const pose = ['up', 'bang', 'scream', 'up'][(i + Math.floor(t * 0.5 + p)) % 4]; const img = gothGirl(i % GOTHS, pose, beat > 0 ? 1 : 0, null, tone); const y = Math.round(py - jump - c.lift); list.push({ z, draw: (g2) => g2.drawImage(img, Math.round(c.px) - 32, y - 40) }); return; }
      list.push({ kind, how: c.howNow, v: kind === 'qc' ? 0 : c.v, f: Math.min(poses - 1, Math.max(0, f)), tone, px: c.px, py: py - jump - c.lift, z, tilt: c.tilt, size: c.size });
    });
    const slow = Math.sin(t * 2.6); dead.forEach((c, i) => { const z = VH - 4 - c.deep * Math.max(10, (rows - 1) * 11); c.at = [Math.round(c.x * (VW - 24) + 12), Math.round(z + (1 - ease(c.up)) * 48 - (quiet ? 0 : Math.max(0, slow) * 4)), slow > 0 ? 1 : 0]; if (c.up > 0) list.push({ kind: 'dead', how: '', v: 0, f: (c.at[2] + i) % 2, tone: 0, px: c.at[0], py: c.at[1], z, tilt: 0, size: 1 }); });
    for (const a of acts) a.under?.(g);
    for (const a of acts) a.cast?.(list);
    list.sort((a, b) => a.z - b.z); for (const c of list) if (c.draw) c.draw(g); else stamp(g, c);
    for (const a of acts) a.over?.(g);
    for (const b of bits) { if (b.shirt) { g.save(); g.translate(Math.round(b.x), Math.round(b.y)); g.rotate(Math.sin(b.life * 6 + b.full) * 0.7); poly(g, D, [[-5, -8], [6, -8], [12, -3], [8, 2], [7, 10], [-6, 10], [-7, 2], [-11, -3]]); poly(g, b.c, [[-4, -7], [5, -7], [10, -3], [7, 0], [6, 9], [-5, 9], [-6, 0], [-9, -3]]); mark(g, 0, 1, 0.38, D); g.restore(); } else if (b.note) { const w = 1 + 8 * Math.abs(Math.sin(b.life * 3 + b.full * 9)); rect(g, D, b.x - 1, b.y - 1, w + 2, 6); rect(g, b.c, b.x, b.y, w, 4); if (w > 5) rect(g, '#3f7a3a', b.x + w / 2 - 1, b.y + 1, 2, 2); } else { g.globalAlpha = Math.min(1, (b.life / b.full) * 1.6); rect(g, b.c, b.x, b.y, b.z, b.z); g.globalAlpha = 1; } }
  }

  return {
    fill, step, draw, raise,
    // In the dark, their eyes are all you see of them.
    eyes(g) { for (const c of dead) if (c.up > 0.4) for (const x of [-3, 3]) { rect(g, '#ff9a3a', c.at[0] + x - 1, c.at[1] - 8, 3, 3); rect(g, '#fff0b8', c.at[0] + x, c.at[1] - 7); } },
    size(w, h, deepRows) { if (deepRows !== rows) { people = []; mixed = ''; } VW = w; VH = h; rows = deepRows; acts = []; bits = []; },
    dress(accent) { if (accent !== acc) { acc = accent; pictures.clear(); } },
    // Who works for the band now; guests are the aliens who stayed after a raid.
    hire(next, guests) { crew = { ...next }; if (guests) crew.guests = guests; },
    // Someone new was hired, so they show what they bring.
    arrive(id) { if (calledIn > 0) return; if (begin(id)) { calledIn = 5; wait = rand(8, 13); } },
    begin, clear() { acts = []; bits = []; wait = 7; dead = []; risen = 0; gothic = 0; },
    // Some of them leave the ground, all at the same moment.
    toss(share) { if (still()) return; hop = 1; for (const c of people) if (Math.random() < share) throwUp(c, rand(14, 34)); }, hop(n) { hop = Math.max(hop, n); },
    get busy() { return acts.map((a) => a.id); }, get people() { return people; },
  };
}
export const KINDS = Object.keys(LOOK); // for the drawing check
export const drawKind = (g, kind, f, v, acc) => { LOOK[kind].body(g, f, v, acc); LOOK[kind].glow?.(g, f, v, acc); };
