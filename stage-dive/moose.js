// The Moose, Adi's boss. All of it is his: the beanie, the glasses, and antlers that are two tennis rackets.
// It frightens by its size, by glasses that light up in the dark, and by a breath you can see.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { knit } from './adi.js?v=1';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z); const PI = Math.PI; const out = (k) => 1 - (1 - k) ** 3;
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
const weld = (...l) => mergeGeometries(l.flat().map(plain)); const egg = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 20, 14).scale(a, b, c).translate(x, y, z);
const bar = (points, r, n = 14) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => v3(...p))), n, r[0], 10); const p = g.attributes.position; const c = new THREE.CatmullRomCurve3(points.map((q) => v3(...q))); for (let i = 0; i <= n; i += 1) { const m = c.getPointAt(i / n); const k = (r[0] + (r[1] - r[0]) * (i / n)) / r[0]; for (let j = 0; j <= 10; j += 1) { const q = i * 11 + j; p.setXYZ(q, m.x + (p.getX(q) - m.x) * k, m.y + (p.getY(q) - m.y) * k, m.z + (p.getZ(q) - m.z) * k); } } g.computeVertexNormals(); return g; };
const [COAT, DARK, LEG, NOSE, BONE] = [0x35241d, 0x1b1311, 0x54463b, 0x4a352b, 0xd0ba86];

