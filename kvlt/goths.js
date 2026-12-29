// Goths. When Saad plays they climb onto the stage, one more with every slow note from the band,
// and lose their minds. Everything they throw at him stays on the floor until he is done.

import { rect, line, oval, sheet, sign } from './draw.js?v=29';
import { album } from './album.js?v=29';

const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const D = '#0b0910'; const RIM = '#75658f'; // light from behind, or black on black would not show

const GIRLS = [
  { cut: 'long', hair: '#17131f', shine: '#4b4062', skin: '#f6e4da', dress: '#33214a', lace: '#a48fc4', lips: '#3a0c20', lid: '#8f3d6a' },
  { cut: 'tails', hair: '#17131f', shine: '#4b4062', tips: '#e02650', skin: '#f3d6c4', dress: '#4a1020', lace: '#e8e4da', lips: '#c21c3e', lid: '#5a1226', stripes: true },
  { cut: 'long', hair: '#17131f', half: '#efebf5', shine: '#4b4062', skin: '#cf9569', dress: '#212a3d', lace: '#a8bbd8', lips: '#6a1236', lid: '#3a4a78' },
  { cut: 'curly', hair: '#6a2fb0', shine: '#aa70ee', skin: '#8f5e40', dress: '#241f2e', lace: '#aa70ee', lips: '#2a0a18', lid: '#b98cff' },
  { cut: 'bob', hair: '#0f6a72', shine: '#35b8bc', skin: '#f6e4da', dress: '#1c1a24', lace: '#f3cf7c', lips: '#3a0c20', lid: '#1f7f86', shirt: true },
  { cut: 'hawk', hair: '#17131f', shine: '#ff549c', skin: '#f0d2bd', dress: '#3a1a30', lace: '#d3d7e0', lips: '#c2205a', lid: '#ff549c', stripes: true },
];
// Their signs, spelled small. * is a heart.
const FONT = { A: '25755', D: '65556', E: '74647', F: '74644', I: '72227', L: '44447', M: '57755', R: '65655', S: '34216', T: '72222', Y: '55222', '*': '57720' };
const print = (g, c, words, x, y) => [...words].forEach((ch, i) => { if (FONT[ch]) [...FONT[ch]].forEach((row, j) => { for (let q = 0; q < 3; q += 1) if (Number(row) & (4 >> q)) rect(g, c, x + i * 4 + q, y + j); }); });
const SIGNS = [['SAAD', '*'], ['LEFTY', '*'], ['MARRY', 'ME']];
export const heart = (g, x, y, c, big) => { const s = big ? ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'] : ['01010', '11111', '01110', '00100']; s.forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') rect(g, c, x - (row.length >> 1) + i, y + j); })); };

