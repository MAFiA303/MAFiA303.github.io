// The Street Cat, Jassmin's boss: one of the black cats nobody owns. Matted coat, dust and dry mud, a torn ear, one eye that
// never opened again, a kink in the tail, and flies. It is made of a cat only: it frightens by its size, by how low it
// goes before it jumps, and by its claws.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { strand } from './jassmin.js?v=1';

const PI = Math.PI; const v3 = (x, y, z) => new THREE.Vector3(x, y, z); const mix = (a, b, k) => a + (b - a) * k; const clamp = (v) => Math.max(0, Math.min(1, v)); const out = (k) => 1 - (1 - k) ** 3;
const [COAT, DUST, MUD, NOSE, PAD, GUM, CLAW, SCAR, EYE] = [0x17151b, 0x5a5048, 0x3b3027, 0x4a3034, 0x5d3c40, 0x9c2c38, 0xe8dfc8, 0x8f5f5c, 0xcfe95a].map((c) => new THREE.Color(c));
// The same dirt every time: a number from 0 to 1 for every place.
const grain = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
const blot = (x, y, z) => (Math.sin(x * 7.3 + 1.3) + Math.sin(y * 6.1 - z * 3.7 + 0.4) + Math.sin(z * 8.9 + x * 4.1)) / 3;
// Colours every point: black fur, dust where it lies on the ground at night, mud towards the paws.
function coat(g, { low = -0.24, dirty = 1, tone = null } = {}) {
  const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); const p = n.attributes.position; const col = new Float32Array(p.count * 3); const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]; if (tone) c.copy(tone); else { c.copy(COAT).multiplyScalar(0.8 + grain(Math.round(x * 30), Math.round(y * 30), Math.round(z * 30)) * 0.5); c.lerp(DUST, clamp((blot(x, y, z) - 0.36) * 4) * 0.5 * dirty); c.lerp(MUD, clamp((low - y) * 6) * 0.75 * dirty); } col.set([c.r, c.g, c.b], i * 3); }
  n.setAttribute('color', new THREE.BufferAttribute(col, 3)); return n;
}
const weld = (...l) => mergeGeometries(l.flat()); const egg = (x, y, z, a, b, c, o) => coat(new THREE.SphereGeometry(1, 22, 16).scale(a, b, c).translate(x, y, z), o); const bar = (points, r, o) => coat(strand(points, r, r, { n: 12, steps: 14, face: v3(1, 0, 0.01) }), o);
// Matted tufts: clumps of fur that stand off the body, all lying towards the tail.
function tufts(list, count, [cx, cy, cz], [a, b, c], long, seed, o) {
  for (let i = 0; i < count; i += 1) {
    const [q, w, e] = [grain(i, seed, 1), grain(i, seed, 2), grain(i, seed, 3)]; const f = q * PI * 2; const y = w * 1.7 - 0.75; const r = Math.sqrt(Math.max(0, 1 - y * y)); const n = v3(Math.cos(f) * r / a, y / b, Math.sin(f) * r / c).normalize(); const lie = n.clone().multiplyScalar(0.55).add(v3(0, -0.35, -0.75)).normalize();
    const g = new THREE.ConeGeometry(0.045 + e * 0.035, long * (0.6 + e * 0.8), 5).scale(1, 1, 0.55); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), lie)); g.translate(cx + Math.cos(f) * r * a * 0.96, cy + y * b * 0.96, cz + Math.sin(f) * r * c * 0.96); list.push(coat(g, o));
  } return list;
}

