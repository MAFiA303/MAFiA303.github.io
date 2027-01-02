// The body of the Vampire, Bursheh's boss: tall, broad-shouldered gothic vampire lord hovering in a deeply-folded
// crimson velvet robe with razor-sharp burnished-gold V-trim and hem, an oversized scalloped crimson-lined bat-wing cape,
// tall crimson Dracula collar, gold-beaded crimson shoulder mantle, black leather sleeves with ivory bands, ruffled lace
// cuffs, gaunt sculpted pale Bursheh face, voluminous sweeping raven-black hair, sharply pointed black beard, and curved talons.
//   node scripts/stage-dive/vampire.mjs      writes stage-dive/assets/vampire.glb

import { fileURLToPath } from 'node:url';
import { Clay, skin, join, save, dice, blot, hex, mix, clamp, add, sub, norm, cross, len } from './clay.mjs';

const OUT = fileURLToPath(new URL('../../stage-dive/assets/', import.meta.url));
const PI = Math.PI;
const ease = (k) => k * k * (3 - 2 * k);
const r = dice(29);
const about = (v) => (r() - 0.5) * 2 * v;

const [
  CRIMSON, CRIMSON_HI, CRIMSON_DEEP, PLUM_INNER,
  GOLD, GOLD_HI, GOLD_DARK,
  CAPE_OUT, CAPE_RIB, CAPE_IN, CAPE_IN_HI,
  LEATHER, LEATHER_HI, BAND_IVORY, LACE, LACE_DEEP,
  PALE, PALE_HI, SHADE_COOL,
  HAIR, HAIR_SHEEN, BEARD_STEEL, CLAW, CLAW_TIP,
] = [
  0x4c0714, 0x821124, 0x140206, 0x22050f,
  0xc88e28, 0xf7d670, 0x3b1e06,
  0x160e1c, 0x2c1a36, 0x620919, 0x99142c,
  0x121018, 0x292534, 0xd8cbb8, 0xe5d9c6, 0x766252,
  0xd9cabe, 0xeee4da, 0x584458,
  0x0b0a10, 0x2a243a, 0x454252, 0x0f0b0f, 0x280911,
].map(hex);

const along = (list, x) => {
  let i = 0;
  while (i < list.length - 2 && x > list[i + 1][0]) i += 1;
  const [[x0, ...a], [x1, ...b]] = [list[i], list[i + 1]];
  const k = clamp((x - x0) / (x1 - x0));
  return a.map((v, n) => v + (b[n] - v) * k);
};
const damask = (u, v) => clamp(0.5 + 0.35 * Math.sin(u) * Math.sin(v + Math.sin(u * 0.5) * 1.4) + 0.15 * Math.sin(u * 2.1 + v));

/* ---------- The skeleton (exact bone names preserved) ---------- */

const bones = [
  ['Body', null, [0, 0.96, 0]],
  ['Spine', 'Body', [0, 1.18, 0]],
  ['Chest', 'Spine', [0, 1.40, 0]],
  ['Neck', 'Chest', [0, 1.59, 0.04]],
  ['Head', 'Neck', [0, 1.72, 0.10]],
  ['Jaw', 'Head', [0, 1.71, 0.14]],
  ['Beard', 'Jaw', [0, 1.60, 0.27]],
  ['HairB', 'Head', [0, 1.78, -0.08]],
  ['HairB2', 'HairB', [0, 1.44, -0.24]],
  ['CapeC', 'Chest', [0, 1.46, -0.20]],
  ['CapeC2', 'CapeC', [0, 0.76, -0.46]],
];

const J = {};
for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
  J[n] = {
    arm: [s * 0.39, 1.49, 0.0],
    fore: [s * 0.72, 1.12, 0.03],
    wrist: [s * 1.03, 0.76, 0.05],
    knuckle: [s * 1.12, 0.62, 0.055],
    tip: [s * 1.20, 0.48, 0.06],
    thumb: [s * 1.045, 0.68, 0.12],
  };
  const j = J[n];
  bones.push(
    [`Arm${n}`, 'Chest', j.arm],
    [`Fore${n}`, `Arm${n}`, j.fore],
    [`Paw${n}`, `Fore${n}`, j.wrist],
    [`Fing${n}`, `Paw${n}`, j.knuckle],
    [`Tip${n}`, `Fing${n}`, j.tip],
    [`Thumb${n}`, `Paw${n}`, j.thumb],
    [`Hair${n}`, 'Head', [s * 0.17, 1.78, 0.04]],
    [`Hair${n}2`, `Hair${n}`, [s * 0.26, 1.46, -0.04]],
    [`Cape${n}`, 'Chest', [s * 0.42, 1.48, -0.14]],
    [`Cape${n}2`, `Cape${n}`, [s * 0.88, 0.80, -0.34]],
  );
}
const FOLDS = 6;
for (let i = 0; i < FOLDS; i += 1) {
  const a = ((i + 0.5) / FOLDS) * PI * 2;
  bones.push(
    [`Skirt${i}`, 'Body', [Math.sin(a) * 0.27, 0.84, Math.cos(a) * 0.21]],
    [`Hem${i}`, `Skirt${i}`, [Math.sin(a) * 0.50, 0.40, Math.cos(a) * 0.40]],
  );
}

