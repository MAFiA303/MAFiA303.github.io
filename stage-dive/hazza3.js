// Hazza3: thin, long blond hair that comes out from under a beanie, a black puffer jacket, and a kufiyeh the other way round, nearly all black with a fine
// white pattern, that he wears like a scarf with both ends hanging down. He works with the long wooden shovel of a pizza oven, and throws what comes out of it. He stands on Saad's body (saad.glb), made thinner still;
// everything that makes him himself is put on here. In his left hand is what he throws next.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { strand, skin, weld, egg } from './jassmin.js?v=2';
import { grid, dyed, rod, box, tube, axe, stroke, shiny } from './bursheh.js?v=4';
import { knit } from './adi.js?v=3';
import { outline } from './ink.js?v=1';

const PI = Math.PI; const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k; const clamp = (v) => Math.max(0, Math.min(1, v)); const ease = (k) => k * k * (3 - 2 * k);
const along = (list, x) => { let i = 0; while (i < list.length - 2 && x > list[i + 1][0]) i += 1; const [[x0, a], [x1, b]] = [list[i], list[i + 1]]; return mix(a, b, ease(clamp((x - x0) / (x1 - x0)))); };
const [SKIN, SHIRT, JEANS, CUFF, CANVAS, SOLE, WOOD] = [0xdfae86, 0xb4b0a8, 0x46628c, 0x7c97bb, 0xeeeae0, 0xd9d4c8, 0xd9a869];
const ink = outline('0.0075'); const thin = outline('0.0042'); const color = (c) => new THREE.Color(c);
const painted = (g, c) => dyed(g, (o) => o.copy(c.isColor ? c : color(c)));

/* ---------- Pizza and burger ---------- */

// Each is about 1 wide, lies flat and faces up. All of it in one piece with its colours on it, so that it is drawn in one go.
const DISHES = {
  pizza() {
    const list = [painted(new THREE.TorusGeometry(0.43, 0.075, 9, 34).rotateX(PI / 2).scale(1, 0.9, 1), '#c98238'), painted(rod(0.44, 0.05, 34).translate(0, 0.005, 0), '#e2a24a'), painted(rod(0.405, 0.03, 34).translate(0, 0.034, 0), '#ffd25a')];
    for (let i = 0; i < 15; i += 1) { const a = i * 2.4; const r = 0.1 + Math.sqrt(i / 15) * 0.29; list.push(painted(new THREE.SphereGeometry(0.05 + (i % 3) * 0.014, 9, 5).scale(1.5, 0.2, 1).rotateY(a * 3).translate(Math.cos(a) * r, 0.05, Math.sin(a) * r), i % 2 ? '#ffe690' : '#f0a93a')); } // melted cheese
    for (const [x, z] of [[0.2, 0.16], [-0.22, 0.14], [0.02, -0.25], [0.27, -0.13], [-0.19, -0.16], [-0.02, 0.29], [0.02, 0.03]]) list.push(painted(rod(0.078, 0.022, 15).translate(x, 0.062, z), '#c63a26'), painted(rod(0.06, 0.006, 12).translate(x, 0.076, z), '#e2604a'));
    for (const [x, z] of [[0.1, -0.09], [-0.1, 0.24], [0.16, 0.3], [-0.3, -0.02], [0.33, 0.04], [-0.09, -0.34]]) list.push(painted(new THREE.TorusGeometry(0.03, 0.014, 6, 12).rotateX(PI / 2).translate(x, 0.07, z), '#26222a'));
    for (const [x, z, a] of [[-0.06, 0.13, 0.4], [0.13, -0.26, 2.1], [-0.29, 0.02, 1.2], [0.24, 0.02, 2.9]]) list.push(painted(egg(0, 0, 0, 0.062, 0.012, 0.032).rotateY(a).translate(x, 0.08, z), '#4f9a3c'));
    return list;
  },
  burger() {
    const list = [painted(new THREE.SphereGeometry(0.42, 24, 9, 0, PI * 2, 0, PI / 2).scale(1, 0.82, 1).translate(0, 0.1, 0), '#d78c3a'), painted(rod(0.42, 0.03, 24).translate(0, 0.1, 0), '#f1c27a'), painted(rod(0.44, 0.13, 24, 0.41).translate(0, -0.03, 0), '#5d2f1c'), painted(new THREE.TorusGeometry(0.395, 0.07, 8, 26).rotateX(PI / 2).scale(1, 0.9, 1).translate(0, -0.03, 0), '#6b3620'), painted(rod(0.41, 0.15, 24, 0.37).translate(0, -0.23, 0), '#d78c3a')];
    list.push(painted(grid(2, 60, (s, k) => { const a = k * PI * 2; const r = mix(0.36, 0.5 + Math.sin(a * 9) * 0.025, s); return v3(Math.cos(a) * r, 0.065 + Math.sin(a * 9) * 0.03 * s - s * 0.02, Math.sin(a) * r); }), '#6fbf3f'), painted(grid(2, 60, (s, k) => { const a = -k * PI * 2; const r = mix(0.36, 0.5 + Math.sin(a * 9) * 0.025, s); return v3(Math.cos(a) * r, 0.055 + Math.sin(a * 9) * 0.03 * s - s * 0.02, Math.sin(a) * r); }), '#4f9a2e')); // lettuce, from above and from below
    list.push(painted(new THREE.BoxGeometry(0.7, 0.03, 0.7).rotateY(0.5).translate(0, 0.045, 0), '#ffc63a'), painted(rod(0.4, 0.05, 24).translate(0, -0.125, 0), '#d8402c'));
    for (const a of [0.5, 2.07, 3.64, 5.21]) list.push(painted(new THREE.ConeGeometry(0.085, 0.15, 4).rotateX(PI).rotateY(a + PI / 4).translate(Math.cos(a + 0.79) * 0.425, -0.03, Math.sin(-a - 0.79) * 0.425), '#ffc63a')); // the corners of the cheese hang down
    for (let i = 0; i < 22; i += 1) { const a = i * 2.4; const r = Math.sqrt((i + 0.5) / 22) * 0.33; list.push(painted(new THREE.SphereGeometry(0.017, 6, 4).scale(1.5, 0.7, 0.9).rotateY(a).translate(Math.cos(a) * r, 0.1 + Math.sqrt(Math.max(0, 0.42 ** 2 - r * r)) * 0.82 + 0.004, Math.sin(a) * r), '#fff0c8')); }
    return list;
  },
};
let baked = null; const oven = () => baked ||= { pizza: [weld(DISHES.pizza()), weld(new THREE.TorusGeometry(0.43, 0.075, 7, 30).rotateX(PI / 2).scale(1, 0.9, 1), rod(0.44, 0.05, 24))], burger: [weld(DISHES.burger()), weld(new THREE.SphereGeometry(0.43, 20, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.82, 1).translate(0, 0.1, 0), rod(0.47, 0.13, 24).translate(0, 0.02, 0), rod(0.43, 0.24, 24, 0.37).translate(0, -0.19, 0))] };
let crust = null; const surface = () => crust ||= new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.06, side: THREE.DoubleSide });
// One of them as an object, with its black line. thick: of the line, in its own measure.
export function dish(kind, thick = '0.05') { const g = new THREE.Group(); const [geo, shape] = oven()[kind]; const m = new THREE.Mesh(geo, surface()); m.userData.bare = true; m.name = 'Hazza_Dish'; const o = new THREE.Mesh(shape, outline(thick)); o.userData.isOutline = true; g.add(m, o); return g; } // the line goes round the whole of it, not round every olive

