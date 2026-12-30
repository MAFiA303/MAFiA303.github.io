// Jassmin, the secret fighter: tall and slim, long dark hair, a black knitted sweater with wide sleeves, and red wherever
// there is polish or pepper. She stands on the skeleton of the other fighters (clem.glb); everything that makes her
// herself is put on here. In her right hand the brush of a nail polish bottle, in her left a pepper.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

const PI = Math.PI; const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k; const clamp = (v) => Math.max(0, Math.min(1, v)); const out = (k) => 1 - (1 - k) ** 3;
const SKIN = 0xeabb99; const BLACK = 0x17151b; const KNIT = 0x1d1a22; const LEATHER = 0x0f0e12; const RED = 0xc4122c; const POLISH = 0xd00e2c; const STEM = 0x3f7a2c; const STEEL = 0xc9ced6;

const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') n.deleteAttribute(k); return n; };
const weld = (...list) => mergeGeometries(list.flat().map(plain));
const egg = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 14, 10).scale(a, b, c).translate(x, y, z);
const outline = (thick) => { const m = new THREE.MeshBasicMaterial({ color: 0x090b0f, side: THREE.BackSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `transformed += normalize(normal) * ${thick};\n#include <project_vertex>`); }; m.customProgramCacheKey = () => `ink ${thick}`; return m; };
const ink = outline('0.0075'); const thin = outline('0.0045');
const gloss = (color, shine = 0xffffff) => new THREE.MeshPhongMaterial({ color, emissive: color, emissiveIntensity: 0.3, specular: shine, shininess: 70 });