// 0,0 is on the floor between the boots. f is one of two pictures of a pose.
function girl(g, k, pose, f, words) {
  const [hx, hy] = { bang: f ? [3, 6] : [-1, -1], scream: [f, 0] }[pose] || [0, 0]; const down = pose === 'bang' && f;
  const lock = (c, x, y, w, h) => { rect(g, c, hx + x, hy + y, w, h); if (k.half && c === k.hair && x < 0) rect(g, k.half, hx + x, hy + y, Math.min(w, -x), h); };
  // Hair behind the head
  if (k.cut === 'long') { lock(k.hair, -10, -42, 20, 24); rect(g, k.shine, hx + 7, hy - 36, 1, 14); }
  if (k.cut === 'curly') { for (const [x, y] of [[-9, -40], [8, -40], [-10, -34], [9, -34], [-9, -28], [8, -28], [0, -43]]) oval(g, k.hair, hx + x, hy + y, 4); for (const [x, y] of [[-11, -38], [9, -41], [-10, -31], [10, -33], [8, -26]]) rect(g, k.shine, hx + x, hy + y, 2, 1); }
  if (k.cut === 'bob') { lock(k.hair, -10, -42, 20, 14); }
  if (k.cut === 'tails') for (const d of [-1, 1]) { const swing = f ? d * 2 : 0; line(g, k.hair, hx + d * 8, hy - 39, hx + d * 13 + swing, hy - 34, 4); line(g, k.hair, hx + d * 13 + swing, hy - 34, hx + d * 13, hy - 24, 4); line(g, k.tips, hx + d * 13, hy - 24, hx + d * 12 - swing, hy - 17, 3); rect(g, k.tips, hx + d * 9 - 1, hy - 41, 3, 3); }
  // Platform boots, tights and a dress that gets wider on the way down
  for (const x of [-7, 2]) { rect(g, D, x, -8, 5, 8); rect(g, '#4d455c', x, -2, 6, 1); rect(g, '#c9ced8', x + 1, -6); rect(g, '#c9ced8', x + 1, -4); rect(g, k.stripes ? k.lace : '#2a2433', x + 1, -12, 3, 4); if (k.stripes) rect(g, D, x + 1, -11, 3, 1); if (k.stripes) rect(g, D, x + 1, -9, 3, 1); }
  for (let j = 0; j < 12; j += 1) { const w = 5 + Math.round(j * 0.42); rect(g, k.dress, -w, -22 + j, w * 2 + 1, 1); }
  for (let x = -9; x < 10; x += 3) { rect(g, k.lace, x, -11, 2, 1); rect(g, k.lace, x + 1, -10); }
  rect(g, k.dress, -6, -28, 13, 7); rect(g, k.lace, -5, -22, 11, 1);
  if (k.shirt) sign(g, 0, -25, 2.4, k.lace); else for (let j = 0; j < 3; j += 1) { rect(g, k.lace, -1 + (j % 2) * 2, -27 + j * 2); rect(g, k.lace, 1 - (j % 2) * 2, -27 + j * 2); }
  // Neck, a choker with a ring, and the head
  rect(g, k.skin, -2, -30, 5, 2); rect(g, D, -2, -29, 5, 1); rect(g, '#fff', 0, -28);
  if (!down) {
    rect(g, k.skin, hx - 7, hy - 41, 14, 11); rect(g, k.skin, hx - 6, hy - 30, 12, 1);
    const wide = pose === 'scream' || pose === 'up';
    if (pose === 'scream' && f) { for (const x of [-5, 2]) { rect(g, D, hx + x, hy - 36, 3, 1); rect(g, D, hx + x + 1, hy - 37); } } else for (const x of [-5, 2]) { rect(g, k.lid, hx + x, hy - 38, 3, 1); rect(g, D, hx + x, hy - 37, 3, 3); rect(g, '#fff', hx + x + 1, hy - 37); rect(g, D, hx + (x < 0 ? x - 1 : x + 3), hy - 38); }
    if (pose === 'scream') for (const x of [-4, 3]) { rect(g, D, hx + x, hy - 34, 1, 3 + f); } // black tears
    if (wide) { rect(g, k.lips, hx - 2, hy - 34, 5, 4); rect(g, '#5a1420', hx - 1, hy - 33, 3, 2); rect(g, '#fff', hx - 1, hy - 33, 3, 1); } else rect(g, k.lips, hx - 1, hy - 32, 3, 1);
  } else { rect(g, k.skin, hx - 6, hy - 38, 12, 5); }
  // Hair in front
  if (k.cut === 'hawk') { rect(g, k.hair, hx - 7, hy - 42, 14, 2); for (let i = 0; i < 5; i += 1) { const x = -7 + i * 3; const h = 9 + (i % 2) * 3 + (f ? 1 : 0); rect(g, k.hair, hx + x, hy - 41 - h, 3, h); rect(g, k.shine, hx + x + 1, hy - 41 - h, 1, 4); } } else {
    lock(k.hair, -8, -44, 16, 4); lock(k.hair, -9, -42, 3, k.cut === 'bob' ? 12 : 9); lock(k.hair, 6, -42, 3, k.cut === 'bob' ? 12 : 9); lock(k.hair, -7, -41, 14, 2); rect(g, k.shine, hx - 4, hy - 43, 7, 1);
    if (k.cut === 'curly') for (const [x, y] of [[-6, -44], [0, -45], [6, -44]]) oval(g, k.hair, hx + x, hy + y, 3, 2);
  }
  // Head down: only hair, thrown forward
  if (down) { lock(k.hair, -9, -41, 18, 13); for (let i = 0; i < 6; i += 1) lock(i % 2 ? k.shine : k.cut === 'tails' ? k.tips : k.hair, -8 + i * 3, -30, 2, 7 + (i % 3) * 3); } else if (pose === 'bang') { for (let i = 0; i < 7; i += 1) { const x = -9 + i * 3; line(g, k.half && x < 0 ? k.half : i % 3 === 1 ? k.shine : k.hair, hx + x * 0.8, hy - 42, hx + x * 1.35, hy - 46 - [2, 5, 4, 7, 5, 6, 3][i], 2); } }
  // Arms, in lace or stripes, and what they hold
  const arm = (d, elbow, hand) => { const from = [d * 6, -26]; line(g, k.stripes ? k.lace : k.dress, ...from, d * elbow[0], elbow[1], 3); line(g, k.skin, d * elbow[0], elbow[1], d * hand[0], hand[1], 2); if (k.stripes) for (const q of [0.35, 0.75]) rect(g, D, from[0] + (d * elbow[0] - from[0]) * q - 1, from[1] + (elbow[1] - from[1]) * q, 3, 1); else rect(g, k.lace, d * elbow[0] - 1, elbow[1], 3, 1); rect(g, k.skin, d * hand[0] - 1, hand[1] - 1, 3, 3); };
  const metal = (x, y) => { rect(g, k.skin, x - 2, y - 2, 4, 3); rect(g, k.skin, x - 2, y - 5, 1, 3); rect(g, k.skin, x + 1, y - 5, 1, 3); };
  if (pose === 'up') { const a = f ? 0 : 5; const b = f ? 5 : 0; arm(-1, [12, -32], [12, -42 - a]); arm(1, [12, -32], [12, -42 - b]); metal(-12, -44 - a); metal(12, -44 - b); }
  if (pose === 'scream') { arm(-1, [12, -27], [8, -33]); arm(1, [12, -27], [8, -33]); }
  if (pose === 'bang') { arm(-1, [10, -21], [8, -15 + f]); arm(1, [11, -30], [12, -38 - f * 2]); metal(12, -40 - f * 2); }
  if (pose === 'phone') { arm(-1, [10, -21], [6, -24]); arm(1, [11, -31], [11, -40 - f]); rect(g, D, 8, -49 - f, 7, 9); rect(g, '#cfe6ff', 9, -48 - f, 5, 7); }
  if (pose === 'sign') { const w = Math.max(...words.map((x) => x.length)) * 4 + 5; const y = -66 - f; arm(-1, [11, -34], [10, -48 - f]); arm(1, [11, -34], [10, -48 - f]); rect(g, D, -w / 2 - 1, y - 1, w + 2, 17); rect(g, '#f6eef2', -w / 2, y, w, 15); words.forEach((x, i) => { const left = -(x.length * 4 - 1) / 2; if (x === '*') heart(g, 0, y + 9, '#d81f45'); else print(g, i ? '#d81f45' : D, x, left + 0.5, y + 2 + i * 7); }); }
}