/* ---------- Parametric sheets, sculpted hair/beard locks & metallic beads ---------- */

const empty = () => join();

function sheet(rows, cols, at, { loop = false, inside = null, thick = 0.015, spec = 0, insideSpec = null } = {}) {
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
        const [p, c, b, sp] = grid[i][k];
        const n = nor[i][k];
        // Taper sheet thickness gently to zero at bottom tip/edge so back-sheet never pokes through sharp scallops!
        const edgeFade = i === rows - 1 ? 0.35 : 1;
        m.pos.push(side > 0 ? p : add(p, n, -thick * edgeFade));
        m.nor.push(side > 0 ? n : n.map((v) => -v));
        m.col.push(side > 0 ? c : (typeof inside === 'function' ? inside(i, k, n) : inside));
        m.bones.push(b);
        const sVal = side > 0 ? (sp ?? spec) : (typeof insideSpec === 'function' ? insideSpec(i, k) : (insideSpec ?? sp ?? spec));
        m.fur.push(clamp(sVal));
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

function lock(points, wide, out, { sides = 6, rings = 12, root = HAIR, tip = HAIR_SHEEN, bones: own, spec = 0.56 } = {}) {
  const m = empty();
  const n = points.length - 1;
  const P = (k) => {
    const q = k * n;
    const i = Math.min(n - 1, Math.floor(q));
    const t = q - i;
    const g = (j) => points[Math.max(0, Math.min(n, j))];
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    return [0, 1, 2].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3));
  };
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
      const band = Math.sin(k * PI) * 0.65 + y * 0.35;
      m.col.push(mix(root, tip, clamp(0.16 + band * 0.72)).map((v) => v * (0.76 + y * 0.28)));
      m.bones.push(own(p, k));
      m.fur.push(clamp(spec + k * 0.14));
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

const beads = (list, size, color, bone) => {
  const m = empty();
  for (const at of list) {
    const first = m.pos.length;
    for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      m.pos.push([at[0] + x * size, at[1] + y * size, at[2] + z * size]);
      m.nor.push([x, y, z]);
      m.col.push(mix(color, GOLD_HI, clamp(y * 0.5 + 0.35)).map((c) => c * (0.85 + y * 0.3)));
      m.bones.push({ [bone]: 1 });
      m.fur.push(0.88);
    }
    for (const [a, b, c] of [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]]) {
      m.ix.push(first + a, first + b, first + c);
    }
  }
  return m;
};

/* ---------- The Robe: Razor-Sharp Seam-Aligned Inverted-V Gold Trim + Deep Sculpted Velvet Folds ---------- */

const BODY = [
  [0.032, 0.72, 0.56],
  [0.12, 0.68, 0.53],
  [0.36, 0.55, 0.42],
  [0.64, 0.41, 0.315],
  [0.92, 0.30, 0.235],
  [1.06, 0.275, 0.215],
  [1.22, 0.315, 0.235],
  [1.40, 0.35, 0.25],
  [1.54, 0.31, 0.195],
];
const around = (a) => {
  const q = (((a / (PI * 2)) % 1) + 1) % 1 * FOLDS - 0.5;
  const i = Math.floor(q);
  const k = ease(q - i);
  return [[(i + FOLDS) % FOLDS, 1 - k], [(i + 1) % FOLDS, k]];
};
const hang = (a, y) => {
  const b = {};
  const put = (n, w) => { if (w > 0.001) b[n] = (b[n] || 0) + w; };
  if (y > 1.40) put('Chest', 1);
  else if (y > 1.18) { const k = (y - 1.18) / 0.22; put('Spine', 1 - k); put('Chest', k); }
  else if (y > 0.96) { const k = (y - 0.96) / 0.22; put('Body', 1 - k); put('Spine', k); }
  else {
    const s = clamp((0.96 - y) / 0.2);
    const h = clamp((0.68 - y) / 0.36);
    put('Body', 1 - s);
    for (const [i, w] of around(a)) {
      put(`Skirt${i}`, s * (1 - h) * w);
      put(`Hem${i}`, s * h * w);
    }
  }
  return b;
};

// Build robe column layout parametric to the inverted-V split so EVERY row's vertices snap cleanly to the gold/velvet seam!
// Segment layout across -180..+180 degrees:
//  back-left velvet (16 cols) | left gold V-band (4 cols) | center inner V-panel (8 cols) | right gold V-band (4 cols) | back-right velvet (16 cols)
// Double-vertex zero-width seam pairs create RAZOR-SHARP color transitions with zero blurry interpolation!
const ROBE_Y = [1.54, 1.46, 1.38, 1.30, 1.295, 1.20, 1.10, 1.00, 0.90, 0.80, 0.70, 0.60, 0.50, 0.40, 0.30, 0.21, 0.145, 0.140, 0.088, 0.042, 0.035];
const ROBE_COLS_SPEC = [];
{
  const pushSpan = (zone, count, t0 = 0, t1 = 1) => {
    for (let j = 0; j < count; j += 1) {
      const f = count === 1 ? 0.5 : j / (count - 1);
      ROBE_COLS_SPEC.push({ zone, f: mix(t0, t1, f), seam: j === 0 || j === count - 1 });
    }
  };
  pushSpan('velvetL', 20);
  pushSpan('goldL', 5);
  pushSpan('inner', 9);
  pushSpan('goldR', 5);
  pushSpan('velvetR', 20);
}

