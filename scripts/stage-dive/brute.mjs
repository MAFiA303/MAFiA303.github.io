// The body of the Orange Brute, Hazza3's boss: colossal comic-sculpted burnt-orange powerhouse with towering trapezius,
// boulder deltoids, chiseled pectorals & 6-pack abs, gargantuan anatomically sculpted curved fists hanging low, powerful
// legs with 5-toe bare feet, an integrated skull face (cavernous pitch-black eye sockets, crisp inverted-heart nasal pit,
// flared cheekbones, articulated roaring mandible), real 3D jagged torn charcoal shorts, and lush flowing straw-blond hair.
//   node scripts/stage-dive/brute.mjs      writes stage-dive/assets/brute.glb

import { fileURLToPath } from 'node:url';
import { Clay, skin, join, save, dice, blot, hex, mix, clamp, add, sub, norm, cross, len } from './clay.mjs';

const OUT = fileURLToPath(new URL('../../stage-dive/assets/', import.meta.url));
const PI = Math.PI;
const r = dice(37);
const about = (v) => (r() - 0.5) * 2 * v;

// Deep rich burnt-orange / vermilion-terracotta muscle palette (linear RGB via hex())
const [
  SKIN, SKIN_HI, BONE_HI, DEEP_UMBER, SOCKET_PIT, VEIN,
  SHORTS, SHORTS_HI, SHORTS_DEEP,
  GUM, ROOT, STRAW, SUN, NAIL,
] = [
  0xb23407, 0xdd5812, 0xf28228, 0x350802, 0x060101, 0x621403,
  0x242733, 0x3e4456, 0x10121a,
  0x240305, 0x6e4714, 0xd4a442, 0xf7df8b, 0x4c1606,
].map(hex);

const along = (list, x) => {
  let i = 0;
  while (i < list.length - 2 && x > list[i + 1][0]) i += 1;
  const [[x0, ...a], [x1, ...b]] = [list[i], list[i + 1]];
  const k = clamp((x - x0) / (x1 - x0));
  return a.map((v, n) => v + (b[n] - v) * k);
};

/* ---------- The skeleton (exact bone names preserved for combat.test.mjs & brute.js) ---------- */

const bones = [
  ['Body', null, [0, 0.86, 0]],
  ['Spine', 'Body', [0, 1.04, 0.03]],
  ['Chest', 'Spine', [0, 1.28, 0.06]],
  ['Neck', 'Chest', [0, 1.56, 0.17]],
  ['Head', 'Neck', [0, 1.62, 0.28]],
  ['Jaw', 'Head', [0, 1.56, 0.34]],
  ['HairB', 'Head', [0, 1.68, 0.16]],
  ['HairB2', 'HairB', [0, 1.44, -0.06]],
];

const J = {};
for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
  const j = J[n] = {
    arm: [s * 0.56, 1.46, 0.04],
    fore: [s * 0.84, 1.04, 0.01],
    wrist: [s * 0.96, 0.64, 0.12],
    fist: [s * 0.99, 0.44, 0.18],
    hip: [s * 0.22, 0.82, 0.0],
    knee: [s * 0.32, 0.46, 0.10],
    ankle: [s * 0.35, 0.13, -0.01],
  };
  bones.push(
    [`Arm${n}`, 'Chest', j.arm],
    [`Fore${n}`, `Arm${n}`, j.fore],
    [`Paw${n}`, `Fore${n}`, j.wrist],
    [`Thigh${n}`, 'Body', j.hip],
    [`Shin${n}`, `Thigh${n}`, j.knee],
    [`Hock${n}`, `Shin${n}`, j.ankle],
    [`Hair${n}`, 'Head', [s * 0.16, 1.68, 0.32]],
    [`Hair${n}2`, `Hair${n}`, [s * 0.22, 1.45, 0.34]],
  );
}

/* ---------- Colossal Continuous Muscular Body Anatomy ---------- */

const c = new Clay();
const on = (bone, color = SKIN, more = {}) => ({ bone, color, spec: 0.24, ...more });

