// Adi: a runner with a tennis racket. He shares the skeleton of the other fighters (saad.glb, loaded anyway); everything
// that makes him Adi is put on here: long strong legs in shorts, running shoes, jacket, beanie, headphones, glasses, racket.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z); const PI = Math.PI;
const SKIN = 0xb9764f; const NAVY = 0x1c2a40; const SHORTS = 0x14171d; const CREAM = 0xe6dcc6; const BALL = 0xd4e83a; const RED = 0xc8202c; const BLACK = 0x15171b;
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
const weld = (...list) => mergeGeometries(list.flat().map(plain));
const ball = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 16, 12).scale(a, b, c).translate(x, y, z);
const tube = (points, r, n = 20, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => v3(...p)), closed), n, r, 7, closed);
const ink = new THREE.MeshBasicMaterial({ color: 0x090b0f, side: THREE.BackSide });
ink.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed += normalize(normal) * 0.0075;\n#include <project_vertex>'); };
// Wool, knitted in ribs: a round shape whose radius goes up and down all the way round.
export function knit(profile, ribs = 30, deep = 0.006) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), ribs * 4); const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) { const [x, z] = [p.getX(i), p.getZ(i)]; const r = Math.hypot(x, z); if (r < 0.02) continue; const k = 1 + (Math.cos(Math.atan2(z, x) * ribs) * deep) / r; p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g;
}

export function racket() {
  const g = new THREE.Group(); const oval = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * PI * 2; return [0.415 + Math.cos(a) * 0.205, Math.sin(a) * 0.158, 0]; });
  const c = document.createElement('canvas'); c.width = 256; c.height = 200; const x = c.getContext('2d'); x.strokeStyle = 'rgba(244,246,238,.95)'; x.lineWidth = 2.6; x.beginPath(); x.ellipse(128, 100, 124, 97, 0, 0, 7); x.clip(); x.beginPath(); for (let i = 4; i < 256; i += 15) { x.moveTo(i, 0); x.lineTo(i, 200); } for (let i = 6; i < 200; i += 15) { x.moveTo(0, i); x.lineTo(256, i); } x.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const strings = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.31), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); strings.position.x = 0.415; strings.name = 'Adi_Strings'; strings.userData.bare = true;
  return { parts: [[weld(tube(oval, 0.0185, 56, true), tube([[0.06, 0.012, 0], [0.14, 0.05, 0], [0.24, 0.092, 0]], 0.015, 8), tube([[0.06, -0.012, 0], [0.14, -0.05, 0], [0.24, -0.092, 0]], 0.015, 8)), RED], [new THREE.CylinderGeometry(0.027, 0.03, 0.34, 10).rotateZ(PI / 2).translate(-0.1, 0, 0), BLACK], [new THREE.CylinderGeometry(0.0285, 0.0285, 0.03, 10).rotateZ(PI / 2).translate(0.055, 0, 0), CREAM]], strings };
}

