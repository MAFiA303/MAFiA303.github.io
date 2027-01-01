// The body of the Orange Brute, Hazza3's boss. Like the others he is sculpted in one pose: +Z is forward, +Y up, the floor is 0, his arms
// hang down a little to the side. He is all muscle, but his face is all bone: skin stretched over a skull. Wherever bone lies right under
// the skin it is lighter: brow, cheekbones, collarbones, ribs, knuckles, knees. Teeth, eyes, beanie and scarf are put on by the game (brute.js).
//   node scripts/stage-dive/brute.mjs      writes stage-dive/assets/brute.glb

import { Clay, skin, join, save, dice, blot, hex, mix, clamp, add, sub, norm, cross, len } from './clay.mjs';

const OUT = new URL('../../stage-dive/assets/', import.meta.url).pathname; const PI = Math.PI; const r = dice(21); const about = (v) => (r() - 0.5) * 2 * v;
const [SKIN, LIGHT, BONE, DEEP, PIT, VEIN, JEANS, DENIM, GUM, ROOT, STRAW, SUN, NAIL] = [0xa23a07, 0xc25612, 0xe59a4e, 0x4a1402, 0x120402, 0x6a1f04, 0x1c2c46, 0x34507a, 0x3a0b09, 0x3e2810, 0x8a6222, 0xc09a4a, 0x2a0d04].map(hex);
const along = (list, x) => { let i = 0; while (i < list.length - 2 && x > list[i + 1][0]) i += 1; const [[x0, ...a], [x1, ...b]] = [list[i], list[i + 1]]; const k = clamp((x - x0) / (x1 - x0)); return a.map((v, n) => v + (b[n] - v) * k); };

/* ---------- The skeleton ---------- */

const bones = [['Body', null, [0, 0.9, 0]], ['Spine', 'Body', [0, 1.06, 0.02]], ['Chest', 'Spine', [0, 1.28, 0.04]], ['Neck', 'Chest', [0, 1.56, 0.14]], ['Head', 'Neck', [0, 1.63, 0.24]], ['Jaw', 'Head', [0, 1.6, 0.3]], ['HairB', 'Head', [0, 1.68, 0.14]], ['HairB2', 'HairB', [0, 1.44, -0.06]]];
const J = {}; for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
  const j = J[n] = { arm: [s * 0.5, 1.46, 0.02], fore: [s * 0.78, 1.06, -0.01], wrist: [s * 0.93, 0.68, 0.12], fist: [s * 0.965, 0.53, 0.17], hip: [s * 0.2, 0.86, 0], knee: [s * 0.27, 0.48, 0.09], ankle: [s * 0.3, 0.12, -0.02] };
  bones.push([`Arm${n}`, 'Chest', j.arm], [`Fore${n}`, `Arm${n}`, j.fore], [`Paw${n}`, `Fore${n}`, j.wrist], [`Thigh${n}`, 'Body', j.hip], [`Shin${n}`, `Thigh${n}`, j.knee], [`Hock${n}`, `Shin${n}`, j.ankle], [`Hair${n}`, 'Head', [s * 0.14, 1.68, 0.3]], [`Hair${n}2`, `Hair${n}`, [s * 0.19, 1.48, 0.34]]);
}

/* ---------- The body ---------- */