c.ball([0, 0.90, 0.01], [0.29, 0.16, 0.22], on('Body', SKIN, { k: 0.06 }))
  .ball([0, 1.08, 0.03], [0.27, 0.20, 0.21], on('Spine', SKIN, { k: 0.08 }))
  .ball([0, 1.34, 0.04], [0.47, 0.28, 0.29], on('Chest', SKIN, { turn: [-0.12, 0, 0], k: 0.09 }))
  .limb([[0, 1.48, 0.08, 0.21], [0, 1.62, 0.22, 0.145]], on('Neck', SKIN, { k: 0.08 }));

c.limb([[0, 1.50, 0.36, 0.022], [0, 1.28, 0.37, 0.024], [0, 1.02, 0.32, 0.018]], { cut: true, k: 0.016 });

c.both((s, n) => {
  const j = J[n];
  const A = `Arm${n}`;
  const F = `Fore${n}`;

  c.limb([
    [s * 0.09, 1.71, 0.06, 0.145],
    [s * 0.30, 1.67, -0.01, 0.178],
    [s * 0.50, 1.56, 0.0, 0.168],
  ], on('Chest', SKIN_HI, { k: 0.065, spec: 0.32 }))
    .ball([s * 0.38, 1.22, -0.04], [0.18, 0.26, 0.21], on('Chest', SKIN, { turn: [0, 0, s * 0.22], k: 0.075 }))
    .box([s * 0.215, 1.40, 0.245], [0.165, 0.095, 0.092], on('Chest', SKIN_HI, { turn: [0.12, s * 0.28, -s * 0.12], k: 0.032, round: 0.042, spec: 0.32 }))
    .limb([[s * 0.06, 1.28, 0.34, 0.018], [s * 0.24, 1.27, 0.33, 0.020], [s * 0.38, 1.32, 0.24, 0.018]], { cut: true, k: 0.016 });

  for (let i = 0; i < 3; i += 1) {
    c.box([s * 0.085, 1.215 - i * 0.082, 0.248 - i * 0.016], [0.058, 0.029, 0.040], on('Spine', SKIN_HI, { k: 0.016, round: 0.018, spec: 0.28 }));
  }
  c.limb([[s * 0.29, 1.22, 0.13, 0.092], [s * 0.23, 1.02, 0.13, 0.088]], on('Spine', SKIN, { k: 0.05 }));
  for (let i = 0; i < 3; i += 1) {
    c.ball([s * (0.245 + i * 0.015), 1.24 - i * 0.055, 0.22 - i * 0.015], [0.055, 0.024, 0.042], on('Spine', SKIN_HI, { turn: [0, s * 0.5, s * 0.3], k: 0.018 }));
  }

  c.ball([s * 0.61, 1.48, 0.04], [0.235, 0.245, 0.230], on(A, SKIN_HI, { k: 0.045, spec: 0.34 }))
    .ball([s * 0.64, 1.27, 0.17], [0.05, 0.026, 0.055], { cut: true, k: 0.02 })
    .limb([[...j.arm, 0.165], [...mix(j.arm, j.fore, 0.55), 0.165], [...j.fore, 0.125]], on(A, SKIN, { k: 0.05 }))
    .ball(add(mix(j.arm, j.fore, 0.54), [s * 0.01, 0.02, 0.085]), [0.132, 0.195, 0.125], on(A, SKIN_HI, { turn: [0, 0, s * 0.52], k: 0.032, spec: 0.32 }))
    .ball(add(mix(j.arm, j.fore, 0.48), [s * 0.03, 0, -0.09]), [0.125, 0.21, 0.115], on(A, SKIN, { turn: [0, 0, s * 0.52], k: 0.032 }));

  c.ball(add(j.fore, [s * 0.025, -0.01, -0.105]), [0.062, 0.065, 0.055], on(F, BONE_HI, { k: 0.025 }))
    .limb([[...j.fore, 0.13], [...mix(j.fore, j.wrist, 0.34), 0.182], [...mix(j.fore, j.wrist, 0.74), 0.140], [...j.wrist, 0.120]], on(F, SKIN, { k: 0.05 }))
    .ball(add(mix(j.fore, j.wrist, 0.30), [s * 0.075, 0, 0.04]), [0.115, 0.185, 0.115], on(F, SKIN_HI, { turn: [-0.28, 0, s * 0.34], k: 0.032, spec: 0.30 }));

  const [T, S] = [`Thigh${n}`, `Shin${n}`];
  c.limb([[...j.hip, 0.195], [...mix(j.hip, j.knee, 0.48), 0.185], [...j.knee, 0.132]], on(T, SKIN, { k: 0.06 }))
    .ball(add(mix(j.hip, j.knee, 0.52), [s * 0.04, 0, 0.072]), [0.108, 0.15, 0.098], on(T, SKIN_HI, { k: 0.035 }))
    .ball(add(j.knee, [0, 0.015, 0.095]), [0.074, 0.078, 0.058], on(S, BONE_HI, { k: 0.028 }))
    .limb([[...j.knee, 0.122], [...mix(j.knee, j.ankle, 0.36), 0.138], [...j.ankle, 0.092]], on(S, SKIN, { k: 0.045 }))
    .ball(add(mix(j.knee, j.ankle, 0.35), [s * 0.035, 0, -0.07]), [0.105, 0.155, 0.098], on(S, SKIN_HI, { k: 0.032 }))
    .limb([[...add(mix(j.knee, j.ankle, 0.20), [0, 0, 0.098]), 0.026], [...add(mix(j.knee, j.ankle, 0.84), [0, 0, 0.074]), 0.020]], on(S, BONE_HI, { k: 0.02 }));
});