const robe = sheet(ROBE_Y.length, ROBE_COLS_SPEC.length, (i, k) => {
  const y = ROBE_Y[i];
  const { zone, f, seam } = ROBE_COLS_SPEC[k];
  const [w, d] = along(BODY, y);
  const loose = clamp((1.06 - y) / 1.02);
  const drop = clamp((1.30 - y) / 1.26);

  // Inverted-V front split widens cleanly from 3° at the ruby chest clasp to 24° at the bottom hem!
  const splitHalf = 3.2 + drop * 20.8;
  const goldW = 8.8 + drop * 3.4;
  let deg = 0;
  if (zone === 'velvetL') deg = mix(-180, -(splitHalf + goldW) - 0.18, f);
  else if (zone === 'goldL') deg = mix(-(splitHalf + goldW), -splitHalf, f);
  else if (zone === 'inner') deg = mix(-splitHalf + 0.18, splitHalf - 0.18, f);
  else if (zone === 'goldR') deg = mix(splitHalf, splitHalf + goldW, f);
  else deg = mix(splitHalf + goldW + 0.18, 180, f);

  const a = (deg / 180) * PI;
  const inGoldV = y <= 1.298 && (zone === 'goldL' || zone === 'goldR');
  const inGoldHem = y <= 0.141;
  const isGold = inGoldV || inGoldHem;
  const inInner = zone === 'inner' && !inGoldHem;

  // Deep sculptural drapery folds (heavy gothic velvet columns with crisp shadows!)
  const foldWave = Math.sin(a * 11 + 0.4) * 0.68 + Math.sin(a * 17 + 1.2) * 0.32;
  const innerPleat = inInner ? Math.cos((deg / Math.max(4, splitHalf)) * PI * 3) * 0.52 : 0;
  const proud = inGoldV ? 0.022 : inGoldHem ? 0.015 : inInner ? -0.028 : 0;
  const radScale = 1 + loose * foldWave * (inGoldV ? 0.024 : 0.095) + innerPleat * 0.018 + proud;

  const p = [Math.sin(a) * w * radScale, y, Math.cos(a) * d * radScale + 0.012];
  const wv = damask(a * 42, y * 54);
  const ridgeLit = clamp(0.48 + foldWave * 0.72 * loose);

  let c;
  let sp = 0.24;
  if (isGold) {
    const isPiping = (inGoldV && seam) || (inGoldHem && (i === 17 || i === 20));
    c = isPiping
      ? GOLD_DARK
      : mix(GOLD, GOLD_HI, clamp(0.28 + ridgeLit * 0.45 + wv * 0.30));
    sp = isPiping ? 0.35 : 0.88;
  } else if (inInner) {
    c = mix(CRIMSON_DEEP, PLUM_INNER, clamp(0.32 + innerPleat * 0.55 + (1 - drop) * 0.22));
    sp = 0.14;
  } else {
    // Rich dark crimson velvet: deep dark shadow valleys + glowing burgundy fold crests!
    const valley = clamp(ridgeLit ** 1.35);
    c = mix(CRIMSON_DEEP, mix(CRIMSON, CRIMSON_HI, valley * 0.82 + wv * 0.14), 0.18 + valley * 0.82);
    if (seam && (zone === 'velvetL' || zone === 'velvetR')) c = c.map((v) => v * 0.52);
    sp = 0.16 + valley * 0.20;
  }

  return [p, c, hang(a, y), sp];
}, { loop: true, inside: CRIMSON_DEEP.map((v) => v * 0.75), insideSpec: 0.12 });

/* ---------- The Colossal Draped Scalloped Bat-Wing Cape ---------- */

// Sweeps dramatically wide behind BOTH arms AND drapes gracefully down past the knees
const TOP_CAPE = (s) => [
  [0.0, 0.0, 1.54, -0.18],
  [0.25, s * 0.42, 1.54, -0.12],
  [0.58, s * 0.90, 1.30, -0.18],
  [0.84, s * 1.24, 0.96, -0.24],
  [1.0, s * 1.40, 0.56, -0.28],
];
const LOW_CAPE = (s) => [
  [0.0, 0.0, 0.10, -0.68],
  [0.28, s * 0.48, 0.09, -0.64],
  [0.62, s * 0.96, 0.14, -0.50],
  [0.86, s * 1.26, 0.24, -0.38],
  [1.0, s * 1.42, 0.32, -0.30],
];
const RIBS = [0, 0.33, 0.67, 1.0];
const ribDist = (u) => {
  let d = 9;
  for (const q of RIBS) d = Math.min(d, Math.abs(u - q));
  return d;
};