/* ---------- The kufiyeh ---------- */

// The pattern of a kufiyeh the other way round: nearly all of it is black, with a fine white net, and thin lines with small leaves near the edge. One tile, repeated along the cloth.
let cloth = null;
export function weave() {
  if (cloth) return cloth; const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#0d0e13'; x.fillRect(0, 0, 256, 512); x.strokeStyle = x.fillStyle = '#dfd9cc'; x.lineCap = 'round';
  x.lineWidth = 3.0; for (let j = 0; j < 7; j += 1) for (let i = -1; i < 5; i += 1) { const [a, b] = [i * 64 + (j % 2) * 32, 170 + j * 36]; x.beginPath(); x.moveTo(a + 8, b + 4); x.lineTo(a + 27, b + 31); x.moveTo(a + 56, b + 4); x.lineTo(a + 37, b + 31); x.stroke(); } // the net, wide and crisp
  x.fillRect(0, 38, 256, 6); x.fillRect(0, 116, 256, 3.5); x.fillRect(0, 128, 256, 3.5); x.fillRect(0, 460, 256, 5);
  for (let i = 0; i < 4; i += 1) { const a = i * 64 + 32; x.beginPath(); x.ellipse(a - 8, 82, 4.4, 14.5, 0.5, 0, 7); x.ellipse(a + 12, 82, 4.4, 14.5, -0.5, 0, 7); x.fill(); } // the leaves
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4; t.flipY = false; return cloth = t;
}
// A sheet of it. at(s, k): s across the cloth, 0 the edge with the leaves, k along it. times: how often the pattern comes again.
export function sheet(rows, cols, times, at) { const g = grid(rows, cols, at); const uv = []; for (let i = 0; i <= rows; i += 1) for (let k = 0; k <= cols; k += 1) uv.push((k / cols) * times, i / rows); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; }
export const tassel = (x, y, z, l = 0.05) => strand([[x, y, z], [x * 1.02, y - l * 0.5, z + 0.004], [x * 1.03, y - l, z]], [0.006, 0.009, 0.004], [0.006, 0.008, 0.004], { n: 5, steps: 5 });

/* ---------- His head ---------- */

