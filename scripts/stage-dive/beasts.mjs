// The bodies of the Street Cat and the Moose. Each is sculpted in the pose it stands in: +Z is forward, +Y up, the floor is 0.
// Eyes, claws, glasses, antlers and everything else that is not flesh or fur is put on by the game (streetcat.js, moose.js).

import { Clay, skin, tuft, join, save, dice, blot, hex, mix, clamp, add, norm, cross } from './clay.mjs';

const OUT = new URL('../../stage-dive/assets/', import.meta.url).pathname; const which = process.argv[2];

/* ---------- The Street Cat ---------- */

function cat() {
  const [COAT, BACK, EDGE, DUST, MUD, SKIN, PINK] = [0x18141f, 0x272131, 0x473f5e, 0x5a4c40, 0x3d3229, 0x2a1c22, 0x5c2027].map(hex);
  const bones = [['Body', null, [0, 0.98, -0.1]], ['Chest', 'Body', [0, 1.02, 0.28]], ['Hips', 'Body', [0, 1.02, -0.5]], ['Neck', 'Chest', [0, 1.02, 0.62]], ['Head', 'Neck', [0, 0.95, 0.79]], ['Jaw', 'Head', [0, 0.82, 0.96]]];
  const legs = {}; for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    legs[n] = { arm: [s * 0.27, 1.02, 0.42], fore: [s * 0.3, 0.6, 0.29], wrist: [s * 0.3, 0.17, 0.44], thigh: [s * 0.21, 0.98, -0.56], shin: [s * 0.27, 0.6, -0.36], hock: [s * 0.26, 0.29, -0.8] };
    const l = legs[n]; bones.push([`Arm${n}`, 'Chest', l.arm], [`Fore${n}`, `Arm${n}`, l.fore], [`Paw${n}`, `Fore${n}`, l.wrist], [`Thigh${n}`, 'Hips', l.thigh], [`Shin${n}`, `Thigh${n}`, l.shin], [`Hock${n}`, `Shin${n}`, l.hock]);
  }
  const tail = [[0, 1.12, -0.84], [0.04, 1.13, -1.16], [0.12, 1.24, -1.46], [0.22, 1.5, -1.66], [0.3, 1.82, -1.66], [0.34, 2.1, -1.46], [0.32, 2.2, -1.14]]; tail.slice(0, 6).forEach((p, i) => bones.push([`Tail${i + 1}`, i ? `Tail${i}` : 'Hips', p]));

  const c = new Clay(); const own = (bone, more = {}) => ({ bone, color: COAT, ...more });
  // The trunk: deep in front, drawn in at the waist
  c.ball([0, 1.0, 0.36], [0.29, 0.37, 0.36], own('Chest')).ball([0, 0.99, 0.02], [0.245, 0.3, 0.36], own('Body', { k: 0.14 })).ball([0, 1.03, -0.28], [0.2, 0.225, 0.3], own('Body', { k: 0.14 })).ball([0, 1.0, -0.58], [0.25, 0.28, 0.32], own('Hips', { k: 0.14 })).limb([[0, 1.08, -0.72, 0.17], [0, 1.1, -0.95, 0.1]], own('Hips', { k: 0.1 }));
  c.limb([[0, 1.24, 0.5, 0.1], [0, 1.24, 0.1, 0.075], [0, 1.22, -0.3, 0.07], [0, 1.24, -0.62, 0.09]], { bones: ['Chest', 'Body', 'Hips'], color: BACK, k: 0.1 });
  c.limb([[0, 1.06, 0.5, 0.29], [0, 1.0, 0.74, 0.25], [0, 0.95, 0.88, 0.22]], { bones: ['Neck', 'Head'], color: COAT, k: 0.14 });
  c.both((s, n) => { const l = legs[n]; const at = (p, r, dx = 0) => [p[0] + dx * s, p[1], p[2], r];
    // Shoulder blades that stand up higher than the head
    c.ball([s * 0.185, 1.33, 0.4], [0.115, 0.235, 0.2], own(`Arm${n}`, { k: 0.12, turn: [0.25, 0, s * 0.16], color: BACK }));
    c.limb([[s * 0.22, 1.14, 0.42, 0.2], at(l.fore, 0.135)], own(`Arm${n}`, { k: 0.12 })).ball([s * 0.31, 0.9, 0.38], [0.13, 0.24, 0.17], own(`Arm${n}`, { k: 0.1 }));
    c.limb([at(l.fore, 0.135), [s * 0.305, 0.42, 0.34, 0.13], at(l.wrist, 0.105)], own(`Fore${n}`, { k: 0.05 }));
    c.ball([s * 0.32, 0.115, 0.55], [0.195, 0.11, 0.21], own(`Paw${n}`, { k: 0.08 })); for (const [t, z] of [[-0.145, 0.68], [-0.05, 0.745], [0.05, 0.745], [0.145, 0.68]]) c.ball([s * 0.32 + t, 0.095, z], [0.062, 0.084, 0.108], own(`Paw${n}`, { k: 0.026 }));
    // Haunches like springs
    c.ball([s * 0.2, 0.93, -0.53], [0.165, 0.31, 0.29], own(`Thigh${n}`, { k: 0.12, turn: [-0.35, 0, 0] })).limb([[s * 0.24, 0.8, -0.48, 0.17], at(l.shin, 0.125)], own(`Thigh${n}`, { k: 0.08 }));
    c.limb([at(l.shin, 0.125), [s * 0.265, 0.45, -0.58, 0.092], at(l.hock, 0.066)], own(`Shin${n}`, { k: 0.05 })); c.limb([at(l.hock, 0.068), [s * 0.26, 0.09, -0.7, 0.07]], own(`Hock${n}`, { k: 0.03 }));
    c.ball([s * 0.265, 0.075, -0.57], [0.115, 0.072, 0.18], own(`Hock${n}`, { k: 0.06 })); for (const t of [-0.075, 0, 0.075]) c.ball([s * 0.265 + t, 0.065, -0.415 - Math.abs(t) * 0.5], [0.045, 0.058, 0.075], own(`Hock${n}`, { k: 0.025 }));
  });
  c.limb(tail.map((p, i) => [...p, [0.105, 0.1, 0.1, 0.1, 0.094, 0.076, 0.034][i]]), { bones: tail.slice(1).map((_, i) => `Tail${i + 1}`), color: COAT, k: 0.05 });

  // The head, finer than the rest: wide and flat, heavy brows that run down to the nose, a short muzzle
  const [M, Z] = [1.2, -0.13]; const P = ([x, y, z]) => [x * M, 0.95 + (y - 0.95) * M, 0.92 + (z - 0.92) * M + Z]; const Q = (r) => (Array.isArray(r) ? r.map((v) => v * M) : r * M); const W = (list) => list.map(([x, y, z, r]) => [...P([x, y, z]), r * M]);
  const h = new Clay(); const H = (more = {}) => ({ bone: 'Head', color: COAT, ...more });
  h.ball(P([0, 0.965, 1.08]), Q([0.285, 0.215, 0.255]), H()).limb(W([[0, 0.99, 0.84, 0.2], [0, 0.97, 1.02, 0.2]]), H({ k: 0.12 })).both((s) => {
    h.ball(P([s * 0.185, 0.88, 1.15]), Q([0.13, 0.115, 0.145]), H({ k: 0.1 })).limb(W([[s * 0.035, 0.965, 1.37, 0.034], [s * 0.115, 1.03, 1.335, 0.05], [s * 0.2, 1.065, 1.24, 0.045], [s * 0.25, 1.05, 1.12, 0.02]]), H({ k: 0.1, color: BACK })).ball(P([s * 0.054, 0.862, 1.385]), Q([0.066, 0.056, 0.076]), H({ k: 0.045 })).limb(W([[s * 0.045, 0.915, 1.42, 0.018], [s * 0.115, 0.9, 1.365, 0.024], [s * 0.2, 0.93, 1.25, 0.012]]), H({ k: 0.04 }));
    h.ball(P([s * 0.14, 0.965, 1.33]), Q([0.1, 0.066, 0.062]), { cut: true, k: 0.035 });
  });
  h.ball(P([0, 0.89, 1.32]), Q([0.102, 0.09, 0.14]), H({ k: 0.08 })).limb(W([[0, 1.02, 1.29, 0.055], [0, 0.935, 1.425, 0.04]]), H({ k: 0.06 })).ball(P([0, 0.915, 1.462]), Q([0.042, 0.029, 0.024]), H({ k: 0.012, color: SKIN }));
  h.ball(P([0, 0.8, 1.32]), Q([0.092, 0.05, 0.17]), { cut: true, k: 0.03 }); // the roof of the mouth
  const j = new Clay(); j.limb(W([[0, 0.815, 1.07, 0.1], [0, 0.77, 1.23, 0.082], [0, 0.76, 1.355, 0.06]]), { bone: 'Jaw', color: COAT, k: 0.04, flat: [1.2, 0.7, 1] }).ball(P([0, 0.818, 1.26]), Q([0.072, 0.036, 0.135]), { bone: 'Jaw', color: PINK, cut: true, k: 0.02 });

  // It sleeps outside: dust on the flanks, mud on the paws, and moonlight on whatever looks up
  const tone = (p, n, col) => { let q = mix(col, EDGE, clamp(n[1] - 0.25) * 0.3 + clamp(p[1] - 1.2) * 0.12); q = mix(q, DUST, clamp((blot(p, 1.15) - 0.42) * 4) * 0.3); return mix(q, MUD, clamp((0.17 - p[1]) * 6) * 0.55); };
  const body = skin(c, 0.046, { tone }); const head = skin(h, 0.027, { tone, dark: 0.85 }); const jaw = skin(j, 0.025, { tone, dark: 0.6 });

  // The coat: thin strands that lie flat, and long spikes wherever a cat can raise them: along the back, over the shoulders, down the tail
  const fur = join(); const r = dice(5); const about = (v) => (r() - 0.5) * 2 * v; const stick = (clay, from, way, lie, long, wide, more = {}) => tuft(fur, clay, clay.land(from, way), norm([lie[0] + about(0.16), lie[1] + about(0.14), lie[2] + about(0.14)]), long * (0.75 + r() * 0.55), wide * (0.85 + r() * 0.35), { tip: EDGE, tone, sides: 5, lift: 0.14, point: 1.05, ...more });
  for (let i = 0; i < 27; i += 1) { const z = 0.74 - i * 0.057; const high = 0.27 + 0.24 * Math.exp(-(((z - 0.4) / 0.27) ** 2)) + 0.08 * Math.exp(-(((z + 0.62) / 0.2) ** 2)); const x = [0, -0.055, 0.055][i % 3]; stick(c, [x, 1.0, z], [x * 2.2, 1, 0.02], [x * 3.2, 0.72, -0.75], high, 0.05, { bend: [0, -0.2, -0.5], lift: 0.3, rings: 5 }); }
  for (const s of [-1, 1]) {
    for (const [z, y, long] of [[0.58, 0.5, 0.27], [0.5, 0.78, 0.36], [0.42, 0.95, 0.42], [0.34, 0.9, 0.4], [0.25, 0.8, 0.35], [0.16, 0.6, 0.28], [0.44, 0.6, 0.33], [0.3, 0.55, 0.31]]) stick(c, [s * 0.18, 1.22, z], [s * (1 - y) * 0.9, 1, 0], [s * 0.42, 0.62, -0.75], long, 0.05, { bend: [0, -0.4, -0.35], lift: 0.3, rings: 5 }); // over the shoulder blades
    for (let i = 0; i < 13; i += 1) stick(c, [s * 0.1, 0.99 + about(0.05), 0.62 + about(0.1)], [s * Math.cos(i * 0.25 - 1.2), Math.sin(i * 0.25 - 1.2), about(0.2)], [s * 0.5, -0.3 + Math.sin(i * 0.25 - 1.2) * 0.5, -0.7], 0.27, 0.043); // the ruff
    for (let i = 0; i < 7; i += 1) stick(c, [s * 0.05 * i * 0.6, 0.9, 0.5 + about(0.06)], [s * i * 0.12, -0.75, 0.75], [s * 0.1, -0.85, 0.2], 0.24, 0.042, { bend: [0, -0.2, -0.3] }); // the chest
    for (let i = 0; i < 5; i += 1) stick(c, [s * 0.3, 0.68 - i * 0.05, 0.31 + i * 0.012], [s * 0.35, 0, -1], [s * 0.15, -0.3, -0.95], 0.23, 0.04, { lift: 0.3 }); // elbows
    for (let i = 0; i < 9; i += 1) stick(c, [s * 0.29, 1.12 - i * 0.075, 0.38 - Math.max(0, i - 4) * 0.012], [s * 1, 0.1, -0.35 + about(0.5)], [s * 0.04, -0.8, -0.55], 0.22, 0.036); // down the outside of the forelegs
    for (let i = 0; i < 5; i += 1) stick(c, [s * 0.3, 0.42 - i * 0.05, 0.36 + i * 0.015], [s * (0.5 + about(0.4)), 0, -1], [s * 0.1, -0.85, -0.45], 0.15, 0.032); // and the wrists
    for (let i = 0; i < 14; i += 1) stick(c, [s * 0.18, 1.0 - (i % 7) * 0.055, -0.5 - (i > 6 ? 0.1 : 0) - about(0.05)], [s * 1, 0.55 - (i % 7) * 0.17, i > 6 ? -0.9 : about(0.3)], [s * 0.05, -0.35, -0.95], 0.26, 0.038); // haunches
    for (let i = 0; i < 14; i += 1) stick(c, [s * 0.05, 1.0, 0.2 - (i % 7) * 0.09], [s * 1, i > 6 ? 0.45 + about(0.2) : -0.4 + about(0.25), 0], [s * 0.05, -0.3, -0.95], 0.25, 0.036); // flanks
    for (let i = 0; i < 5; i += 1) stick(c, [s * 0.06, 0.9, 0.12 - i * 0.1], [s * 0.3, -1, 0], [s * 0.1, -0.6, -0.75], 0.18, 0.034, { lift: 0.3 }); // belly
    for (let i = 0; i < 9; i += 1) stick(h, P([s * 0.14, 0.9, 1.08 - (i % 2) * 0.04]), [s * 1, 0.42 - i * 0.17, -0.25 + about(0.1)], [s * 0.6, 0.05 - i * 0.12, -0.75], 0.27, 0.038, { bone: 'Head' }); // cheeks
    for (let i = 0; i < 3; i += 1) stick(j, P([s * 0.03, 0.775, 1.14 + i * 0.06]), [s * (0.7 - i * 0.2), -1, 0], [s * 0.15, -0.8, -0.35], 0.14, 0.03, { bone: 'Jaw' }); // chin
    for (let i = 0; i < 3; i += 1) stick(h, P([s * (0.1 + i * 0.05), 1.0, 1.2 - i * 0.05]), [s * 0.4, 1, 0.3], [s * 0.35, 0.35, -0.85], 0.17, 0.03, { bone: 'Head', lift: 0.05 }); // back from the brow
  }
  for (let i = 0; i < 7; i += 1) stick(h, P([about(0.05), 1.0, 1.12 - i * 0.045]), [about(0.35), 1, 0.05], [about(0.3), 0.5, -0.85], 0.2, 0.034, { bone: 'Head' }); // between the ears
  // The tail: strands along it, the ones on the back of the bend stand off
  tail.slice(1).forEach((p, i) => { const q = tail[i]; const way = norm(add(p, q, -1)); const side = norm(cross(way, [1, 0, 0.001])); const over = cross(side, way); for (let n = 0; n < 11; n += 1) { const f = (n + (i % 2) * 0.5) / 11 * Math.PI * 2; const out = add(over.map((v) => v * Math.cos(f)), side, Math.sin(f)); const back = clamp(-Math.sin(f)); stick(c, mix(q, p, r()), out, add(way, out, 0.12 + back * 0.4), 0.2 + back * 0.1, 0.036, { bone: `Tail${i + 1}`, lift: 0.05 + back * 0.25 }); } });
  for (let n = 0; n < 9; n += 1) { const f = n / 9 * Math.PI * 2; const [end, was] = [tail.at(-1), tail.at(-2)]; const way = norm(add(end, was, -1)); tuft(fur, c, add(end, way, -0.05), norm([way[0] + Math.cos(f) * 0.22, way[1] + Math.sin(f) * 0.22 - 0.1, way[2] + about(0.15)]), 0.3 + about(0.06), 0.042, { tip: EDGE, bone: 'Tail6', tone, sides: 5, point: 1.05, lift: 0, sink: 0 }); }
  console.log('Street Cat', save(`${OUT}streetcat.glb`, 'StreetCat', join(body, head, jaw, fur), bones), `flesh ${body.pos.length + head.pos.length + jaw.pos.length} points, fur ${fur.pos.length}`);
}