const W = 64; const H = 80; const FOOT = 76;
const pictures = album(280);
export const LOOKS = GIRLS.length;
// Each picture is drawn once, with a thin line of light around it. Further back in the crowd they are darker.
export const picture = (look, pose, f, words, dark = 0) => pictures(`${look} ${pose} ${f} ${words || ''} ${dark}`, W, H, (g) => {
  const [body, b] = sheet(W, H); b.translate(W / 2, FOOT); girl(b, GIRLS[look], pose, f, words);
  const [shade, k] = sheet(W, H); k.drawImage(body, 0, 0); k.globalCompositeOperation = 'source-in'; k.fillStyle = RIM; k.fillRect(0, 0, W, H);
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(shade, x, y); g.drawImage(body, 0, 0);
  if (dark) { g.globalCompositeOperation = 'source-atop'; g.globalAlpha = dark * 0.28; g.fillStyle = '#1a1526'; g.fillRect(0, 0, W, H); }
});

/* ---------- On stage ---------- */

const CRIES = ['SAAAAAD!', 'MARRY ME, LEFTY!', 'HE LOOKED AT ME!', 'MY EYELINER!', 'SIGN MY COFFIN!', 'I’M CRYING BLACK!', 'HE WAVED! WITH THE LEFT!', 'FASTER, SAAD!', 'BITE ME!', 'I CAN’T FEEL MY BOOTS!'];