// The ball that everybody has for a head, made a little longer and slimmer, with a hint of cheekbones and a smaller chin.
const TALL = 1.05; const narrow = (y) => along([[1.03, 0.8], [1.08, 0.84], [1.14, 0.89], [1.19, 0.91], [1.26, 0.905], [1.42, 0.91]], y);
function carve(v, bones = true) {
  const { x, y, z } = v; const f = Math.atan2(Math.abs(x), z + 0.01); const push = bones ? Math.exp(-(((f - 1.0) / 0.42) ** 2) - ((y - 1.168) / 0.026) ** 2) * 0.004 : 0; const r = Math.hypot(x, z) || 1;
  v.x = x * narrow(y) + (x / r) * push; v.z = z * mix(0.96, 1, clamp((y - 1.03) / 0.1)) + (z / r) * push; v.y = y > 1.04 ? 1.04 + (y - 1.04) * TALL : y; return v;
}
const bent = (g, move) => { const p = g.attributes.position; const v = v3(); for (let i = 0; i < p.count; i += 1) { move(v.fromBufferAttribute(p, i)); p.setXYZ(i, v.x, v.y, v.z); } p.needsUpdate = true; g.computeVertexNormals(); return g; };
const [ROOT, STRAW, SUN] = ['#825b26', '#cfa04e', '#f4d992'].map(color);
// Long and straight. It comes out from under the beanie behind the temples, nothing falls on his forehead. Then it hangs down in front of both shoulders and over his back, and swings.
const scalp = (f, e, r = 1) => v3(Math.sin(f) * Math.cos(e) * 0.187 * r, 1.235 + Math.sin(e) * 0.197 * r, -0.006 + Math.cos(f) * Math.cos(e) * 0.17 * r);
const shade = (i) => (k) => ROOT.clone().lerp(STRAW, clamp(0.25 + k * 1.5)).lerp(SUN, ease(clamp(k * 1.3 - 0.15)) * (0.35 + (i % 4) * 0.17));
function sides() { // what is seen between the beanie and the shoulders
  const from = 1.3; const list = [dyed(grid(7, 60, (s, k) => { const f = mix(from, PI * 2 - from, k); const g = f > PI ? PI * 2 - f : f; const low = along([[1.3, -0.1], [1.42, -0.36], [2.0, -0.52], [2.6, -0.64], [PI, -0.66]], g); return scalp(f, mix(low, 0.62, s), s < 0.01 ? 0.95 : 1.03); }), (c, x, y) => c.copy(ROOT).lerp(STRAW, clamp((y - 1.1) * 2.4)))];
  for (let i = 0; i < 27; i += 1) { const f = mix(1.36, PI * 2 - 1.36, i / 26); const g = Math.min(f, PI * 2 - f); const low = -0.56 - (g - 1.36) * 0.07 - (i % 3) * 0.06; const points = []; for (let n = 0; n <= 4; n += 1) { const k = n / 4; points.push(scalp(f, mix(0.56, low, k), 1.025 + Math.sin(k * PI * 0.8) * 0.025 + (i % 3) * 0.012 + Math.sin(k * 7 + i * 2.1) * 0.005).toArray()); } list.push(strand(points, [0.03, 0.035, 0.037, 0.032, 0.006], [0.012, 0.014, 0.014, 0.011, 0.003], { n: 7, steps: 12, face: (c) => v3(c.x, c.y - 1.235, c.z).normalize(), tint: (k) => shade(i)(0.16 + k * 0.44) })); }
  return weld(list);
}
// The beanie: knitted in ribs, turned up at the edge, a little too big, so that it hangs over at the back.
const beanie = () => weld(knit([[0.186, 1.3], [0.2, 1.304], [0.206, 1.318], [0.206, 1.366], [0.2, 1.38], [0.188, 1.384]], 26, 0.0045), bent(knit([[0.19, 1.37], [0.196, 1.4], [0.19, 1.44], [0.166, 1.482], [0.118, 1.512], [0.056, 1.526], [0.001, 1.529]], 26, 0.0032), (v) => { const k = clamp((v.y - 1.38) / 0.15); v.z -= k * 0.05; v.y -= Math.max(0, -v.z) * k * 0.2; })).rotateX(-0.09).translate(0, 0.006, 0.118);
// part: -1 and 1 what hangs in front of either shoulder, 0 what hangs down his back. It comes out from under what lies on his head.
function mane(part) {
  const list = []; const many = part ? 11 : 22;
  for (let i = 0; i < many; i += 1) {
    const q = i / (many - 1); const wave = (k) => Math.sin(k * 2.1 + i * 1.7) * 0.011; const long = ((i * 7) % 5) * 0.018; const tint = (k) => shade(i)(0.5 + k * 0.5);
    if (part) {
      const f = part * (1.4 + q * 0.3); const x = part * (0.142 + q * 0.056); const z = 0.168 - q * 0.066; const end = 0.765 + q * 0.03 - long;
      list.push(strand([scalp(f, 0.1, 1.0).toArray(), scalp(f, -0.3, 1.03).toArray(), [part * (0.176 + q * 0.012), 1.1, mix(Math.cos(f) * 0.15, z, 0.3)], [x + wave(1), 0.99, z + 0.006], [x + part * 0.004 + wave(2), 0.89, z + 0.014], [x - part * 0.008 + wave(3), end, z + 0.004]], [0.016, 0.023, 0.024, 0.023, 0.019, 0.0015], [0.009, 0.013, 0.014, 0.013, 0.01, 0.0015], { n: 7, steps: 20, face: v3(Math.sin(f) * 0.6, 0, 1).normalize(), tint }));
    } else {
      const f = PI + (q - 0.5) * 2.3; const x = Math.sin(f) * 0.16; const z = -0.19 - Math.abs(Math.cos(f)) * 0.014; const end = 0.7 - long * 1.3 + Math.abs(q - 0.5) * 0.06;
      list.push(strand([scalp(f, 0.1, 1.0).toArray(), scalp(f, -0.3, 1.04).toArray(), [Math.sin(f) * 0.168, 1.09, mix(Math.cos(f) * 0.16, z, 0.4)], [x + wave(1), 0.98, z], [x * 0.98 + wave(2), 0.85, z - 0.008], [x * 0.92 + wave(3), end, z + 0.004]], [0.018, 0.028, 0.029, 0.028, 0.023, 0.0015], [0.009, 0.014, 0.015, 0.014, 0.011, 0.0015], { n: 7, steps: 20, face: v3(Math.sin(f), 0, Math.cos(f)).normalize(), tint }));
    }
  }
  return weld(list);
}

