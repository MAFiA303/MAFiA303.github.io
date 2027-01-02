// Bursheh, the bassist who also does the sound. Hair combed back and tied, a big moustache over a round beard with grey in it,
// an open leather jacket over a black shirt with white buttons, his own in-ears (red is right, blue is left) and a black
// six-string bass with a brown neck that he carries over his shoulder like an axe. He stands on Adam's body
// (adam.glb), because both are broad; everything that makes him himself is put on here. In his left hand is what he throws next.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { strand, skin, weld, plain, egg, gloss } from './jassmin.js?v=2';
import { outline } from './ink.js?v=1';

const PI = Math.PI; const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k; const clamp = (v) => Math.max(0, Math.min(1, v)); const out = (k) => 1 - (1 - k) ** 3; const ease = (k) => k * k * (3 - 2 * k);
const [SKIN, LEATHER, SHIRT, PLACKET, CARGO, FLAP, BOOT, SOLE, STEEL, TAPE, PEARL] = [0xdca177, 0x17181d, 0x1b1f2a, 0x242938, 0x1b1e26, 0x262c38, 0x0f1014, 0x34373f, 0xdce2ea, 0x8d949b, 0xf6f3eb];
const RED = 0xe0262e; const BLUE = 0x2f7fe8; const YELLOW = 0xf4c420;
const ink = outline('0.0075'); const thin = outline('0.0042');
export const tube = (points, r, n = 20, closed = false, sides = 7) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : v3(...p))), closed), n, r, sides, closed);
export const rod = (r, h, n = 14, r2 = r) => new THREE.CylinderGeometry(r, r2, h, n); export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const print = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

/* ---------- What he throws ---------- */

// A coil of cable with a plug at either end, in-ears on their wire, and a battery. Each is about 1 wide and faces +Z. Lists of [geometry, look].
export const THINGS = {
  cable() {
    const wire = []; for (let i = 0; i <= 90; i += 1) { const a = (i / 90) * PI * 2 * 3.35 - 0.5; const r = 0.43 + Math.sin(i * 0.31) * 0.022 + (i / 90) * 0.03; wire.push(v3(Math.cos(a) * r, Math.sin(a) * r, (i / 90 - 0.5) * 0.16)); }
    const first = wire[0].clone(); const last = wire.at(-1).clone(); wire.unshift(first.clone().add(v3(0.1, -0.16, -0.03))); wire.push(last.clone().add(v3(-0.16, 0.05, 0.05)));
    const plug = (at, turn) => [[rod(0.062, 0.2, 12).translate(0, 0.1, 0), 'steel'], [rod(0.044, 0.1, 12, 0.058).translate(0, -0.03, 0), 'black'], [rod(0.064, 0.03, 12).translate(0, 0.05, 0), 'red']].map(([g, look]) => [g.rotateZ(turn).translate(at.x, at.y, at.z), look]);
    return [[tube(wire, 0.046, 150, false, 7), 'black'], ...plug(wire[0].clone().add(v3(0.03, -0.1, 0)), PI * 0.94), ...plug(wire.at(-1).clone().add(v3(-0.1, 0.02, 0)), PI * 0.46), [new THREE.TorusGeometry(0.1, 0.05, 7, 14).rotateY(PI / 2).scale(0.9, 1, 1.15).rotateZ(0.5).translate(Math.cos(2.1) * 0.45, Math.sin(2.1) * 0.45, 0), 'red']];
  },
  ears() {
    const shell = (s) => { const g = weld(egg(0, 0, 0, 0.17, 0.21, 0.12), egg(s * 0.03, -0.12, 0.02, 0.1, 0.1, 0.1)); return g.rotateZ(s * -0.35).translate(s * 0.34, 0.1, 0); }; const tip = (s) => weld(rod(0.05, 0.14, 10).rotateZ(PI / 2).translate(-s * 0.15, 0.03, 0.03), egg(-s * 0.2, 0.03, 0.03, 0.06, 0.085, 0.085)).translate(s * 0.34, 0.1, 0);
    return [[shell(-1), 'red'], [shell(1), 'blue'], [weld(tip(-1), tip(1)), 'soft'], [weld(tube([[-0.38, 0.28, 0], [-0.5, 0.42, -0.02], [-0.62, 0.2, -0.04], [-0.42, -0.2, 0], [0, -0.36, 0.02]], 0.026, 26, false, 6), tube([[0.38, 0.28, 0], [0.5, 0.42, -0.02], [0.62, 0.2, -0.04], [0.42, -0.2, 0], [0, -0.36, 0.02]], 0.026, 26, false, 6), tube([[0, -0.36, 0.02], [0.03, -0.5, 0], [-0.06, -0.62, 0], [0.02, -0.74, 0]], 0.032, 12, false, 6), rod(0.045, 0.12, 8).translate(0.02, -0.78, 0)), 'black']];
  },
  battery() {
    const turn = (g) => g.rotateZ(-PI / 2); return [[turn(rod(0.2, 0.62, 22).translate(0, 0.14, 0)), 'yellow'], [turn(rod(0.202, 0.3, 22).translate(0, -0.32, 0)), 'black'], [turn(weld(rod(0.19, 0.03, 20).translate(0, 0.465, 0), rod(0.075, 0.08, 12).translate(0, 0.51, 0), rod(0.19, 0.02, 20).translate(0, -0.48, 0))), 'steel'], [new THREE.ShapeGeometry(new THREE.Shape([[0.02, 0.15], [-0.1, -0.02], [-0.015, -0.02], [-0.045, -0.15], [0.095, 0.035], [0.01, 0.035], [0.065, 0.15]].map(([x, y]) => new THREE.Vector2(x, y)))).rotateZ(-PI / 2 + PI / 2).translate(0.15, 0, 0.206), 'bolt']];
  },
};
let looks = null; export const thingLooks = () => looks ||= { black: gloss(0x1d1f26, 0x9aa4b4), steel: gloss(0xb9c0c9), red: gloss(RED), blue: gloss(BLUE), yellow: gloss(YELLOW), soft: new THREE.MeshLambertMaterial({ color: 0xe4e0d8, emissive: 0xe4e0d8, emissiveIntensity: 0.25 }), bolt: new THREE.MeshBasicMaterial({ color: 0x14151a }) };
// One of them as an object, with its black line. thick: of the line, in its own measure.
export function thing(kind, thick = '0.05') { const g = new THREE.Group(); const all = thingLooks(); const line = outline(thick); for (const [geo, look] of THINGS[kind]()) { const m = new THREE.Mesh(geo, all[look]); m.userData.bare = true; m.name = 'Bursheh_Thing'; g.add(m); if (look !== 'bolt' && look !== 'soft') { const o = new THREE.Mesh(geo, line); o.userData.isOutline = true; g.add(o); } } return g; }