const cape = (s, n) => {
  const [rows, cols] = [15, 25];
  return sheet(rows, cols, (i, k0) => {
    const k = s > 0 ? cols - 1 - k0 : k0;
    const u = k / (cols - 1);
    const v = i / (rows - 1);
    const rd = ribDist(u);
    // Smooth dramatic bat-wing gothic arches along the lower cape border
    const scallop = Math.sin(clamp(rd / 0.17) * PI * 0.5) ** 0.88 * 0.27;
    const q = v * (1 - scallop * ease(v));
    const p = mix(along(TOP_CAPE(s), u), along(LOW_CAPE(s), u), q);
    const isRib = rd < 0.017;
    const ribPop = clamp(0.030 - rd) * 0.85;
    // Deep organic membrane curvature
    p[2] -= Math.sin(q * PI) * 0.13 - ribPop;
    p[1] += Math.sin(u * PI) * 0.04 * (1 - q);

    const b = {};
    const put = (name, w) => { if (w > 0.001) b[name] = (b[name] || 0) + w; };
    const topLock = clamp(1 - v * 2.2) * clamp(1 - u * 1.4);
    const wingW = 1 - topLock;
    const centerW = clamp(1 - u / 0.34);
    const lowerW = ease(clamp((v - 0.26) / 0.60));
    put('Chest', topLock);
    put('CapeC', wingW * centerW * (1 - lowerW));
    put('CapeC2', wingW * centerW * lowerW);
    put(`Cape${n}`, wingW * (1 - centerW) * (1 - lowerW));
    put(`Cape${n}2`, wingW * (1 - centerW) * lowerW);

    const outCol = isRib
      ? CAPE_RIB
      : mix(CAPE_OUT, CAPE_RIB, clamp(0.16 + Math.sin(q * PI) * 0.28 + blot([p[0] * 2, p[1] * 2, 1]) * 0.14))
        .map((x) => x * (0.72 + clamp(rd * 3.0) * 0.38));
    return [p, outCol, b, isRib ? 0.44 : 0.20];
  }, {
    thick: 0.014,
    inside: (i, k0) => {
      const u = (s > 0 ? cols - 1 - k0 : k0) / (cols - 1);
      const v = i / (rows - 1);
      const rd = ribDist(u);
      const archCenter = clamp(rd / 0.16);
      const ribShade = rd < 0.018 ? 0.36 : 0.62 + archCenter * 0.46;
      return mix(CAPE_IN, CAPE_IN_HI, archCenter * (1 - v * 0.42)).map((x) => x * ribShade);
    },
    insideSpec: (i, k0) => {
      const u = (s > 0 ? cols - 1 - k0 : k0) / (cols - 1);
      return ribDist(u) < 0.018 ? 0.38 : 0.22;
    },
  });
};

// Tall pointed crimson-lined Dracula collar — pure gothic crimson velvet with deep wine edge (NO blocky yellow stripe!)
const stand = sheet(9, 32, (i, k) => {
  const f = k / 31;
  const a = PI - (f - 0.5) * 4.05;
  const v = i / 8;
  const q = Math.abs(f - 0.5) * 2;
  const wingPeak = 0.28 + 0.26 * Math.exp(-(((q - 0.66) / 0.25) ** 2)) - 0.30 * clamp((q - 0.84) / 0.16);
  const w = 0.195 + v * (0.25 + q * 0.10);
  const p = [Math.sin(a) * w, 1.50 + v * wingPeak, Math.cos(a) * w * 0.90 - 0.02 - v * 0.08];
  const col = mix(CAPE_OUT, CRIMSON_DEEP, 0.45 + 0.35 * v);
  return [p, col, { Chest: 1 }, 0.24];
}, {
  thick: 0.013,
  inside: (i) => {
    const v = i / 8;
    const edgeHi = v > 0.88 ? 1.15 : 1;
    return mix(CRIMSON, CAPE_IN_HI, 0.22 + v * 0.65).map((x) => x * edgeHi);
  },
  insideSpec: 0.26,
});

/* ---------- Clay: Crimson Shoulder Mantle, Black Leather Sleeves, Gracefully Arched Clawed Hands, Sculpted Pale Face ---------- */

const c = new Clay();
const own = (bone, color, more = {}) => ({ bone, color, ...more });
c.both((s, n) => {
  const j = J[n];
  c.limb([[...j.arm, 0.155], [...mix(j.arm, j.fore, 0.5), 0.132], [...j.fore, 0.112]], own(`Arm${n}`, LEATHER, { k: 0.04, spec: 0.42 }))
    .limb([[...j.fore, 0.114], [...mix(j.fore, j.wrist, 0.48), 0.116], [...mix(j.fore, j.wrist, 0.92), 0.098]], own(`Fore${n}`, LEATHER, { k: 0.025, spec: 0.44 }));
  // Regal sculpted crimson velvet shoulder mantle draping seamlessly over broad shoulders down to the ruby clasp
  c.ball([s * 0.34, 1.535, -0.01], [0.35, 0.085, 0.265], own('Chest', CRIMSON, { turn: [0.04, 0, -s * 0.28], k: 0.055, spec: 0.24 }))
    .limb([[s * 0.22, 1.545, 0.17, 0.092], [s * 0.18, 1.40, 0.242, 0.086], [s * 0.06, 1.29, 0.258, 0.048]], own('Chest', CRIMSON, { k: 0.05, flat: [1.2, 1, 0.52], spec: 0.24 }));
});
c.ball([0, 1.565, -0.01], [0.22, 0.09, 0.20], own('Chest', CRIMSON, { k: 0.06, spec: 0.24 }));
c.limb([[0, 1.52, 0.12, 0.12], [0, 1.24, 0.16, 0.105]], own('Chest', PLUM_INNER, { k: 0.02, spec: 0.16 }));