export function makeStreetCat(steps) {
  const ink = new THREE.MeshBasicMaterial({ color: 0x07090b, side: THREE.BackSide }); ink.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed += normalize(normal) * 0.012;\n#include <project_vertex>'); };
  const fur = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, emissive: 0x2a2630, emissiveIntensity: 0.55 });
  const put = (to, g, look = fur, line = true) => { const m = new THREE.Mesh(g, look); m.castShadow = true; m.frustumCulled = false; to.add(m); if (line) { const o = new THREE.Mesh(g, ink); o.userData.isOutline = true; o.frustumCulled = false; to.add(o); } return m; };
  const at = (to, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; };
  const root = new THREE.Group(); root.name = 'StreetCat'; const body = at(root, 0, 1.0, -0.25);

  // Thin, long, with the shoulder blades and the hips showing
  put(body, weld(egg(0, 0, 0.42, 0.29, 0.36, 0.42), egg(0, 0.02, -0.02, 0.24, 0.29, 0.5), egg(0, 0.02, -0.5, 0.27, 0.34, 0.36), egg(-0.17, 0.24, 0.42, 0.09, 0.17, 0.17), egg(0.17, 0.24, 0.42, 0.09, 0.17, 0.17), ...[-0.28, -0.12, 0.04, 0.2].map((z) => egg(0, 0.02, z, 0.252, 0.27, 0.035)), tufts([], 46, [0, 0.02, 0.38], [0.29, 0.35, 0.42], 0.2, 3), tufts([], 40, [0, 0.02, -0.48], [0.27, 0.33, 0.36], 0.2, 7), tufts([], 26, [0, -0.06, -0.05], [0.22, 0.24, 0.45], 0.22, 11)));
  const spine = []; for (let i = 0; i < 13; i += 1) { const z = 0.7 - i * 0.115; const g = new THREE.ConeGeometry(0.055, 0.2 + grain(i, 5, 5) * 0.14, 5).rotateX(-0.75).translate((grain(i, 1, 9) - 0.5) * 0.05, 0.34 - Math.abs(z + 0.05) * 0.03, z); spine.push(coat(g)); } const ridge = at(body, 0, 0, 0); put(ridge, weld(spine)); // stands up when it is angry

  // Legs: a top, a shank and a paw with its claws
  const leg = (x, z, front) => {
    const top = at(body, x, front ? 0.0 : 0.02, z); put(top, front ? weld(bar([[0, 0.14, 0], [0, -0.12, 0.02], [0, -0.42, -0.02]], [0.13, 0.1, 0.075], { low: -9 })) : weld(egg(0, -0.06, 0.02, 0.135, 0.25, 0.22), bar([[0, -0.1, 0.08], [0, -0.28, 0.1], [0, -0.42, 0.04]], [0.11, 0.09, 0.072])));
    const low = at(top, 0, -0.42, front ? -0.02 : 0.04); put(low, bar(front ? [[0, 0.03, 0], [0, -0.2, 0.01], [0, -0.45, 0.03]] : [[0, 0.03, 0], [0, -0.16, -0.12], [0, -0.45, -0.02]], [0.076, 0.062, 0.066], { low: -0.26 }));
    const paw = at(low, 0, -0.49, front ? 0.04 : 0.0); const toes = [-0.068, -0.023, 0.023, 0.068]; put(paw, weld(egg(0, 0.02, 0.03, 0.105, 0.075, 0.13, { low: 0.06 }), ...toes.map((t) => egg(t, 0, 0.125 - Math.abs(t) * 0.3, 0.036, 0.045, 0.055, { low: 0.06 }))));
    const claws = put(paw, weld(toes.map((t) => coat(strand([[t, 0.012, 0.15 - Math.abs(t) * 0.3], [t * 1.15, 0.022, 0.24 - Math.abs(t) * 0.3], [t * 1.25, -0.035, 0.32 - Math.abs(t) * 0.3]], [0.017, 0.014, 0.002], [0.02, 0.016, 0.002], { n: 7, steps: 6, face: v3(1, 0, 0) }), { tone: CLAW }))), fur, false);
    return { top, low, paw, claws, front, side: Math.sign(x) };
  };
  const legs = [leg(-0.17, 0.52, true), leg(0.17, 0.52, true), leg(-0.17, -0.52, false), leg(0.17, -0.52, false)];

  // The tail, broken once and healed crooked
  const tail = []; let to = at(body, 0, 0.16, -0.8); for (let i = 0; i < 6; i += 1) { const r = [0.082, 0.078, 0.072, 0.07, 0.06, 0.048][i]; const len = 0.25; put(to, weld(bar([[0, 0, 0.03], [0, 0, -len * 0.5], [0, 0, -len - 0.02]], [r, r * 1.05, r * 0.95]), tufts([], 9, [0, 0, -len * 0.5], [r, r, len * 0.5], 0.13, 20 + i))); tail.push(to); to = at(to, 0, 0, -len); }

  const neck = at(body, 0, 0.18, 0.7); put(neck, weld(bar([[0, -0.12, -0.12], [0, 0.03, 0.06], [0, 0.14, 0.18]], [0.24, 0.21, 0.18]), tufts([], 30, [0, 0.0, 0.06], [0.24, 0.24, 0.22], 0.24, 31)));
  const head = at(neck, 0, 0.2, 0.26); put(head, weld(egg(0, 0.05, 0, 0.29, 0.25, 0.25), egg(-0.19, -0.03, 0.06, 0.13, 0.12, 0.14), egg(0.19, -0.03, 0.06, 0.13, 0.12, 0.14), egg(0, -0.05, 0.2, 0.13, 0.095, 0.11), tufts([], 14, [-0.24, -0.06, 0.0], [0.12, 0.14, 0.12], 0.2, 41), tufts([], 14, [0.24, -0.06, 0.0], [0.12, 0.14, 0.12], 0.2, 43)));
  put(head, coat(new THREE.SphereGeometry(1, 10, 8).scale(0.036, 0.024, 0.025).translate(0, -0.005, 0.305), { tone: NOSE }));
  // One good ear, and one that lost a fight
  const ears = [-1, 1].map((s) => { const e = at(head, s * 0.17, 0.22, -0.02); const shape = new THREE.Shape(); if (s < 0) { shape.moveTo(-0.12, -0.05); shape.quadraticCurveTo(-0.1, 0.14, -0.05, 0.3); shape.quadraticCurveTo(0.06, 0.16, 0.12, -0.05); } else { shape.moveTo(-0.12, -0.05); shape.quadraticCurveTo(-0.08, 0.1, -0.02, 0.19); shape.lineTo(0.0, 0.1); shape.lineTo(0.045, 0.15); shape.lineTo(0.055, 0.06); shape.lineTo(0.1, 0.07); shape.lineTo(0.12, -0.05); } const g = new THREE.ExtrudeGeometry(shape, { depth: 0.03, bevelSize: 0.014, bevelThickness: 0.016, bevelSegments: 2, curveSegments: 8 }); put(e, coat(g)); put(e, coat(new THREE.ShapeGeometry(shape, 8).scale(0.62, 0.68, 1).translate(0, 0.01, 0.05), { tone: PAD }), fur, false); e.userData.s = s; return e; });
  // The eyes: one that shines like a cat's in a headlight, one shut behind a scar
  const shine = new THREE.MeshBasicMaterial({ color: EYE, toneMapped: false }); const dark = new THREE.MeshBasicMaterial({ color: 0x050403 }); const eye = at(head, -0.115, 0.07, 0.212); eye.rotation.set(-0.12, -0.42, 0.22); put(eye, new THREE.SphereGeometry(1, 16, 10).scale(0.078, 0.056, 0.03), shine); const slit = put(eye, new THREE.SphereGeometry(1, 10, 10).scale(0.015, 0.052, 0.012).translate(0, 0, 0.026), dark, false); const lid = put(eye, coat(new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, 0, PI * 0.5).scale(0.09, 0.066, 0.045))); lid.position.y = 0.014;
  const shut = at(head, 0.118, 0.065, 0.215); shut.rotation.set(-0.12, 0.42, -0.22); put(shut, coat(new THREE.SphereGeometry(1, 14, 10).scale(0.076, 0.045, 0.026)), fur, false); put(shut, coat(strand([[-0.075, 0.012, 0.018], [0, -0.02, 0.032], [0.075, 0.004, 0.018]], [0.006, 0.011, 0.005], [0.006, 0.011, 0.005], { n: 6, steps: 10 }), { tone: new THREE.Color(0x060405) }), fur, false); put(shut, coat(strand([[-0.02, 0.13, 0.012], [0.004, 0.05, 0.034], [0.02, -0.04, 0.034], [0.05, -0.13, 0.005]], [0.005, 0.013, 0.013, 0.004], [0.005, 0.012, 0.012, 0.004], { n: 6, steps: 12 }), { tone: SCAR }), fur, false);
  // Jaw, tongue, teeth, whiskers
  put(head, weld([-0.062, 0.062].map((x) => coat(new THREE.ConeGeometry(0.02, 0.1, 7).rotateX(PI).translate(x, -0.135, 0.245), { tone: CLAW }))), fur, false); put(head, coat(new THREE.SphereGeometry(1, 12, 8).scale(0.1, 0.035, 0.09).translate(0, -0.105, 0.17), { tone: GUM }), fur, false);
  const jaw = at(head, 0, -0.1, 0.06); put(jaw, egg(0, -0.025, 0.12, 0.105, 0.045, 0.125)); put(jaw, coat(new THREE.SphereGeometry(1, 12, 8).scale(0.06, 0.018, 0.1).translate(0, 0.014, 0.13), { tone: GUM }), fur, false); put(jaw, weld([-0.055, 0.055].map((x) => coat(new THREE.ConeGeometry(0.014, 0.06, 6).translate(x, 0.035, 0.205), { tone: CLAW }))), fur, false);
  put(head, weld([-1, 1].flatMap((s) => [0, 1, 2].map((i) => coat(strand([[s * 0.09, -0.03 - i * 0.022, 0.26], [s * 0.26, 0.02 - i * 0.05 + (s > 0 && i === 1 ? 0.07 : 0), 0.25], [s * (s > 0 && i === 1 ? 0.3 : 0.44), -0.02 - i * 0.07 - (s > 0 && i === 1 ? 0.09 : 0), 0.18]], [0.005, 0.004, 0.001], [0.005, 0.004, 0.001], { n: 4, steps: 8 }), { tone: new THREE.Color(0xb9b2a4) })))), fur, false);

  // Flies. They never leave it alone.
  const fly = new THREE.SphereGeometry(0.026, 6, 5).scale(1, 0.8, 1.4); const wing = new THREE.MeshBasicMaterial({ color: 0xc8d2d6, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false }); const wings = new THREE.PlaneGeometry(0.11, 0.035).rotateX(-PI / 2).translate(0, 0.022, -0.01); const flies = Array.from({ length: 5 }, (_, i) => { const g = at(root, 0, 0, 0); g.add(new THREE.Mesh(fly, dark), new THREE.Mesh(wings, wing)); g.userData.k = i; return g; });
  const soft = document.createElement('canvas'); soft.width = 64; soft.height = 64; const sg = soft.getContext('2d'); const rg = sg.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [k, a] of [[0, 1], [0.3, 0.4], [1, 0]]) rg.addColorStop(k, `rgba(255,255,255,${a})`); sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64); const glare = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(soft), color: EYE, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); glare.position.set(0, 0, 0.06); eye.add(glare);

  let was = 0; const ends = [v3(), v3()]; let low = 0; let air = 0;
  return { root, bones: {}, mats: [], look: {
    tip: (a, b) => { a.copy(ends[0]); b.copy(ends[1]); },
    update(t, { jaw: open = 0, hit = 0, how = {} } = {}) {
      const { pull = 0, blow = 0, which = 0, big = false, go = 0, stride = 0, roar = 0, wind = 0, leap = false, rake = 0, still = false } = how || {}; const beat = still ? 0 : t;
      if (hit !== was) { was = hit; fur.emissive.setHex(hit ? 0xffffff : 0x2a2630); fur.emissiveIntensity = hit ? 0.8 : 0.55; }
      low += (wind - low) * 0.3; air += ((leap ? 1 : 0) - air) * 0.4; const breath = Math.sin(beat * 2.2); const claw = rake ? Math.sin((rake / 8) * PI * 2) : 0; const up = big ? pull * (1 - blow * 0.9) : 0; const wag = low * Math.sin(beat * 23) * 0.09; // it wiggles before it jumps, like all of them
      const rear = up * 0.62 + (rake ? 0.5 : 0) + roar * 0.12;
      body.position.set(wag, 1.0 - low * 0.3 + rear * 0.44 + air * 0.12 + Math.abs(Math.sin(stride)) * 0.05 * go + breath * 0.01, -0.25 + blow * (big ? 0.1 : 0.22) + air * 0.2 - low * 0.16); body.rotation.set(-rear + low * 0.12 - air * 0.12 + blow * (big ? 0.24 : 0.04), wag * 0.8 + (which ? -which * (pull * 0.12 - blow * 0.2) : 0), 0); body.scale.set(1, 1 + roar * 0.1, 1 + air * 0.14 - low * 0.05);
      ridge.scale.set(1, 1 + (roar + pull * 0.4 + blow * 0.3) * 0.8, 1); ridge.position.y = -(roar + pull * 0.4 + blow * 0.3) * 0.22;
      neck.rotation.set(-low * 0.36 + rear * 0.55 + go * 0.1 + air * 0.08 - roar * 0.1, wag * -0.8, 0); head.rotation.set(0.1 - low * 0.05 + rear * 0.4 - roar * 0.2 + blow * 0.12 + breath * 0.02, Math.sin(beat * 0.8) * 0.16 * (1 - low) * (1 - blow) * (1 - air), Math.sin(beat * 0.6) * 0.06);
      jaw.rotation.x = 0.03 + open * 0.62; const flat = Math.max(low, roar, blow * 0.7, air); for (const e of ears) { const s = e.userData.s; e.rotation.set(-0.1 - flat * 0.75, s * (0.1 + flat * 0.5), -s * (0.2 + flat * 0.75) + (Math.sin(beat * 1.7 + s) > 0.96 ? s * 0.25 : 0)); }
      slit.scale.set(1 + (low + roar) * 2.4, 1, 1); lid.rotation.x = -0.35 + (1 - Math.max(low, blow, roar)) * 0.34; glare.material.opacity = 0.34 + breath * 0.05 + (low + blow + roar + air) * 0.35; glare.scale.setScalar(0.42 + (low + blow + roar + air) * 0.34);
      for (const l of legs) {
        const f = stride + (l.front ? 0 : PI * 0.55) + (l.side > 0 ? PI : 0); let [a, b, side] = [-Math.sin(f) * 0.62 * go, Math.max(0, Math.cos(f)) * 0.95 * go, 0]; let paw = 0;
        if (l.front) {
          const mine = big || rake ? 1 : which === 0 ? 0 : which === (l.side < 0 ? 1 : -1) ? 1 : 0; const swipe = rake ? claw * l.side : 0;
          a += -low * 1.02 - mine * (pull * 1.5 + blow * 1.15) - (rake ? 1.35 + swipe * 0.65 : 0) - air * 1.35; b += low * 1.74 + mine * (pull * 1.3 * (1 - blow)) + (rake ? 0.55 - swipe * 0.5 : 0) + air * 0.25; side = l.side * (-mine * blow * 0.34 + pull * mine * 0.3); paw = -mine * blow * 0.5 - air * 0.4 - (rake ? 0.4 : 0) - low * 0.4;
        } else { a += -low * 0.95 + rear * 1.05 + air * 0.95 + blow * 0.12; b += low * 1.35 - rear * 0.12 - air * 0.3; paw = -low * 0.4; }
        l.top.rotation.set(a, 0, side); l.low.rotation.x = b + 0.04; l.paw.rotation.x = paw - (a + b) * 0.4 * (1 - air); const c = Math.max(low * 0.4, pull * 0.6, blow, roar, air, rake ? 1 : 0); l.claws.scale.set(1, 1, 0.8 + c * 0.45); l.claws.position.z = -0.02 * (1 - c) - c * 0.04;
      }
      tail.forEach((q, i) => { const k = i / 5; q.rotation.set((i ? 0.2 : 0.62) * (1 - air * 0.8) - low * 0.24 + roar * 0.3 + (i === 3 ? -0.85 : 0), Math.sin(beat * (1.6 + low * 5) - i * 0.7) * (0.12 + k * 0.24 + low * 0.1), i === 3 ? 0.6 : 0); q.scale.setScalar(i ? 1 : 1 + roar * 0.6); });
      for (const q of flies) { const k = q.userData.k; const f = beat * (2.3 + k * 0.37) + k * 2.1; q.position.set(Math.sin(f) * (0.45 + (k % 3) * 0.16), 1.55 + (k % 2) * 0.28 + Math.sin(f * 2.7 + k) * 0.16, (k < 3 ? 0.65 : -0.35) + Math.cos(f * 1.3) * 0.42); q.rotation.y = -f + Math.sin(beat * 9 + k); }
      root.updateMatrixWorld(true); const l = legs[which === -1 ? 1 : 0]; ends[0].set(0, 0, 0.3).applyMatrix4(l.paw.matrixWorld); ends[1].set(0, 0.1, -0.1).applyMatrix4(l.low.matrixWorld);
    },
  } };
}