// Takes a fresh copy of the shared body and turns it into Adi.
export function buildAdi(root) {
  const gone = []; root.traverse((o) => { if (/Hair|Curl|Temple|Chain|Frog|Guitar|Gtr|Pendant|Sphere|Collar/.test(o.name) && o.isMesh) gone.push(o); }); for (const o of gone) o.removeFromParent();
  root.updateMatrixWorld(true); const bones = {}; root.traverse((o) => { if (o.isBone) bones[o.name] = o; }); const back = root.matrixWorld.clone().invert(); const paint = new Map(); const mat = (hex) => { if (!paint.has(hex)) { const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.8 }); m.name = `Adi_${hex.toString(16)}`; paint.set(hex, m); } return paint.get(hex); };
  root.traverse((o) => {
    if (!o.isMesh) return; const n = o.name;
    if (/Head$/.test(n)) return; o.material = mat(/Sole/.test(n) ? 0xf2efe6 : /Boot/.test(n) ? BALL : /Shin|Thigh|Palm|Index|Middle|Ring|Pinky|Thumb|Neck|Ear/.test(n) ? SKIN : NAVY);
    if (!/Shin|Thigh/.test(n)) return; o.geometry = o.geometry.clone(); const p = o.geometry.attributes.position; const side = /L$/.test(n) ? -1 : 1; const thigh = /Thigh/.test(n); // a runner's legs: big above the knee, big calves, thin ankles
    for (let i = 0; i < p.count; i += 1) { const [y, cx] = [p.getY(i), side * (thigh ? 0.105 : 0.112)]; const k = thigh ? 1.02 + 0.3 * Math.exp(-(((y - 0.47) / 0.12) ** 2)) : 0.84 + 0.52 * Math.exp(-(((y - 0.285) / 0.07) ** 2)); p.setX(i, cx + (p.getX(i) - cx) * k); p.setZ(i, p.getZ(i) * k - (thigh ? 0 : 0.012 * Math.exp(-(((y - 0.29) / 0.07) ** 2)))); } p.needsUpdate = true; o.geometry.computeVertexNormals();
  });
  // Every piece is drawn where it sits on the standing body, then handed to the bone that carries it.
  const put = (bone, geometry, hex, line = true) => { const g = geometry; g.applyMatrix4(back.clone().multiply(bones[bone].matrixWorld).invert()); const m = new THREE.Mesh(g, typeof hex === 'number' ? mat(hex) : hex); m.name = 'Adi_Part'; bones[bone].add(m); if (line) { const o = new THREE.Mesh(g, ink); o.userData.isOutline = true; bones[bone].add(o); } return m; };
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const x = s * 0.105; put(`Thigh${n}`, weld(ball(x - 0.036, 0.405, 0.07, 0.036, 0.06, 0.034), ball(x + 0.036, 0.41, 0.07, 0.036, 0.066, 0.034), ball(x, 0.45, 0.085, 0.032, 0.06, 0.028)), SKIN); // the two drops above the knee
    put(`Shin${n}`, weld(ball(x - 0.034, 0.28, -0.07, 0.038, 0.07, 0.038), ball(x + 0.042, 0.285, -0.068, 0.038, 0.066, 0.038)), SKIN); // the calf, in two
    put(`Thigh${n}`, new THREE.CylinderGeometry(0.103, 0.128, 0.2, 18, 1, true).translate(s * 0.1, 0.53, 0), new THREE.MeshStandardMaterial({ color: SHORTS, side: THREE.DoubleSide, name: 'Adi_Shorts' })); put(`Thigh${n}`, new THREE.BoxGeometry(0.012, 0.185, 0.034).translate(s * 0.222, 0.53, 0), 0xf2efe6, false);
    put(`Shin${n}`, new THREE.CylinderGeometry(0.056, 0.06, 0.06, 14).translate(s * 0.113, 0.165, 0.004), 0xf2efe6); // socks
    put(`Foot${n}`, weld([0.075, 0.11, 0.145].map((z, i) => new THREE.BoxGeometry(0.07 - i * 0.008, 0.01, 0.012).rotateX(0.55).translate(s * 0.115, 0.128 - i * 0.017, z))), 0xf2efe6, false); put(`Foot${n}`, tube([[s * 0.186, 0.065, -0.03], [s * 0.19, 0.095, 0.03], [s * 0.18, 0.05, 0.11]], 0.009, 10), RED, false);
  }
  put('Pelvis', new THREE.CylinderGeometry(0.168, 0.182, 0.13, 20).scale(1, 1, 0.78).translate(0, 0.585, 0), SHORTS);
  put('Chest', weld(tube([[-0.13, 1.035, 0.03], [-0.1, 1.02, 0.115], [0, 0.985, 0.145], [0.1, 1.02, 0.115], [0.13, 1.035, 0.03], [0.09, 1.05, -0.08], [0, 1.055, -0.105], [-0.09, 1.05, -0.08]], 0.036, 40, true)), CREAM); // fleece
  put('Chest', ball(0, 0.985, -0.13, 0.155, 0.085, 0.07), 0x6b6e72); put('Chest', new THREE.BoxGeometry(0.014, 0.3, 0.012).translate(0, 0.8, 0.135), 0xb9c3cb, false); // hood, zip
  const bib = document.createElement('canvas'); bib.width = 160; bib.height = 116; const q = bib.getContext('2d'); q.fillStyle = '#f6f3ea'; q.fillRect(0, 0, 160, 116); q.fillStyle = '#c8202c'; q.fillRect(0, 0, 160, 20); q.fillStyle = '#14171b'; q.font = '900 74px "Lexend", "Avenir Next", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('404', 80, 72); const bt = new THREE.CanvasTexture(bib); bt.colorSpace = THREE.SRGBColorSpace;
  const number = put('Chest', new THREE.PlaneGeometry(0.17, 0.123, 6, 1).translate(0, 0.815, 0.147), new THREE.MeshBasicMaterial({ map: bt, name: 'Adi_Bib' }), false); number.userData.bare = true;
  put('Head', ball(0, 1.245, -0.036, 0.1765, 0.105, 0.142), 0x241914); // short hair under the beanie
  put('Head', weld(knit([[0.186, 1.312], [0.199, 1.32], [0.2, 1.375], [0.188, 1.388]], 30, 0.007), knit([[0.19, 1.37], [0.187, 1.41], [0.165, 1.462], [0.115, 1.5], [0.05, 1.517], [0.001, 1.52]], 30, 0.005)), CREAM);
  put('Head', weld(tube([[-0.205, 1.24, 0], [-0.214, 1.36, 0], [-0.16, 1.49, 0], [0, 1.545, 0], [0.16, 1.49, 0], [0.214, 1.36, 0], [0.205, 1.24, 0]], 0.0155, 36), ...[-1, 1].map((s) => new THREE.CylinderGeometry(0.076, 0.07, 0.062, 20).rotateZ(PI / 2).scale(1, 1.18, 1).translate(s * 0.212, 1.21, 0))), BLACK); put('Head', weld([-1, 1].map((s) => new THREE.CylinderGeometry(0.05, 0.05, 0.004, 18).rotateZ(PI / 2).scale(1, 1.18, 1).translate(s * 0.2445, 1.21, 0))), 0x3c4148, false);
  const rim = (s) => tube(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * PI * 2; const [c, n] = [Math.cos(a), Math.sin(a)]; const x = s * 0.077 + Math.sign(c) * Math.abs(c) ** 0.72 * 0.056; return [x, 1.226 + Math.sign(n) * Math.abs(n) ** 0.8 * 0.046, 0.176 - (x * x) * 1.7]; }), 0.0052, 44, true);
  put('Head', weld(rim(-1), rim(1), tube([[-0.024, 1.24, 0.177], [0, 1.246, 0.181], [0.024, 1.24, 0.177]], 0.0048, 6), ...[-1, 1].map((s) => tube([[s * 0.131, 1.236, 0.147], [s * 0.172, 1.236, 0.09], [s * 0.19, 1.232, 0.02]], 0.0052, 8))), 0x2b3446, false);
  const glint = put('Head', weld([-1, 1].map((s) => new THREE.PlaneGeometry(0.016, 0.062).rotateZ(-0.6).translate(s * 0.077 + 0.018, 1.232, 0.176))), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false, name: 'Adi_Glint' }), false); glint.userData.bare = true;
  put('ForearmL', new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14).rotateZ(PI / 2 - 0.5).translate(-0.505, 0.805, 0.006), 0xf2efe6);
  const r = racket(); for (const [g, hex] of r.parts) put('Weapon', g, hex); bones.Weapon.add(r.strings);
  return root;
}