for (let i = 0; i < 7; i += 1) {
  const y = 0.96 + i * 0.082;
  c.ball([0, y, -0.17 - Math.sin((y - 0.9) * 2.5) * 0.095], [0.040, 0.028, 0.042], on(y < 1.14 ? 'Spine' : 'Chest', SKIN_HI, { k: 0.045 }));
}

const near = (p, a, b) => {
  const d = sub(b, a);
  const t = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2));
  return len(sub(p, add(a, d, t)));
};
const veins = [];
for (const s of [-1, 1]) {
  const j = J[s < 0 ? 'L' : 'R'];
  const path = (...l) => { for (let i = 0; i < l.length - 1; i += 1) veins.push([l[i], l[i + 1]]); };
  path(add(j.arm, [s * 0.07, 0.03, 0.21]), add(mix(j.arm, j.fore, 0.45), [s * 0.06, 0, 0.20]), add(mix(j.arm, j.fore, 0.85), [0, 0, 0.15]));
  path(add(j.fore, [s * 0.03, -0.04, 0.14]), add(mix(j.fore, j.wrist, 0.42), [s * 0.03, 0, 0.18]), add(mix(j.fore, j.wrist, 0.88), [s * 0.05, 0, 0.12]));
  path([s * 0.34, 1.48, 0.33], [s * 0.22, 1.42, 0.37], [s * 0.24, 1.34, 0.36]);
}

const hide = (p, n, q) => {
  let o = mix(q, SKIN_HI, clamp(n[1] * 0.34 + n[2] * 0.12));
  o = mix(o, BONE_HI, clamp(n[1] - 0.56) * 0.36);
  o = mix(o, DEEP_UMBER, clamp(-n[1] * 0.85 - 0.02) * 0.90);
  o = mix(o, VEIN, clamp(blot(p, 1.6) * 0.45 - 0.14) * 0.46);
  const v = Math.min(...veins.map(([a, b]) => near(p, a, b)));
  return mix(o, VEIN, clamp(1.12 - v / 0.022) * 0.56);
};

/* ---------- Gargantuan Anatomically Sculpted Organic Hulk Fists (Zero Boxiness — Distinct Knuckles, Curled Fingers & Thumb!) ---------- */