/* ---------- Everything together ---------- */

// The shovel: a long round handle and a flat wooden blade with a thin front edge and a scorched tip. It lies along X like the instruments of the others.
function shovel() {
  const blade = new THREE.Shape(); blade.moveTo(0.27, -0.022); blade.bezierCurveTo(0.3, -0.04, 0.31, -0.125, 0.37, -0.128); blade.lineTo(0.62, -0.122); blade.quadraticCurveTo(0.655, 0, 0.62, 0.122); blade.lineTo(0.37, 0.128); blade.bezierCurveTo(0.31, 0.125, 0.3, 0.04, 0.27, 0.022); blade.closePath();
  const g = new THREE.ExtrudeGeometry(blade, { depth: 0.014, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -0.007);
  const wood = color(WOOD); const dark = color('#5a3418'); const grain = (c, x, y) => c.copy(wood).multiplyScalar(0.94 + Math.sin(y * 260 + Math.sin(x * 9) * 2.4) * 0.06).lerp(dark, ease(clamp((x - 0.545) / 0.1)) * 0.75);
  return [weld(dyed(weld(g), grain), dyed(weld(rod(0.0165, 0.74, 12).rotateZ(PI / 2).translate(-0.08, 0, 0), egg(-0.45, 0, 0, 0.022, 0.022, 0.022)), (c) => c.copy(wood).multiplyScalar(0.86)), painted(rod(0.0195, 0.05, 12).rotateZ(PI / 2).translate(-0.395, 0, 0), '#2a2a30'), painted(rod(0.0195, 0.05, 12).rotateZ(PI / 2).translate(0.255, 0, 0), '#2a2a30'))];
}

// Takes a fresh copy of Saad's body and turns it into Hazza3. steps: the bands of light all fighters are painted with.
export function buildHazza3(root, steps, face) {
  const gone = []; root.traverse((o) => { if (o.isMesh && /Hair|Curl|Temple|Chain|Frog|Guitar|Gtr|Pendant|Sphere|Collar/.test(o.name)) gone.push(o); }); for (const o of gone) o.removeFromParent();
  const bones = {}; root.traverse((o) => { if (o.isBone) bones[o.name] = o; }); root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert(); const where = (b) => bones[b].getWorldPosition(v3()).applyMatrix4(back);
  const joint = (name, parent, at) => { const b = new THREE.Bone(); b.name = name; bones[parent].add(b); b.position.copy(bones[parent].worldToLocal(at.clone())); bones[name] = b; }; joint('ScarfL', 'Chest', v3(-0.085, 0.99, 0.13)); joint('ScarfR', 'Chest', v3(0.085, 0.99, 0.13)); joint('LocksL', 'Head', carve(v3(-0.16, 1.22, 0.05), false)); joint('LocksR', 'Head', carve(v3(0.16, 1.22, 0.05), false)); joint('Mane', 'Head', carve(v3(0, 1.2, -0.15), false)); root.updateMatrixWorld(true);
  const paint = new Map(); const mat = (hex) => { if (!paint.has(hex)) { const m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85 }); m.name = `Hazza_${hex.toString(16)}`; paint.set(hex, m); } return paint.get(hex); };
  // Thinner round the line from joint to joint, which stays where it is
  const lean = (o, a, b, k) => bent(o.geometry = o.geometry.clone(), (v) => { const d = b.clone().sub(a); const t = clamp(v.clone().sub(a).dot(d) / d.lengthSq()); const c = a.clone().addScaledVector(d, t); const r = typeof k === 'function' ? k(t) : k; v.copy(c.add(v.clone().sub(c).multiplyScalar(r))); });
  root.traverse((o) => {
    if (!o.isMesh) return; const n = o.name; const side = /L(_|$)/.test(n.replace(/Saad_/, '')) ? 'L' : 'R';
    if (/Head$|Ear[LR]$/.test(n)) bent(o.geometry = o.geometry.clone(), (v) => carve(v, /Head$/.test(n)));
    if (/Head$/.test(n)) { o.material = o.material.clone(); o.material.map = face || null; return; }
    if (/Torso|ShirtHem/.test(n)) bent(o.geometry = o.geometry.clone(), (v) => { v.x *= 0.84; v.z *= 0.86; });
    if (/Neck$/.test(n)) bent(o.geometry = o.geometry.clone(), (v) => { v.x *= 0.82; v.z *= 0.82; });
    if (/UpperArm/.test(n)) lean(o, where(`UpperArm${side}`), where(`Forearm${side}`), (t) => mix(0.72, 0.66, t)); else if (/Forearm/.test(n)) lean(o, where(`Forearm${side}`), where(`Hand${side}`), (t) => 0.7 + 0.1 * Math.sin(t * PI));
    if (/Thigh/.test(n)) lean(o, where(`Thigh${side}`), where(`Shin${side}`), (t) => mix(0.84, 0.72, t)); else if (/Shin/.test(n)) lean(o, where(`Shin${side}`), where(`Foot${side}`), (t) => 0.74 + 0.06 * Math.sin(t * PI));
    o.material = mat(/Sole/.test(n) ? SOLE : /Boot/.test(n) ? CANVAS : /Thigh|Shin/.test(n) ? JEANS : /Torso|ShirtHem/.test(n) ? SHIRT : SKIN);
  });
  let body = null; root.traverse((o) => { if (/Torso/.test(o.name)) body = o; }); const nylon = shiny(steps, 'nylon', 0x15161c, 0.85); nylon.name = 'Hazza_Nylon'; nylon.userData.own = 'Hazza_Nylon';
  const parts = new Map(); const into = (key, more, g) => { if (!parts.has(key)) parts.set(key, { ...more, list: [] }); parts.get(key).list.push(g); };
  const put = (bone, g, look, line = ink) => { if (/^(Head|Locks[LR]|Mane)$/.test(bone)) bent(g, (v) => carve(v, false)); g.applyMatrix4(back.clone().multiply(bones[bone].matrixWorld).invert()); const m = typeof look === 'number' ? mat(look) : look; into(`${bone} ${m.uuid} ${line?.uuid}`, { bone, look: m, line }, g); };
  const tinted = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps, side: THREE.DoubleSide }); tinted.name = 'Hazza_Tinted';

  for (const [n, s] of [['L', -1], ['R', 1]]) {
    // The sleeves of the puffer: three fat rolls above the elbow, three below it, and a tight cuff. Out of them come thin hands
    for (const [bone, next, rolls, r0, r1, from] of [[`UpperArm${n}`, `Forearm${n}`, 3, 0.083, 0.079, -0.2], [`Forearm${n}`, `Hand${n}`, 3, 0.078, 0.066, -0.06]]) {
      const [a, b] = [where(bone), where(next)]; const d = b.clone().sub(a); const u = v3().crossVectors(d, v3(0, 0, 1)).normalize(); const w = v3().crossVectors(u, d).normalize().multiplyScalar(-1); const rings = []; const last = bone.startsWith('Fore') ? 0.86 : 1.06;
      for (let i = 0; i <= rolls * 7; i += 1) { const k = i / (rolls * 7); const fat = Math.sqrt(Math.abs(Math.sin(k * rolls * PI))); const r = mix(r0, r1, k) * (0.74 + 0.3 * fat); rings.push({ c: a.clone().addScaledVector(d, mix(from, last, k)), a: u, b: w, ra: r, rb: r * 0.97 }); } put(bone, skin(rings, 18), nylon);
      if (last < 1) { const c = a.clone().addScaledVector(d, 0.9); put(bone, skin([0, 1, 2].map((i) => ({ c: c.clone().addScaledVector(d, i * 0.05), a: u, b: w, ra: 0.046 - i * 0.002, rb: 0.045 - i * 0.002 })), 14), 0x17171b, thin); }
    }
    // Jeans turned up over canvas shoes with white laces; a knee that has come through
    put(`Shin${n}`, rod(0.056, 0.05, 18, 0.053).translate(s * 0.112, 0.168, 0.003), CUFF, thin); put(`Thigh${n}`, egg(s * 0.106, 0.365, 0.052, 0.026, 0.03, 0.016), SKIN, null);
    put(`Foot${n}`, weld([0.072, 0.102, 0.132].map((z, i) => box(0.066 - i * 0.008, 0.009, 0.01, s * 0.115, 0.13 - i * 0.02, z))), 0x1c1c22, null); put(`Foot${n}`, egg(s * 0.114, 0.056, 0.15, 0.052, 0.026, 0.036), SOLE, null);
  }
  put('Pelvis', rod(0.145, 0.03, 20).scale(1, 1, 0.72).translate(0, 0.548, 0), 0x2a2018); // belt
  put('Pelvis', box(0.05, 0.075, 0.006, 0.085, 0.525, 0.108).rotateZ(0.06), 0xf6f2e6, thin); for (const [y, l] of [[0.548, 0.032], [0.534, 0.024], [0.52, 0.03]]) put('Pelvis', box(l, 0.004, 0.002, 0.084, y, 0.1125).rotateZ(0.06), 0x54545c, null); // somebody's order, in his pocket

  // The puffer jacket, open in front: five fat rolls all round, pressed in at the seams. It bends with his back, which goes by the height alone
  const order = body.skeleton.bones; const BACK = [[0.69, 0], [0.84, 1], [0.974, 2]]; const spine = ['Pelvis', 'Spine', 'Chest'].map((k) => order.indexOf(bones[k])); const LOW = 0.545; const HIGH = 1.062; const SEAMS = 5;
  const wide = [[0.545, 0.196], [0.64, 0.208], [0.78, 0.205], [0.92, 0.208], [0.99, 0.188], [1.03, 0.142], [1.062, 0.1]]; const deep = [[0.545, 0.152], [0.64, 0.158], [0.78, 0.156], [0.92, 0.158], [0.99, 0.145], [1.03, 0.12], [1.062, 0.092]]; const gap = [[0.545, 0.5], [0.8, 0.4], [1.0, 0.52], [1.062, 0.8]];
  const shell = (f, y, more = 0) => { const k = (y - LOW) / (HIGH - LOW); const fat = Math.sqrt(Math.abs(Math.sin(k * SEAMS * PI))); const r = 0.89 + 0.13 * fat + Math.sin(f * 11 + Math.floor(k * SEAMS) * 2) * 0.008 + more; return v3(Math.sin(f) * along(wide, y) * r, y, Math.cos(f) * along(deep, y) * r); };
  const worn = (g, look, line) => { const p = g.attributes.position; const [ix, w] = [[], []]; for (let i = 0; i < p.count; i += 1) { const k = along(BACK, p.getY(i)); const n = Math.min(1, Math.floor(k)); ix.push(spine[n], spine[n + 1], 0, 0); w.push(1 - (k - n), k - n, 0, 0); } g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4)); const m = new THREE.SkinnedMesh(g, look); m.name = 'Hazza_Jacket'; m.frustumCulled = false; m.bind(body.skeleton, body.bindMatrix); body.parent.add(m); };
  worn(grid(SEAMS * 7, 54, (s, k) => { const y = mix(LOW, HIGH, s); const g = along(gap, y); const edge = Math.min(k, 1 - k) * 54; return shell(mix(g, PI * 2 - g, k), y, edge < 1 ? -0.07 : 0); }), nylon);
  worn(weld(...[-1, 1].map((s) => tube([...Array(12)].map((_, i) => { const y = mix(LOW + 0.01, 1.0, i / 11); return shell(s * (along(gap, y) + 0.02), y, 0.005); }), 0.0052, 40))), mat(0xb9c0c9)); // the zip, on both sides
  put('Chest', skin([[1.02, 0.112], [1.035, 0.128], [1.055, 0.132], [1.075, 0.126], [1.085, 0.108]].map(([y, r]) => ({ c: v3(0, y, -0.03), a: v3(1, 0, 0), b: v3(0, 0, -1), ra: r, rb: r * 0.9 })), 26), nylon); // the collar, behind the scarf

  // The kufiyeh: once round the neck in thick folds, then down in front of both shoulders, with tassels at the ends
  const scarf = new THREE.MeshStandardMaterial({ map: weave(), roughness: 1 }); scarf.name = 'Hazza_Kufiyeh';
  const roll = (y0, r0, tube0, turn, times) => sheet(8, 46, times, (s, k) => { const a = k * PI * 2 + turn; const e = s * PI * 2; const fold = 1 + 0.16 * Math.sin(a * 3 + e * 2 + turn) + 0.08 * Math.sin(a * 7 - e); const t = tube0 * fold; const r = r0 + Math.cos(e) * t; return v3(Math.sin(a) * r * 1.08, y0 + Math.sin(e) * t * 0.95 - Math.cos(a) * 0.024 + Math.sin(a) * 0.008, Math.cos(a) * r * 0.96 + 0.002); });
  put('Chest', roll(1.032, 0.108, 0.042, 0.3, 5), scarf); put('Chest', roll(0.992, 0.126, 0.04, 2.1, 6), scarf);
  for (const [n, s, end] of [['L', -1, 0.585], ['R', 1, 0.62]]) {
    const at = (q, u, lift = 0) => { const y = mix(1.0, end, q); const x = s * (0.088 + q * 0.016) + u * mix(0.05, 0.062, q); return v3(x, y, mix(0.15, 0.176, ease(clamp(q * 3))) - Math.abs(x) * Math.abs(x) * 0.9 + Math.sin(u * 5.5 + q * 2 + s) * 0.008 + lift); };
    put(`Scarf${n}`, sheet(14, 10, 1, (q, k) => at(q, (0.5 - k) * 2)), scarf); put(`Scarf${n}`, painted(weld([-0.9, -0.6, -0.3, 0, 0.3, 0.6, 0.9].map((u) => { const p = at(1, u); return tassel(p.x, p.y + 0.004, p.z, 0.046); })), '#a9a59c'), tinted, null);
  }

  // A thin nose with a bump, ears that stand off a little, and the hair
  put('Head', weld(strand([[0, 1.252, 0.146], [0, 1.228, 0.164], [0, 1.2, 0.173], [0, 1.176, 0.174], [0, 1.166, 0.162]], [0.008, 0.0115, 0.0105, 0.0135, 0.007], [0.008, 0.012, 0.012, 0.013, 0.008], { n: 9, steps: 12, face: v3(1, 0, 0.01) }), egg(0.012, 1.17, 0.156, 0.009, 0.008, 0.011), egg(-0.012, 1.17, 0.156, 0.009, 0.008, 0.011)), SKIN, null);
  put('Head', sides(), tinted, thin); put('Head', beanie(), 0x262831);
  // Curved woven cuff label hugging cleanly outside the beanie knit ribs (zero clipping!)
  const patch = grid(2, 8, (s, k) => { const a = mix(0.24, 0.50, k); const y = mix(1.326, 1.356, s); const r = 0.2145; return v3(Math.sin(a) * r, y, Math.cos(a) * r); }).rotateX(-0.09).translate(0, 0.006, 0.118);
  put('Head', patch, 0x3b3e4a, null);
  put('LocksL', mane(-1), tinted, thin); put('LocksR', mane(1), tinted, thin); put('Mane', mane(0), tinted, thin); for (const g of shovel()) put('Weapon', g, tinted, ink);

  for (const { bone, look, line, list } of parts.values()) {
    const g = look === scarf ? mergeGeometries(list.map((q) => q.toNonIndexed())) : weld(...list); const m = new THREE.Mesh(g, look); m.name = look === scarf ? 'Hazza_Kufiyeh' : 'Hazza_Part'; m.userData.bare = look === tinted; bones[bone].add(m); if (line) { const o = new THREE.Mesh(g, line); o.userData.isOutline = true; bones[bone].add(o); }
  }
  // What he throws next. The game shows one of the two.
  const hand = back.clone().multiply(bones.HandR.matrixWorld).invert(); for (const [kind, size] of [['pizza', 0.33], ['burger', 0.235]]) { const g = dish(kind, '0.03'); g.name = `Hazza_Held_${kind}`; g.userData.lean = kind === 'pizza' ? 0.95 : 0.3; g.visible = false; g.scale.setScalar(size); g.position.copy(v3(0.66, kind === 'pizza' ? 0.815 : 0.84, 0.04).applyMatrix4(hand)); g.quaternion.setFromRotationMatrix(hand); bones.HandR.add(g); }
  return root;
}