// A closed skin over rings. Each ring: centre, the two directions it lies in, and how wide it is along them.
function skin(rings, n = 24, ribs = 0, deep = 0) {
  const pos = []; const ix = [];
  for (const { c, a, b, ra, rb = ra } of rings) for (let k = 0; k < n; k += 1) { const f = (k / n) * PI * 2; const w = 1 + (ribs ? Math.cos(f * ribs) * deep : 0); const [x, y] = [Math.cos(f) * ra * w, Math.sin(f) * rb * w]; pos.push(c.x + a.x * x + b.x * y, c.y + a.y * x + b.y * y, c.z + a.z * x + b.z * y); }
  for (let i = 0; i < rings.length - 1; i += 1) for (let k = 0; k < n; k += 1) { const [p, q] = [i * n + k, i * n + ((k + 1) % n)]; ix.push(p, q, p + n, q, q + n, p + n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// Along a line of points: [x, y, z] with a width and a thickness for each place. Used for locks of hair, peppers and the tail.
export function strand(points, wide, thick, { n = 10, steps = 18, face = v3(0, 0, 1), tint = null } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => v3(...p))); const rings = []; const at = (list, k) => { const q = k * (list.length - 1); const i = Math.min(list.length - 2, Math.floor(q)); return mix(list[i], list[i + 1], q - i); };
  for (let i = 0; i <= steps; i += 1) { const k = i / steps; const d = curve.getTangentAt(k); const c = curve.getPointAt(k); const f = typeof face === 'function' ? face(c, k) : face; const a = v3().crossVectors(d, f).normalize(); const b = v3().crossVectors(d, a).normalize(); rings.push({ c, a, b, ra: at(wide, k), rb: at(thick, k) }); }
  const g = skin(rings, n); if (tint) { const col = []; for (let i = 0; i <= steps; i += 1) { const q = tint(i / steps); for (let k = 0; k < n; k += 1) col.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); } return g;
}

// A red pepper with its green stalk, 1 long, pointing along +X. Two geometries: the flesh and the stalk.
export function chili() {
  return [strand([[0, 0, 0], [0.18, 0.015, 0], [0.45, 0.01, 0], [0.75, -0.07, 0], [1, -0.21, 0]], [0.075, 0.15, 0.14, 0.09, 0.004], [0.075, 0.15, 0.14, 0.09, 0.004], { n: 12, steps: 16 }), weld(new THREE.ConeGeometry(0.135, 0.12, 9).rotateZ(PI / 2).translate(-0.005, 0.0, 0), strand([[-0.02, 0, 0], [-0.13, 0.02, 0], [-0.24, 0.085, 0]], [0.034, 0.03, 0.036], [0.034, 0.03, 0.036], { n: 7, steps: 6 }))];
}
export const chiliLook = () => [gloss(0xdc1a16), new THREE.MeshLambertMaterial({ color: STEM, emissive: STEM, emissiveIntensity: 0.25 })];

// Hair: a cap, and locks that start at the parting, run over the head and fall in front of the shoulders or down the back.
const HEAD = { x: 0, y: 1.255, z: -0.012 }; const SKULL = { x: 0.192, y: 0.206, z: 0.19 };
function hair(side) {
  const [root, mid, tip] = ['#150e0c', '#221611', '#6b4631'].map((c) => new THREE.Color(c)); const list = [];
  const over = (e, f, r = 1) => [HEAD.x + side * SKULL.x * r * Math.cos(e) * Math.sin(f), HEAD.y + SKULL.y * r * Math.sin(e), HEAD.z + SKULL.z * r * Math.cos(e) * Math.cos(f)];
  const lock = (f0, f1, falls, wide, r = 1.03, light = 0) => { // f0: where it leaves the parting, f1: where it passes the ear (0 the face, PI the back)
    const line = []; for (let i = 0; i <= 5; i += 1) { const k = i / 5; line.push(over(mix(1.5, -0.12, k), mix(f0, f1, out(k)), r)); }
    for (const p of falls) line.push([side * p[0], p[1], p[2]]);
    list.push(strand(line, [0.03, wide * 0.9, wide, wide, wide * 0.92, wide * 0.72, 0.006], [0.016, 0.026, 0.03, 0.03, 0.03, 0.024, 0.005], { n: 9, steps: 26, face: (c) => v3(c.x - HEAD.x, Math.max(0, c.y - 1.2), c.z - HEAD.z).normalize(), tint: (k) => (k < 0.45 ? root.clone().lerp(mid, k / 0.45) : mid.clone().lerp(tip, ((k - 0.45) / 0.55) ** 1.5 * (0.8 + light))) }));
  };
  // Round the face and down the front
  lock(0.5, 1.2, [[0.168, 1.1, 0.075], [0.152, 0.97, 0.13], [0.142, 0.84, 0.158], [0.115, side > 0 ? 0.68 : 0.73, 0.165]], 0.042, 1.055, 0.25);
  lock(0.8, 1.42, [[0.19, 1.1, 0.045], [0.186, 0.98, 0.115], [0.186, 0.86, 0.142], [0.165, side > 0 ? 0.7 : 0.77, 0.15]], 0.05, 1.05, 0.1);
  lock(1.2, 1.7, [[0.205, 1.1, 0.0], [0.214, 1.0, 0.06], [0.224, 0.9, 0.1], [0.214, side > 0 ? 0.76 : 0.82, 0.11]], 0.05, 1.045);
  // Over the ear and behind the shoulder
  lock(1.7, 2.05, [[0.205, 1.1, -0.07], [0.205, 0.96, -0.125], [0.2, 0.8, -0.15], [0.17, 0.64, -0.15]], 0.058, 1.04, 0.1);
  lock(2.1, 2.45, [[0.155, 1.1, -0.15], [0.155, 0.94, -0.185], [0.15, 0.78, -0.19], [0.13, 0.58, -0.18]], 0.062, 1.045);
  lock(2.6, 2.86, [[0.07, 1.1, -0.19], [0.07, 0.94, -0.21], [0.07, 0.76, -0.212], [0.055, 0.55, -0.2]], 0.066, 1.05, 0.15);
  // The half of the cap that shows between the locks
  const cap = new THREE.SphereGeometry(1, 44, 40, 0, PI, 0, PI * 0.62).rotateY(side > 0 ? PI / 2 : -PI / 2); const p = cap.attributes.position; const col = [];
  for (let i = 0; i < p.count; i += 1) { let [x, y, z] = [p.getX(i) * SKULL.x, p.getY(i) * SKULL.y, p.getZ(i) * SKULL.z]; const front = clamp((z / SKULL.z - 0.3) / 0.25) * clamp((0.86 - Math.abs(x / SKULL.x) * 0.5 - y / SKULL.y) / 0.14) * (1 - clamp((Math.abs(x) / SKULL.x - 0.72) / 0.2)); if (front > 0.05) { x *= 0.8; y *= 0.9; z *= 0.6; } p.setXYZ(i, HEAD.x + x, HEAD.y + y, HEAD.z + z); col.push(root.r, root.g, root.b); } // open where the face is
  cap.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); cap.computeVertexNormals(); list.push(cap); return weld(list);
}