const hands = new Clay();
hands.both((s, n) => {
  const j = J[n];
  const P = `Paw${n}`;
  const at = (x, y, z) => [j.fist[0] + s * x, j.fist[1] + y, j.fist[2] + z];
  // Organic rounded-tapered muscular hand back (NOT a flat cube!)
  hands.limb([[...mix(j.fore, j.wrist, 0.92), 0.118], [...j.wrist, 0.120]], on(P, SKIN, { spec: 0.26 }))
    .ball(at(0.0, 0.055, -0.01), [0.125, 0.135, 0.155], on(P, SKIN, { turn: [0.12, 0, -s * 0.12], k: 0.045, spec: 0.28 }))
    .ball(at(-0.04, 0.02, -0.04), [0.095, 0.105, 0.125], on(P, SKIN, { k: 0.04 }));

  // 4 huge arched bony knuckles + deeply grooved thick curled fingers!
  for (let i = 0; i < 4; i += 1) {
    const z = 0.128 - i * 0.084;
    const archY = Math.sin(((i + 0.5) / 4) * PI) * 0.018;
    const archX = Math.sin(((i + 0.5) / 4) * PI) * 0.016;
    const w = 0.050 - i * 0.0025;
    hands
      .ball(at(0.092 + archX, -0.042 + archY, z), [0.056, 0.054, 0.042], on(P, BONE_HI, { k: 0.014, spec: 0.36 }))
      .limb([
        [...at(0.085 + archX, -0.072 + archY, z), w],
        [...at(0.048, -0.145, z), w * 0.98],
        [...at(-0.058, -0.152, z), w * 0.96],
        [...at(-0.115, -0.075, z), w * 0.88],
      ], on(P, SKIN_HI, { k: 0.011, spec: 0.28 }));
    // Subtle dark groove between adjacent curled fingers so every digit reads clearly!
    if (i < 3) {
      hands.limb([
        [...at(0.11, -0.055, z - 0.042), 0.012],
        [...at(0.04, -0.158, z - 0.042), 0.013],
        [...at(-0.08, -0.155, z - 0.042), 0.013],
      ], { cut: true, k: 0.008 });
    }
  }
  // Massive curved opposable thumb locked tightly across the index/middle fingers!
  hands.limb([
    [...at(-0.025, 0.068, 0.165), 0.058],
    [...at(-0.088, -0.018, 0.195), 0.054],
    [...at(-0.055, -0.112, 0.168), 0.046],
    [...at(0.028, -0.125, 0.128), 0.040],
  ], on(P, SKIN_HI, { k: 0.018, spec: 0.32 }));
});

/* ---------- Large Detailed Grounded Bare Feet with ALL 5 Distinct Sculpted Toes! ---------- */

const feet = new Clay();
feet.both((s, n) => {
  const H = `Hock${n}`;
  const fx = s * 0.355;
  feet.limb([[...add(J[n].ankle, [0, 0.08, 0.01]), 0.086], [...J[n].ankle, 0.088]], on(H, SKIN))
    .ball([fx, 0.092, 0.075], [0.132, 0.082, 0.185], on(H, SKIN, { turn: [0.12, s * 0.12, 0], k: 0.045 }))
    .ball([fx, 0.078, -0.088], [0.096, 0.078, 0.085], on(H, SKIN));

  [
    [-0.092, 0.046, 0.295],
    [-0.042, 0.035, 0.302],
    [0.004, 0.032, 0.290],
    [0.046, 0.029, 0.270],
    [0.084, 0.026, 0.242],
  ].forEach(([dx, rad, zTip]) => {
    const tx = fx + s * dx;
    feet.limb([[fx + s * dx * 0.78, 0.072, 0.178, rad * 0.96], [tx, 0.056, zTip, rad]], on(H, SKIN_HI, { k: 0.012, spec: 0.30 }))
      .ball([tx, 0.072, zTip + rad * 0.72], [rad * 0.56, 0.012, rad * 0.45], on(H, NAIL, { k: 0.004, spec: 0.42 }));
  });
  feet.box([fx, -0.08, 0.10], [0.35, 0.08, 0.45], { cut: true, k: 0.008, round: 0.002 });
});

/* ---------- True Anatomically Integrated Orange SKULL Head & Clean Articulated Roaring Mandible ---------- */