// place(i) says where number i stands, in stage dots, or null when there is no room for more.
export function createGoths({ say, still }) {
  let girls = []; let want = 0; let t = 0; let things = []; let throwIn = 0; let cryIn = 0; let heartIn = 0; let place = () => null; let centre = 0; let ground = 0;
  const mood = (c) => { c.next = t + rand(0.9, 2.2); if (c.words && Math.random() < 0.6) c.pose = 'sign'; else c.pose = pickOne(['up', 'up', 'bang', 'bang', 'scream', 'scream', 'phone'].filter((x) => x !== c.pose)); };
  function arrive() {
    const i = girls.length; const at = place(i); if (!at) return false; const n = (i * 5 + first) % GIRLS.length;
    const c = { i, look: n, x: at[0], y: at[1], p: rand(0, 6), up: 0, down: 0, pose: 'up', next: 0, words: i % 4 === 1 ? SIGNS[(i >> 2) % SIGNS.length] : null }; mood(c); girls.push(c); return true;
  }
  let first = 0;
  return {
    // How many of them should be up there. None: they climb down again.
    bring(n) { if (n && !want && !girls.length) { first = Math.floor(rand(0, GIRLS.length)); throwIn = 1.5; cryIn = 1; heartIn = 0.5; } want = n; },
    stand(spots, x, y) { place = (i) => spots[i] || null; centre = x; ground = y; for (const c of girls) if (spots[c.i]) [c.x, c.y] = spots[c.i]; else c.down = Math.max(c.down, 0.01); },
    clear() { girls = []; things = []; want = 0; },
    get on() { return girls.length; }, get busy() { return want > 0 || girls.length > 0 || things.length > 0; },
    step(dt) {
      t += dt; const quiet = still();
      if (want && girls.length < want && (!girls.length || girls.at(-1).up > 0.35)) arrive();
      for (const c of girls) { c.up = quiet ? 1 : Math.min(1, c.up + dt * 1.9); if (!want || c.down) c.down = quiet ? 1 : Math.min(1, (c.down || -0.25 * (c.i % 4)) + dt * 1.7); if (t > c.next) mood(c); }
      girls = girls.filter((c) => c.down < 1); const up = girls.filter((c) => c.up === 1 && !c.down);
      if (want && up.length) {
        if ((throwIn -= dt) < 0) { throwIn = rand(0.35, 0.9); const c = pickOne(up); const to = centre + rand(-34, 34); if (things.filter((x) => x.rose).length < 16) things.push({ rose: true, c: Math.random() < 0.7 ? '#d81f45' : '#8f7ab0', x: c.x, y: c.y - 40, from: [c.x, c.y - 40], to: [to, ground - rand(0, 5)], k: 0, dir: to > c.x ? 1 : -1, life: 99 }); }
        if ((heartIn -= dt) < 0) { heartIn = rand(0.12, 0.4); const c = pickOne(up); things.push({ x: c.x + rand(-8, 8), y: c.y - 48, c: pickOne(['#ff3b5c', '#ff3b5c', '#ff8ab0', '#8f7ab0']), big: Math.random() < 0.4, life: rand(0.8, 1.4), sway: rand(0, 6) }); }
        if ((cryIn -= dt) < 0) { cryIn = rand(1.3, 2.4); const c = pickOne(up); c.pose = 'scream'; c.next = t + 1.2; say(c.x, c.y - 52, pickOne(CRIES), { color: '#ff8ab0', size: 16 }); }
      }
      for (const x of things) { x.life -= dt; if (x.rose) { x.k = Math.min(1, x.k + dt * 1.7); if (!want && x.life > 2) x.life = 1.2; } else x.y -= dt * 26; } things = things.filter((x) => x.life > 0);
    },
    // Those further back first. `front` are the ones nearer to the crowd than the soloist.
    draw(g, front, line0) {
      const quiet = still();
      for (const c of [...girls].sort((a, b) => a.y - b.y)) {
        if ((c.y > line0) !== front) continue; const beat = t * (c.pose === 'bang' ? 7 : 5) + c.p; const f = quiet ? 0 : Math.sin(beat) > 0 ? 1 : 0; const pic = picture(c.look, c.pose, f, c.pose === 'sign' ? c.words : null);
        // They jump up from the crowd in a bow, bounce as long as he plays, and drop back.
        const rise = 1 - (1 - c.up) ** 2; const hop = quiet || c.pose === 'bang' ? 0 : Math.abs(Math.sin(beat * 0.9)) * (c.pose === 'scream' ? 3 : 7); const gone = Math.max(0, c.down); const y = c.y - hop + (1 - rise) * 90 - Math.sin(rise * Math.PI) * 26 + gone * gone * 110 - Math.sin(gone * Math.PI) * 14;
        if (gone < 1) { if (c.up === 1 && !gone) { g.globalAlpha = 0.35; oval(g, '#000', c.x, c.y, 9, 2); g.globalAlpha = 1; } g.drawImage(pic, Math.round(c.x - W / 2), Math.round(y - FOOT)); }
      }
      for (const x of things) {
        if (front === !!(x.rose && x.k === 1)) continue; // what has landed lies behind his boots
         g.globalAlpha = Math.min(1, x.life * 2);
        if (x.rose) { const k = x.k; const a = x.from[0] + (x.to[0] - x.from[0]) * k; const b = x.from[1] + (x.to[1] - x.from[1]) * k - Math.sin(k * Math.PI) * 26; const q = k < 1 ? k * 9 : 0; const [dx, dy] = [Math.cos(q) * x.dir, Math.sin(q)]; line(g, D, a, b + 1, a - dx * 7, b + dy * 7 + 1); line(g, '#4f9a4a', a, b, a - dx * 7, b + dy * 7); rect(g, D, a - 2, b - 2, 5, 5); rect(g, x.c, a - 1, b - 1, 3, 3); rect(g, '#ffffff66', a, b - 1); } else { const a = x.x + Math.sin(x.life * 5 + x.sway) * 3; heart(g, Math.round(a), Math.round(x.y), D, true); heart(g, Math.round(a), Math.round(x.y) + 1, x.c, x.big); }
        g.globalAlpha = 1;
      }
    },
  };
}