const c = new Clay(); const on = (bone, color = SKIN, more = {}) => ({ bone, color, ...more });
c.ball([0, 1.07, 0.01], [0.225, 0.2, 0.175], on('Spine')).ball([0, 1.33, 0.01], [0.42, 0.27, 0.265], on('Chest', SKIN, { turn: [-0.1, 0, 0], k: 0.09 })).limb([[0, 1.48, 0.04, 0.19], [0, 1.62, 0.18, 0.135]], on('Neck', SKIN, { k: 0.08 }));
c.both((s, n) => { const j = J[n]; const A = `Arm${n}`; const F = `Fore${n}`;
  c.limb([[s * 0.07, 1.63, 0.06, 0.1], [s * 0.27, 1.575, -0.01, 0.135], [s * 0.46, 1.5, 0, 0.13]], on('Chest', SKIN, { k: 0.07 })).ball([s * 0.34, 1.2, -0.05], [0.15, 0.25, 0.18], on('Chest', SKIN, { turn: [0, 0, s * 0.2], k: 0.07 })); // from the neck to the shoulders, and down his sides
  c.ball([s * 0.205, 1.39, 0.225], [0.205, 0.135, 0.115], on('Chest', LIGHT, { turn: [0.1, s * 0.3, s * -0.14], k: 0.02 })); for (let i = 0; i < 3; i += 1) c.ball([s * 0.078, 1.195 - i * 0.088, 0.2 - i * 0.012], [0.074, 0.046, 0.05], on('Spine', LIGHT, { k: 0.012 }));
  c.limb([[s * 0.03, 1.512, 0.225, 0.026], [s * 0.18, 1.54, 0.2, 0.03], [s * 0.4, 1.545, 0.11, 0.028]], on('Chest', BONE, { k: 0.02 })); // collarbone
  c.limb([[s * 0.3, 1.25, 0.08, 0.085], [s * 0.2, 1.03, 0.1, 0.075]], on('Spine', SKIN, { k: 0.05 })); // his sides
  c.ball([s * 0.555, 1.47, 0.02], [0.195, 0.2, 0.195], on(A, LIGHT, { k: 0.045 })).limb([[...j.arm, 0.14], [...mix(j.arm, j.fore, 0.55), 0.145], [...j.fore, 0.108]], on(A, SKIN, { k: 0.05 })).ball(add(mix(j.arm, j.fore, 0.58), [s * 0.005, 0, 0.065]), [0.105, 0.17, 0.1], on(A, LIGHT, { turn: [0, 0, s * 0.6], k: 0.03 })).ball(add(mix(j.arm, j.fore, 0.5), [s * 0.02, 0, -0.07]), [0.105, 0.19, 0.095], on(A, SKIN, { turn: [0, 0, s * 0.6], k: 0.03 }));
  c.ball(add(j.fore, [s * 0.02, -0.01, -0.092]), [0.05, 0.055, 0.045], on(F, BONE, { k: 0.025 })).limb([[...j.fore, 0.11], [...mix(j.fore, j.wrist, 0.34), 0.158], [...mix(j.fore, j.wrist, 0.75), 0.118], [...j.wrist, 0.098]], on(F, SKIN, { k: 0.05 })).ball(add(mix(j.fore, j.wrist, 0.3), [s * 0.06, 0, 0.03]), [0.095, 0.17, 0.1], on(F, LIGHT, { turn: [-0.3, 0, s * 0.35], k: 0.03 }));
  const [T, S, H] = [`Thigh${n}`, `Shin${n}`, `Hock${n}`]; c.limb([[...j.hip, 0.18], [...mix(j.hip, j.knee, 0.5), 0.172], [...mix(j.hip, j.knee, 0.86), 0.138]], on(T, JEANS, { k: 0.06 })).limb([[...mix(j.hip, j.knee, 0.8), 0.116], [...j.knee, 0.108]], on(T, SKIN, { k: 0.02 })).ball(add(j.knee, [0, 0.012, 0.075]), [0.062, 0.07, 0.05], on(S, BONE, { k: 0.025 }));
  c.limb([[...j.knee, 0.1], [...mix(j.knee, j.ankle, 0.35), 0.115], [...j.ankle, 0.072]], on(S, SKIN, { k: 0.04 })).ball(add(mix(j.knee, j.ankle, 0.34), [s * 0.02, 0, -0.06]), [0.082, 0.14, 0.08], on(S, LIGHT, { k: 0.03 })).limb([[...add(mix(j.knee, j.ankle, 0.2), [0, 0, 0.085]), 0.022], [...add(mix(j.knee, j.ankle, 0.85), [0, 0, 0.062]), 0.016]], on(S, BONE, { k: 0.02 }));
  void H;
});
c.ball([0, 0.915, 0], [0.265, 0.15, 0.205], on('Body', JEANS, { k: 0.05 })); for (let i = 0; i < 8; i += 1) { const y = 0.98 + i * 0.074; c.ball([0, y, -0.15 - Math.sin((y - 0.9) * 2.6) * 0.085], [0.034, 0.024, 0.036], on(y < 1.14 ? 'Spine' : 'Chest', LIGHT, { k: 0.045 })); } // the bones of his back
// Veins on the arms and the chest, frayed denim, dirt in the folds
const near = (p, a, b) => { const d = sub(b, a); const t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return len(sub(p, add(a, d, t))); };
const veins = []; for (const s of [-1, 1]) { const j = J[s < 0 ? 'L' : 'R']; const path = (...l) => { for (let i = 0; i < l.length - 1; i += 1) veins.push([l[i], l[i + 1]]); }; path(add(j.arm, [s * 0.06, 0.02, 0.17]), add(mix(j.arm, j.fore, 0.45), [s * 0.05, 0, 0.17]), add(mix(j.arm, j.fore, 0.85), [s * -0.01, 0, 0.13])); path(add(j.fore, [s * 0.02, -0.04, 0.12]), add(mix(j.fore, j.wrist, 0.4), [s * 0.02, 0, 0.16]), add(mix(j.fore, j.wrist, 0.9), [s * 0.05, 0, 0.1])); path([s * 0.3, 1.46, 0.3], [s * 0.2, 1.4, 0.345], [s * 0.23, 1.33, 0.34]); }
const hide = (p, n, q) => {
  const hem = 0.575 + Math.sin(Math.atan2(p[2], Math.abs(p[0]) - 0.24) * 5 + p[0] * 9) * 0.03 + Math.sin(Math.atan2(p[2], Math.abs(p[0]) - 0.24) * 11) * 0.016;
  if (p[1] < 0.99 && p[1] > hem && Math.abs(p[0]) < 0.52) { const worn = clamp(0.35 + n[2] * 0.5 + blot(p, 2) * 0.35); return mix(JEANS, DENIM, worn).map((v) => v * (0.86 + 0.14 * Math.sin(p[0] * 210 + p[1] * 90))); }
  let o = mix(q[2] > q[0] * 0.5 || (p[1] < 0.75 && p[1] > 0.5 && Math.abs(p[0]) < 0.5 && q[0] < BONE[0] * 0.8) ? SKIN : q, LIGHT, clamp(n[1] * 0.32 + n[2] * 0.1)); o = mix(o, DEEP, clamp(-n[1] * 0.75 - 0.02) * 0.9); o = mix(o, VEIN, clamp(blot(p, 1.7) * 0.5 - 0.12) * 0.55); const v = Math.min(...veins.map(([a, b]) => near(p, a, b))); return mix(o, VEIN, clamp(1.15 - v / 0.02) * 0.62);
};