const h = new Clay();
const H = (color = SKIN, more = {}) => ({ bone: 'Head', color, spec: 0.24, ...more });
h.ball([0, 1.755, 0.295], [0.172, 0.160, 0.195], H(SKIN))
  .ball([0, 1.665, 0.382], [0.130, 0.120, 0.130], H(SKIN, { k: 0.045 }))
  .limb([[0, 1.56, 0.18, 0.135], [0, 1.66, 0.27, 0.122]], { bone: 'Neck', color: SKIN, k: 0.05, spec: 0.22 })
  .box([0, 1.598, 0.432], [0.068, 0.030, 0.064], H(SKIN_HI, { k: 0.025, round: 0.028 }));

h.both((s) => {
  // Heavy fierce V-angled skull brow ridge overhanging DEEP, TALL, WIDE PITCH-BLACK EYE SOCKETS!
  h.limb([
    [s * 0.014, 1.724, 0.502, 0.027],
    [s * 0.072, 1.756, 0.494, 0.038],
    [s * 0.142, 1.736, 0.405, 0.030],
    [s * 0.170, 1.704, 0.325, 0.020],
  ], H(BONE_HI, { k: 0.018, spec: 0.36 }))
    // Sharp skull cheekbones slightly lower so the full cavernous black eye sockets read clearly!
    .ball([s * 0.114, 1.644, 0.438], [0.052, 0.026, 0.052], H(BONE_HI, { turn: [0.05, s * 0.48, -s * 0.22], k: 0.020, spec: 0.36 }))
    .limb([[s * 0.132, 1.648, 0.410, 0.025], [s * 0.172, 1.668, 0.312, 0.020]], H(BONE_HI, { k: 0.016 }))
    // DEEP, CAVERNOUS SKULL ORBITAL SOCKETS (wide & clear!)
    .ball([s * 0.068, 1.694, 0.514], [0.060, 0.048, 0.086], { cut: true, k: 0.012 })
    // Deep skull temple & cheek hollows
    .ball([s * 0.178, 1.762, 0.362], [0.034, 0.058, 0.072], { cut: true, k: 0.038 })
    .ball([s * 0.128, 1.586, 0.418], [0.056, 0.052, 0.082], { cut: true, k: 0.026 });
});

// Bold inverted-heart dark skull nasal aperture (ZERO fleshy bulb, unmistakable comic skull nose!)
h.limb([[0, 1.728, 0.502, 0.013], [0, 1.688, 0.520, 0.014]], H(BONE_HI, { k: 0.010 }))
  .ball([0, 1.652, 0.526], [0.032, 0.044, 0.064], { cut: true, k: 0.006 })
  .ball([-0.018, 1.632, 0.528], [0.019, 0.022, 0.044], { cut: true, k: 0.005 })
  .ball([0.018, 1.632, 0.528], [0.019, 0.022, 0.044], { cut: true, k: 0.005 })
  .ball([0, 1.558, 0.470], [0.092, 0.036, 0.092], { cut: true, k: 0.012 });

// Organic angular sculpted skull mandible (rounded chin ridge + recessed inner gum trough so lower teeth stand proud!)
const jaw = new Clay();
const K = (color = SKIN, more = {}) => ({ bone: 'Jaw', color, spec: 0.24, ...more });
jaw.both((s) => {
  jaw.limb([
    [s * 0.132, 1.612, 0.285, 0.026],
    [s * 0.128, 1.522, 0.320, 0.034],
    [s * 0.082, 1.468, 0.432, 0.032],
    [0, 1.456, 0.482, 0.034],
  ], K(SKIN, { k: 0.022 }))
    .ball([s * 0.124, 1.515, 0.332], [0.028, 0.034, 0.034], K(BONE_HI, { k: 0.02 }));
})
  .ball([0, 1.448, 0.488], [0.058, 0.032, 0.032], K(BONE_HI, { k: 0.02, spec: 0.32 }))
  .ball([0, 1.498, 0.382], [0.095, 0.030, 0.100], K(GUM, { k: 0.02, spec: 0.08 }))
  // Carve upper gum trough cleanly so the lower skull teeth sit prominently above the chin lip!
  .ball([0, 1.512, 0.478], [0.086, 0.028, 0.056], { bone: 'Jaw', cut: true, k: 0.010 });

