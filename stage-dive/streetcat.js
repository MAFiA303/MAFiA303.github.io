// The Street Cat, Jassmin's boss: one of the black cats nobody owns. It never stands up straight: chin low between its
// shoulders, one gold eye on you, and Jassmin's red polish on its claws. Dust, a torn ear, a scar where the other eye was.
// It frightens by how low it goes before it jumps, and by how long it gets when it does.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { strand } from './jassmin.js?v=2';
import { fetchBeast, makeLeg, keepUp, footfall, glowDot, mix, clamp } from './beast.js?v=2';

const PI = Math.PI; const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const [NOSE, PINK, GUM, BONE, SCAR, POLISH, EAR, LID] = [0x2a1c22, 0x7a2a34, 0x8e1f2e, 0xe9dcbc, 0xa03a42, 0xd00e2c, 0x1b1722, 0x231e2c];
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; }; const weld = (...l) => mergeGeometries(l.flat().map(plain));
const horn = (points, r, n = 9) => strand(points, r, r, { n, steps: 10, face: v3(1, 0, 0.02) });

export async function makeStreetCat(steps) {
  const beast = await fetchBeast('./assets/streetcat.glb?v=1', steps, { shine: 0x574d80, behind: 0.3 }); const { root, den, bones, home, bristle, put, toon, flash } = beast; const wet = new THREE.MeshPhongMaterial({ color: POLISH, emissive: POLISH, emissiveIntensity: 0.4, specular: 0x8a5a60, shininess: 90 });
  const P = (x, y, z) => [x * 1.2, 0.95 + (y - 0.95) * 1.2, 0.79 + (z - 0.92) * 1.2]; // the measure the head was sculpted in

  // One whole ear, and one that lost a fight. They lie back when it is angry
  const ears = [-1, 1].map((s) => {
    const shape = new THREE.Shape(); if (s < 0) { shape.moveTo(-0.15, -0.06); shape.quadraticCurveTo(-0.14, 0.17, -0.03, 0.38); shape.quadraticCurveTo(0.09, 0.2, 0.15, -0.06); } else { shape.moveTo(-0.15, -0.06); shape.quadraticCurveTo(-0.13, 0.12, -0.06, 0.29); shape.lineTo(-0.02, 0.17); shape.lineTo(0.035, 0.27); shape.lineTo(0.05, 0.12); shape.lineTo(0.12, 0.13); shape.lineTo(0.15, -0.06); }
    const cup = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) p.setZ(i, p.getZ(i) - Math.abs(p.getX(i)) ** 1.5 * 0.9 - Math.max(0, p.getY(i)) ** 2 * 0.5); g.computeVertexNormals(); return g.translate(home.Head.x, home.Head.y, home.Head.z); }; const e = new THREE.Group(); e.position.set(...P(s * 0.17, 1.115, 1.02)).sub(home.Head); e.rotation.order = 'ZYX'; bones.Head.add(e);
    for (const m of [put('Head', cup(new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelSize: 0.012, bevelThickness: 0.014, bevelSegments: 2, curveSegments: 9 })), toon(EAR, 0.3)), put('Head', cup(new THREE.ShapeGeometry(shape, 9).scale(0.66, 0.74, 1).translate(0, 0.012, 0.062)), toon(PINK, 0.3), false)]) { const o = m.parent.children[m.parent.children.indexOf(m) + 1]; e.add(m); if (o?.userData.isOutline) e.add(o); } e.userData.s = s; return e;
  });

  // The eye that works: gold, a slit, and the brow cuts off the top of it
  const gold = new THREE.MeshBasicMaterial({ color: 0xffb21e, toneMapped: false }); const black = new THREE.MeshBasicMaterial({ color: 0x050304 }); const eye = new THREE.Group(); eye.position.set(...P(-0.14, 0.96, 1.315)).sub(home.Head); eye.rotation.set(-0.05, -0.42, 0.3); bones.Head.add(eye);
  const lens = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12).scale(0.13, 0.088, 0.055), gold); const slit = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 10).scale(0.021, 0.08, 0.02).translate(0.012, -0.004, 0.045), black); const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 8, 26).scale(0.132, 0.09, 0.05), black); const lid = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 8, 0, PI * 2, 0, PI * 0.5).scale(0.15, 0.108, 0.082), toon(LID, 0.3)); eye.add(lens, slit, rim, lid);
  const glare = glowDot(0xff9a1a, 0.5); glare.position.z = 0.09; eye.add(glare);
  // The eye that does not: shut for good, two cuts across it
  put('Head', horn([P(0.05, 0.955, 1.375), P(0.13, 0.938, 1.352), P(0.215, 0.968, 1.27)], [0.006, 0.013, 0.005], 7), black, false); put('Head', weld(horn([P(0.085, 1.075, 1.33), P(0.13, 0.985, 1.375), P(0.175, 0.885, 1.33)], [0.005, 0.014, 0.004], 7), horn([P(0.2, 1.05, 1.27), P(0.14, 0.98, 1.362), P(0.075, 0.9, 1.395)], [0.004, 0.012, 0.004], 7)), toon(SCAR, 0.4), false);

  // Mouth: gums, fangs above and below, whiskers with one broken
  put('Head', plain(new THREE.SphereGeometry(1, 14, 8).scale(0.115, 0.045, 0.17).translate(...P(0, 0.822, 1.3))), toon(GUM, 0.3), false); put('Head', weld(...[-1, 1].map((s) => horn([P(s * 0.062, 0.835, 1.405), P(s * 0.066, 0.79, 1.415), P(s * 0.06, 0.735, 1.398)], [0.022, 0.017, 0.002])), ...[-0.03, -0.01, 0.01, 0.03].map((x) => horn([P(x, 0.835, 1.43), P(x, 0.815, 1.435)], [0.009, 0.004], 6))), toon(BONE, 0.35), false);
  put('Jaw', weld(...[-1, 1].map((s) => horn([P(s * 0.05, 0.785, 1.37), P(s * 0.053, 0.815, 1.382), P(s * 0.05, 0.85, 1.376)], [0.016, 0.012, 0.002]))), toon(BONE, 0.35), false); put('Jaw', plain(new THREE.SphereGeometry(1, 12, 8).scale(0.058, 0.018, 0.13).translate(...P(0, 0.803, 1.25))), toon(PINK, 0.35), false);
  put('Head', plain(new THREE.SphereGeometry(1, 12, 8).scale(0.045, 0.03, 0.026).translate(...P(0, 0.915, 1.468))), toon(NOSE, 0.3), false);
  put('Head', weld(...[-1, 1].flatMap((s) => [0, 1, 2].map((i) => horn([P(s * 0.1, 0.872 - i * 0.018, 1.4), P(s * 0.26, 0.9 - i * 0.045 + (s > 0 && i === 1 ? 0.07 : 0), 1.4), P(s * (s > 0 && i === 1 ? 0.3 : 0.46), 0.86 - i * 0.075 - (s > 0 && i === 1 ? 0.09 : 0), 1.3)], [0.0055, 0.004, 0.001], 4)))), new THREE.MeshBasicMaterial({ color: 0x8f8898 }), false);

  // Claws in her red
  const claws = {}; for (const [n, s] of [['L', -1], ['R', 1]]) {
    const front = [[-0.145, 0.735], [-0.05, 0.81], [0.05, 0.81], [0.145, 0.735]].map(([t, z]) => horn([[s * 0.32 + t, 0.115, z - 0.03], [s * 0.32 + t * 1.12, 0.165, z + 0.1], [s * 0.32 + t * 1.2, 0.125, z + 0.2], [s * 0.32 + t * 1.24, 0.012, z + 0.255]], [0.046, 0.043, 0.03, 0.003])); const back = [-0.075, 0, 0.075].map((t) => horn([[s * 0.265 + t, 0.075, -0.385 - Math.abs(t) * 0.5], [s * 0.265 + t * 1.1, 0.1, -0.3 - Math.abs(t) * 0.5], [s * 0.265 + t * 1.15, 0.012, -0.21 - Math.abs(t) * 0.5]], [0.032, 0.027, 0.003]));
    claws[n] = put(`Paw${n}`, weld(front), wet); put(`Hock${n}`, weld(back), wet);
  }

  /* ---------- How it moves ---------- */

  const legs = {}; for (const [n, s] of [['L', -1], ['R', 1]]) { legs[`F${n}`] = makeLeg(beast, [`Arm${n}`, `Fore${n}`, `Paw${n}`], [s * 0.31, 0, 0.72], -1); legs[`B${n}`] = makeLeg(beast, [`Thigh${n}`, `Shin${n}`, `Hock${n}`], [s * 0.265, 0, -0.34], 1); }
  const snout = v3(0, -0.24, 0.5); const now = { low: 0, air: 0, rake: 0, roar: 0, run: 0 }; const ends = [v3(), v3()]; let last = 0;
  const update = (t, { jaw = 0, hit = 0, how = {} } = {}) => {
    const { pull: drawn = 0, blow = 0, which = 0, big = false, wind = 0, go = 0, stride = 0, roar = 0, leap = false, rake = 0, air = false, vy = 0, stun = 0, face = 1, still = false } = how || {}; const pull = wind ? 0 : drawn; const beat = still ? 0 : t; const dt = clamp(t - last, 0, 0.1); last = t; const soon = (k, want, fast) => { now[k] += (want - now[k]) * (still ? 1 : 1 - Math.exp(-dt * fast)); return now[k]; };
    flash(hit); const low = soon('low', wind, 26); const fly = soon('air', leap ? 1 : 0, 30); const hang = soon('rake', rake ? 1 : 0, 26); const hiss = soon('roar', roar, 14); const run = soon('run', air || leap ? 0 : go * (1 - blow), 16); const up = big ? pull * (1 - blow) : 0; const down = big ? blow : 0; const swipe = big ? 0 : blow; const near = face > 0 ? 'L' : 'R'; const side = which < 0 ? (near === 'L' ? 'R' : 'L') : near; const sgn = side === 'L' ? -1 : 1;
    const stalk = 1 - Math.max(low, up, down, swipe, hang, fly, hiss * 0.4, run * 0.5); // nothing to do yet but look at you: the head goes low, one paw is already on its way
    const breath = Math.sin(beat * 2.1); const wag = low * Math.sin(beat * 25) * 0.055; const bound = Math.sin(stride + 0.6) * run; const nose = air || leap ? clamp(vy * 0.055, -0.3, 0.42) : 0;
    // The body: sinks before it jumps, gets long when it does, rears up for the heavy blows
    bones.Body.position.set(home.Body.x + wag + Math.sin(beat * 0.9) * 0.025 * (1 - run), home.Body.y - low * 0.42 + up * 0.34 + hang * 0.42 + hiss * 0.1 - down * 0.2 - swipe * 0.12 + Math.abs(bound) * 0.07 + breath * 0.012 + fly * 0.08, home.Body.z - low * 0.36 - pull * 0.2 * (1 - blow) + swipe * (side === near ? 0.52 : 0.86) + down * 0.9 + hang * 0.1 + fly * 0.1);
    bones.Body.rotation.set(low * 0.05 - up * 0.72 - hang * 0.86 + down * 0.2 + swipe * 0.05 + nose + bound * 0.12 - stun * 0.22, wag * 0.6 + sgn * swipe * -0.1, 0);
    bones.Chest.rotation.set(-low * 0.06 + hiss * 0.34 - fly * 0.12 - bound * 0.16 + breath * 0.008, sgn * (pull * 0.3 * (1 - blow) - swipe * 0.42) * (big ? 0 : 1), sgn * swipe * 0.1); bones.Hips.rotation.set(-low * 0.2 - hiss * 0.42 + fly * 0.2 + bound * 0.26, wag * 1.6, wag * 1.4);
    bones.Neck.rotation.set(stalk * 0.2 + low * 0.06 + up * 0.55 + hang * 0.62 - down * 0.18 - fly * 0.28 - nose * 0.7 + hiss * 0.02 + swipe * 0.1 + breath * 0.02 + stun * 0.3, Math.sin(beat * 0.7) * 0.1 * (1 - low) * (1 - blow) * (1 - fly) - sgn * swipe * 0.22, 0); bones.Head.rotation.set(stalk * -0.14 + up * 0.3 + hang * 0.34 - fly * 0.12 - swipe * 0.06 + hiss * -0.1 + low * -0.06, sgn * swipe * 0.12 + stun * 0.4, Math.sin(beat * 0.55) * 0.05 + stun * 0.25);
    bones.Jaw.rotation.x = 0.14 + jaw * 0.62 + hiss * 0.12; bristle.value = 0.02 + breath * 0.006 + hiss * 0.13 + low * 0.05 + pull * 0.05 + fly * 0.03;
    const flat = Math.max(low, hiss, blow * 0.8, fly); for (const e of ears) { const s = e.userData.s; e.rotation.set(-0.32 - flat * 0.55, s * (0.36 + flat * 0.35), -s * (0.42 + flat * 0.42) + (Math.sin(beat * 1.6 + s) > 0.97 ? s * 0.2 : 0)); }
    slit.scale.x = 1 + (low + hiss) * 1.7; lid.rotation.x = -0.42 + low * 0.16 - hiss * 0.3; const glow = 0.3 + breath * 0.04 + Math.max(low, blow, hiss, fly) * 0.45; glare.material.opacity = glow; glare.scale.setScalar(0.4 + Math.max(low, blow, hiss, fly) * 0.45);
    den.updateMatrixWorld(true); if (!air && !leap) keepUp(beast, snout, 0.34);

    // The paws: planted, running, tucked up, stretched out, or on their way to somebody
    for (const [name, leg] of Object.entries(legs)) {
      const front = name[0] === 'F'; const s = name[1] === 'L' ? -1 : 1; const [x0, , z0] = leg.toe; let [x, y, z, p] = [x0 * (1 + low * 0.12 + hiss * 0.3), 0, z0 + (front ? low * 0.02 + hiss * 0.12 + stalk * (s === (near === 'L' ? -1 : 1) ? 0.16 : -0.08) : low * 0.16 + (swipe * 0.5 + down * 0.62)), front ? 0 : swipe * 0.8 + down * 0.85 + low * 0.1];
      if (run > 0.01) { const [fz, fy, fp] = footfall(stride / (PI * 2) + (front ? 0.52 : 0) + (s > 0 ? 0.12 : 0), front ? 0.44 : 0.46, front ? 0.3 : 0.24); z = mix(z, z0 + fz, run); y = mix(y, fy, run); p = mix(p, fp, run); }
      const tuck = air && !leap && !blow ? 1 : 0; if (tuck) { y = front ? 0.42 : 0.3; z = z0 + (front ? 0.02 : 0.08); p = 0.7; }
      if (fly > 0.01) { const [a, b, c, d] = front ? [s * 0.24, 1.02 - nose * 0.5 + (s < 0 ? 0.1 : 0), 1.62, -0.35] : [s * 0.22, 0.52 + nose * 1.1, -1.62, 1.35]; x = mix(x, a, fly); y = mix(y, b, fly); z = mix(z, c, fly); p = mix(p, d, fly); }
      if (front && hang > 0.01) { const c = Math.sin((rake / 8) * PI * 2) * s; x = mix(x, s * 0.2, hang); y = mix(y, 1.42 + c * 0.42, hang); z = mix(z, 1.02 - Math.abs(c) * 0.06 + (c < 0 ? 0.12 : 0), hang); p = mix(p, 0.2 - c * 0.5, hang); }
      if (front && big) { x = mix(x, s * 0.36, Math.max(up, down)); y = mix(mix(y, 1.72, up), 0.02, down); z = mix(mix(z, 0.62, up), 2.3, down); p = mix(mix(p, -0.5, up), 0.12, down); }
      if (front && !big && s === sgn && (pull || blow)) { const k = pull * (1 - blow); x = mix(mix(x, s * 0.62, k), s * (side === near ? -0.06 : 0.26), blow); y = mix(mix(y, 1.36, k), 0.8 + Math.sin(blow * PI) * 0.45, blow); z = mix(mix(z, 0.5, k), 2.1, blow); p = mix(mix(p, -0.7, k), 0.35, blow); }
      leg.place(x, y, z, p);
    }
    const spread = Math.max(low * 0.5, pull * 0.7, blow, hiss, fly, hang); for (const n of ['L', 'R']) claws[n].scale.set(1, 1, 1 + spread * 0.16);
    // The tail says what it is up to
    for (let i = 1; i <= 6; i += 1) { const k = i / 6; bones[`Tail${i}`].rotation.set((i > 1 ? -0.1 : 0.05) * low - (i > 2 ? 0.36 : 0.12) * Math.max(fly, blow * 0.7, run * 0.55) + Math.sin(beat * 1.3 - i * 0.6) * 0.05 + hiss * (i < 3 ? -0.3 : 0.06), Math.sin(beat * (1.5 + low * 7) - i * 0.75) * (0.07 + k * 0.17 + low * k * 0.2) * (1 - fly * 0.7), 0); bones[`Tail${i}`].scale.setScalar(i === 1 ? 1 + hiss * 0.35 : 1); }
    root.updateMatrixWorld(true); const paw = bones[`Paw${side}`]; ends[0].set(0, -0.05, 0.62).applyMatrix4(paw.matrixWorld); ends[1].set(0, 0.05, -0.1).applyMatrix4(paw.matrixWorld);
  };
  return { root, bones: {}, mats: [], look: { update, tip: (a, c) => { a.copy(ends[0]); c.copy(ends[1]); } } };
}