/* ---------- Fists ---------- */

const hands = new Clay(); hands.both((s, n) => { const j = J[n]; const P = `Paw${n}`; const at = (x, y, z) => [j.fist[0] + s * x, j.fist[1] + y, j.fist[2] + z];
  hands.limb([[...mix(j.fore, j.wrist, 0.93), 0.096], [...j.wrist, 0.096]], on(P)).ball(at(0, 0.02, 0), [0.115, 0.125, 0.135], on(P, SKIN, { k: 0.04 }));
  for (let i = 0; i < 4; i += 1) { const z = 0.098 - i * 0.066; const w = 0.04 - i * 0.003; hands.ball(at(0.055, -0.06, z), [0.046, 0.046, 0.038], on(P, BONE, { k: 0.016 })).limb([[...at(0.05, -0.085, z), w], [...at(-0.045, -0.118, z), w], [...at(-0.095, -0.05, z), w * 0.94]], on(P, LIGHT, { k: 0.014 })); } // four knuckles, and the fingers under them
  hands.limb([[...at(-0.03, 0.05, 0.12), 0.042], [...at(-0.075, -0.02, 0.145), 0.04], [...at(-0.06, -0.085, 0.13), 0.034]], on(P, LIGHT, { k: 0.02 })); });

const feet = new Clay(); feet.both((s, n) => { const H = `Hock${n}`; feet.limb([[...add(J[n].ankle, [0, 0.07, 0.01]), 0.068], [...J[n].ankle, 0.07]], on(H)).ball([s * 0.31, 0.078, 0.07], [0.1, 0.07, 0.16], on(H, SKIN, { turn: [0.12, s * 0.14, 0], k: 0.04 })).ball([s * 0.3, 0.066, -0.075], [0.078, 0.066, 0.07], on(H)); [-0.08, -0.03, 0.018, 0.062].forEach((x, i) => feet.limb([[s * (0.315 - x * 0.8), 0.07, 0.17, 0.034], [s * (0.318 - x), 0.056, 0.255 - Math.abs(i - 0.6) * 0.02, 0.036 - i * 0.003]], on(H, LIGHT, { k: 0.012 })).ball([s * (0.318 - x), 0.07, 0.285 - Math.abs(i - 0.6) * 0.02], [0.02, 0.01, 0.016], on(H, NAIL, { k: 0.004 }))); });

/* ---------- The face: a skull with skin on it ---------- */