// Takes a fresh copy of the shared body and turns it into Jassmin. steps: the bands of light all fighters are painted with.
export function buildJassmin(root, steps, face) {
  const gone = []; root.traverse((o) => { if (o.isMesh && /Hair|Curl|Palette|HipDab|Guitar|Gtr|Brush|Skirt|Chain|Pendant/.test(o.name)) gone.push(o); }); for (const o of gone) o.removeFromParent();
  root.updateMatrixWorld(true); const bones = {}; let body = null; root.traverse((o) => { if (o.isBone) bones[o.name] = o; if (/Torso/.test(o.name)) body = o; }); const back = root.matrixWorld.clone().invert();
  const paint = new Map(); const mat = (hex) => { if (!paint.has(hex)) { const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85 }); m.name = `Jassmin_${hex.toString(16)}`; paint.set(hex, m); } return paint.get(hex); };
  root.traverse((o) => {
    if (!o.isMesh) return; const n = o.name;
    if (/Head$/.test(n)) { // a longer, narrower face
      o.material = o.material.clone(); o.material.map = face || null; o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 1) { const [x, y] = [p.getX(i), p.getY(i)]; const low = clamp((1.2 - y) / 0.15); p.setX(i, x * (0.95 - low * 0.13)); p.setY(i, y - low * 0.014); } p.needsUpdate = true; o.geometry.computeVertexNormals(); return;
    }
    o.material = mat(/Sole/.test(n) ? RED : /Boot/.test(n) ? LEATHER : /Palm|Index|Fingers|Pinky|Thumb/.test(n) ? SKIN : BLACK);
  });
  // Every piece is drawn where it sits on the standing body, then handed to the bone that carries it.
  const put = (bone, g, look, line = ink) => { g.applyMatrix4(back.clone().multiply(bones[bone].matrixWorld).invert()); const m = new THREE.Mesh(g, typeof look === 'number' ? mat(look) : look); m.name = 'Jassmin_Part'; m.userData.bare = typeof look !== 'number'; bones[bone].add(m); if (line) { const o = new THREE.Mesh(g, line); o.userData.isOutline = true; bones[bone].add(o); } return m; };
  // Cloth bends with the body: every point follows two neighbouring bones.
  const order = body.skeleton.bones; const cloth = (g, hex, chain) => { const p = g.attributes.position; const [ix, w] = [[], []]; const q = v3(); for (let i = 0; i < p.count; i += 1) { const [a, b, k] = chain(q.fromBufferAttribute(p, i)); ix.push(order.indexOf(bones[a]), order.indexOf(bones[b]), 0, 0); w.push(1 - k, k, 0, 0); } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4)); const m = new THREE.SkinnedMesh(g, mat(hex)); m.name = 'Jassmin_Cloth'; m.frustumCulled = false; m.bind(body.skeleton, body.bindMatrix); body.parent.add(m); };

  const flat = { a: v3(1, 0, 0), b: v3(0, 0, -1) }; const tier = (y, r, z = 0) => ({ c: v3(0, y, z), ...flat, ra: r, rb: r * 0.8 }); const trunk = (q) => (q.y > 0.89 ? ['Chest', 'Chest', 0] : q.y > 0.74 ? ['Spine', 'Chest', (q.y - 0.74) / 0.15] : ['Pelvis', 'Spine', clamp((q.y - 0.6) / 0.14)]);
  cloth(skin([tier(0.6, 0.02), tier(0.545, 0.14), tier(0.53, 0.16), tier(0.55, 0.167), tier(0.62, 0.158), tier(0.71, 0.134), tier(0.8, 0.133), tier(0.9, 0.147), tier(0.97, 0.15), tier(1.01, 0.124), tier(1.035, 0.09), tier(1.03, 0.07), tier(1.0, 0.02)], 120, 30, 0.018), KNIT, trunk);
  cloth(skin([tier(0.525, 0.158), tier(0.528, 0.17), tier(0.553, 0.172), tier(0.557, 0.162)], 48), RED, trunk); // the hem
  put('Neck', new THREE.CylinderGeometry(0.056, 0.066, 0.13, 16).translate(0, 1.05, 0.002), SKIN, null); put('Chest', new THREE.TorusGeometry(0.083, 0.016, 8, 28).rotateX(PI / 2).scale(1, 1, 0.84).translate(0, 1.034, 0), KNIT, thin);
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const [p0, p1, p2] = [v3(s * 0.12, 0.985, -0.004), v3(s * 0.35, 0.87, -0.018), v3(s * 0.54, 0.766, 0.012)]; const line = new THREE.CatmullRomCurve3([p0, p1, p2]);
    const ring = (k, r) => { const d = line.getTangentAt(k); const a = v3(0, 0, 1); const b = v3().crossVectors(d, a).normalize(); return { c: line.getPointAt(k), a: v3().crossVectors(b, d).normalize(), b: b.multiplyScalar(-1), ra: r, rb: r }; };
    const arm = (q) => { const k = clamp((s * q.x - 0.29) / 0.12); return [`UpperArm${n}`, `Forearm${n}`, k]; };
    const sleeve = (list, count, ribs) => { const g = skin(list.map(([k, r]) => ring(k, r)), count, ribs, ribs ? 0.022 : 0); if (s < 0) { const i = g.index; for (let t = 0; t < i.count; t += 3) { const x = i.getX(t); i.setX(t, i.getX(t + 1)); i.setX(t + 1, x); } g.computeVertexNormals(); } return g; };
    cloth(sleeve([[0, 0.02], [0.02, 0.07], [0.15, 0.08], [0.35, 0.074], [0.52, 0.078], [0.7, 0.092], [0.86, 0.113], [0.95, 0.126], [0.96, 0.118], [0.8, 0.09], [0.62, 0.02]], 72, 18), KNIT, arm);
    cloth(sleeve([[0.9, 0.118], [0.905, 0.127], [0.965, 0.136], [0.972, 0.12]], 40, 0), RED, arm); // the cuff
    // Long red nails
    for (const [f, z, len] of [['Fingers2', 0.012, 1], ['Index2', 0.044, 1], ['Pinky2', -0.019, 0.8], ['Thumb2', 0.1, 0.8]]) { const b = v3().setFromMatrixPosition(bones[f + n].matrixWorld); const th = f === 'Thumb2'; put(f + n, egg(0, 0, 0, 0.026 * len, 0.0085, 0.013).rotateZ(-s * 0.5).translate(b.x + s * (th ? 0.02 : 0.045), b.y - (th ? 0.014 : 0.018), z + (th ? 0.022 : 0)), gloss(POLISH), null); }
    put(`Foot${n}`, new THREE.TorusGeometry(0.058, 0.012, 7, 20).rotateX(PI / 2).translate(s * 0.103, 0.185, 0), RED, null);
  }
  put('Head', egg(0, 1.168, 0.143, 0.0135, 0.03, 0.017), SKIN, null);
  const locks = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }); locks.name = 'Jassmin_Hair'; put('HairL', hair(-1), locks); put('HairR', hair(1), locks);

  // Peppers on a string round her hips: what she throws, and what she eats.
  const [flesh, stalk] = chiliLook(); const [reds, greens] = [[], []]; const cord = []; for (let i = 0; i < 26; i += 1) { const f = (i / 26) * PI * 2; cord.push(v3(Math.sin(f) * 0.17, 0.635 + Math.cos(f * 1) * -0.012 + Math.sin(f) * 0.012, Math.cos(f) * 0.139)); }
  for (let i = 0; i < 9; i += 1) { const f = (i / 9) * PI * 2 + 0.2; const lean = Math.sin(i * 2.4) * 0.35; const [a, b] = chili(); for (const [g, l] of [[a, reds], [b, greens]]) l.push(g.scale(0.115, 0.13, 0.13).rotateZ(-PI / 2 + lean).rotateY(f - PI / 2 + PI / 2).translate(Math.sin(f) * 0.18, 0.615 + Math.sin(f) * 0.012, Math.cos(f) * 0.15)); }
  put('Pelvis', weld(reds), flesh, thin); put('Pelvis', weld(greens), stalk, null); put('Pelvis', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord, true), 60, 0.007, 6, true), 0x6b4a2a, null);

  // The brush: the cap of the bottle is the handle, and the hairs are full of polish.
  const turn = (points) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 22).rotateZ(-PI / 2); // drawn upright, laid along +X
  put('Weapon', turn([[0.001, -0.3], [0.03, -0.297], [0.038, -0.28], [0.046, -0.1], [0.055, 0.12], [0.056, 0.15], [0.05, 0.158], [0.001, 0.16]]), gloss(0x141217, 0x4a4650)); put('Weapon', turn([[0.05, 0.1], [0.0575, 0.102], [0.059, 0.134], [0.05, 0.137]]), RED, null); put('Weapon', turn([[0.001, 0.15], [0.03, 0.155], [0.026, 0.2], [0.012, 0.215], [0.012, 0.4], [0.02, 0.405], [0.022, 0.44], [0.001, 0.44]]), STEEL, thin);
  const wet = gloss(POLISH); put('Weapon', weld(strand([[0.42, 0, 0], [0.5, 0, 0], [0.6, 0, 0], [0.7, -0.004, 0], [0.755, -0.01, 0]], [0.026, 0.05, 0.072, 0.078, 0.05], [0.022, 0.034, 0.038, 0.03, 0.008], { n: 16, steps: 14, face: v3(0, 0, 1) }), egg(0.768, -0.01, 0, 0.022, 0.05, 0.02), strand([[0.6, -0.055, 0], [0.605, -0.1, 0], [0.606, -0.14, 0]], [0.016, 0.01, 0.017], [0.016, 0.01, 0.017], { n: 8, steps: 8 }), egg(0.606, -0.146, 0, 0.019, 0.022, 0.019)), wet);

  // The pepper in her left hand. The game shows it while she has one to throw.
  const held = new THREE.Group(); held.name = 'Jassmin_Pepper'; chili().forEach((g, i) => { const m = new THREE.Mesh(g, [flesh, stalk][i]); m.userData.bare = true; m.name = 'Jassmin_Part'; held.add(m); if (!i) { const o = new THREE.Mesh(g, outline('0.05')); o.userData.isOutline = true; held.add(o); } });
  held.scale.setScalar(0.24); const hand = back.clone().multiply(bones.HandR.matrixWorld).invert(); held.position.copy(v3(0.615, 0.735, 0.05).applyMatrix4(hand)); held.quaternion.setFromRotationMatrix(hand).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -1.35, 0.1))); bones.HandR.add(held);
  return root;
}