export function makeMoose(steps) {
  const hurt = []; const ink = new THREE.MeshBasicMaterial({ color: 0x07090b, side: THREE.BackSide }); ink.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed += normalize(normal) * 0.013;\n#include <project_vertex>'); };
  const paint = new Map(); const mat = (hex) => { if (!paint.has(hex)) { const m = new THREE.MeshToonMaterial({ color: hex, gradientMap: steps, emissive: hex, emissiveIntensity: 0.22 }); paint.set(hex, m); hurt.push([m, hex]); } return paint.get(hex); };
  const put = (to, g, hex, line = true) => { const m = new THREE.Mesh(g, typeof hex === 'number' ? mat(hex) : hex); m.castShadow = true; m.frustumCulled = false; to.add(m); if (line) { const o = new THREE.Mesh(g, ink); o.userData.isOutline = true; o.frustumCulled = false; to.add(o); } return m; };
  const at = (to, x, y, z) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; };
  const root = new THREE.Group(); root.name = 'Moose'; const body = at(root, 0, 1.15, -0.5);
  put(body, weld(egg(0, 0.1, 0.12, 0.37, 0.42, 0.62), egg(0, 0.24, 0.72, 0.38, 0.5, 0.46), egg(0, 0.5, 0.74, 0.22, 0.34, 0.36)), COAT); put(body, egg(0, 0.02, -0.5, 0.07, 0.13, 0.07), DARK);
  // Long legs, like his: strong at the top, thin at the ankle
  const legs = [[-0.25, 0.86, 0], [0.25, 0.86, PI], [-0.23, -0.12, PI * 0.9], [0.23, -0.12, PI * 1.9]].map(([x, z, ph]) => { const top = at(body, x, -0.02, z); put(top, weld(bar([[0, 0.12, 0], [0, -0.22, 0.02], [0, -0.56, 0]], [0.185, 0.085]), egg(0, -0.1, 0, 0.17, 0.26, 0.2)), COAT); const low = at(top, 0, -0.56, 0); put(low, weld(egg(0, 0, 0.01, 0.092, 0.1, 0.095), bar([[0, 0, 0], [0, -0.25, -0.02], [0, -0.47, 0]], [0.078, 0.058])), LEG); put(low, weld([-0.04, 0.04].map((q) => new THREE.CylinderGeometry(0.045, 0.062, 0.12, 9).translate(q, -0.52, 0.03))), DARK); return { top, low, ph, front: z > 0 }; });
  const neck = at(body, 0, 0.36, 1.0); put(neck, weld(bar([[0, -0.16, -0.3], [0, 0.08, 0.02], [0, 0.34, 0.3]], [0.33, 0.21]), egg(0, -0.12, 0.12, 0.2, 0.3, 0.2)), COAT);
  const head = at(neck, 0, 0.42, 0.36); put(head, weld(egg(0, 0.04, 0.02, 0.215, 0.2, 0.25), bar([[0, 0.02, 0.08], [0, -0.1, 0.42], [0, -0.25, 0.72]], [0.185, 0.15])), COAT); put(head, weld(egg(0, -0.24, 0.74, 0.185, 0.165, 0.19), egg(0, -0.34, 0.72, 0.16, 0.1, 0.16)), NOSE); put(head, weld([-1, 1].map((s) => egg(s * 0.095, -0.215, 0.905, 0.042, 0.03, 0.03))), 0x050404, false);
  const jaw = at(head, 0, -0.2, 0.22); put(jaw, weld(bar([[0, 0, 0], [0, -0.1, 0.26], [0, -0.14, 0.5]], [0.11, 0.1])), NOSE); put(jaw, egg(0, -0.035, 0.3, 0.075, 0.03, 0.24), 0x7a1f2a, false); put(jaw, weld([-0.055, -0.018, 0.018, 0.055].map((x) => new THREE.BoxGeometry(0.032, 0.05, 0.03).translate(x, -0.02, 0.555))), 0xe9e0c8, false); const bell = at(jaw, 0, -0.1, 0.02); put(bell, weld(egg(0, -0.14, 0, 0.07, 0.2, 0.09), new THREE.ConeGeometry(0.05, 0.22, 8).rotateX(PI).translate(0, -0.36, 0)), DARK);
  for (const s of [-1, 1]) put(head, new THREE.SphereGeometry(1, 12, 9).scale(0.06, 0.17, 0.04).rotateZ(-s * 1.05).translate(s * 0.31, 0.1, -0.06), COAT);
  put(head, weld(knit([[0.2, 0.15], [0.219, 0.16], [0.221, 0.235], [0.205, 0.25]], 26, 0.01), knit([[0.208, 0.23], [0.205, 0.29], [0.175, 0.36], [0.115, 0.41], [0.045, 0.43], [0.001, 0.432]], 26, 0.008)).rotateX(-0.12).translate(0, 0.0, 0.0), 0xe6dcc6);
  // The glasses: his frame, and light where the eyes should be
  const loop = (s, k = 1) => Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * PI * 2; const [c, n] = [Math.cos(a), Math.sin(a)]; return [s * 0.158 + Math.sign(c) * Math.abs(c) ** 0.72 * 0.132 * k, 0.03 + Math.sign(n) * Math.abs(n) ** 0.8 * 0.11 * k]; });
  const face = at(head, 0, 0.03, 0.335); face.rotation.x = -0.2; put(face, weld(...[-1, 1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop(s).map(([x, y]) => v3(x, y, -Math.abs(x) * 0.28)), true), 48, 0.017, 7, true)), bar([[-0.032, 0.05, 0], [0, 0.065, 0.012], [0.032, 0.05, 0]], [0.015, 0.015], 6), ...[-1, 1].map((s) => bar([[s * 0.288, 0.05, -0.08], [s * 0.3, 0.05, -0.2], [s * 0.255, 0.05, -0.36]], [0.014, 0.014], 6))), 0x2b3446);
  const light = new THREE.MeshBasicMaterial({ color: 0xe6f6ff, toneMapped: false }); for (const s of [-1, 1]) { const g = new THREE.ShapeGeometry(new THREE.Shape(loop(s, 0.94).map(([x, y]) => new THREE.Vector2(x, y))), 1); const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) p.setZ(i, -Math.abs(p.getX(i)) * 0.28); put(face, g, light, false); }
  const soft = document.createElement('canvas'); soft.width = 64; soft.height = 64; const sg = soft.getContext('2d'); const rg = sg.createRadialGradient(32, 32, 0, 32, 32, 32); rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.3, 'rgba(255,255,255,.4)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); sg.fillStyle = rg; sg.fillRect(0, 0, 64, 64); const puffMap = new THREE.CanvasTexture(soft);
  const sprite = (color, size) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffMap, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s; }; const glares = [-1, 1].map((s) => { const g = sprite(0x9fd4ff, 0.5); g.position.set(s * 0.158, 0.03, 0.05); face.add(g); return g; });
  // Antlers: a racket on each side, strung, with the points of a moose round the rim
  const net = document.createElement('canvas'); net.width = 256; net.height = 256; const x = net.getContext('2d'); x.strokeStyle = 'rgba(246,244,232,.92)'; x.lineWidth = 3; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.clip(); x.beginPath(); for (let i = 8; i < 256; i += 17) { x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); } x.stroke(); const nt = new THREE.CanvasTexture(net); nt.colorSpace = THREE.SRGBColorSpace; const string = new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  for (const s of [-1, 1]) {
    const a = at(head, s * 0.15, 0.2, -0.03); a.rotation.set(-0.1, s * 0.12, -s * 0.92); a.scale.setScalar(0.94); const rim = Array.from({ length: 30 }, (_, i) => { const q = (i / 30) * PI * 2; return v3(Math.cos(q) * 0.36, 0.86 + Math.sin(q) * 0.5, 0); });
    // Only along the upper edge, the longest in the middle, each bent up and a little forward
    const tines = Array.from({ length: 6 }, (_, i) => { const q = 1.35 + i * 0.36; const [cx, cy] = [-s * Math.cos(q) * -0.37, 0.86 + Math.sin(q) * 0.51]; const n = v3(-s * Math.cos(q) * -1.39, Math.sin(q), 0).normalize(); const long = 0.42 - Math.abs(i - 2.2) * 0.055; const bend = v3(-s * 0.32, 0.18, 0.2); return bar([[cx, cy, 0], [cx + n.x * long * 0.55, cy + n.y * long * 0.55, 0.03], [cx + (n.x + bend.x) * long, cy + (n.y + bend.y) * long, bend.z * long]], [0.062, 0.008], 8); });
    put(a, weld(bar([[0, -0.04, 0], [0, 0.18, 0.02], [0, 0.4, 0]], [0.085, 0.062]), new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 64, 0.047, 9, true), ...tines), BONE); put(a, new THREE.PlaneGeometry(0.7, 0.98).translate(0, 0.86, 0), string, false);
  }
  const breath = Array.from({ length: 6 }, (_, i) => { const p = sprite(0xbfe2ff, 0.2); head.add(p); p.userData.lag = i / 6; return p; });
  let was = 0; const ends = [v3(), v3()];
  return { root, bones: {}, mats: [], look: {
    tip: (a, b) => { a.copy(ends[0]); b.copy(ends[1]); },
    update(t, { jaw: open = 0, hit = 0, how = {} } = {}) {
      const { pull = 0, blow = 0, big = false, go = 0, stride = 0, roar = 0, wind = 0, charge = 0, still = false } = how || {}; const slow = Math.sin(t * 1.5); if (hit !== was) { was = hit; for (const [m, hex] of hurt) { m.emissive.setHex(hit ? 0xffffff : hex); m.emissiveIntensity = hit ? 0.75 : 0.22; } }
      const rear = (big ? pull * (1 - blow) * 0.52 : 0) + roar * 0.2 + wind * 0.14;
      body.rotation.x = -rear + blow * 0.1 + charge * 0.18 + Math.sin(stride * 2) * 0.05 * go;
      body.position.z = -0.5 - blow * (big ? 0.12 : 0.3) + charge * 0.32 - wind * 0.16;
      body.position.y = 1.15 + rear * 0.16 + Math.abs(Math.sin(stride)) * 0.1 * go + slow * 0.012 - blow * 0.05 - wind * 0.14 - charge * 0.08;
      neck.rotation.x = -pull * 0.22 + blow * (big ? 0.46 : 0.36) + roar * 0.26 + go * 0.18 + wind * 0.28 + charge * 0.48 + slow * 0.035;
      neck.position.z = 1.0 + blow * 0.02 + charge * 0.1;
      head.rotation.set(-pull * 0.1 + blow * (big ? 0.92 : 0.5) + roar * 0.12 + wind * 0.42 + charge * 0.62 + slow * 0.03, Math.sin(t * 0.7) * 0.13 * (1 - blow) * (1 - charge), Math.sin(t * 0.9) * 0.05);
      jaw.rotation.x = 0.04 + open * 0.42; bell.rotation.x = Math.sin(t * 2.3) * 0.16 - blow * 0.6 - charge * 0.5;
      for (const l of legs) { const q = stride * (charge ? 1.85 : 1) + l.ph; const paw = l.front && wind > 0 ? Math.max(0, Math.sin(t * 16 + l.ph)) * wind * 0.65 : 0; const kick = l.front ? rear * 1.5 + paw + (big ? blow * 0.5 : 0) : -rear * 0.95; l.top.rotation.x = -Math.sin(q) * (charge ? 1.05 : 0.75) * go - kick; l.low.rotation.x = Math.max(0, Math.cos(q)) * 1.1 * go + (l.front ? rear * 1.9 + paw * 1.4 : 0) + 0.02; }
      for (const g of glares) { g.material.opacity = 0.34 + slow * 0.05 + (pull * 0.3 + blow * 0.5 + roar * 0.5 + wind * 0.55 + charge * 0.65); g.scale.setScalar(0.62 + (blow + roar + wind * 0.7 + charge * 0.9) * 0.5); }
      for (const p of breath) { const k = ((still ? 0.3 : t * (charge ? 1.2 : 0.55)) + p.userData.lag) % 1; const s = p.userData.lag * 6 % 2 < 1 ? -1 : 1; p.position.set(s * (0.1 + k * 0.22), -0.24 - k * 0.05 + k * k * 0.2, 0.93 + k * (0.55 + (blow + wind + charge) * 0.6)); p.scale.setScalar(0.12 + out(k) * (0.5 + (wind + charge) * 0.35)); p.material.opacity = (1 - k) * (0.2 + (blow + roar + wind * 0.4 + charge * 0.5) * 0.3) * Math.min(1, k * 6); }
      root.updateMatrixWorld(true); ends[0].set(0, 1.3, 0.1).applyMatrix4(head.matrixWorld); ends[1].set(0, 0.5, 0).applyMatrix4(head.matrixWorld);
    },
  } };
}