const trim = (p, n, q) => {
  const isCrimson = q[0] > q[2] * 1.4;
  if (isCrimson) {
    const wv = damask(p[0] * 48, p[1] * 48);
    return mix(CRIMSON_DEEP, mix(CRIMSON, CRIMSON_HI, wv * 0.60), clamp(0.50 + n[1] * 0.48));
  }
  return mix(LEATHER, LEATHER_HI, clamp(n[1] * 0.48 + 0.22));
};

// Sleek row of gleaming metallic golden beads curving across BOTH crimson shoulder mantles
const edge = [];
for (const s of [-1, 1]) {
  for (let i = 0; i <= 18; i += 1) {
    const t = i / 18;
    const x = s * mix(0.085, 0.54, t);
    const y = mix(1.315, 1.535, Math.sin(t * PI * 0.66)) - (t > 0.72 ? (t - 0.72) * 0.30 : 0);
    const z = mix(0.275, 0.03, t * t);
    edge.push(c.land([x, y, z - 0.12], [s * 0.18 * t, -0.08, 1]));
  }
}

// Gracefully arched gothic clawed hands (strong natural predator arch for crisp side & front silhouettes)
const hands = new Clay();
const claws = [];
hands.both((s, n) => {
  const j = J[n];
  const down = norm(sub(j.knuckle, j.wrist));
  const palmIn = norm([-s * 0.88, -0.32, 0.28]);
  const side = [0, 0, 1];
  hands.limb([[...mix(j.fore, j.wrist, 0.90), 0.056], [...j.wrist, 0.054]], own(`Paw${n}`, PALE, { spec: 0.22 }))
    .ball(mix(j.wrist, j.knuckle, 0.56), [0.048, 0.102, 0.104], own(`Paw${n}`, PALE, { turn: [0, 0, Math.atan2(-down[0], down[1])], k: 0.03, spec: 0.22 }));

  [
    [-0.080, 0.82, -0.28, 0.38],
    [-0.027, 0.98, -0.08, 0.44],
    [0.027, 1.02, 0.09, 0.40],
    [0.078, 0.86, 0.26, 0.34],
  ].forEach(([zOff, long, splayZ, arch]) => {
    const a = add(j.knuckle, side, zOff);
    const dir1 = norm(add(add(down, side, splayZ), palmIn, arch * 0.55));
    const b = add(a, dir1, 0.150 * long);
    const dir2 = norm(add(add(down, side, splayZ * 0.65), palmIn, arch * 1.45));
    const e = add(b, dir2, 0.132 * long);
    hands.limb([[...a, 0.027], [...b, 0.0185]], own(`Fing${n}`, PALE, { k: 0.02, spec: 0.26 }))
      .ball(b, 0.023, own(`Fing${n}`, PALE_HI, { k: 0.012, spec: 0.28 }))
      .limb([[...b, 0.0185], [...e, 0.0125]], own(`Tip${n}`, PALE, { k: 0.01, spec: 0.30 }));
    claws.push([e, dir2, palmIn, 0.17 * (0.82 + long * 0.24), `Tip${n}`]);
  });

  const tDir1 = norm([s * 0.16, -0.66, 0.78]);
  const t1 = add(j.thumb, tDir1, 0.132);
  const tDir2 = norm([-s * 0.35, -0.78, 0.52]);
  hands.limb([[...j.thumb, 0.032], [...t1, 0.019]], own(`Thumb${n}`, PALE, { k: 0.025, spec: 0.26 }));
  claws.push([t1, tDir2, palmIn, 0.135, `Thumb${n}`]);
});

// Refined angular aristocratic pale Bursheh-Vampire face: well-proportioned forehead framed by sweeping widow's peak,
// sleek tapered cheekbones (zero boxy corners!), sunken cool-shaded cheeks, aquiline nose, intense V-brow!
const h = new Clay();
const H = (more = {}) => ({ bone: 'Head', color: PALE, spec: 0.18, ...more });
h.limb([[0, 1.50, 0.03, 0.098], [0, 1.70, 0.085, 0.086]], { bone: 'Neck', color: PALE, k: 0.05, spec: 0.16 })
  // Sleeker balanced skull dome tucked strictly behind hairline so pale scalp NEVER pokes above hair crown!
  .ball([0, 1.805, 0.106], [0.145, 0.128, 0.172], H())
  .ball([0, 1.744, 0.186], [0.114, 0.152, 0.132], H({ k: 0.062 }))
  // Voluminous jet-black hair crown enveloping top & back smoothly (matte base so crown never looks pale/grey!)
  .ball([0, 1.884, 0.072], [0.182, 0.174, 0.214], H({ color: HAIR, k: 0.004, spec: 0.10 }));