/* ---------- How she moves ---------- */

// Which part of a stroke she is in: drawn back (pull), through it (h), and how far she has let go again (back).
function stroke(p, c, m) { const k = c.pace * (p.quick ? 0.8 : 1); const w = Math.max(1, Math.round(m.wind * k)); const rest = clamp((p.mt - w - m.open) / Math.max(1, Math.round(m.rest * k))); const hit = p.mt > w ? out(clamp((p.mt - w) / Math.min(m.open, 6))) : 0; const back = rest > 0.5 ? out((rest - 0.5) * 2) : 0; return { pull: p.mt <= w ? out(clamp((p.mt + 1) / w)) : 1, hit, h: hit * (1 - back), live: p.mt > w && p.mt <= w + m.open }; }
// The brush is in her right hand, which is the arm called L: the names are as the crowd sees her. [tilt, turn, 1.57] stands
// the brush up, and tilt lays it forward; [0, heading, 0] holds it flat and swings it round her.
const MOUTH = [0.115, 1.045, 0.245]; const BRUSH = { modeL: 'neck', handL: 'grip', handR: 'pick' };
// To the mouth, a bite, and a look at what is left.
const bite = (k, t) => { const up = Math.min(clamp(k / 0.3), clamp((1 - k) / 0.16)); const e = out(up); const chew = k > 0.35 ? Math.sin(t * 26) * 0.012 : 0; return { modeR: [mix(0.32, MOUTH[0], e), mix(0.82, MOUTH[1], e) + chew, mix(0.22, MOUTH[2], e)], headPitch: mix(-0.04, 0.06, e) + chew * 2, headRoll: e * 0.1, headYaw: e * 0.12, chestYaw: -0.1 * e }; };
export function jassminPose(p, { way, t, fast, win, waits, M, cast, meal }) {
  if (win) { const up = Math.abs(Math.sin(t * 6)); return { ...BRUSH, pelY: up * 0.07, pelYaw: Math.sin(t * 3) * 0.3, chestPitch: -0.1, headPitch: -0.1, headRoll: Math.sin(t * 6) * 0.1, wPos: [-0.3, 1.26 + up * 0.08, 0.14], wRot: [0.1 + Math.sin(t * 12) * 0.35, 0.3, 1.5], modeR: [0.3, 1.16 + up * 0.05, 0.24], thL: [-0.12 - up * 0.3, 0, -0.06], shL: [0.2 + up * 0.5, 0, 0] }; }
  if (p.carried) return { ...BRUSH, wPos: [-0.34, 0.92, 0.3], wRot: [0.5, 0.2, 1.8], modeR: [0.36, 1.1 + Math.sin(t * 15) * 0.14, 0.3], handR: 'open' };
  if (p.stun) return { ...BRUSH, wPos: [-0.4, 1.0, 0.12], wRot: [0.4, -0.5, 2.1], modeR: [0.38, 1.08, 0.18], handR: 'open' };
  if (p.eat) return { ...BRUSH, ...bite(1 - p.eat / meal, t), pelY: -0.02, wPos: [-0.27, 0.72, 0.12], wRot: [0.35, 0.5, 0.95] };
  if (p.move) {
    const { pull, hit, h, live } = stroke(p, cast, M[p.move] || M[1]); const o = { ...BRUSH, smear: live && p.move !== 8, headYaw: 0 };
    const step = p.ground ? { pelY: -0.05 - h * 0.05, thL: [-0.12 - h * 0.66, 0, -0.06], shL: [0.34 + h * 0.36, 0, 0], thR: [0.16 + h * 0.46, 0, 0.06], shR: [0.34, 0, 0] } : { thL: [-0.72, 0, -0.06], shL: [1.05, 0, 0], thR: [0.3, 0, 0.06], shR: [0.6, 0, 0] };
    if (p.move === 1) return { ...o, ...step, spinePitch: mix(-0.06, 0.22, h), chestYaw: mix(-0.45, 0.5, h) * pull, wPos: [mix(-0.3, -0.1, h), mix(1.12, 0.96, h), mix(0.04, 0.42, h)], wRot: [mix(-0.7, 1.75, hit), 0.1, 1.45], modeR: [0.3, 0.86, 0.02] }; // one line, top to bottom
    if (p.move === 2) return { ...o, ...step, pelYaw: mix(0.45, -0.4, h) * pull, chestYaw: mix(0.75, -0.6, h) * pull, spinePitch: 0.12, wPos: [mix(0.16, -0.26, h), mix(0.84, 0.98, h), mix(0.26, 0.38, h)], wRot: [0, mix(0.3, -2.1, hit), mix(-0.25, 0.3, hit)], modeR: [mix(0.3, 0.4, h), 0.9, mix(0.24, -0.14, h)] }; // and one across
    if (p.move === 3) { const turn = mix(-0.7, PI * 2 + 0.35, hit) * (h > 0 ? 1 : pull); return { ...o, pelY: -0.03 + Math.sin(hit * PI) * 0.09, pelYaw: h > 0 ? mix(PI * 2, turn, h) : turn, chestYaw: 0.2 * h, spinePitch: 0.16 * h, headYaw: 0.1, wPos: [-0.18, 0.98, 0.36], wRot: [0, mix(-0.5, -1.5, hit), 0.1], modeR: [0.42, 1.02, 0.02], handR: 'open', thL: [-0.1 - h * 0.4, 0, -0.05], shL: [0.2 + Math.sin(hit * PI) * 0.8, 0, 0], thR: [0.1 + h * 0.3, 0, 0.05], shR: [0.2, 0, 0] }; } // a whole turn with the brush out
    if (p.move === 4) return { ...o, ...step, pelY: mix(-0.24, 0.07, h), spinePitch: mix(0.36, -0.22, h), headPitch: mix(0, -0.25, h), wPos: [mix(-0.3, -0.14, h), mix(0.58, 1.26, h), mix(0.2, 0.3, h)], wRot: [mix(2.6, 0.1, hit), 0.1, 1.5], modeR: [0.34, mix(0.7, 0.9, h), 0.1] };
    if (p.move === 5) return { ...o, pelPitch: 0.1 + h * 0.2, pelYaw: mix(-0.6, PI * 2, hit) * (h > 0 ? 1 : pull), chestYaw: 0.25 * h, wPos: [-0.2, 0.98, 0.34], wRot: [0, -1.35, -0.15], modeR: [0.42, 1.04, 0.05], handR: 'open', thL: [-0.8, 0, -0.06], shL: [1.3, 0, 0], thR: [0.22, 0, 0.06], shR: [0.3, 0, 0] };
    if (p.move === 6) { const slam = p.mt > M[6].wind; return { ...o, spinePitch: slam ? 0.42 : -0.25, headPitch: slam ? 0.3 : -0.1, wPos: [-0.05, slam ? 0.66 : 1.24, slam ? 0.36 : 0.12], wRot: [slam ? 3.0 : -0.5, 0, 1.57], modeR: 'heel', handR: 'grip', thL: [-1.0, 0, -0.08], shL: [1.4, 0, 0], thR: [-0.6, 0, 0.08], shR: [1.25, 0, 0] }; }
    if (p.move === 7) return { ...o, pelPitch: 0.34, spinePitch: 0.3, headPitch: -0.45, chestYaw: 0.5, wPos: [-0.06, 0.96, 0.5], wRot: [1.5, 0, 1.57], modeR: [0.34, 0.92, -0.3], thL: [-1.15, 0, -0.05], shL: [0.8, 0, 0], thR: [0.7, 0, 0.05], shR: [0.2, 0, 0] };
    if (p.move === 9) return { ...o, pelY: -0.38, pelPitch: -0.66, spinePitch: 0.3, headPitch: 0.34, wPos: [-0.2, 0.5, 0.34], wRot: [1.9, 0.2, 1.57], modeR: [0.32, 0.5, -0.12], handR: 'open', thL: [-1.42, 0, -0.06], shL: [0.18, 0, 0], thR: [-0.72, 0, 0.14], shR: [1.55, 0, 0] };
    return { ...o, ...step, spinePitch: mix(-0.2, 0.26, h), chestYaw: mix(0.55, -0.5, h), headPitch: -0.05, wPos: [-0.3, 0.74, mix(0.26, -0.06, h)], wRot: [0.7, 0.4, 1.2], modeR: [mix(0.34, 0.1, h), mix(1.3, 1.02, h), mix(-0.1, 0.46, h)], handR: hit > 0.3 ? 'open' : 'pick' }; // the pepper leaves her left hand
  }
  if (p.roll) return { ...BRUSH, wPos: [-0.2, 0.8, 0.2], wRot: [0.6, 0, 1.57], modeR: [0.2, 0.74, 0.24] };
  if (p.low) return { ...BRUSH, pelY: -0.32, wPos: [-0.2, 0.62, 0.36], wRot: [0.35, -0.5, 0.42], modeR: [0.22, 0.86, 0.3], handR: 'open' };
  if (p.dash) return { ...BRUSH, wPos: [-0.32, 0.78, -0.26], wRot: [-1.75, 0.2, 1.5], modeR: [0.3, 0.86, 0.34] };
  if (!p.ground) return p.hang ? null : { ...BRUSH, wPos: [-0.36, 1.0, 0.16], wRot: [0.2, -0.3, 1.75], modeR: [0.38, 1.0, 0.1], handR: 'open', thL: [mix(-0.9, -0.3, clamp((p.vy + 5) / 10)), 0, -0.05], shL: [1.2, 0, 0], thR: [0.3, 0, 0.05], shR: [0.5, 0, 0] };
  if (fast > 0.5 && p.vx * p.face > -0.4) { // long light steps, the brush trailing behind her
    const go = clamp(fast / 3); const [s, c] = [Math.sin(way), Math.cos(way)]; const leg = (q, w) => ({ th: [-q * 0.8 * go - 0.14, 0, 0], sh: [Math.max(0.08, (w * 0.8 + 0.55) * go), 0, 0], ft: [-0.12 + Math.max(0, -q) * 0.45 * go, 0, 0] }); const [a, b] = [leg(s, c), leg(-s, -c)];
    return { ...BRUSH, pelY: -0.03 + Math.abs(c) * 0.08 * go, pelYaw: s * 0.24 * go, pelRoll: c * 0.05 * go, chestYaw: -s * 0.3 * go, spinePitch: 0.08 + go * 0.1, headPitch: -0.08, headYaw: 0, headRoll: s * 0.05, thL: a.th, shL: a.sh, ftL: a.ft, thR: b.th, shR: b.sh, ftR: b.ft, wPos: [-0.33, 0.76 + Math.abs(c) * 0.03, -0.04 + s * 0.1 * go], wRot: [-1.2 - s * 0.14, 0.35, 1.45], modeR: [0.27, 0.86 - s * 0.05 * go, 0.2 - s * 0.16 * go] };
  }
  // Standing: her weight on one leg, the brush up by her shoulder. While everybody waits for the round, she has a snack.
  const sway = Math.sin(t * 2.1); const stand = { ...BRUSH, pelY: Math.abs(Math.sin(t * 4.2)) * 0.02, pelRoll: 0.07 + sway * 0.015, pelYaw: 0.06, spinePitch: 0.03, chestYaw: sway * 0.05, headRoll: -0.05 + sway * 0.03, headYaw: 0, thL: [-0.06, 0.05, -0.02], shL: [0.1, 0, 0], ftL: [-0.04, 0, 0], thR: [-0.2, -0.1, 0.13], shR: [0.34, 0, 0], ftR: [-0.12, 0, 0], wPos: [-0.27, 0.86 + sway * 0.012, 0.2], wRot: [-0.86 + sway * 0.04, 0.12, 1.36], modeR: [0.29, 0.83 - sway * 0.02, 0.24] };
  return waits ? { ...stand, ...bite((t * 0.62) % 1, t) } : stand;
}