// A maple leaf: what the Moose leaves in the air behind it.
export function mapleLeaf() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.translate(64, 66); g.scale(0.027, 0.027);
  const leaf = new Path2D('m-90 2030 45-863a95 95 0 0 0-111-98l-859 151 116-320a65 65 0 0 0-20-73l-941-762 212-99a65 65 0 0 0 34-79l-186-572 542 115a65 65 0 0 0 73-38l105-247 423 454a65 65 0 0 0 111-57l-204-1052 327 189a65 65 0 0 0 91-27l332-652 332 652a65 65 0 0 0 91 27l327-189-204 1052a65 65 0 0 0 111 57l423-454 105 247a65 65 0 0 0 73 38l542-115-186 572a65 65 0 0 0 34 79l212 99-941 762a65 65 0 0 0-20 73l116 320-859-151a95 95 0 0 0-111 98l45 863z');
  g.lineWidth = 190; g.lineJoin = 'round'; g.strokeStyle = '#16090b'; g.stroke(leaf); g.fillStyle = '#c8202c'; g.fill(leaf); g.strokeStyle = 'rgba(90,8,16,.75)'; g.lineWidth = 60; g.beginPath(); for (const [x, y] of [[0, -1500], [-1300, -500], [1300, -500], [-700, 700], [700, 700]]) { g.moveTo(0, 1000); g.lineTo(x, y); } g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