h.both((s) => {
  // Fierce V-furrowed brow ridge + sleek sculpted oval cheekbones (smooth organic contour, zero boxiness!)
  h.limb([
    [s * 0.010, 1.786, 0.326, 0.023],
    [s * 0.068, 1.820, 0.322, 0.030],
    [s * 0.125, 1.830, 0.252, 0.022],
  ], H({ color: PALE_HI, k: 0.024 }))
    .ball([s * 0.092, 1.726, 0.264], [0.042, 0.022, 0.046], H({ color: PALE_HI, turn: [0.08, s * 0.45, -s * 0.20], k: 0.032 }))
    .ball([s * 0.062, 1.770, 0.342], [0.048, 0.026, 0.056], { cut: true, k: 0.016 })
    .ball([s * 0.110, 1.658, 0.278], [0.036, 0.052, 0.046], { cut: true, k: 0.046 })
    .ball([s * 0.017, 1.706, 0.354], [0.015, 0.012, 0.017], H({ k: 0.012 }))
    // Sharp pointed gothic ears
    .limb([
      [s * 0.142, 1.755, 0.09, 0.030],
      [s * 0.194, 1.850, 0.06, 0.021],
      [s * 0.248, 1.970, 0.015, 0.003],
    ], H({ k: 0.024, flat: [0.68, 1, 1] }));
});
h.limb([[0, 1.808, 0.324, 0.0145], [0, 1.750, 0.368, 0.0165], [0, 1.712, 0.380, 0.0195]], H({ color: PALE_HI, k: 0.02 }))
  .ball([0, 1.650, 0.312], [0.066, 0.038, 0.088], { cut: true, k: 0.014 });

const jaw = new Clay();
jaw.limb([[0, 1.662, 0.14, 0.082], [0, 1.622, 0.23, 0.070], [0, 1.608, 0.290, 0.044]], { bone: 'Jaw', color: HAIR, k: 0.035, flat: [1.14, 0.70, 1], spec: 0.42 })
  .ball([0, 1.656, 0.275], [0.054, 0.032, 0.070], { bone: 'Jaw', cut: true, k: 0.014 });

const face = (p, n, q) => {
  if (q[0] < 0.08) return q;
  const eye = Math.min(...[-1, 1].map((s) => len([(p[0] - s * 0.062) * 0.78, (p[1] - 1.770) * 1.15, (p[2] - 0.305) * 0.7])));
  let o = mix(q, SHADE_COOL, clamp(1.30 - eye / 0.058) * 0.94);
  const hollow = clamp(1.26 - len([(Math.abs(p[0]) - 0.092) * 0.9, p[1] - 1.665, (p[2] - 0.268) * 0.75]) / 0.050);
  o = mix(o, SHADE_COOL, hollow * 0.72);
  return mix(o, PALE_HI, clamp(n[1] * 0.22 + n[2] * 0.12));
};

/* ---------- Voluminous Flowing Raven Hair, Sharp Pointed Beard, Curved Claws, Ivory Bands & Ruffled Lace Cuffs ---------- */

const extra = [];
const hairBones = (n) => (p) => {
  const a = clamp((1.84 - p[1]) / 0.22);
  const b = clamp((1.54 - p[1]) / 0.28);
  return { Head: 1 - a, [`Hair${n}`]: a * (1 - b), [`Hair${n}2`]: a * b };
};
const hairBackBones = (p) => {
  const a = clamp((1.84 - p[1]) / 0.22);
  const b = clamp((1.52 - p[1]) / 0.30);
  return { Head: 1 - a, HairB: a * (1 - b), HairB2: a * b };
};
const away = (p) => norm([p[0], (p[1] - 1.78) * 0.38, p[2] - 0.06]);