const face = (p, n, q) => {
  const eye = Math.min(...[-1, 1].map((s) => len([(p[0] - s * 0.068) * 0.78, (p[1] - 1.694) * 0.86, (p[2] - 0.472) * 0.65])));
  let o = mix(q, DEEP_UMBER, clamp(1.42 - eye / 0.064));
  o = mix(o, SOCKET_PIT, clamp(1.38 - eye / 0.052));
  const nosePit = len([p[0] * 1.12, (p[1] - 1.646) * 0.85, (p[2] - 0.506) * 0.68]);
  o = mix(o, SOCKET_PIT, clamp(1.42 - nosePit / 0.044));
  const cheek = clamp(1.35 - len([(Math.abs(p[0]) - 0.112) * 0.9, p[1] - 1.588, (p[2] - 0.415) * 0.7]) / 0.052);
  o = mix(o, DEEP_UMBER, cheek * 0.92);
  if (p[1] < 1.585 && p[2] > 0.44 && Math.abs(p[0]) < 0.092) o = mix(o, GUM, clamp((1.585 - p[1]) / 0.016));
  return mix(o, BONE_HI, clamp(n[1] * 0.24 + n[2] * 0.10) * 0.36);
};

/* ---------- Seamless 3D Jagged Torn Dark Charcoal Shorts (ZERO Thigh Poke-Through!) ---------- */

const empty = () => join();
function sheet(rows, cols, at, { loop = false, inside = null, thick = 0.014, spec = 0.08 } = {}) {
  const m = empty();
  const grid = Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_q, k) => at(i, k)));
  const col = (k) => (loop ? (k + cols) % cols : Math.max(0, Math.min(cols - 1, k)));
  const nor = grid.map((row, i) => row.map((_, k) => {
    const a = sub(grid[i][col(k + 1)][0], grid[i][col(k - 1)][0]);
    const b = sub(grid[Math.min(rows - 1, i + 1)][k][0], grid[Math.max(0, i - 1)][k][0]);
    const n = cross(b, a);
    return len(n) > 1e-9 ? norm(n) : [0, 1, 0];
  }));
  for (const side of inside ? [1, -1] : [1]) {
    const first = m.pos.length;
    for (let i = 0; i < rows; i += 1) {
      for (let k = 0; k < cols; k += 1) {
        const [p, colV, b, sp] = grid[i][k];
        const n = nor[i][k];
        m.pos.push(side > 0 ? p : add(p, n, -thick));
        m.nor.push(side > 0 ? n : n.map((v) => -v));
        m.col.push(side > 0 ? colV : inside);
        m.bones.push(b);
        m.fur.push(clamp(sp ?? spec));
      }
    }
    for (let i = 0; i < rows - 1; i += 1) {
      for (let k = 0; k < (loop ? cols : cols - 1); k += 1) {
        const [a, b] = [first + i * cols + k, first + i * cols + col(k + 1)];
        if (side > 0) m.ix.push(a, a + cols, b, b, a + cols, b + cols);
        else m.ix.push(a, b, a + cols, b, b + cols, a + cols);
      }
    }
  }
  return m;
}

const shortsParts = [];
// Fuller trunk hip wrap extending down past y=0.68 so upper front thighs stay 100% clothed in charcoal fabric
shortsParts.push(sheet(8, 36, (i, k) => {
  const v = i / 7;
  const a = (k / 36) * PI * 2;
  const y = mix(1.01, 0.67, v);
  const fold = 1 + Math.sin(a * 7 + v * 3) * 0.022 * v;
  const rx = mix(0.295, 0.42, v) * fold;
  const rz = mix(0.232, 0.285, v) * fold;
  const p = [Math.sin(a) * rx, y, Math.cos(a) * rz + 0.015];
  const crease = clamp(0.45 + Math.sin(a * 7 + v * 3) * 0.45);
  const colV = mix(SHORTS_DEEP, mix(SHORTS, SHORTS_HI, crease * 0.72), 0.35 + (1 - v) * 0.25 + crease * 0.4);
  const thighW = clamp((0.86 - y) / 0.16);
  const b = { Body: 1 - thighW * 0.55 };
  if (p[0] < 0) b.ThighL = (b.ThighL || 0) + thighW * 0.55;
  else b.ThighR = (b.ThighR || 0) + thighW * 0.55;
  return [p, colV, b, 0.06];
}, { loop: true, inside: SHORTS_DEEP, thick: 0.012 }));