const h = new Clay(); const H = (color = SKIN, more = {}) => ({ bone: 'Head', color, ...more });
h.ball([0, 1.745, 0.28], [0.158, 0.15, 0.185], H()).ball([0, 1.665, 0.36], [0.125, 0.12, 0.125], H(SKIN, { k: 0.05 })).limb([[0, 1.56, 0.16, 0.13], [0, 1.66, 0.25, 0.12]], { bone: 'Neck', color: SKIN, k: 0.05 }).ball([0, 1.605, 0.41], [0.08, 0.05, 0.078], H(LIGHT, { k: 0.03 }));
h.both((s) => {
  h.limb([[s * 0.012, 1.727, 0.478, 0.024], [s * 0.068, 1.744, 0.468, 0.034], [s * 0.132, 1.728, 0.385, 0.026], [s * 0.158, 1.7, 0.31, 0.018]], H(BONE, { k: 0.018 })); // the brow
  h.ball([s * 0.1, 1.652, 0.418], [0.05, 0.027, 0.05], H(BONE, { turn: [0, s * 0.5, s * -0.22], k: 0.016 })).limb([[s * 0.118, 1.655, 0.395, 0.025], [s * 0.158, 1.67, 0.3, 0.019]], H(BONE, { k: 0.016 })); // the cheekbone, back to the ear
  h.ball([s * 0.064, 1.69, 0.492], [0.05, 0.034, 0.062], { cut: true, k: 0.016 }).ball([s * 0.168, 1.755, 0.35], [0.03, 0.055, 0.07], { cut: true, k: 0.04 }).ball([s * 0.118, 1.588, 0.4], [0.05, 0.05, 0.075], { cut: true, k: 0.03 }); // the eye, the temple, the cheek
  h.ball([s * 0.017, 1.634, 0.512], [0.018, 0.015, 0.018], H(LIGHT, { k: 0.01 })).ball([s * 0.011, 1.624, 0.532], [0.0085, 0.009, 0.014], { cut: true, k: 0.006 }).ball([s * 0.162, 1.67, 0.245], [0.02, 0.04, 0.032], H(SKIN, { k: 0.012 }));
}); h.limb([[0, 1.725, 0.482, 0.014], [0, 1.675, 0.512, 0.015], [0, 1.642, 0.52, 0.019]], H(BONE, { k: 0.014 })).ball([0, 1.566, 0.46], [0.075, 0.022, 0.07], { cut: true, k: 0.012 });
const jaw = new Clay(); const K = (color = SKIN, more = {}) => ({ bone: 'Jaw', color, ...more }); jaw.both((s) => { jaw.limb([[s * 0.13, 1.625, 0.27, 0.026], [s * 0.128, 1.545, 0.3, 0.034], [s * 0.078, 1.497, 0.41, 0.03], [0, 1.487, 0.455, 0.032]], K(SKIN, { k: 0.02 })); jaw.ball([s * 0.126, 1.535, 0.312], [0.026, 0.032, 0.034], K(BONE, { k: 0.02 })); }).ball([0, 1.476, 0.466], [0.044, 0.026, 0.026], K(LIGHT, { k: 0.018 })).ball([0, 1.508, 0.36], [0.1, 0.03, 0.1], K(GUM, { k: 0.02 }));
const face = (p, n, q) => { const eye = Math.min(...[-1, 1].map((s) => len([(p[0] - s * 0.064) * 0.8, p[1] - 1.69, (p[2] - 0.455) * 0.6]))); let o = mix(q, DEEP, clamp(1.35 - eye / 0.048)); o = mix(o, PIT, clamp(1.25 - eye / 0.034)); const cheek = clamp(1.4 - len([(Math.abs(p[0]) - 0.1) * 0.9, p[1] - 1.592, (p[2] - 0.4) * 0.7]) / 0.045); o = mix(o, DEEP, cheek * 0.85); if (p[1] < 1.6 && p[2] > 0.44 && Math.abs(p[0]) < 0.075) o = mix(o, GUM, clamp((1.6 - p[1]) / 0.012)); return o.map((v) => v * (0.94 + n[1] * 0.12)); };

/* ---------- His hair, as long as before ---------- */

