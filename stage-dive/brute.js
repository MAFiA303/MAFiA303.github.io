// The Orange Brute, Hazza3's boss: what is left when he gets angry. The puffer jacket has burst, its feathers are in the air and its cuffs
// hang on his wrists; the beanie is far too small now; hair and scarf he still has. He frightens by how heavy everything about him
// is, and by a face that is nothing but bone: two small lights far back in the sockets, and teeth that no lip covers.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { knit } from './adi.js?v=3';
import { shiny, grid } from './bursheh.js?v=3';
import { sheet, weave, tassel } from './hazza3.js?v=1';
import { fetchBeast, makeLeg, footfall, glowDot, mix, clamp, ease } from './beast.js?v=4';

const PI = Math.PI; const v3 = (x, y, z) => new THREE.Vector3(x, y, z); const out = (k) => 1 - (1 - k) ** 3;
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; }; const weld = (...l) => mergeGeometries(l.flat().map(plain));
const [TOOTH, WOOL, DOWN, LEATHER, STEEL, FIRE] = [0xb9a274, 0x232429, 0xe8e4da, 0x1c1614, 0xb9c0c9, 0xffc65a];

export async function makeBrute(steps) {
  const beast = await fetchBeast('./assets/brute.glb?v=1', steps, { shine: 0xb0501a, line: 0.0125 }); const { root, den, bones, home, put, toon, flash } = beast;

  // Teeth: long, yellowed, with gaps, the corner ones longer
  const row = (many, y, high, up) => Array.from({ length: many }, (_, i) => { const x = (i - (many - 1) / 2) * 0.0192; const corner = i === 1 || i === many - 2; const long = high * (corner ? 1.34 : 0.86 + ((i * 5) % 3) * 0.1); return new THREE.CapsuleGeometry(0.0084, long, 3, 7).scale(1, 1, 0.72).rotateX(up ? 0.1 : -0.12).rotateZ(x * (up ? 1.1 : -1.1)).translate(x, y - (up ? 1 : -1) * long * 0.42, 0.486 - x * x * 7.5 - (up ? 0 : 0.012)); });
  const ivory = toon(TOOTH, 0.06); put('Head', weld(row(8, 1.594, 0.032, true)), ivory, false); put('Jaw', weld(row(7, 1.514, 0.026, false)), ivory, false);
  // Far back in the sockets: two small lights
  const ember = new THREE.MeshBasicMaterial({ color: FIRE, toneMapped: false }); put('Head', weld(...[-1, 1].map((s) => new THREE.SphereGeometry(0.0125, 10, 8).translate(s * 0.061, 1.687, 0.446))), ember, false);
  const glares = [-1, 1].map((s) => { const g = glowDot(0xff7a1a, 0.1); g.position.set(s * 0.061, 1.687, 0.47).sub(home.Head); bones.Head.add(g); return g; }); const breath = Array.from({ length: 6 }, (_, i) => { const p = glowDot(0xffc9a0, 0.16); bones.Head.add(p); p.userData.lag = i / 6; return p; });
  // The beanie sits on top of his skull like an egg cup
  put('Head', weld(knit([[0.143, 0], [0.156, 0.008], [0.16, 0.05], [0.148, 0.062]], 22, 0.006), knit([[0.15, 0.052], [0.15, 0.09], [0.128, 0.142], [0.084, 0.178], [0.03, 0.192], [0.001, 0.194]], 22, 0.005)).rotateX(-0.2).rotateZ(0.09).translate(0, 1.814, 0.262), toon(WOOL, 0.1));

  // What is left of the jacket: two fat rolls on either wrist, torn open above, with the down coming out
  const nylon = shiny(steps, 'nylon', 0x131418, 1.15); const fluff = toon(DOWN, 0.3); const down = [];
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const [a, b] = [home[`Fore${n}`], home[`Paw${n}`]]; const d = b.clone().sub(a); const u = v3().crossVectors(d, v3(0, 0, 1)).normalize(); const w = v3().crossVectors(u, d).normalize();
    const cuff = grid(15, 30, (q, k) => { const f = k * PI * 2; const fat = Math.sqrt(Math.abs(Math.sin(q * 2 * PI))); const tear = q < 0.07 ? Math.sin(f * 5 + s) * 0.05 + Math.sin(f * 11) * 0.03 : 0; const r = mix(0.142, 0.116, q) + fat * 0.034 + (q < 0.07 ? 0.022 : 0); return a.clone().addScaledVector(d, mix(0.56, 1.0, q) + tear).addScaledVector(u, Math.cos(f) * r).addScaledVector(w, -Math.sin(f) * r); });
    put(`Fore${n}`, cuff, nylon); for (let i = 0; i < 9; i += 1) { const f = (i / 9) * PI * 2 + s; const at = a.clone().addScaledVector(d, 0.55 + Math.sin(f * 5 + s) * 0.05).addScaledVector(u, Math.cos(f) * 0.15).addScaledVector(w, -Math.sin(f) * 0.15); down.push([`Fore${n}`, new THREE.SphereGeometry(0.02 + (i % 3) * 0.007, 7, 5).translate(at.x, at.y, at.z)]); }
  }
  for (const n of ['ForeL', 'ForeR']) put(n, weld(down.filter((q) => q[0] === n).map((q) => q[1])), fluff, false);
  put('Body', weld(new THREE.CylinderGeometry(0.262, 0.27, 0.05, 30, 1, true).scale(1, 1, 0.8).translate(0, 1.0, 0.003)), toon(LEATHER, 0.1)); put('Body', new THREE.TorusGeometry(0.032, 0.008, 6, 4).rotateZ(PI / 4).translate(0, 1.0, 0.222), toon(STEEL, 0.25), false);

  // The same scarf, only now it is a small thing round a big neck
  const cloth = new THREE.MeshToonMaterial({ map: weave(), gradientMap: steps, side: THREE.DoubleSide }); cloth.name = 'brute_scarf'; const own = (g, parent, at) => { g.translate(-at.x, -at.y, -at.z); const m = new THREE.Mesh(g, cloth); m.frustumCulled = false; parent.add(m); return m; };
  own(sheet(8, 50, 7, (q, k) => { const a = k * PI * 2 + 0.4; const e = q * PI * 2; const r = 0.215 + Math.cos(e) * 0.05 * (1 + 0.15 * Math.sin(a * 3 + e * 2)); return v3(Math.sin(a) * r * 1.06, 1.545 + Math.sin(e) * 0.05 - Math.cos(a) * 0.07, 0.07 + Math.cos(a) * r * 0.92); }), bones.Chest, home.Chest);
  const ends = [-1, 1].map((s) => { const at = v3(s * 0.13, 1.47, 0.3); const pivot = new THREE.Group(); pivot.position.copy(at).sub(home.Chest); bones.Chest.add(pivot); const place = (q, x) => v3(s * (0.135 + q * 0.02) + x * mix(0.066, 0.086, q), mix(1.49, 0.9 + (s > 0 ? 0.05 : 0), q), mix(0.29, 0.37, ease(clamp(q * 3.4))) - q * 0.05 + Math.sin(x * 5 + q * 3 + s) * 0.01); own(sheet(14, 8, 1, (q, k) => place(q, (0.5 - k) * 2)), pivot, at); const t = new THREE.Mesh(weld([-0.9, -0.45, 0, 0.45, 0.9].map((x) => { const p = place(1, x); return tassel(p.x, p.y, p.z, 0.07); })).translate(-at.x, -at.y, -at.z), fluff); pivot.add(t); return pivot; });

  // Feathers, for the moment when the jacket bursts
  const feather = new THREE.SphereGeometry(1, 7, 5).scale(0.05, 0.012, 0.022); const plumes = Array.from({ length: 16 }, (_, i) => { const m = new THREE.Mesh(feather, fluff); m.visible = false; root.add(m); m.userData = { a: i * 2.4, r: 0.5 + ((i * 7) % 5) * 0.16, h: 0.9 + ((i * 3) % 7) * 0.16, spin: 2 + (i % 4) }; return m; });

  /* ---------- How he moves ---------- */

  const legs = {}; for (const [n, s] of [['L', -1], ['R', 1]]) legs[n] = makeLeg(beast, [`Thigh${n}`, `Shin${n}`, `Hock${n}`], [s * 0.31, 0, 0.12], 1);
  const now = { wind: 0, slam: 0, roar: 0, run: 0, guard: 0 }; let last = 0; let burst = 99;
  const update = (t, { jaw = 0, hit = 0, how = {} } = {}) => {
    const { pull = 0, blow = 0, which = 0, big = false, go = 0, stride = 0, roar = 0, wind = 0, slam = 0, guard = 0, air = false, vy = 0, stun = 0, face: way = 1, still = false } = how || {}; const beat = still ? 0 : t; const dt = clamp(t - last, 0, 0.1); last = t; const soon = (k, want, fast) => { now[k] += (want - now[k]) * (still ? 1 : 1 - Math.exp(-dt * fast)); return now[k]; };
    const drop = ease(clamp((wind - 0.8) / 0.15)); now.slam = Math.max(now.slam, drop); // in the last moment of the warning both fists come down, so that they are on the floor when the wave starts
    flash(hit); const up = Math.max(soon('wind', wind ? 1 : 0, 20), big ? pull * (1 - blow) : 0); const fall = Math.max(soon('slam', Math.max(slam, drop), 46), big ? blow : 0); const bell = soon('roar', roar, 15); const run = soon('run', air ? 0 : go * (1 - Math.max(blow, up)), 16); const shut = soon('guard', guard ? 1 : 0, 20); const lift = up * (1 - fall); const hook = big ? 0 : blow; const back = big ? 0 : pull * (1 - blow); const sgn = (which < 0 ? -1 : 1) * way; const tremble = wind > 0.5 && !still ? Math.sin(t * 74) * 0.02 * wind : 0;
    const breathe = Math.sin(beat * 1.9); const gait = stride * 0.9; const [s1, c1] = [Math.sin(gait), Math.cos(gait)];
    bones.Body.position.set(Math.sin(beat * 0.9) * 0.014 * (1 - run) + tremble, home.Body.y - 0.03 - fall * 0.3 - shut * 0.1 + lift * 0.06 + Math.abs(c1) * 0.06 * run - bell * 0.05 + breathe * 0.008, home.Body.z - back * 0.1 + hook * 0.3 - lift * 0.1 + fall * 0.2);
    bones.Body.rotation.set(0.06 + run * 0.1 + fall * 0.3 - lift * 0.12 + hook * 0.1 + shut * 0.12 - stun * 0.25 - bell * 0.06, sgn * (back * 0.3 - hook * 0.35) + s1 * 0.12 * run, c1 * 0.05 * run);
    bones.Spine.rotation.set(0.05 + fall * 0.36 - lift * 0.22 + hook * 0.08 + shut * 0.14 - bell * 0.1, sgn * (back * 0.3 - hook * 0.4) - s1 * 0.1 * run, 0); bones.Chest.rotation.set(0.06 + fall * 0.3 - lift * 0.28 + hook * 0.06 - bell * 0.24 + breathe * 0.02 + shut * 0.1, sgn * (back * 0.35 - hook * 0.5) - s1 * 0.16 * run, 0); const chest = 1 + breathe * 0.014 + bell * 0.05 + lift * 0.03; bones.Chest.scale.set(chest, 1 + breathe * 0.006, chest);
    bones.Neck.rotation.set(0.02 - fall * 0.5 - hook * 0.1 + lift * 0.1 - bell * 0.25 - run * 0.08 - shut * 0.1 + stun * 0.1, -sgn * (back * 0.5 - hook * 0.7) + Math.sin(beat * 0.63) * 0.16 * (1 - Math.max(blow, lift, fall, shut)), 0); bones.Head.rotation.set(-0.02 - fall * 0.34 + lift * 0.16 - bell * 0.3 + breathe * 0.012 + stun * 0.3, Math.sin(beat * 0.41) * 0.1 * (1 - Math.max(blow, lift, fall)), Math.sin(beat * 0.5) * 0.04 + stun * 0.2); bones.Jaw.rotation.x = 0.02 + jaw * 0.34 + bell * 0.3 + lift * 0.1;
    for (const [n, s] of [['L', -1], ['R', 1]]) {
      const mine = !big && which ? (sgn > 0 ? n === 'L' : n === 'R') : 0; const swing = -s * s1 * 0.5 * run; const b = mine ? back : 0; const h = mine ? hook : 0;
      let x = 0.04 + swing + breathe * 0.02 + b * 0.75 - h * 1.5 + (air ? clamp(vy * 0.08, -0.5, 0.5) - 0.3 : 0); let z = s * (0.02 + Math.abs(breathe) * 0.01 + b * 0.5 - h * 0.34 + (air ? 0.34 : 0)); let y = h * s * -0.3; let e = -0.16 - b * 1.1 - Math.max(0, swing) * 0.6 - (!mine && hook ? 0.5 * hook : 0);
      x = mix(x, -2.75 + tremble * 2, lift); z = mix(z, s * -0.24, lift); e = mix(e, -0.62, lift); x = mix(x, -1.28, fall); z = mix(z, s * -0.3, fall); e = mix(e, -0.05, fall); x = mix(x, -0.3, bell); z = mix(z, s * 0.72, bell); e = mix(e, -1.45, bell); x = mix(x, -1.25, shut); z = mix(z, s * -0.52, shut); e = mix(e, -1.5, shut); x = mix(x, -0.9 + Math.sin(beat * 13 + s) * 0.2, stun); z = mix(z, s * 0.9, stun);
      bones[`Arm${n}`].rotation.set(x, y, z); bones[`Fore${n}`].rotation.set(e, 0, 0); bones[`Paw${n}`].rotation.set(0.1 + lift * 0.3 - fall * 0.5, 0, 0); const grow = 1 + (mine ? hook : fall) * 0.1; bones[`Paw${n}`].scale.setScalar(grow + bell * 0.06);
      bones[`Hair${n}`].rotation.set(0.05 * breathe - run * 0.1 - fall * 0.5 + lift * 0.3 + clamp(vy * 0.03, -0.3, 0.3), 0, s * (0.03 + run * 0.06 + bell * 0.3 + hook * 0.1)); bones[`Hair${n}2`].rotation.set(Math.sin(beat * 2.1 + s) * 0.05 - fall * 0.4 + lift * 0.2, 0, s * bell * 0.3);
    }
    bones.HairB.rotation.set(0.05 + run * 0.3 + bell * 0.5 + lift * 0.4 - fall * 0.6, Math.sin(beat * 1.3) * 0.04, 0); bones.HairB2.rotation.set(Math.sin(beat * 2.3) * 0.05 + run * 0.3 - fall * 0.3, 0, 0); ends.forEach((p, i) => { const s = i ? 1 : -1; p.rotation.set(-0.06 - bones.Body.rotation.x - bones.Spine.rotation.x * 0.8 - Math.max(0, bones.Chest.rotation.x) * 0.5 + Math.sin(beat * 2.6 + s) * 0.04 - run * 0.14, 0, s * (Math.abs(s1) * 0.1 * run + bell * 0.3)); });
    den.updateMatrixWorld(true);
    for (const [n, leg] of Object.entries(legs)) {
      const s = n === 'L' ? -1 : 1; const [x0, , z0] = leg.toe; let [x, y, z, p] = [x0 * (1 + bell * 0.2 + fall * 0.32 + shut * 0.14 + lift * 0.1), 0, z0 + s * way * (0.05 + hook * 0.16 * (sgn > 0 ? -1 : 1)) - fall * 0.02, 0];
      if (run > 0.01) { const [fz, fy, fp] = footfall(gait / (PI * 2) + (s > 0 ? 0.5 : 0), 0.34, 0.2); z = mix(z, z0 + fz, run); y = mix(y, fy, run); p = mix(p, fp, run); } if (air && !fall) { y = s > 0 ? 0.3 : 0.14; z = z0 + (s > 0 ? 0.16 : -0.16); p = 0.5; } leg.place(x, y, z, p);
    }
    const lit = Math.max(wind, fall, hook, bell); for (const g of glares) { g.material.opacity = 0.34 + breathe * 0.06 + lit * 0.3; g.scale.setScalar(0.1 + lit * 0.05); }
    for (const p of breath) { const k = ((still ? 0.3 : t * 0.62) + p.userData.lag) % 1; p.position.set((p.userData.lag - 0.5) * 0.06, -0.08 - k * 0.03 + k * k * 0.14, 0.27 + k * (0.34 + lit * 0.4)); p.scale.setScalar(0.06 + out(k) * (0.22 + lit * 0.16)); p.material.opacity = (1 - k) * (0.07 + lit * 0.1) * Math.min(1, k * 6); }
    if (roar && burst > 4) burst = 0; else if (!roar || burst < 4) burst += dt; for (const m of plumes) { const q = m.userData; const k = burst / 3.2; m.visible = burst < 3.2 && !still; if (!m.visible) continue; const far = q.r * (1 + out(clamp(burst * 2.2)) * 1.5); m.position.set(Math.cos(q.a + burst * 0.3) * far, q.h + out(clamp(burst * 2)) * 0.9 - k * k * 2.2 + Math.sin(burst * 3 + q.a) * 0.06, Math.sin(q.a) * far * 0.5 + 0.5); m.rotation.set(burst * q.spin, q.a, Math.sin(burst * 3 + q.a)); m.scale.setScalar(clamp((1 - k) * 4)); }
  };
  return { root, bones: {}, mats: [], look: { update } }; // no light follows his fists: they are so fast and so big that only splinters of it would be seen
}