/* ---------- How he moves ---------- */

// The shovel is in his right hand, which is the arm called L: the names are as the crowd sees him. tilt 0 stands it up with the blade on
// top, positive is forward. Flat blows turn it round him with the blade upright (roll 0). grip: where on it that hand is.
const held = (hand, tilt, turn, more = {}) => axe(hand, tilt, turn, { grip: -0.3, help: 0.04, ...more });
export function hazzaPose(p, { way, t, fast, win, waits, M, cast }) {
  const nod = Math.sin(t * 5.1); // light and never quite still
  if (win) { const up = Math.abs(Math.sin(t * 6)); return { ...held([-0.3, 1.37 + up * 0.06, -0.15], 0, t * 9, { roll: 0, grip: 0.02 }), pelY: up * 0.1, chestPitch: -0.12, headPitch: -0.18, headRoll: Math.sin(t * 3) * 0.1, modeR: [0.34, 1.3 + up * 0.07, 0.16], handR: 'horns', thL: [-0.2 - up * 0.5, 0, -0.12], shL: [0.3 + up * 0.8, 0, 0], thR: [-0.1, 0, 0.12], shR: [0.2, 0, 0] }; } // like a helicopter
  if (p.carried) return { ...held([-0.34, 0.94, 0.28], 0.5, 0.3), modeR: [0.36, 1.12 + Math.sin(t * 15) * 0.14, 0.3], handR: 'open' };
  if (p.stun) return { ...held([-0.42, 1.04, 0.04], -0.7, -0.8), modeR: [0.42, 1.08, 0.12], handR: 'open' };
  if (p.move) {
    const { pull, hit, h, live } = stroke(p, cast, M[p.move] || M[1]); const o = { smear: live && p.move !== 8, headYaw: 0 };
    const step = p.ground ? { pelY: -0.07 - h * 0.05, thL: [-0.12 - h * 0.7, 0, -0.08], shL: [0.4 + h * 0.38, 0, 0], thR: [0.2 + h * 0.44, 0, 0.08], shR: [0.42, 0, 0] } : { thL: [-0.7, 0, -0.08], shL: [1.0, 0, 0], thR: [0.24, 0, 0.08], shR: [0.7, 0, 0] };
    if (p.move === 1) return { ...o, ...step, ...held([mix(-0.2, -0.05, h), mix(0.82, 0.9, h), mix(-0.2, 0.4, h)], PI / 2 - 0.06, mix(0.2, 0.05, h), { two: true }), pelYaw: mix(-0.45, 0.3, h) * pull, chestYaw: mix(-0.55, 0.4, h) * pull, spinePitch: mix(0.02, 0.22, h) }; // into the oven
    if (p.move === 2) return { ...o, ...step, ...held([mix(0.12, -0.22, h), 0.9, mix(0.22, 0.34, h)], 0, mix(0.3, -2.5, hit), { roll: 0, two: true }), pelYaw: mix(0.5, -0.45, h) * pull, chestYaw: mix(0.8, -0.7, h) * pull, spinePitch: 0.14 }; // a slap with the flat side
    if (p.move === 3) return { ...o, ...step, ...held([mix(-0.1, -0.02, h), mix(1.32, 0.7, h), mix(-0.04, 0.5, h)], mix(-1.5, 1.7, hit), 0.08, { two: true }), pelY: mix(0.06, -0.15, h), spinePitch: mix(-0.34, 0.58, h), headPitch: mix(-0.2, 0.1, h), chestYaw: mix(-0.2, 0.1, h) }; // flat on the head
    if (p.move === 4) return { ...o, ...step, ...held([mix(-0.22, -0.06, h), mix(0.5, 1.12, h), mix(0.12, 0.32, h)], mix(2.3, 0.05, hit), mix(0.3, 0, h), { two: true }), pelY: mix(-0.26, 0.08, h), spinePitch: mix(0.42, -0.26, h), headPitch: mix(0.05, -0.34, h), chestYaw: mix(-0.3, 0.2, h) }; // like turning a pizza over: from below, and up
    if (p.move === 5) return { ...o, ...held([-0.1, 0.92, 0.3], 0, mix(0.9, -2.2, hit), { roll: 0, two: true }), pelPitch: 0.1 + h * 0.16, pelYaw: mix(0.5, -PI * 2, hit) * (h > 0 ? 1 : pull), thL: [-0.9, 0, -0.1], shL: [1.4, 0, 0], thR: [0.1, 0, 0.1], shR: [0.6, 0, 0] };
    if (p.move === 6) { const slam = p.mt > M[6].wind; return { ...o, ...held([-0.04, slam ? 0.9 : 1.2, slam ? 0.16 : 0.1], slam ? PI : 0.5, 0, { two: true }), spinePitch: slam ? 0.16 : -0.26, headPitch: slam ? 0.34 : -0.1, thL: [-1.0, 0, -0.2], shL: [1.55, 0, 0], thR: [-0.95, 0, 0.2], shR: [1.5, 0, 0] }; }
    if (p.move === 7) return { ...o, ...held([-0.12, 0.62, 0.34], 1.98, 0.06, { two: true }), pelPitch: 0.42, spinePitch: 0.3, headPitch: -0.55, thL: [-1.1, 0, -0.06], shL: [0.9, 0, 0], thR: [0.66, 0, 0.06], shR: [0.25, 0, 0] }; // pushed along in front of him, like snow
    if (p.move === 9) return { ...o, wPos: [0, 0.2, 0.4], wRot: [-PI / 2 - 0.42, 0, PI / 2], modeL: [-0.16, 0, 0.02, 1], handL: 'fist', modeR: [-0.05, 0, 0.02, 1], handR: 'fist', pelY: -0.44, pelPitch: -0.36, spinePitch: -0.1, headPitch: -0.04, thL: [-1.3, 0, -0.24], shL: [0.5, 0, 0], ftL: [-0.3, 0, 0], thR: [-1.24, 0, 0.24], shR: [0.42, 0, 0], ftR: [-0.3, 0, 0] }; // sits on it, and off he goes
    const flatOne = !p.triple && p.kit === (hit > 0 ? 1 : 0); // a pizza is thrown from across his chest, a burger from above. What has just left does not count any more
    return { ...o, ...step, ...held([-0.34, 0.8, 0.02], mix(-0.3, -0.9, h), -0.2), smear: false, spinePitch: mix(-0.16, 0.24, h), chestYaw: flatOne ? mix(-0.85, 0.55, h) : mix(0.6, -0.45, h), headPitch: -0.05, modeR: flatOne ? [mix(-0.08, 0.5, h), mix(0.9, 0.96, h), mix(0.26, 0.32, h)] : [mix(0.34, 0.1, h), mix(1.34, 1.0, h), mix(-0.14, 0.48, h)], handR: hit > 0.3 ? 'open' : 'pick' };
  }
  if (p.roll) return { ...held([-0.2, 0.78, 0.24], 0.7, 0), modeR: [0.22, 0.74, 0.24], handR: 'fist' };
  if (p.low) return { ...held([-0.08, 0.46, 0.38], 0.02, 0.04, { grip: 0.02, help: -0.14, two: true }), pelY: -0.33, spinePitch: 0.24, chestYaw: 0, headPitch: -0.16 }; // behind the blade
  if (p.dash) return { ...held([-0.36, 0.74, -0.2], -1.75, 0.2), modeR: [0.32, 0.9, 0.3], handR: 'fist' };
  if (!p.ground) return p.hang ? null : { ...held([-0.38, 1.02, 0.12], -0.4, -0.3), modeR: [0.4, 1.0, 0.12], thL: [mix(-1.0, -0.3, clamp((p.vy + 5) / 10)), 0, -0.1], shL: [1.3, 0, 0], thR: [0.12, 0, 0.1], shR: [0.62, 0, 0] };
  if (fast > 0.5 && p.vx * p.face > -0.4) { // long quick steps, the shovel level in his hand
    const go = clamp(fast / 3); const [s, c] = [Math.sin(way), Math.cos(way)]; const leg = (q, w) => ({ th: [-q * 0.95 * go - 0.18 * go, 0, 0], sh: [Math.max(0.1, (w * 0.95 + 0.66) * go), 0, 0], ft: [-0.18 + Math.max(0, -q) * 0.5 * go, 0, 0] }); const [a, b] = [leg(s, c), leg(-s, -c)];
    return { ...held([-0.33, 0.76 + Math.abs(c) * 0.03, 0.04 + s * 0.16 * go], PI / 2 + 0.16 - s * 0.1, 0.06, { grip: -0.02 }), pelY: -0.03 + Math.abs(c) * 0.1 * go, pelYaw: s * 0.2 * go, chestYaw: -s * 0.3 * go, spinePitch: 0.12 + go * 0.1, headPitch: -0.12, headYaw: 0, headRoll: s * 0.04, thL: [a.th[0], 0, -0.05], shL: a.sh, ftL: a.ft, thR: [b.th[0], 0, 0.05], shR: b.sh, ftR: b.ft, modeR: [0.3, 0.84 + s * 0.08 * go, 0.16 - s * 0.26 * go] };
  }
  // Leans on the shovel, one hip out. While everybody waits for the round he throws his pizza up and catches it again.
  const toss = waits ? Math.max(0, Math.sin(t * 4.4)) : 0;
  return { ...held([-0.35, 0.9 + nod * 0.004, 0.2], PI - 0.24, 0.3, { grip: -0.26 }), pelY: -0.03 + Math.abs(nod) * 0.014, pelRoll: -0.05, pelYaw: -0.06, spinePitch: 0.03 + nod * 0.015, chestYaw: 0.04, chestRoll: 0.05, headPitch: waits ? -0.1 - toss * 0.16 : nod * 0.04, headRoll: 0.06 + nod * 0.02, headYaw: 0.04, thL: [-0.06, 0.06, -0.1], shL: [0.14, 0, 0], thR: [-0.3, -0.16, 0.16], shR: [0.5, 0, 0], ftR: [-0.16, 0, 0], modeR: [0.34, 0.84 + toss * 0.12 - nod * 0.008, 0.26] };
}