/* ---------- The Moose ---------- */

function moose() {
  const [COAT, BACK, EDGE, LEG, NOSE, HOOF, DARK] = [0x33231c, 0x453026, 0x6d5140, 0x231914, 0x4b382f, 0x1d1a1a, 0x130d0b].map(hex);
  const bones = [['Body', null, [0, 1.22, -0.2]], ['Chest', 'Body', [0, 1.3, 0.24]], ['Hips', 'Body', [0, 1.22, -0.66]], ['Neck', 'Chest', [0, 1.42, 0.62]], ['Head', 'Neck', [0, 1.38, 1.0]], ['Jaw', 'Head', [0, 1.14, 1.12]]];
  const legs = {}; for (const [s, n] of [[-1, 'L'], [1, 'R']]) {
    legs[n] = { arm: [s * 0.34, 1.12, 0.42], fore: [s * 0.36, 0.66, 0.34], wrist: [s * 0.36, 0.2, 0.42], thigh: [s * 0.28, 1.14, -0.7], shin: [s * 0.32, 0.72, -0.5], hock: [s * 0.31, 0.36, -0.92] };
    const l = legs[n]; bones.push([`Arm${n}`, 'Chest', l.arm], [`Fore${n}`, `Arm${n}`, l.fore], [`Paw${n}`, `Fore${n}`, l.wrist], [`Thigh${n}`, 'Hips', l.thigh], [`Shin${n}`, `Thigh${n}`, l.shin], [`Hock${n}`, `Shin${n}`, l.hock]);
  }
  bones.push(['Bell', 'Jaw', [0, 1.02, 1.1]], ['Tail1', 'Hips', [0, 1.36, -1.06]]);
  const c = new Clay(); const own = (bone, more = {}) => ({ bone, color: COAT, ...more });
  // All of the weight is in front: a hump of shoulders, a chest like a door, and behind it hardly anything
  c.ball([0, 1.22, 0.3], [0.42, 0.52, 0.46], own('Chest')).ball([0, 1.66, 0.3], [0.21, 0.27, 0.36], own('Chest', { k: 0.18, color: BACK })).ball([0, 1.2, -0.12], [0.345, 0.4, 0.46], own('Body', { k: 0.18 })).ball([0, 1.24, -0.62], [0.315, 0.34, 0.38], own('Hips', { k: 0.18 })).limb([[0, 1.6, 0.05, 0.15], [0, 1.5, -0.3, 0.1], [0, 1.46, -0.7, 0.12], [0, 1.36, -1.0, 0.1]], { bones: ['Chest', 'Body', 'Hips'], color: BACK, k: 0.14 });
  c.limb([[0, 1.4, 0.45, 0.4], [0, 1.38, 0.8, 0.31], [0, 1.36, 1.02, 0.25]], { bones: ['Neck', 'Head'], color: COAT, k: 0.18 }).ball([0, 1.05, 0.62], [0.27, 0.34, 0.3], own('Neck', { k: 0.16 }));
  c.both((s, n) => { const l = legs[n]; const at = (p, r) => [...p, r];
    c.ball([s * 0.29, 1.32, 0.36], [0.21, 0.4, 0.31], own(`Arm${n}`, { k: 0.16, turn: [0.2, 0, s * 0.14] })).limb([[s * 0.32, 1.08, 0.42, 0.24], at(l.fore, 0.165)], own(`Arm${n}`, { k: 0.12 }));
    c.limb([at(l.fore, 0.165), [s * 0.36, 0.44, 0.38, 0.118], at(l.wrist, 0.108)], own(`Fore${n}`, { k: 0.05, color: LEG }));
    c.ball([s * 0.26, 1.14, -0.68], [0.22, 0.37, 0.35], own(`Thigh${n}`, { k: 0.14, turn: [-0.3, 0, 0] })).limb([[s * 0.3, 0.96, -0.62, 0.2], at(l.shin, 0.145)], own(`Thigh${n}`, { k: 0.1 })); c.limb([at(l.shin, 0.145), [s * 0.315, 0.54, -0.72, 0.105], at(l.hock, 0.088)], own(`Shin${n}`, { k: 0.05, color: LEG })); c.limb([at(l.hock, 0.09), [s * 0.31, 0.18, -0.86, 0.082]], own(`Hock${n}`, { k: 0.03, color: LEG }));
    for (const [bone, z, y] of [[`Paw${n}`, 0.5, 0.2], [`Hock${n}`, -0.8, 0.18]]) for (const t of [-1, 1]) c.limb([[s * (bone[0] === 'P' ? 0.36 : 0.31) + t * 0.05, y, z - 0.06, 0.082], [s * (bone[0] === 'P' ? 0.36 : 0.31) + t * 0.07, 0.07, z + 0.06, 0.098]], { bone, color: HOOF, k: t < 0 ? 0.03 : 0.012, flat: [0.82, 1, 1] }); // two toes, split
  });
  for (const s of [-1, 1]) c.ball([s * 0.36, -0.12, 0.52], [0.4, 0.12, 0.5], { cut: true, k: 0.01 }).ball([s * 0.31, -0.12, -0.78], [0.4, 0.12, 0.5], { cut: true, k: 0.01 }); // the hooves are flat below

  // The head: long, with a nose too big for it, and a brow like a ledge
  const h = new Clay(); const H = (more = {}) => ({ bone: 'Head', color: COAT, ...more });
  h.ball([0, 1.42, 1.08], [0.25, 0.235, 0.27], H()).limb([[0, 1.4, 1.1, 0.215], [0, 1.27, 1.42, 0.165], [0, 1.15, 1.66, 0.165]], H({ k: 0.12, flat: [0.94, 1, 1] })).ball([0, 1.1, 1.72], [0.19, 0.17, 0.2], H({ k: 0.1, color: NOSE })).ball([0, 1.0, 1.7], [0.165, 0.1, 0.17], H({ k: 0.08, color: NOSE }));
  h.both((s) => { h.limb([[s * 0.05, 1.47, 1.33, 0.05], [s * 0.17, 1.535, 1.25, 0.07], [s * 0.25, 1.52, 1.12, 0.05]], H({ k: 0.08, color: BACK })).ball([s * 0.105, 1.15, 1.85], [0.055, 0.045, 0.06], { cut: true, k: 0.035 }).ball([s * 0.17, 1.27, 1.2], [0.11, 0.14, 0.2], H({ k: 0.1 })); h.limb([[s * 0.21, 1.5, 0.98, 0.05], [s * 0.36, 1.5, 0.9, 0.062], [s * 0.5, 1.46, 0.84, 0.012]], H({ k: 0.04, flat: [1, 0.6, 1] })); });
  const j = new Clay(); j.limb([[0, 1.12, 1.16, 0.12], [0, 1.02, 1.42, 0.1], [0, 0.95, 1.62, 0.1]], { bone: 'Jaw', color: NOSE, k: 0.05, flat: [1.1, 0.75, 1] });

  const tone = (p, n, col) => mix(mix(col, EDGE, clamp(n[1] - 0.2) * 0.32 + clamp(p[1] - 1.5) * 0.22), DARK, clamp(-n[1] - 0.2) * 0.4);
  const body = skin(c, 0.052, { tone, soft: 0.08 }); const head = skin(h, 0.036, { tone, dark: 0.8 }); const jaw = skin(j, 0.036, { tone, dark: 0.6 });
  const fur = join(); const r = dice(11); const about = (v) => (r() - 0.5) * 2 * v; const stick = (clay, from, way, lie, long, wide, more = {}) => tuft(fur, clay, clay.land(from, way), norm([lie[0] + about(0.24), lie[1] + about(0.18), lie[2] + about(0.24)]), long * (0.7 + r() * 0.65), wide * (0.8 + r() * 0.45), { tip: EDGE, tone, sides: 5, rings: 4, lift: 0.22, flat: 0.5, ...more });
  for (let i = 0; i < 26; i += 1) { const z = 0.86 - i * 0.068; const high = 0.24 + 0.2 * Math.exp(-(((z - 0.3) / 0.34) ** 2)); stick(c, [((i % 3) - 1) * 0.06, 1.25, z], [((i % 3) - 1) * 0.16, 1, 0.02], [((i % 3) - 1) * 0.2, 0.62, -0.85], high, 0.062, { bend: [0, -0.25, -0.3] }); } // over the hump and down the back
  for (const s of [-1, 1]) {
    for (let row = 0; row < 5; row += 1) for (let i = 0; i < 10; i += 1) { const f = -1.4 + i * 0.29 + (row % 2) * 0.14; stick(c, [0, 1.32 - row * 0.02, 0.92 - row * 0.13], [s * Math.cos(f), Math.sin(f), 0.12], [s * 0.35 * Math.cos(f), -0.6 + Math.sin(f) * 0.3, -0.55], 0.36 + row * 0.02, 0.062, { bend: [0, -0.5, 0.05] }); } // the mane
    for (let i = 0; i < 18; i += 1) stick(c, [s * 0.05 * (i % 5), 1.08 - Math.floor(i / 5) * 0.09, 0.62], [s * 0.2 * (i % 5), -0.4 - Math.floor(i / 5) * 0.2, 0.85], [s * 0.08, -0.96, 0.1], 0.46, 0.06, { bend: [0, -0.3, -0.25] }); // and the beard on the chest
    for (let i = 0; i < 18; i += 1) stick(c, [s * 0.2, 1.46 - (i % 6) * 0.085, 0.4 - Math.floor(i / 6) * 0.14], [s * 1, 0.4 - (i % 6) * 0.13, 0.2 - Math.floor(i / 6) * 0.3], [s * 0.12, -0.7, -0.65], 0.32, 0.06); // shoulders
    for (let i = 0; i < 9; i += 1) stick(c, [s * 0.35, 0.84 - i * 0.05, 0.36], [s * (0.5 + about(0.6)), 0, -1], [s * 0.1, -0.9, -0.4], 0.25, 0.05); // elbows
    for (let i = 0; i < 16; i += 1) stick(c, [s * 0.1, 1.2, 0.04 - (i % 8) * 0.095], [s * 1, i > 7 ? 0.35 : -0.42, 0], [s * 0.06, -0.62, -0.75], 0.25, 0.052); // flanks
    for (let i = 0; i < 18; i += 1) stick(c, [s * 0.24, 1.24 - (i % 6) * 0.08, -0.6 - Math.floor(i / 6) * 0.09], [s * 1, 0.4 - (i % 6) * 0.15, 0.25 - Math.floor(i / 6) * 0.6], [s * 0.06, -0.7, -0.7], 0.27, 0.055); // thighs
    for (let i = 0; i < 5; i += 1) stick(c, [s * 0.31, 0.5 - i * 0.045, -0.8], [s * about(0.6), 0, -1], [0, -0.95, -0.3], 0.18, 0.045); // hocks
    for (let i = 0; i < 9; i += 1) stick(h, [s * 0.14, 1.4 - (i % 5) * 0.055, 1.1 - (i > 4 ? 0.07 : 0)], [s * 1, 0.15 - (i % 5) * 0.2, -0.2], [s * 0.35, -0.6, -0.6], 0.24, 0.05, { bone: 'Head' }); // cheeks
  }
  for (let i = 0; i < 14; i += 1) { const f = i / 14 * Math.PI * 2; tuft(fur, j, [Math.cos(f) * 0.07, 1.03, 1.12 + Math.sin(f) * 0.1], norm([Math.cos(f) * 0.22, -1, Math.sin(f) * 0.2]), 0.48 + about(0.12), 0.055, { tip: EDGE, bone: 'Bell', tone, lift: 0, sink: 0, sides: 5 }); } // what hangs from a moose's chin
  for (let i = 0; i < 7; i += 1) tuft(fur, c, [about(0.04), 1.34, -1.04], norm([about(0.3), -0.45, -1]), 0.3, 0.05, { tip: EDGE, bone: 'Tail1', tone });
  console.log('The Moose', save(`${OUT}moose.glb`, 'Moose', join(body, head, jaw, fur), bones), `flesh ${body.pos.length + head.pos.length + jaw.pos.length} points, fur ${fur.pos.length}`);
}

if (!which || which === 'cat') cat();
if (!which || which === 'moose') moose();