// Sweeping voluminous gothic hair + razor-crisp central Dracula widow's peak & twin crown locks sweeping cleanly back!
extra.push(lock([
  [0, 1.995, 0.175],
  [0, 1.945, 0.258],
  [0, 1.895, 0.295],
  [0, 1.848, 0.312],
], [[0, 0.066, 0.018], [0.35, 0.050, 0.016], [0.75, 0.024, 0.012], [1, 0.002, 0.002]], [0, 0.3, 1], { rings: 9, bones: () => ({ Head: 1 }), root: HAIR, tip: HAIR_SHEEN, spec: 0.38 }));
for (const s of [-1, 1]) {
  extra.push(lock([
    [s * 0.022, 1.985, 0.21],
    [s * 0.048, 2.045, 0.11],
    [s * 0.062, 2.030, -0.02],
    [s * 0.072, 1.940, -0.14],
    [s * 0.088, 1.760, -0.22],
  ], [[0, 0.036, 0.016], [0.35, 0.054, 0.022], [0.75, 0.048, 0.020], [1, 0.014, 0.010]], [0, 1, 0], { rings: 10, bones: hairBackBones, root: HAIR, tip: HAIR_SHEEN, spec: 0.34 }));
}
for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
  // Temple-framing sweeping front waves arching smoothly over the brow corners and tapering cleanly back over the shoulders
  for (let i = 0; i < 6; i += 1) {
    const f = i / 5;
    const z0 = 0.282 - f * 0.115;
    const xOut = 0.22 + f * 0.075 + about(0.008);
    const endY = 1.12 + about(0.05) + (i % 2) * 0.07;
    const zEnd = 0.06 - f * 0.20;
    extra.push(lock([
      [s * (0.012 + f * 0.016), 1.965 - f * 0.012, z0 * 0.92],
      [s * (0.095 + f * 0.018), 1.95 - f * 0.01, z0 * 1.02],
      [s * (0.158 + f * 0.022), 1.87, z0 * 0.86],
      [s * (0.190 + f * 0.028), 1.74, z0 * 0.54],
      [s * (0.218 + f * 0.036), 1.58, mix(z0 * 0.28, zEnd, 0.52)],
      [s * (xOut + 0.035), 1.41, zEnd - 0.02],
      [s * (xOut + 0.055 + about(0.015)), 1.24, zEnd - 0.08],
      [s * (xOut + 0.025 + about(0.02)), endY, zEnd - 0.13],
    ], [[0, 0.018, 0.011], [0.16, 0.044, 0.021], [0.46, 0.052, 0.025], [0.76, 0.036, 0.019], [1, 0.001, 0.001]], away, { bones: hairBones(n), rings: 15, spec: 0.54 }));
  }
  // Long sweeping back-side raven cascade (streams dramatically behind him in horizontal flight!)
  for (let i = 0; i < 6; i += 1) {
    const f = i / 5;
    const endY = 0.92 + about(0.07);
    const x = 0.27 - f * 0.14;
    extra.push(lock([
      [s * 0.010, 2.02 - f * 0.015, 0.08 - f * 0.09],
      [s * 0.115, 1.995 - f * 0.02, 0.02 - f * 0.12],
      [s * (0.20 - f * 0.03), 1.86, -0.06 - f * 0.11],
      [s * (0.23 - f * 0.05), 1.65, -0.14 - f * 0.10],
      [s * (x + 0.02), 1.44, -0.28 - f * 0.05],
      [s * (x + 0.04 + about(0.015)), 1.20, -0.42],
      [s * (x + about(0.025)), endY, -0.48],
    ], [[0, 0.018, 0.011], [0.18, 0.048, 0.023], [0.55, 0.058, 0.027], [0.84, 0.038, 0.020], [1, 0.002, 0.002]], away, { bones: hairBackBones, rings: 12, spec: 0.56 }));
  }
}
// Full center-back streaming gothic raven mane
for (let i = 0; i < 5; i += 1) {
  const x = (i - 2) * 0.072;
  extra.push(lock([
    [x * 0.45, 2.00, 0.0],
    [x * 1.0, 1.95, -0.12],
    [x * 1.3, 1.78, -0.22],
    [x * 1.5, 1.52, -0.30],
    [x * 1.7, 1.22, -0.42],
    [x * 1.8 + about(0.02), 0.94 + about(0.06), -0.48],
  ], [[0, 0.018, 0.011], [0.22, 0.048, 0.023], [0.62, 0.056, 0.027], [0.88, 0.032, 0.016], [1, 0.002, 0.002]], (p) => norm([p[0] * 0.5, 0.25, -1]), { rings: 11, bones: hairBackBones, spec: 0.56 }));
}

// Thick, layered, razor-sharp V-pointed black beard
const beardBones = (p) => {
  const k = clamp((1.62 - p[1]) / 0.14);
  return { Jaw: 1 - k, Beard: k };
};
for (let layer = 0; layer < 2; layer += 1) {
  for (let i = -5; i <= 5; i += 1) {
    const a = i * 0.21 + layer * 0.08;
    if (Math.abs(a) > 1.18) continue;
    const [x, z] = [Math.sin(a), Math.cos(a)];
    const centerK = Math.max(0, 1 - Math.abs(i) / 5.0);
    const top = 1.642 + Math.abs(a) * 0.062 - layer * 0.01;
    const drop = 0.13 + centerK * 0.23 + (layer ? 0.018 : 0) + about(0.014);
    const rad = 0.98 + layer * 0.072;
    const sway = (i % 2 ? 1 : -1) * 0.007;
    const isSteel = layer === 1 && Math.abs(i) <= 2;
    extra.push(lock([
      [x * 0.114 * rad, top, 0.155 + z * 0.144 * rad],
      [x * 0.128 * rad + sway, top - drop * 0.26, 0.165 + z * 0.170 * rad],
      [x * 0.098 * rad - sway, top - drop * 0.58, 0.195 + z * 0.144 * rad],
      [x * 0.048 * rad + sway * 0.5, top - drop * 0.84, 0.232 + z * 0.098 * rad],
      [x * 0.012, top - drop, 0.256 + z * 0.060],
    ], [[0, 0.015, 0.010], [0.18, 0.036, 0.022], [0.52, 0.034, 0.020], [0.80, 0.022, 0.014], [1, 0.001, 0.001]], norm([x * 0.75, 0.1, z]), {
      rings: 10,
      bones: beardBones,
      root: HAIR,
      tip: isSteel ? BEARD_STEEL : HAIR_SHEEN,
      spec: 0.52,
    }));
  }
}