for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
  const hip = J[n].hip;
  const knee = J[n].knee;
  shortsParts.push(sheet(9, 28, (i, k) => {
    const v = i / 8;
    const a = (k / 28) * PI * 2;
    const jag = Math.abs(((k * 3.5) % 4) - 2) * 0.048 + Math.sin(a * 7 + s * 2) * 0.026;
    const tLeg = mix(0.0, 0.66 + jag, v);
    const center = mix(hip, knee, tLeg);
    const flare = v > 0.70 ? (v - 0.70) * 0.14 : 0;
    // Slightly roomier thigh sleeve so orange skin NEVER pokes through mid-thigh!
    const rad = mix(0.242, 0.215, tLeg) + flare + Math.sin(a * 6 + v * 4) * 0.012;
    const p = [center[0] + Math.sin(a) * rad, center[1], center[2] + Math.cos(a) * rad * 0.98];
    const crease = clamp(0.42 + Math.sin(a * 6 + v * 4) * 0.5);
    const frayed = v > 0.85 ? 1.18 : 1;
    const colV = mix(SHORTS_DEEP, mix(SHORTS, SHORTS_HI, crease * 0.82), 0.35 + crease * 0.55).map((x) => x * frayed);
    const bodyW = clamp(1 - v * 2.8) * 0.45;
    return [p, colV, { Body: bodyW, [`Thigh${n}`]: 1 - bodyW }, 0.06];
  }, { loop: true, inside: SHORTS_DEEP, thick: 0.011 }));
}

/* ---------- Lush Layered Flowing Straw-Blond Hair ---------- */