/* ---------- Hair and beard ---------- */

// Adam's head is almost a ball. Bursheh's is longer and slimmer, with flat cheeks. Head, hair, beard, nose and in-ears all go through this, so they still fit each other.
// 1.04 is the chin: above it he gets taller, below it the beard keeps its length.
const narrow = (y) => 0.87 - 0.03 * ease(clamp((1.2 - y) / 0.14)); const TALL = 1.075; const slim = (v) => { v.x *= narrow(v.y); v.y = v.y > 1.04 ? 1.04 + (v.y - 1.04) * TALL : v.y; return v; };
const slimmed = (g) => { const { position: p, normal: n } = g.attributes; const v = v3(); for (let i = 0; i < p.count; i += 1) { const y = p.getY(i); if (n) { v.fromBufferAttribute(n, i); v.x /= narrow(y); if (y > 1.04) v.y /= TALL; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); } slim(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; return g; };
const HEAD = { x: 0, y: 1.255, z: -0.012 }; const SKULL = { x: 0.186, y: 0.181, z: 0.183 }; const [ROOT, MID, GREY] = ['#0c0a0a', '#25201e', '#6d7377'].map((c) => new THREE.Color(c));
const on = (f, e, r = 1) => v3(HEAD.x + SKULL.x * r * Math.cos(e) * Math.sin(f), HEAD.y + SKULL.y * r * Math.sin(e), HEAD.z + SKULL.z * r * Math.cos(e) * Math.cos(f)); // f: round the head, 0 the face. e: up, 0 the height of the ears
const along = (list, x) => { let i = 0; while (i < list.length - 2 && x > list[i + 1][0]) i += 1; const [[x0, a], [x1, b]] = [list[i], list[i + 1]]; return mix(a, b, ease(clamp((x - x0) / (x1 - x0)))); };
// Where the hair begins: a high forehead, nearly straight across, then straight down on both sides of the face to the beard, over the ear, and down to the neck behind it.
const LINE = [[0, 0.82], [0.35, 0.81], [0.62, 0.85], [0.86, 0.81], [1.02, 0.62], [1.07, 0.36], [1.1, 0.08], [1.15, -0.3], [1.46, -0.3], [1.55, -0.1], [1.64, 0.12], [1.78, 0.06], [1.92, -0.4], [2.2, -0.56], [2.6, -0.66], [PI, -0.7]];
export function grid(rows, cols, at) { const pos = []; const ix = []; for (let i = 0; i <= rows; i += 1) for (let k = 0; k <= cols; k += 1) { const p = at(i / rows, k / cols); pos.push(p.x, p.y, p.z); } const w = cols + 1; for (let i = 0; i < rows; i += 1) for (let k = 0; k < cols; k += 1) { const a = i * w + k; ix.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
export const dyed = (g, paint) => { const p = g.attributes.position; const col = []; const c = new THREE.Color(); for (let i = 0; i < p.count; i += 1) { paint(c, p.getX(i), p.getY(i), p.getZ(i)); col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
const TIE = v3(-0.03, 1.128, -0.213);
const away = (c) => v3(c.x - HEAD.x, c.y - HEAD.y, c.z - HEAD.z).normalize();
function combed() { // tight to the head, every strand on its way to the tie
  const around = (k) => { const q = Math.abs(k - 0.5) * 2; return Math.sign(k - 0.5) * (q < 0.24 ? q * 3.54 : q < 0.5 ? 0.85 + (q - 0.24) * 1.35 : 1.2 + (q - 0.5) * 3.883); }; // closest together where the edge runs down beside the face
  const list = [dyed(grid(14, 92, (s, k) => { const f = around(k); const e0 = along(LINE, Math.abs(f)); return on(f, mix(e0, PI / 2, s), s < 0.01 ? 0.955 : 1 + Math.sin(s * PI) * 0.012); }), (c) => c.copy(ROOT))];
  for (let i = -10; i <= 10; i += 1) { const f0 = i * 0.118; const e0 = along(LINE, Math.abs(f0)) + 0.02; const a = on(f0, e0).sub(v3(HEAD.x, HEAD.y, HEAD.z)); const b = TIE.clone().sub(v3(HEAD.x, HEAD.y, HEAD.z)); const line = [];
    for (let n = 0; n <= 7; n += 1) { const k = n / 7; const flat = (q) => v3(q.x / SKULL.x, q.y / SKULL.y, q.z / SKULL.z); const [p, q] = [flat(a).normalize(), flat(b).normalize()]; const w = Math.acos(Math.max(-1, Math.min(1, p.dot(q)))); const d = p.multiplyScalar(Math.sin((1 - k) * w) / Math.sin(w)).addScaledVector(q, Math.sin(k * w) / Math.sin(w)); const r = (n ? 1.012 : 0.985) + (i % 2 ? 0.014 : 0) * Math.sin(k * PI); line.push([HEAD.x + d.x * SKULL.x * r, HEAD.y + d.y * SKULL.y * r, HEAD.z + d.z * SKULL.z * r]); }
    list.push(strand(line, [0.012, 0.03, 0.036, 0.034, 0.028, 0.018], [0.006, 0.013, 0.015, 0.015, 0.013, 0.01], { n: 7, steps: 16, face: away, tint: (k) => ROOT.clone().lerp(MID, Math.sin(k * PI) * (i % 3 ? 0.55 : 0.95)) })); }
  for (let i = 0; i < 7; i += 1) { const a = (i / 7) * PI * 2; const [u, w] = [Math.cos(a), Math.sin(a)]; list.push(strand([[-0.012 + u * 0.06, 1.172 + w * 0.042, -0.132], [-0.018 + u * 0.05, 1.156 + w * 0.036, -0.172], [-0.026 + u * 0.028, 1.137 + w * 0.022, -0.2], [TIE.x + u * 0.014, TIE.y + w * 0.012, TIE.z - 0.008]], [0.03, 0.034, 0.024, 0.016], [0.02, 0.024, 0.018, 0.013], { n: 7, steps: 9, face: v3(u, w, 0.01).normalize(), tint: (k) => ROOT.clone().lerp(MID, 0.25 + k * 0.4) })); } // and together into the tie
  return weld(list);
}
function tail() { // thick, a little wavy, over the back of his right shoulder
  const list = []; const [x, y, z] = [TIE.x, TIE.y, TIE.z]; for (let i = 0; i < 9; i += 1) { const a = (i / 9) * PI * 2; const [u, w] = [Math.cos(a), Math.sin(a)]; const s = i % 2 ? 1 : -1; const long = 0.3 + ((i * 7) % 5) * 0.022;
    list.push(strand([[x + u * 0.012, y + w * 0.012, z + 0.01], [x - 0.02 + u * 0.034, y - 0.045 + w * 0.02, z - 0.032 + w * 0.016], [x - 0.055 + u * 0.05 + s * 0.008, y - 0.13, z - 0.03 + w * 0.035], [x - 0.085 + u * 0.056 - s * 0.012, y - 0.22, z - 0.005 + w * 0.04], [x - 0.1 + u * 0.05 + s * 0.016, y - long, z + 0.02 + w * 0.036], [x - 0.095 + u * 0.03 - s * 0.02, y - long - 0.07, z + 0.035 + w * 0.02]], [0.016, 0.03, 0.037, 0.036, 0.027, 0.003], [0.014, 0.024, 0.03, 0.028, 0.02, 0.003], { n: 7, steps: 18, face: v3(u, 0.1, w).normalize(), tint: (k) => ROOT.clone().lerp(MID, 0.25 + k * 0.75) })); }
  return weld(list);
}
// The beard: a full body from ear to ear under the cheeks, two halves of a moustache, and the long locks that hang from it.
const JAW = [[0, 1.104], [0.24, 1.112], [0.46, 1.146], [0.8, 1.156], [1.0, 1.164], [1.13, 1.196], [1.22, 1.246], [1.5, 1.262]]; // its upper edge: how high, going round from the middle of the lip to the ear
const WIDE = [[0.9, 0.03], [0.92, 0.09], [0.95, 0.135], [1.0, 0.17], [1.06, 0.184], [1.12, 0.186], [1.25, 0.182]]; const DEEP = [[0.9, 0.03], [0.92, 0.075], [0.95, 0.105], [1.0, 0.134], [1.06, 0.153], [1.12, 0.163], [1.25, 0.164]]; const FORE = [[0.9, 0.115], [0.95, 0.088], [1.02, 0.046], [1.08, 0.02], [1.16, 0.004], [1.25, 0]];
const jaw = (f, y, r = 1) => v3(Math.sin(f) * along(WIDE, y) * r, y, along(FORE, y) + Math.cos(f) * along(DEEP, y) * r);
function full() { // what sits on the face and does not move
  const list = [dyed(grid(12, 44, (s, k) => { const f = (k - 0.5) * 2 * 1.56; const top = along(JAW, Math.abs(f)); const y = mix(top, 0.945, ease(s) * 0.5 + s * 0.5); return jaw(f, y, s < 0.01 ? 0.93 : 1 + Math.sin(s * PI) * 0.03); }), (c) => c.copy(ROOT))];
  for (const s of [-1, 1]) for (const [lift, wide, drop, far] of [[0, 0.026, 0, 0.158], [0.01, 0.021, -0.012, 0.172], [0.006, 0.016, 0.022, 0.136]]) list.push(strand([[s * 0.004, 1.158 + lift * 0.3, 0.172 + lift], [s * 0.045, 1.156, 0.178 + lift], [s * 0.09, 1.132 - drop, 0.168 + lift], [s * far * 0.86, 1.098 - drop, 0.143 + lift], [s * far, 1.092 - drop * 1.3, 0.122 + lift]], [0.01, wide, wide * 1.12, wide * 0.72, 0.002], [0.01, 0.02, 0.022, 0.015, 0.002], { n: 8, steps: 18, face: v3(s * 0.3, 0.1, 1).normalize(), tint: (k) => ROOT.clone().lerp(MID, k) })); // the moustache, its ends turned outwards
  for (const s of [-1, 1]) for (let i = 0; i < 8; i += 1) { const f = s * (0.6 + i * 0.125); const top = along(JAW, Math.abs(f)) - 0.004; const end = 0.99 - Math.cos(f) * 0.03; list.push(strand([0, 0.35, 0.7, 1].map((k) => jaw(f + s * k * -0.05, mix(top, end, k), 1.0 + 0.05 * Math.sin(k * PI * 0.8)).toArray()), [0.012, 0.03, 0.028, 0.003], [0.006, 0.015, 0.015, 0.003], { n: 7, steps: 9, face: (c) => v3(c.x, 0.1, c.z).normalize(), tint: (k) => ROOT.clone().lerp(MID, 0.15 + k * 0.5) })); } // down the cheeks
  return weld(list);
}
function long() { // what hangs, and swings: black locks, and over them the grey ones, thin and wavy, thickest in the middle
  const list = []; const put = (f, y0, drop, wide, r, grey, curl) => { const a = jaw(f, y0, r); const q = (k, side = 0) => { const y = mix(y0, y0 - drop, k); const c = jaw(f, Math.max(0.95, y), r); const g = clamp((k - 0.25) / 0.75); return [mix(c.x, Math.sin(f) * 0.1, g * 0.5) + side * curl, y, mix(c.z, 0.1 + Math.cos(f) * 0.1 * r, g * 0.6)]; };
    list.push(strand([a.toArray(), q(0.22, 0.7), q(0.44, -0.9), q(0.66, 0.9), q(0.85, -0.7), q(1, 0.3)], [wide * 0.55, wide, wide, wide * 0.85, wide * 0.5, 0.0015], [grey ? 0.004 : 0.01, grey ? 0.006 : 0.015, grey ? 0.006 : 0.015, grey ? 0.006 : 0.013, 0.007, 0.0015], { n: grey ? 5 : 7, steps: 15, face: v3(Math.sin(f), 0, Math.cos(f)).normalize(), tint: (k) => (grey ? ROOT.clone().lerp(MID, clamp(k * 4)).lerp(GREY, ease(clamp(k * 1.7 - 0.12)) * grey) : ROOT.clone().lerp(MID, 0.1 + k * 0.6)) })); };
  for (let i = -6; i <= 6; i += 1) put(i * 0.19, 1.062, 0.135 + Math.cos(i * 0.22) * 0.04 + (i % 2 ? 0 : 0.012), 0.036, 0.99, 0, i % 2 ? 0.008 : -0.008);
  for (let i = -16; i <= 16; i += 1) put(i * 0.066 + (i % 2) * 0.012, 1.08 - Math.abs(i % 3) * 0.014 - Math.abs(i) * 0.001, 0.118 + Math.cos(i * 0.085) * 0.036 + (((i + 20) * 5) % 4) * 0.007, 0.0056 + ((i + 20) % 3) * 0.0014, 1.118 + ((i + 20) % 3) * 0.012, [1, 0.3, 0.78, 0.12, 0.92, 0.5][(i + 20) % 6] * (1 - Math.abs(i) * 0.042), i % 2 ? 0.0062 : -0.0055);
  return weld(list);
}

/* ---------- The bass ---------- */

// Drawn the way a right-handed bassist holds it: neck to +X, the long horn up. Then turned in its own plane, so that in the fight he has it by the neck and the body is the heavy end.
function bass(shine) {
  const P = (list) => list.map(([x, y]) => new THREE.Vector2(x, y)); const shape = new THREE.Shape(); shape.splineThru(P([[-0.735, 0.01], [-0.722, 0.092], [-0.655, 0.15], [-0.56, 0.152], [-0.465, 0.12], [-0.37, 0.12], [-0.27, 0.146], [-0.17, 0.168], [-0.112, 0.166], [-0.108, 0.148], [-0.17, 0.118], [-0.245, 0.085], [-0.285, 0.045], [-0.285, -0.04], [-0.262, -0.068], [-0.215, -0.1], [-0.2, -0.132], [-0.225, -0.142], [-0.31, -0.118], [-0.42, -0.1], [-0.53, -0.132], [-0.625, -0.15], [-0.705, -0.1], [-0.735, 0.01]])); // the long horn with the button for the strap, the short one below
  const all = []; const add = (g, look, line = null) => all.push([g, look, line]); const std = (color, name) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.78 }); m.name = `Bursheh_${name}`; return m; }; const [wood, dark, board, steel, black] = [std(0x8e5835, 'Neck'), std(0x17191d, 'Dark'), std(0x2d1c14, 'Board'), gloss(0xe2e8f0), gloss(0x17191d, 0x4e5864)];
  add(new THREE.ExtrudeGeometry(shape, { depth: 0.036, bevelEnabled: true, bevelSize: 0.016, bevelThickness: 0.016, bevelSegments: 3, curveSegments: 40 }).translate(0, 0, -0.03), shine, ink);
  const neck = new THREE.Shape(P([[-0.3, 0.041], [0.45, 0.03], [0.45, -0.03], [-0.3, -0.041]])); add(new THREE.ExtrudeGeometry(neck, { depth: 0.02, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }).translate(0, 0, -0.008), wood, ink); add(new THREE.ExtrudeGeometry(neck, { depth: 0.008, bevelEnabled: false }).scale(1, 0.97, 1).translate(-0.02, 0, 0.0165), board);
  const head = new THREE.Shape(); head.splineThru(P([[0.445, 0.032], [0.475, 0.052], [0.54, 0.062], [0.62, 0.05], [0.652, 0.02], [0.644, -0.02], [0.61, -0.052], [0.535, -0.06], [0.475, -0.05], [0.445, -0.032], [0.445, 0.032]])); add(new THREE.ExtrudeGeometry(head, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1 }).translate(0, 0, -0.018), wood, ink); add(new THREE.ExtrudeGeometry(head, { depth: 0.003, bevelEnabled: false }).scale(0.985, 0.93, 1).translate(0.008, 0, 0.0025), dark);
  const pegs = [[0.49, 1], [0.545, 1], [0.6, 1], [0.49, -1], [0.545, -1], [0.6, -1]]; add(weld(...pegs.map(([x, s]) => weld(rod(0.0075, 0.05, 8).translate(x, s * 0.072, -0.008), egg(x, s * 0.104, -0.008, 0.021, 0.014, 0.007)))), black, thin); add(weld(...pegs.map(([x, s]) => rod(0.0085, 0.018, 10).rotateX(PI / 2).translate(x, s * 0.03, 0.012))), steel);
  add(weld(...Array.from({ length: 17 }, (_, i) => { const x = 0.43 - 0.72 * (1 - 2 ** (-i / 9)); return box(0.0042, mix(0.058, 0.077, (0.43 - x) / 0.72), 0.004, x, 0, 0.0245); })), steel);
  add(weld(box(0.052, 0.104, 0.014, -0.395, 0, 0.026), box(0.052, 0.104, 0.014, -0.52, 0, 0.026), box(0.062, 0.1, 0.016, -0.645, 0, 0.027)), black, thin); const six = [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]; add(weld(...six.map((k) => box(0.026, 0.008, 0.008, -0.648, k * 0.0155, 0.037))), steel);
  add(weld(...[[-0.47, -0.088], [-0.53, -0.105], [-0.585, -0.117], [-0.642, -0.106], [-0.56, -0.083], [-0.61, -0.08]].map(([x, y]) => rod(0.0115, 0.022, 12).rotateX(PI / 2).translate(x, y, 0.034)), egg(-0.1, 0.158, -0.01, 0.014, 0.01, 0.01), egg(-0.752, 0.02, -0.01, 0.014, 0.011, 0.011)), black, thin);
  add(weld(...six.map((k, i) => tube([[-0.648, k * 0.0155, 0.043], [-0.2, k * 0.0138, 0.038], [0.45, k * 0.0098, 0.028]], 0.0034 - i * 0.0004, 4, false, 5))), steel);
  for (const [g] of all) g.rotateZ(PI); return all;
}

// Supple stylized satin/leather sheen (broad directional rolloff + gentle edge Fresnel so leather ribs & puffer baffles never show harsh white dots!)
export function shiny(steps, name, color, much) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: steps, side: THREE.DoubleSide }); m.name = `Bursheh_${name}`; m.userData.own = name;
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `float lit1 = max(0.0, dot(normal, normalize(vec3(-0.36, 0.58, 0.73)))); float lit2 = max(0.0, dot(normal, normalize(vec3(0.70, 0.36, 0.62)))); float edge = pow(1.0 - clamp(abs(normal.z), 0.0, 1.0), 2.6); outgoingLight += ${much.toFixed(2)} * (vec3(0.036, 0.042, 0.052) * smoothstep(0.68, 0.94, lit1) + vec3(0.038, 0.044, 0.056) * smoothstep(0.90, 0.98, lit1) + vec3(0.026, 0.032, 0.042) * smoothstep(0.78, 0.96, lit2) + vec3(0.036, 0.042, 0.054) * edge);\n#include <opaque_fragment>`); }; return m;
}