// Snarling gothic mustache + matte raven V-angled eyebrows (low spec so brows stay pure jet black!)
for (const s of [-1, 1]) {
  for (const [d, w] of [[0, 0.022], [0.012, 0.016]]) {
    extra.push(lock([
      [s * 0.005, 1.694 + d * 0.3, 0.354 + d * 0.5],
      [s * 0.048, 1.690 + d * 0.8, 0.352 + d * 0.5],
      [s * 0.094, 1.656 + d, 0.312 + d * 0.5],
      [s * 0.120, 1.592 + d * 1.6, 0.272 + d],
      [s * 0.130, 1.535 + d * 2.2, 0.258 + d],
    ], [[0, 0.010, 0.009], [0.32, w, 0.015], [0.72, w * 0.88, 0.013], [1, 0.001, 0.001]], norm([s * 0.4, 0.2, 1]), { rings: 9, bones: () => ({ Head: 1 }), spec: 0.32 }));
  }
  extra.push(lock([
    [s * 0.010, 1.786, 0.348],
    [s * 0.048, 1.815, 0.358],
    [s * 0.094, 1.844, 0.332],
    [s * 0.134, 1.848, 0.274],
  ], [[0, 0.010, 0.008], [0.35, 0.017, 0.012], [0.72, 0.013, 0.010], [1, 0.001, 0.001]], norm([s * 0.2, 0.1, 1]), { rings: 8, bones: () => ({ Head: 1 }), root: HAIR, tip: HAIR, spec: 0.10 }));
}

// Long curved obsidian-black vampire talons
for (const [at, dir, palmIn, long, bone] of claws) {
  const hook = norm(add(dir, palmIn, 0.92));
  extra.push(lock([
    add(at, dir, -0.016),
    add(at, dir, long * 0.32),
    add(add(at, dir, long * 0.54), hook, long * 0.28),
    add(add(at, dir, long * 0.55), hook, long * 0.66),
  ], [[0, 0.0155, 0.0115], [0.38, 0.014, 0.0105], [1, 0.0008, 0.0008]], [0, 0, 1], {
    sides: 5, rings: 6, root: CLAW, tip: CLAW_TIP, bones: () => ({ [bone]: 1 }), spec: 0.85,
  }));
}

// Multi-ruffled ivory lace cuffs + crisp ivory sleeve bands
for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
  const j = J[n];
  const d = norm(sub(j.wrist, j.fore));
  const a = norm(cross(d, [0, 0, 1]));
  extra.push(sheet(6, 36, (i, k) => {
    const f = ((s > 0 ? k : 35 - k) / 36) * PI * 2;
    const v = i / 5;
    const pleat = Math.sin(f * 11);
    const rad = 0.088 + v * 0.064 + pleat * 0.022 * ease(v);
    const p = add(
      add(add(mix(j.fore, j.wrist, 0.86), d, v * 0.095 + Math.cos(f * 11) * 0.012 * v), a, Math.cos(f) * rad),
      [0, 0, 1],
      Math.sin(f) * rad,
    );
    const col = mix(LACE_DEEP, LACE, 0.32 + 0.68 * (0.5 + 0.5 * pleat) * (0.72 + 0.28 * v));
    return [p, col, { [`Fore${n}`]: 1 - v * 0.45, [`Paw${n}`]: v * 0.45 }, 0.28];
  }, { loop: true, inside: LACE_DEEP, thick: 0.007, insideSpec: 0.14 }));

  const dUp = norm(sub(j.fore, j.arm));
  const aUp = norm(cross(dUp, [0, 0, 1]));
  for (const [baseP, dirV, axV, boneName, k0, k1, rBase] of [
    [j.arm, dUp, aUp, `Arm${n}`, 0.46, 0.66, 0.142],
    [j.fore, d, a, `Fore${n}`, 0.20, 0.38, 0.125],
  ]) {
    const lenSeg = len(sub(boneName.startsWith('Arm') ? j.fore : j.wrist, baseP));
    extra.push(sheet(4, 24, (i, k) => {
      const f = ((s > 0 ? k : 23 - k) / 24) * PI * 2;
      const v = i / 3;
      const tPos = mix(k0, k1, v);
      const bulge = Math.sin(v * PI) * 0.011;
      const rad = rBase + bulge;
      const p = add(add(add(baseP, dirV, tPos * lenSeg), axV, Math.cos(f) * rad), [0, 0, 1], Math.sin(f) * rad);
      const shade = 0.84 + 0.22 * Math.sin(v * PI);
      return [p, BAND_IVORY.map((q) => Math.min(1, q * shade)), { [boneName]: 1 }, 0.36];
    }, { loop: true }));
  }
}

const body = skin(c, 0.044, { tone: trim, soft: 0.05, dark: 0.68, smooth: 1, aoTint: CRIMSON_DEEP });
const head = skin(h, 0.025, { tone: face, soft: 0.04, dark: 0.78, smooth: 2, aoTint: SHADE_COOL.map((v) => v * 0.35) });
const chin = skin(jaw, 0.027, { dark: 0.5, smooth: 1 });
const fists = skin(hands, 0.0205, { soft: 0.02, dark: 0.68, smooth: 1, tone: (p, n, q) => mix(q, PALE_HI, clamp(n[1] * 0.22)) });

const all = join(
  robe,
  cape(-1, 'L'),
  cape(1, 'R'),
  stand,
  body,
  head,
  chin,
  fists,
  beads(edge, 0.0175, GOLD, 'Chest'),
  ...extra,
);

console.log(
  'The Vampire',
  save(`${OUT}vampire.glb`, 'Vampire', all, bones),
  `robe ${robe.pos.length}, body ${body.pos.length}, head ${head.pos.length + chin.pos.length}, hands ${fists.pos.length}, extra ${extra.reduce((n, m) => n + m.pos.length, 0)} pts`,
);