function lock(points, wide, out, { sides = 6, rings = 11, bones: own } = {}) {
  const m = empty();
  const n = points.length - 1;
  const P = (k) => {
    const q = k * n;
    const i = Math.min(n - 1, Math.floor(q));
    const t = q - i;
    const g = (j) => points[Math.max(0, Math.min(n, j))];
    const [a, b, d, e] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return [0, 1, 2].map((x) => 0.5 * (2 * b[x] + (d[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * d[x] - e[x]) * t * t + (3 * b[x] - a[x] - 3 * d[x] + e[x]) * t ** 3));
  };
  const shade = 0.86 + r() * 0.26;
  for (let i = 0; i <= rings; i += 1) {
    const k = i / rings;
    const p = P(k);
    const d = norm(sub(P(Math.min(1, k + 0.02)), P(Math.max(0, k - 0.02))));
    const o = typeof out === 'function' ? out(p) : out;
    const a = norm(cross(d, o));
    const b = cross(a, d);
    const [w, t] = along(wide, k);
    for (let s = 0; s < sides; s += 1) {
      const f = (s / sides) * PI * 2;
      const [x, y] = [Math.cos(f), Math.sin(f)];
      m.pos.push(add(add(p, a, x * w), b, y * t));
      m.nor.push(norm(add(add([0, 0, 0], a, (x * t) / (w || 1e-4)), b, y)));
      m.col.push(mix(mix(ROOT, STRAW, clamp(k * 2.2)), SUN, clamp(k * 1.15 - 0.12 + y * 0.28)).map((v) => v * shade * (0.82 + y * 0.24)));
      m.bones.push(own(p));
      m.fur.push(clamp(0.58 + k * 0.22));
    }
  }
  for (let i = 0; i < rings; i += 1) {
    for (let s = 0; s < sides; s += 1) {
      const [a, b] = [i * sides + s, i * sides + ((s + 1) % sides)];
      m.ix.push(a, a + sides, b, b, a + sides, b + sides);
    }
  }
  return m;
}

const extra = [];
const away = (p) => norm([p[0], 0.12, p[2] - 0.24]);
for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
  const ownHair = (p) => {
    const a = clamp((1.72 - p[1]) / 0.16);
    const b = clamp((1.48 - p[1]) / 0.24);
    return { Head: 1 - a, [`Hair${n}`]: a * (1 - b), [`Hair${n}2`]: a * b };
  };
  for (let i = 0; i < 7; i += 1) {
    const f = i / 6;
    const z0 = 0.36 - f * 0.10;
    const endY = 1.18 + about(0.06) + f * 0.06;
    const xOut = 0.23 + f * 0.095;
    extra.push(lock([
      [s * 0.15, 1.84, z0 - 0.02],
      [s * (0.185 + f * 0.015), 1.74, z0],
      [s * (0.205 + f * 0.025), 1.62, z0 + 0.02],
      [s * (xOut + 0.015), 1.50, 0.40 - f * 0.08],
      [s * (xOut + 0.030 + about(0.014)), 1.35, 0.42 - f * 0.08],
      [s * (xOut + 0.010 + about(0.018)), endY, 0.40 - f * 0.08],
    ], [[0, 0.026, 0.016], [0.32, 0.040, 0.022], [0.72, 0.036, 0.020], [1, 0.001, 0.001]], away, { bones: ownHair, rings: 12 }));
  }
}
for (let i = 0; i < 13; i += 1) {
  const a = ((i / 12) - 0.5) * 2.4;
  const [x, z] = [Math.sin(a), -Math.cos(a)];
  const ownBack = (p) => {
    const k = clamp((1.74 - p[1]) / 0.16);
    const b = clamp((1.48 - p[1]) / 0.26);
    return { Head: 1 - k, HairB: k * (1 - b), HairB2: k * b };
  };
  const endY = 1.08 + about(0.08) + Math.abs(a) * 0.05;
  extra.push(lock([
    [x * 0.15, 1.84, 0.27 + z * 0.11],
    [x * 0.19, 1.74, 0.25 + z * 0.18],
    [x * 0.24, 1.62, 0.18 + z * 0.22],
    [x * 0.30, 1.50, 0.04 + z * 0.24],
    [x * 0.34 + about(0.02), 1.34, -0.08 + z * 0.28],
    [x * 0.32 + about(0.03), endY, -0.10 + z * 0.30],
  ], [[0, 0.026, 0.016], [0.32, 0.044, 0.024], [0.72, 0.040, 0.022], [1, 0.001, 0.001]], (p) => norm([p[0] * 0.6, 0.35, -1]), { bones: ownBack, rings: 12 }));
}

const body = skin(c, 0.039, { tone: hide, soft: 0.055, dark: 0.94, smooth: 1, aoTint: DEEP_UMBER });
const fists = skin(hands, 0.029, { tone: hide, soft: 0.022, dark: 0.90, smooth: 1, aoTint: DEEP_UMBER });
const toes = skin(feet, 0.031, { tone: (p, n, q) => (q[0] < 0.15 ? q : hide(p, n, q)), soft: 0.03, dark: 0.86, smooth: 1, aoTint: DEEP_UMBER });
const head = skin(h, 0.021, { tone: face, soft: 0.03, dark: 0.90, smooth: 2, aoTint: SOCKET_PIT });
const chin = skin(jaw, 0.023, { dark: 0.65, smooth: 1, tone: (p, n, q) => mix(q, BONE_HI, clamp(n[1] * 0.20 + n[2] * 0.10) * 0.36), aoTint: DEEP_UMBER });

const all = join(body, fists, toes, head, chin, ...shortsParts, ...extra);
console.log(
  'The Orange Brute',
  save(`${OUT}brute.glb`, 'Brute', all, bones),
  `body ${body.pos.length}, fists ${fists.pos.length}, toes ${toes.pos.length}, head ${head.pos.length + chin.pos.length}, shorts ${shortsParts.reduce((n, m) => n + m.pos.length, 0)}, hair ${extra.reduce((n, m) => n + m.pos.length, 0)} pts, ${all.ix.length / 3} tris`,
);