// Takes a fresh copy of Adam's body and turns it into Bursheh. steps: the bands of light all fighters are painted with.
export function buildBursheh(root, steps, face) {
  const gone = []; root.traverse((o) => { if (o.isMesh && /Beard|Belt|Buckle|Btn|Coat|Cuff|Gazyr|Guitar|Gtr|Lapel|Papakha|Collar|VNeck/.test(o.name)) gone.push(o); }); for (const o of gone) o.removeFromParent();
  const bones = {}; root.traverse((o) => { if (o.isBone) bones[o.name] = o; }); root.updateMatrixWorld(true); const joint = (name, parent, at) => { const b = new THREE.Bone(); b.name = name; bones[parent].add(b); b.position.copy(bones[parent].worldToLocal(at.clone())); bones[name] = b; }; joint('Beard', 'Head', slim(v3(0, 1.085, 0.09))); joint('HairR', 'Head', slim(TIE.clone())); root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert(); let body = null; root.traverse((o) => { if (/Torso/.test(o.name)) body = o; });
  const paint = new Map(); const mat = (hex) => { if (!paint.has(hex)) { const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85 }); m.name = `Bursheh_${hex.toString(16)}`; paint.set(hex, m); } return paint.get(hex); }; const hide = shiny(steps, 'leather', LEATHER, 1); const lacquer = shiny(steps, 'lacquer', 0x14181b, 1.25);
  root.traverse((o) => {
    if (!o.isMesh) return; const n = o.name;
    if (/Head$|Ear[LR]$/.test(n)) o.geometry = slimmed(o.geometry.clone());
    if (/Head$/.test(n)) { o.material = o.material.clone(); o.material.map = face || null; return; }
    if (/Torso/.test(n)) { o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) { p.setX(i, p.getX(i) * 0.93); p.setZ(i, p.getZ(i) * 0.95); } p.needsUpdate = true; } // room for the jacket
    o.material = /Arm|Forearm/i.test(n) ? hide : mat(/Sole/.test(n) ? SOLE : /Boot/.test(n) ? BOOT : /Thigh|Shin/.test(n) ? CARGO : /Torso/.test(n) ? SHIRT : SKIN);
  });
  // Whatever hangs on the same bone and looks the same is drawn in one go: he has far more small parts than anybody else.
  const polish = new Map(); const shine = (hex) => { if (!polish.has(hex)) polish.set(hex, gloss(hex)); return polish.get(hex); }; const parts = new Map(); const into = (key, more, g) => { if (!parts.has(key)) parts.set(key, { ...more, list: [] }); parts.get(key).list.push(g); };
  const put = (bone, g, look, line = ink) => { if (/^(Head|Beard|HairR)$/.test(bone)) slimmed(g); g.applyMatrix4(back.clone().multiply(bones[bone].matrixWorld).invert()); const m = typeof look === 'number' ? mat(look) : look; into(`${bone} ${m.uuid} ${line?.uuid}`, { bone, look: m, line }, g); };
  const order = body.skeleton.bones; const cloth = (g, look, chain) => { const p = g.attributes.position; const [ix, w] = [[], []]; const q = v3(); for (let i = 0; i < p.count; i += 1) { const [a, b, k] = chain(q.fromBufferAttribute(p, i)); ix.push(order.indexOf(bones[a]), order.indexOf(bones[b]), 0, 0); w.push(1 - k, k, 0, 0); } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4)); const m = typeof look === 'number' ? mat(look) : look; into(`cloth ${m.uuid}`, { look: m }, g); };
  const trunk = (q) => (q.y > 0.89 ? ['Chest', 'Chest', 0] : q.y > 0.74 ? ['Spine', 'Chest', (q.y - 0.74) / 0.15] : ['Pelvis', 'Spine', clamp((q.y - 0.6) / 0.14)]);

  // The shirt hangs out over the trousers. White buttons all the way down
  const ring = (list, z = 0) => skin(list.map(([y, a, b]) => ({ c: v3(0, y, z), a: v3(1, 0, 0), b: v3(0, 0, -1), ra: a, rb: b })), 40); cloth(ring([[0.72, 0.19, 0.134], [0.62, 0.2, 0.145], [0.54, 0.208, 0.153], [0.515, 0.206, 0.152], [0.518, 0.19, 0.138]]), SHIRT, trunk); const chest = (y) => along([[0.515, 0.158], [0.62, 0.151], [0.72, 0.142], [0.82, 0.139], [0.92, 0.137], [1.0, 0.118], [1.04, 0.09]], y);
  cloth(plain(grid(14, 2, (s, k) => { const y = mix(0.52, 1.025, s); return v3((k - 0.5) * 0.044, y, chest(y) + 0.003); })), PLACKET, trunk); for (const y of [0.955, 0.875, 0.795, 0.715, 0.635, 0.56]) put(y > 0.89 ? 'Chest' : y > 0.68 ? 'Spine' : 'Pelvis', rod(0.0115, 0.006, 14).rotateX(PI / 2).translate(0, y, chest(y) + 0.008), PEARL, null);

  // The jacket stands wide open. [height, half width, half depth, how far it is open]
  const COAT = [[0.585, 0.24, 0.186, 0.62], [0.61, 0.249, 0.193, 0.6], [0.68, 0.242, 0.187, 0.58], [0.76, 0.234, 0.178, 0.58], [0.84, 0.238, 0.178, 0.64], [0.91, 0.243, 0.18, 0.74], [0.97, 0.233, 0.168, 0.84], [1.01, 0.198, 0.147, 0.96], [1.04, 0.146, 0.12, 1.12], [1.068, 0.112, 0.102, 1.24]];
  const wide = COAT.map(([y, a]) => [y, a]); const deep = COAT.map(([y, , b]) => [y, b]); const open = COAT.map(([y, , , c]) => [y, c]); const front = (x, y, lift = 0) => v3(x, y, along(deep, y) * Math.sqrt(Math.max(0.02, 1 - (x / along(wide, y)) ** 2)) + lift);
  cloth(grid(20, 46, (s, k) => { const y = mix(0.585, 1.068, s); const gap = along(open, y); const f = mix(gap, PI * 2 - gap, k); const fold = 1 + Math.sin(f * 9 + y * 20) * 0.006 * clamp((0.8 - y) * 6); return v3(Math.sin(f) * along(wide, y) * fold, y, Math.cos(f) * along(deep, y) * fold); }), hide, trunk);
  const sheet = (points, lift, look) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.01, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1 }); const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) p.setZ(i, front(p.getX(i), p.getY(i), lift + p.getZ(i)).z); g.computeVertexNormals(); return cloth(plain(g), look, trunk); }; const zip = (points, s = 1) => cloth(plain(tube(points.map(([x, y]) => front(s * x, y, 0.014)), 0.0062, 26)), STEEL, trunk);
  for (const s of [-1, 1]) {
    const m = (list) => (s > 0 ? list : list.map(([x, y]) => [-x, y]).reverse()); const side = s < 0 ? 'L' : 'R';
    sheet(m([[0.088, 1.05], [0.118, 1.062], [0.19, 0.985], [0.204, 0.955], [0.17, 0.948], [0.136, 0.985]]), 0.014, hide); sheet(m([[0.128, 0.975], [0.172, 0.94], [0.212, 0.9], [0.196, 0.862], [0.158, 0.79], [0.124, 0.725], [0.112, 0.72], [0.112, 0.84]]), 0.008, hide); // collar and lapel
    { const q = front(s * 0.184, 0.963, 0.03); put('Chest', egg(q.x, q.y, q.z, 0.0095, 0.0095, 0.006), shine(STEEL), null); } // a snap
    // Ribs over the shoulder and the upper arm, and a short zip at the wrist
    const line = new THREE.CatmullRomCurve3([v3(s * 0.15, 1.01, -0.004), v3(s * 0.3, 0.94, -0.012), v3(s * 0.43, 0.874, -0.018)]); const ribs = []; for (let i = 0; i <= 30; i += 1) { const k = i / 30; const d = line.getTangentAt(k); const b = v3().crossVectors(d, v3(0, 0, 1)).normalize(); const r = (0.101 - k * 0.022) * (1 + (i % 5 === 0 ? -0.055 : 0.012)) * (i === 30 ? 0.9 : 1); ribs.push({ c: line.getPointAt(k), a: v3().crossVectors(b, d).normalize(), b: b.multiplyScalar(-1), ra: r, rb: r }); } const cap = skin(ribs, 26); if (s < 0) { const ix = cap.index; for (let i = 0; i < ix.count; i += 3) { const x = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, x); } cap.computeVertexNormals(); } cloth(cap, hide, () => [`UpperArm${side}`, `UpperArm${side}`, 0]);
    put(`Forearm${side}`, rod(0.064, 0.03, 18).rotateZ(PI / 2 - s * 0.43).translate(s * 0.592, 0.8, 0.006), hide, thin); put(`Forearm${side}`, tube([[s * 0.5, 0.855, 0.068], [s * 0.55, 0.83, 0.071], [s * 0.6, 0.806, 0.07]], 0.005, 6), shine(STEEL), null);
    sheet(m([[0.026, 1.03], [0.074, 1.05], [0.09, 1.0], [0.06, 0.962], [0.018, 0.992]]), 0.0, PLACKET); { const q = front(s * 0.062, 0.982, 0.018); put('Chest', egg(q.x, q.y, q.z, 0.009, 0.009, 0.005), PEARL, null); } // the collar of the shirt, buttoned down
    // Cargo trousers: a pocket on either leg, and folds where they meet the boots
    put(`Thigh${side}`, new THREE.BoxGeometry(0.03, 0.105, 0.09, 1, 1, 1).translate(s * 0.208, 0.425, 0.004), CARGO, thin); put(`Thigh${side}`, box(0.036, 0.034, 0.098, s * 0.208, 0.47, 0.004), FLAP, thin); for (const [y, r, lean] of [[0.19, 0.068, 0.1], [0.158, 0.07, -0.08]]) put(`Shin${side}`, new THREE.TorusGeometry(r, 0.0135, 8, 22).scale(1, 1, 0.9).rotateX(PI / 2 + lean).rotateY(s * 0.4).translate(s * 0.128, y, 0.004), CARGO, y < 0.17 ? thin : null);
    put(`Foot${side}`, weld([0.065, 0.1].map((z, i) => box(0.066, 0.009, 0.01, s * 0.13, 0.132 - i * 0.02, z))), FLAP, null);
    // His in-ears
    put('Head', weld(egg(s * 0.196, 1.205, 0.012, 0.016, 0.023, 0.018), egg(s * 0.192, 1.19, 0.016, 0.014, 0.014, 0.014)), shine(s < 0 ? RED : BLUE), thin); put('Head', tube([[s * 0.2, 1.222, 0.018], [s * 0.208, 1.258, 0.008], [s * 0.209, 1.252, -0.03], [s * 0.196, 1.205, -0.056], [s * 0.172, 1.158, -0.076], [s * 0.14, 1.115, -0.088], [s * 0.1, 1.082, -0.097], [s * 0.058, 1.058, -0.1], [s * 0.022, 1.04, -0.118], [0, 1.026, -0.128]], 0.005, 34), shine(0x1d1f26), null);
  }
  put('Head', weld(egg(0, 1.026, -0.129, 0.0085, 0.013, 0.0085), tube([[0, 1.03, -0.127], [0.003, 1.006, -0.137], [0.004, 0.982, -0.139], [0.004, 0.962, -0.122]], 0.0055, 12)), shine(0x1d1f26), null); // both wires meet at the back of the neck and go down inside the jacket
  zip([[0.214, 0.905], [0.186, 0.845], [0.15, 0.775], [0.126, 0.725], [0.134, 0.67], [0.146, 0.61]]); zip([[0.19, 0.84], [0.178, 0.77], [0.164, 0.7], [0.158, 0.61]], -1); zip([[0.226, 0.72], [0.206, 0.708], [0.19, 0.7]], -1); // the long one across, a straight one, a pocket
  // Gaffer tape on one hip, a coil of cable on the other
  const roll = (r0, r1, w) => new THREE.LatheGeometry([[r0, -w], [r1, -w], [r1, w], [r0, w], [r0, -w]].map(([x, y]) => new THREE.Vector2(x, y)), 26).rotateZ(PI / 2).rotateY(0.5); put('Pelvis', roll(0.036, 0.062, 0.024).translate(-0.24, 0.5, 0.1), TAPE, thin); put('Pelvis', roll(0.03, 0.037, 0.0245).translate(-0.24, 0.5, 0.1), 0x8a5a34, null);
  const coil = thing('cable'); coil.scale.setScalar(0.19); coil.rotation.set(0, PI / 2 - 0.25, 0.3); coil.position.set(0.258, 0.475, 0.06); coil.updateMatrix(); back.clone().multiply(bones.Pelvis.matrixWorld).invert().multiply(coil.matrix).decompose(coil.position, coil.quaternion, coil.scale); bones.Pelvis.add(coil);

  // A nose that somebody could find in the dark, and everything that grows
  put('Head', weld(strand([[0, 1.25, 0.15], [0, 1.222, 0.168], [0, 1.19, 0.186], [0, 1.172, 0.184]], [0.01, 0.0145, 0.02, 0.012], [0.008, 0.013, 0.018, 0.01], { n: 10, steps: 10, face: v3(1, 0, 0.01) }), egg(0.018, 1.175, 0.166, 0.0125, 0.011, 0.014), egg(-0.018, 1.175, 0.166, 0.0125, 0.011, 0.014)), SKIN, null);
  const locks = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: THREE.DoubleSide }); locks.name = 'Bursheh_Hair'; put('Head', combed(), locks, thin); put('HairR', tail(), locks, thin); put('Head', new THREE.TorusGeometry(0.033, 0.0125, 8, 18).rotateX(0.95).translate(TIE.x - 0.004, TIE.y - 0.012, TIE.z - 0.014), RED, null); put('Head', full(), locks, thin); put('Beard', long(), locks, thin);

  for (const [g, look, line] of bass(lacquer)) put('Weapon', g, look, line);
  for (const { bone, look, line, list } of parts.values()) {
    if (!bone) { const g = mergeGeometries(list.map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); return n; })); const m = new THREE.SkinnedMesh(g, look); m.name = 'Bursheh_Cloth'; m.frustumCulled = false; m.bind(body.skeleton, body.bindMatrix); body.parent.add(m); continue; }
    const g = weld(...list); const m = new THREE.Mesh(g, look); m.name = 'Bursheh_Part'; m.userData.bare = !look.isMeshStandardMaterial && !look.userData.own; bones[bone].add(m); if (line) { const o = new THREE.Mesh(g, line); o.userData.isOutline = true; bones[bone].add(o); }
  }
  // What he throws next. The game shows one of the three.
  const hand = back.clone().multiply(bones.HandR.matrixWorld).invert(); for (const [kind, [size, turn]] of Object.entries({ cable: [0.25, [0.2, -1.2, 0.3]], ears: [0.24, [0.1, -0.9, 0]], battery: [0.23, [0.2, -0.9, 0.9]] })) { const g = thing(kind, '0.032'); g.name = `Bursheh_Held_${kind}`; g.visible = false; g.scale.setScalar(size); g.position.copy(v3(0.7, 0.71, 0.05).applyMatrix4(hand)); g.quaternion.setFromRotationMatrix(hand).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn))); bones.HandR.add(g); }
  return root;
}