const empty = () => join();
function lock(points, wide, out, { sides = 6, rings = 12, bones: own } = {}) {
  const m = empty(); const n = points.length - 1; const P = (k) => { const q = k * n; const i = Math.min(n - 1, Math.floor(q)); const t = q - i; const g = (j) => points[Math.max(0, Math.min(n, j))]; const [a, b, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; return [0, 1, 2].map((x) => 0.5 * (2 * b[x] + (d[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * d[x] - e[x]) * t * t + (3 * b[x] - a[x] - 3 * d[x] + e[x]) * t ** 3)); }; const shade = 0.82 + r() * 0.3;
  for (let i = 0; i <= rings; i += 1) { const k = i / rings; const p = P(k); const d = norm(sub(P(Math.min(1, k + 0.02)), P(Math.max(0, k - 0.02)))); const o = typeof out === 'function' ? out(p) : out; const a = norm(cross(d, o)); const b = cross(a, d); const [w, t] = along(wide, k); for (let s = 0; s < sides; s += 1) { const f = s / sides * PI * 2; const [x, y] = [Math.cos(f), Math.sin(f)]; m.pos.push(add(add(p, a, x * w), b, y * t)); m.nor.push(norm(add(add([0, 0, 0], a, x * t / w), b, y))); m.col.push(mix(mix(ROOT, STRAW, clamp(k * 2.4)), SUN, clamp(k * 1.2 - 0.2 + y * 0.3)).map((v) => v * shade * (0.8 + y * 0.25))); m.bones.push(own(p)); m.fur.push(0); } }
  for (let i = 0; i < rings; i += 1) for (let s = 0; s < sides; s += 1) { const [a, b] = [i * sides + s, i * sides + (s + 1) % sides]; m.ix.push(a, a + sides, b, b, a + sides, b + sides); } return m;
}
const extra = []; const away = (p) => norm([p[0], 0.1, p[2] - 0.22]);
for (const [s, n] of [[-1, 'L'], [1, 'R']]) { const own = (p) => { const a = clamp((1.72 - p[1]) / 0.16); const b = clamp((1.5 - p[1]) / 0.22); return { Head: 1 - a, [`Hair${n}`]: a * (1 - b), [`Hair${n}2`]: a * b }; };
  for (let i = 0; i < 7; i += 1) { const f = i / 6; const z = 0.34 - f * 0.1; const end = 1.16 + about(0.07) + f * 0.05; const x = 0.2 + f * 0.07; extra.push(lock([[s * 0.14, 1.83, z - 0.02], [s * (0.172 + f * 0.01), 1.74, z - 0.01], [s * (0.185 + f * 0.02), 1.62, z + 0.01], [s * (x + 0.01), 1.52, mix(z, 0.37 - f * 0.08, 0.6)], [s * (x + 0.015 + about(0.015)), 1.4, 0.39 - f * 0.08], [s * (x - 0.005 + about(0.02)), end, 0.385 - f * 0.08]], [[0, 0.022, 0.014], [0.3, 0.032, 0.019], [0.7, 0.032, 0.02], [1, 0.001, 0.001]], away, { bones: own, rings: 13 })); } }
for (let i = 0; i < 15; i += 1) { const a = (i / 14 - 0.5) * 2.5; const [x, z] = [Math.sin(a), -Math.cos(a)]; const own = (p) => { const k = clamp((1.74 - p[1]) / 0.16); const b = clamp((1.5 - p[1]) / 0.25); return { Head: 1 - k, HairB: k * (1 - b), HairB2: k * b }; }; const end = 1.06 + about(0.09) + Math.abs(a) * 0.05;
  extra.push(lock([[x * 0.14, 1.84, 0.26 + z * 0.1], [x * 0.175, 1.74, 0.25 + z * 0.17], [x * 0.2, 1.64, 0.2 + z * 0.2], [x * 0.24, 1.55, 0.05 + z * 0.2], [x * 0.28 + about(0.02), 1.4, -0.05 + z * 0.26], [x * 0.27 + about(0.03), end, -0.06 + z * 0.27]], [[0, 0.022, 0.014], [0.3, 0.036, 0.02], [0.7, 0.036, 0.021], [1, 0.001, 0.001]], (p) => norm([p[0] * 0.6, 0.35, -1]), { bones: own, rings: 13 })); }

const body = skin(c, 0.035, { tone: hide, soft: 0.055, dark: 1.05 }); const fists = skin(hands, 0.027, { tone: hide, soft: 0.02, dark: 0.95 }); const toes = skin(feet, 0.029, { tone: (p, n, q) => (q[0] < 0.1 ? q : hide(p, n, q)), soft: 0.03, dark: 0.9 }); const head = skin(h, 0.0185, { tone: face, soft: 0.03, dark: 0.85 }); const chin = skin(jaw, 0.021, { dark: 0.6, tone: (p, n, q) => q.map((v) => v * (0.94 + n[1] * 0.12)) });
const all = join(body, fists, toes, head, chin, ...extra);
console.log('The Orange Brute', save(`${OUT}brute.glb`, 'Brute', all, bones), `body ${body.pos.length}, fists ${fists.pos.length}, head ${head.pos.length + chin.pos.length}, locks ${extra.reduce((n, m) => n + m.pos.length, 0)} points, ${all.ix.length / 3} triangles`);