/* ---------- How he moves ---------- */

const mix = (a, b, k) => a + (b - a) * k; const clamp = (v) => Math.max(0, Math.min(1, v)); const out = (k) => 1 - (1 - k) ** 3;
// Which part of a stroke he is in: drawn back (pull), through the ball (hit).
function stroke(p, c, m) { const k = c.pace * (p.quick ? 0.8 : 1); const w = Math.max(1, Math.round(m.wind * k)); const rest = clamp((p.mt - w - m.open) / Math.max(1, Math.round(m.rest * k))); return { pull: p.mt <= w ? out(clamp((p.mt + 1) / w)) : 1, hit: p.mt > w ? out(clamp((p.mt - w) / Math.min(m.open, 5))) : 0, back: rest > 0.5 ? out((rest - 0.5) * 2) : 0, live: p.mt > w && p.mt <= w + m.open }; }
// The racket is in his right hand, which is the arm called L: the names are as the crowd sees him.
// Upright strokes: [0.05, turn, 1.57] stands the racket up; flat ones: [0, heading, 0] holds the strings upright and swings it round him.
export function adiPose(p, { way, t, fast, win, M, cast }) {
  const grip = { modeL: 'neck', handL: 'grip' };
  if (win) { const up = Math.abs(Math.sin(t * 7)); return { ...grip, pelY: up * 0.12, chestPitch: -0.12, headPitch: -0.14, wPos: [-0.3, 1.32 + up * 0.08, 0.1], wRot: [0.1, 0.4, 1.5], modeR: [0.34, 1.34 + up * 0.08, 0.12], handR: 'fist', thL: [-0.2 - up * 0.7, 0, -0.1], shL: [0.3 + up * 1.0, 0, 0] }; }
  if (p.carried) return { ...grip, wPos: [-0.34, 0.9, 0.3], wRot: [0.5, 0.2, 1.7], modeR: [0.36, 1.1 + Math.sin(t * 15) * 0.14, 0.3], handR: 'open' };
  if (p.stun) return { ...grip, wPos: [-0.4, 1.0, 0.12], wRot: [0.4, -0.5, 2.0], modeR: [0.38, 1.06, 0.2], handR: 'open' };
  if (p.move) {
    const { pull, hit, back, live } = stroke(p, cast, M[p.move] || M[1]); const h = hit * (1 - back); const o = { ...grip, smear: live && p.move !== 8, handR: 'open' }; const lunge = p.ground ? { pelY: -0.09 - h * 0.04, thL: [-0.1 - h * 0.75, 0, -0.1], shL: [0.4 + h * 0.4, 0, 0], thR: [0.2 + h * 0.4, 0, 0.1], shR: [0.5, 0, 0] } : { thL: [-0.7, 0, -0.1], shL: [1.0, 0, 0], thR: [0.2, 0, 0.1], shR: [0.7, 0, 0] };
    const fore = { pelYaw: mix(-0.5, 0.55, h) * pull, chestYaw: mix(-0.7, 0.8, h) * pull, wPos: [mix(-0.47, -0.02, h), mix(0.84, 0.92, h), mix(-0.12, 0.4, h)], wRot: [0, mix(2.25, 5.0, hit), 0], modeR: [mix(0.3, 0.36, h), 0.92, mix(0.32, -0.1, h)], spinePitch: 0.12 + h * 0.1 };
    if (p.move === 1 || p.move === 5) return { ...o, ...lunge, ...fore };
    if (p.move === 2) return { ...o, ...lunge, pelYaw: mix(0.5, -0.45, h) * pull, chestYaw: mix(0.75, -0.6, h) * pull, wPos: [mix(0.14, -0.3, h), 0.88, mix(0.24, 0.36, h)], wRot: [0, mix(0.4, -1.95, hit), 0], modeR: h > 0.3 ? [0.4, 0.95, -0.15] : 'heel', handR: h > 0.3 ? 'open' : 'grip', spinePitch: 0.12 };
    if (p.move === 3) return { ...o, ...lunge, spinePitch: mix(-0.3, 0.5, h), chestYaw: mix(-0.35, 0.45, h), headPitch: mix(-0.25, 0.05, h), wPos: [mix(-0.24, -0.1, h), mix(1.24, 1.02, h), mix(-0.1, 0.36, h)], wRot: [mix(-1.0, 1.85, hit), 0.1, 1.57], modeR: h > 0.2 ? [0.3, 0.8, 0.1] : [0.2, 1.36, 0.22], handR: h > 0.2 ? 'fist' : 'open' };
    if (p.move === 4) return { ...o, ...lunge, pelY: mix(-0.22, 0.06, h), spinePitch: mix(0.35, -0.2, h), wPos: [mix(-0.34, -0.12, h), mix(0.62, 1.22, h), mix(0.16, 0.3, h)], wRot: [mix(2.5, 0.2, hit), 0.1, 1.57], modeR: [0.34, 0.9, 0.2] };
    if (p.move === 6) { const slam = p.mt > M[6].wind; return { ...o, spinePitch: slam ? 0.5 : -0.3, wPos: [-0.14, slam ? 0.72 : 1.3, slam ? 0.38 : -0.02], wRot: [slam ? 2.6 : -0.9, 0, 1.57], modeR: [0.34, slam ? 0.8 : 1.2, 0.1], thL: [-0.9, 0, -0.1], shL: [1.3, 0, 0], thR: [-0.5, 0, 0.1], shR: [1.2, 0, 0] }; }
    if (p.move === 7) return { ...o, pelPitch: 0.4, spinePitch: 0.35, headPitch: -0.5, wPos: [-0.08, 0.9, 0.42], wRot: [1.35, 0, 1.57], modeR: [0.36, 0.86, -0.24], handR: 'fist', thL: [-1.1, 0, -0.06], shL: [0.9, 0, 0], thR: [0.6, 0, 0.06], shR: [0.3, 0, 0] };
    if (p.move === 9) return { ...o, pelY: -0.38, pelPitch: -0.68, spinePitch: 0.28, headPitch: 0.34, wPos: [-0.26, 0.56, -0.14], wRot: [-1.1, 0.25, 1.57], modeR: [0.32, 0.52, 0.22], handR: 'open', thL: [-1.42, 0, -0.06], shL: [0.18, 0, 0], thR: [-0.72, 0, 0.14], shR: [1.55, 0, 0] };
    return { ...o, spinePitch: mix(-0.25, 0.3, h), chestYaw: mix(-0.4, 0.4, h), headPitch: mix(-0.3, 0, h), wPos: [mix(-0.26, -0.12, h), mix(1.18, 1.26, h), mix(-0.12, 0.3, h)], wRot: [mix(-1.2, 1.2, hit), 0.1, 1.57], modeR: [mix(0.2, 0.3, h), mix(1.38, 0.86, h), 0.2], smear: live }; // the serve
  }
  if (p.roll) return { ...grip, wPos: [-0.2, 0.8, 0.2], wRot: [0.6, 0, 1.57] };
  if (p.low) return { ...grip, pelY: -0.34, wPos: [-0.12, 0.56, 0.34], wRot: [0.6, 0.6, 1.57], modeR: 'heel', handR: 'open' };
  if (p.dash) return { ...grip, wPos: [-0.34, 0.76, -0.24], wRot: [-1.7, 0.2, 1.57], modeR: [0.34, 0.92, 0.3], handR: 'fist' };
  if (!p.ground) return p.hang ? null : { ...grip, wPos: [-0.36, 1.0, 0.18], wRot: [0.3, -0.3, 1.57], modeR: [0.38, 1.0, 0.1], handR: 'open' };
  if (fast > 0.5 && p.vx * p.face > -0.4) { // a runner: high knees, heels up behind, arms close to the body
    const go = clamp(fast / 3); const [s, c] = [Math.sin(way), Math.cos(way)]; const leg = (q, w) => ({ th: [-q * 0.95 * go - 0.3 * go, 0, 0], sh: [Math.max(0.12, (w * 1.05 + 0.75) * go), 0, 0], ft: [-0.2 + Math.max(0, -q) * 0.5 * go, 0, 0] }); const [a, b] = [leg(s, c), leg(-s, -c)];
    return { ...grip, pelY: -0.03 + Math.abs(c) * 0.1 * go, pelYaw: s * 0.2 * go, chestYaw: -s * 0.34 * go, spinePitch: 0.1 + go * 0.12, headPitch: -0.12, headRoll: 0, thL: a.th, shL: a.sh, ftL: a.ft, thR: b.th, shR: b.sh, ftR: b.ft, wPos: [-0.3, 0.84 - s * 0.07 * go, 0.14 + s * 0.24 * go], wRot: [0.95 - s * 0.5 * go, 0.12, 1.57], modeR: [0.28, 0.84 + s * 0.08 * go, 0.12 - s * 0.26 * go], handR: 'fist' };
  }
  const hop = Math.abs(Math.sin(t * 5.2)); // waiting for the serve: light on his feet, both hands on the racket
  return { ...grip, pelY: -0.07 + hop * 0.045, spinePitch: 0.16, thL: [-0.42, 0.1, -0.16], shL: [0.62, 0, 0], thR: [-0.3, -0.1, 0.16], shR: [0.56, 0, 0], wPos: [-0.12, 0.7 + hop * 0.02, 0.3], wRot: [0.85, 0.35 + Math.sin(t * 2.6) * 0.14, 1.57], modeR: 'heel', handR: 'open' };
}