/* ---------- How he moves ---------- */


// Which part of a stroke he is in: drawn back (pull), through it (hit), and h, which lets go again at the end.
export function stroke(p, c, m) { const k = c.pace * (p.quick ? 0.8 : 1); const w = Math.max(1, Math.round(m.wind * k)); const rest = clamp((p.mt - w - m.open) / Math.max(1, Math.round(m.rest * k))); const hit = p.mt > w ? out(clamp((p.mt - w) / Math.min(m.open, 6))) : 0; return { pull: p.mt <= w ? out(clamp((p.mt + 1) / w)) : 1, hit, h: hit * (1 - (rest > 0.5 ? out((rest - 0.5) * 2) : 0)), live: p.mt > w && p.mt <= w + m.open }; }
// He has the bass by the top of its neck, in his right hand (the arm called L: the names are as the crowd sees him). Where that
// hand is, and which way the heavy end points: tilt 0 is straight up, positive is forward, turn swings it to his left. two: the other hand helps.
const GRIP = -0.32; const HELP = -0.06;
export function axe(hand, tilt, turn = 0, { two = false, roll = PI / 2, grip = GRIP, help = HELP } = {}) {
  const [cz, sz, ct, st, cy, sy] = [Math.cos(roll), Math.sin(roll), Math.cos(tilt), Math.sin(tilt), Math.cos(turn), Math.sin(turn)]; const [x, y, z] = [cz, sz * ct, sz * st]; const way = [x * cy + z * sy, y, -x * sy + z * cy];
  return { wPos: hand.map((v, i) => v - grip * way[i]), wRot: [tilt, turn, roll], modeL: [grip, 0, 0, 1], handL: 'fist', ...(two ? { modeR: [help, 0, 0, 1], handR: 'fist' } : { handR: 'pick' }) };
}
// The way one really plays it: neck to his left, his right hand over the strings. beat: how far the fingers are through a note.
const plays = (t, loud = 1) => { const beat = Math.sin(t * 7.4); const a = 0.42; return { wPos: [0.25, 0.9 + beat * 0.006, 0.27], wRot: [0.1, 0, PI + a], modeL: [0.47, 0.02 + beat * 0.022 * loud, 0.05, 1], handL: 'pick', modeR: [-0.3 + Math.sin(t * 1.85) * 0.05, 0, -0.02, 1], handR: 'grip' }; };
export function burshehPose(p, { way, t, fast, win, waits, M, cast }) {
  const nod = Math.sin(t * 3.7); // slow. It is a doom band
  if (win) { const up = Math.abs(Math.sin(t * 4.2)); return { ...axe([-0.3, 1.2 + up * 0.05, 0.1], -0.12 + Math.sin(t * 4.2) * 0.1, -0.25), pelY: up * 0.05, pelYaw: Math.sin(t * 2.1) * 0.16, chestPitch: -0.1, headPitch: -0.16 + up * 0.1, headRoll: Math.sin(t * 2.1) * 0.08, modeR: [0.33, 1.27 + up * 0.06, 0.2], handR: 'horns', thL: [-0.14, 0, -0.14], shL: [0.24, 0, 0], thR: [-0.14, 0, 0.14], shR: [0.24, 0, 0] }; }
  if (p.carried) return { ...axe([-0.36, 0.96, 0.26], -0.5, 0.3), modeR: [0.38, 1.08 + Math.sin(t * 13) * 0.14, 0.3], handR: 'open' };
  if (p.stun) return { ...axe([-0.42, 1.02, 0.06], -0.9, -0.9), modeR: [0.42, 1.06, 0.12], handR: 'open' };
  if (p.move) {
    const { pull, hit, h, live } = stroke(p, cast, M[p.move] || M[1]); const o = { smear: live && p.move !== 8, headYaw: 0 };
    const step = p.ground ? { pelY: -0.07 - h * 0.05, thL: [-0.14 - h * 0.62, 0, -0.09], shL: [0.42 + h * 0.34, 0, 0], thR: [0.2 + h * 0.42, 0, 0.09], shR: [0.4, 0, 0] } : { thL: [-0.7, 0, -0.09], shL: [1.0, 0, 0], thR: [0.24, 0, 0.09], shR: [0.7, 0, 0] };
    if (p.move === 1) return { ...o, ...step, ...axe([mix(-0.3, -0.06, h), mix(1.06, 0.86, h), mix(0.02, 0.36, h)], mix(-1.0, 1.62, hit), mix(0.1, 0.35, h)), spinePitch: mix(-0.08, 0.28, h), chestYaw: mix(-0.5, 0.55, h) * pull, modeR: [0.34, 0.84, mix(0.2, -0.06, h)] }; // off the shoulder, straight down
    if (p.move === 2) return { ...o, ...step, ...axe([mix(0.1, -0.24, h), mix(0.72, 0.92, h), 0.32], PI / 2, mix(1.35, -1.15, hit), { two: true }), pelYaw: mix(0.5, -0.4, h) * pull, chestYaw: mix(0.8, -0.65, h) * pull, spinePitch: 0.14 }; // and back across
    if (p.move === 3) return { ...o, ...step, ...axe([mix(-0.1, -0.02, h), mix(1.3, 0.64, h), mix(-0.02, 0.56, h)], mix(-1.9, 1.82, hit), 0.1, { two: true }), pelY: mix(0.05, -0.16, h), spinePitch: mix(-0.34, 0.62, h), chestPitch: mix(-0.1, 0.12, h), headPitch: mix(-0.2, 0.1, h), chestYaw: mix(-0.25, 0.1, h) }; // both hands, from behind his back to the boards
    if (p.move === 4) return { ...o, ...step, ...axe([mix(-0.3, -0.08, h), mix(0.58, 1.14, h), mix(0.02, 0.34, h)], mix(2.9, 0.15, hit), mix(0.5, 0, h), { two: true }), pelY: mix(-0.24, 0.07, h), spinePitch: mix(0.4, -0.24, h), headPitch: mix(0.05, -0.28, h), chestYaw: mix(-0.35, 0.3, h) }; // from the floor up
    if (p.move === 5) return { ...o, ...axe([-0.08, 0.9, 0.34], PI / 2, mix(-1.5, 1.25, hit), { two: true }), pelPitch: 0.1 + h * 0.2, pelYaw: mix(-0.5, PI * 2, hit) * (h > 0 ? 1 : pull), chestYaw: 0.2 * h, thL: [-0.85, 0, -0.1], shL: [1.3, 0, 0], thR: [0.1, 0, 0.1], shR: [0.6, 0, 0] }; // a whole turn in the air
    if (p.move === 6) { const slam = p.mt > M[6].wind; return { ...o, ...axe([-0.05, slam ? 0.84 : 1.24, slam ? 0.26 : 0.1], slam ? PI - 0.1 : -0.4, 0, { two: true }), spinePitch: slam ? 0.34 : -0.26, headPitch: slam ? 0.3 : -0.1, thL: [-1.1, 0, -0.16], shL: [1.5, 0, 0], thR: [-0.9, 0, 0.16], shR: [1.45, 0, 0] }; } // down on it with all he has
    if (p.move === 7) return { ...o, ...axe([-0.16, 0.84, 0.3], 1.52, 0.12, { two: true }), pelPitch: 0.3, spinePitch: 0.3, headPitch: -0.45, chestYaw: -0.3, thL: [-1.1, 0, -0.08], shL: [0.85, 0, 0], thR: [0.66, 0, 0.08], shR: [0.25, 0, 0] }; // like a battering ram
    if (p.move === 9) return { ...o, ...plays(t, 1.6), wPos: [0.02, 0.72, 0.52], wRot: [0.1, -1.12, PI + 0.26], pelY: -0.27, pelPitch: -0.34, spinePitch: -0.24, headPitch: -0.3 + Math.sin(t * 15) * 0.1, chestYaw: 0.1, thL: [-0.34, 0, -0.16], shL: [1.9, 0, 0], ftL: [0.6, 0, 0], thR: [-0.3, 0, 0.16], shR: [1.86, 0, 0], ftR: [0.6, 0, 0] }; // on his knees across the stage, still playing
    const low = !p.triple && p.kit === (hit > 0 ? 1 : 0); // a cable is thrown from the side, the other two from above. What has just left does not count any more
    return { ...o, ...step, ...axe([-0.33, 0.86, mix(0.1, 0.02, h)], mix(-0.5, -1.1, h), -0.2), smear: false, spinePitch: mix(-0.2, 0.26, h), chestYaw: mix(0.62, -0.5, h), headPitch: -0.05, modeR: low ? [mix(0.46, 0.1, h), mix(0.9, 0.92, h), mix(-0.1, 0.46, h)] : [mix(0.36, 0.12, h), mix(1.3, 0.98, h), mix(-0.12, 0.46, h)], handR: hit > 0.3 ? 'open' : 'pick' };
  }
  if (p.roll) return { ...axe([-0.2, 0.78, 0.24], 0.6), modeR: [0.22, 0.74, 0.24], handR: 'fist' };
  if (p.low) return { ...axe([-0.07, 0.72, 0.4], PI - 0.22, 0.12, { two: true }), pelY: -0.3, spinePitch: 0.26, chestYaw: 0, headPitch: -0.2 }; // behind it: it stands on the boards like a shield
  if (p.dash) return { ...axe([-0.38, 0.72, -0.14], -1.95, 0.3), modeR: [0.3, 0.92, 0.3], handR: 'fist' };
  if (!p.ground) return p.hang ? null : { ...axe([-0.38, 1.04, 0.14], -0.75, -0.3), modeR: [0.4, 0.96, 0.14], thL: [mix(-0.95, -0.3, clamp((p.vy + 5) / 10)), 0, -0.1], shL: [1.25, 0, 0], thR: [0.1, 0, 0.1], shR: [0.6, 0, 0] };
  if (fast > 0.5 && p.vx * p.face > -0.4) { // heavy steps, the bass on his shoulder
    const go = clamp(fast / 2.8); const [s, c] = [Math.sin(way), Math.cos(way)]; const leg = (q, w) => ({ th: [-q * 0.8 * go - 0.16, 0, 0], sh: [Math.max(0.1, (w * 0.75 + 0.6) * go), 0, 0], ft: [-0.14 + Math.max(0, -q) * 0.4 * go, 0, 0] }); const [a, b] = [leg(s, c), leg(-s, -c)];
    return { ...axe([-0.3, 0.88 + Math.abs(c) * 0.04, 0.2 + s * 0.03], -0.86 - Math.abs(c) * 0.08, -0.05), pelY: -0.05 + Math.abs(c) * 0.085 * go, pelYaw: s * 0.2 * go, pelRoll: c * 0.05 * go, chestYaw: -s * 0.24 * go, spinePitch: 0.12 + go * 0.1, headPitch: -0.08, headYaw: 0, headRoll: s * 0.05, thL: [a.th[0], 0, -0.07], shL: a.sh, ftL: a.ft, thR: [b.th[0], 0, 0.07], shR: b.sh, ftR: b.ft, modeR: [0.31, 0.82 - s * 0.06 * go, 0.16 - s * 0.24 * go] };
  }
  // While everybody waits for the round he plays. Then the bass goes up on his shoulder, and the next thing to throw is in his other hand.
  if (waits) return { ...plays(t), pelY: -0.03 + Math.abs(nod) * 0.02, spinePitch: 0.08 + nod * 0.05, headPitch: 0.06 + nod * 0.2, headYaw: 0.06, headRoll: 0.05, chestYaw: -0.08, thL: [-0.2, 0.08, -0.15], shL: [0.34, 0, 0], thR: [-0.14, -0.1, 0.15], shR: [0.28, 0, 0] };
  return { ...axe([-0.29, 0.87 + nod * 0.008, 0.21], -0.84 + nod * 0.03, -0.05), pelY: -0.03 + Math.abs(nod) * 0.012, pelYaw: -0.05, spinePitch: 0.06 + nod * 0.02, chestYaw: -0.06, headPitch: nod * 0.05, headRoll: 0.03, headYaw: 0, thL: [-0.22, 0.08, -0.15], shL: [0.34, 0, 0], ftL: [-0.12, 0, 0], thR: [-0.02, -0.14, 0.17], shR: [0.24, 0, 0], ftR: [-0.16, 0, 0], modeR: [0.34, 0.8 - nod * 0.012, 0.25] };
}
