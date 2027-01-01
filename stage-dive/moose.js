// The Moose, Adi's boss. All of it is his: the beanie, the glasses, and antlers that are two tennis rackets grown from bone.
// Most of it is shoulders. It frightens by its weight, by cold light where the eyes should be, by a breath you can see, and by
// how it lowers its head before it comes.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { knit } from './adi.js?v=3';
import { strand } from './jassmin.js?v=2';
import { fetchBeast, makeLeg, keepUp, footfall, glowDot, mix, clamp } from './beast.js?v=3';

const PI = Math.PI; const v3 = (x, y, z) => new THREE.Vector3(x, y, z); const out = (k) => 1 - (1 - k) ** 3;
const [BONE, STRING, TAPE, WOOL, FRAME, ICE, GUM] = [0xa27c54, 'rgba(226,214,186,.9)', 0x9c2230, 0xd8caa8, 0x101318, 0x7feaff, 0x6b2430];
const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; }; const weld = (...l) => mergeGeometries(l.flat().map(plain));
const horn = (points, r, n = 9) => strand(points, r, r, { n, steps: 14, face: v3(0.02, 0, 1) });

export async function makeMoose(steps) {
  const beast = await fetchBeast('./assets/moose.glb?v=1', steps, { shine: 0x6c5e58, line: 0.013, behind: 0.42 }); const { root, den, bones, home, bristle, put, toon, flash } = beast;

  // Antlers: on either side a racket, strung, of old bone, with the points of a moose round it
  const net = document.createElement('canvas'); net.width = 256; net.height = 256; const x = net.getContext('2d'); x.strokeStyle = STRING; x.lineWidth = 3.4; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.clip(); x.beginPath(); for (let i = 10; i < 256; i += 21) { x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); } x.stroke(); const nt = new THREE.CanvasTexture(net); nt.colorSpace = THREE.SRGBColorSpace; const string = new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  const bone = toon(BONE, 0.2); const antlers = [-1, 1].map((s) => {
    const a = new THREE.Group(); a.position.set(s * 0.15, 1.6, 1.02).sub(home.Head); a.rotation.order = 'YXZ'; bones.Head.add(a); const mid = 0.92; const [w, l] = [0.37, 0.5]; const on = (q, k = 1) => [Math.cos(q) * w * k, mid + Math.sin(q) * l * k];
    const ring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 30 }, (_, i) => v3(...on((i / 30) * PI * 2), 0)), true), 60, 0.052, 9, true);
    // Thick curved points along the outer edge and the top, the longest in the middle, all of them bent up and forward
    const tines = [[0.1, 0.34], [0.62, 0.46], [1.14, 0.54], [1.68, 0.48], [2.3, 0.34]].map(([q, long]) => { const [cx, cy] = on(q); const n = [Math.cos(q) / w, Math.sin(q) / l]; const d = Math.hypot(...n); const [nx, ny] = [n[0] / d, n[1] / d]; const p = (k, up, fore) => [-s * (cx + nx * long * k + 0.84 * up * long), cy + ny * long * k + 0.54 * up * long, fore * long]; return horn([p(-0.08, 0, 0), p(0.34, 0.02, 0.05), p(0.64, 0.2, 0.16), p(0.76, 0.52, 0.34)], [0.078, 0.068, 0.046, 0.004]); }); // the rackets lie to the side, so up is a little inwards here
    const shaft = horn([[0, -0.12, 0], [s * 0.01, 0.12, 0.01], [0, 0.44, 0]], [0.085, 0.07, 0.062], 10); const parts = [[weld(ring, shaft, ...tines), bone, true], [plain(new THREE.CylinderGeometry(0.083, 0.09, 0.19, 12).translate(0, 0.07, 0)), toon(TAPE, 0.25), false], [new THREE.PlaneGeometry(w * 1.93, l * 1.95).translate(0, mid, 0), string, false]];
    for (const [g, look, edge] of parts) { g.translate(home.Head.x, home.Head.y, home.Head.z); const m = put('Head', g, look, edge); const o = edge ? m.parent.children[m.parent.children.indexOf(m) + 1] : null; a.add(m); if (o) a.add(o); } a.userData.s = s; return a;
  });

  // The beanie, pulled down to the brow
  put('Head', weld(knit([[0.252, 0], [0.272, 0.012], [0.276, 0.1], [0.258, 0.12]], 26, 0.012), knit([[0.262, 0.1], [0.26, 0.17], [0.222, 0.26], [0.145, 0.325], [0.055, 0.35], [0.001, 0.353]], 26, 0.01)).rotateX(-0.2).translate(0, 1.565, 1.09), toon(WOOL, 0.16));

  // His glasses, black and square, and cold light behind them where the eyes should be
  const face = new THREE.Group(); face.position.set(0, 1.452, 1.5).sub(home.Head); face.rotation.x = 0.3; bones.Head.add(face); const add = (g, look, edge) => { g.translate(home.Head.x, home.Head.y, home.Head.z); const m = put('Head', g, look, edge); const o = edge ? m.parent.children[m.parent.children.indexOf(m) + 1] : null; face.add(m); if (o) face.add(o); return m; };
  const box = (s, k) => [[-0.115, 0.062], [0.115, 0.082], [0.12, -0.05], [0.07, -0.086], [-0.07, -0.082], [-0.115, -0.04]].map(([a, b]) => { const px = s * 0.15 + s * a * k; return v3(px, b * k, -Math.abs(px) * 0.42); }); const bar = (points, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => v3(...p))), 8, r, 6);
  add(weld(...[-1, 1].map((s) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(box(s, 1), true, 'catmullrom', 0.12), 44, 0.021, 6, true)), bar([[-0.04, 0.045, -0.015], [0, 0.056, 0], [0.04, 0.045, -0.015]], 0.02), ...[-1, 1].map((s) => bar([[s * 0.266, 0.06, -0.112], [s * 0.292, 0.05, -0.26], [s * 0.275, 0.05, -0.46]], 0.019))), toon(FRAME, 0.4), false);
  const lens = new THREE.MeshBasicMaterial({ color: 0x0b2630 }); const ice = new THREE.MeshBasicMaterial({ color: ICE, toneMapped: false }); const flat = (points, back) => { const g = new THREE.ShapeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(p.x, p.y))), 1); const p = g.attributes.position; for (let i = 0; i < p.count; i += 1) p.setZ(i, -Math.abs(p.getX(i)) * 0.42 - back); return g; };
  for (const s of [-1, 1]) { add(flat(box(s, 0.95), 0.004), lens, false).material.side = THREE.DoubleSide; add(flat([[-0.085, -0.012], [0.1, 0.05], [0.082, -0.026], [0.03, -0.05], [-0.04, -0.044]].map(([a, b]) => ({ x: s * 0.15 + s * a, y: b })), -0.004), ice, false).material.side = THREE.DoubleSide; } // narrow, and angry
  const glares = [-1, 1].map((s) => { const g = glowDot(0x4fd6ff, 0.4); g.position.set(s * 0.155, -0.005, 0.03); face.add(g); return g; });
  put('Jaw', plain(new THREE.SphereGeometry(1, 12, 8).scale(0.07, 0.026, 0.19).translate(0, 1.075, 1.44)), toon(GUM, 0.25), false);
  const breath = Array.from({ length: 7 }, (_, i) => { const p = glowDot(0xb9dcf0, 0.2); bones.Head.add(p); p.userData.lag = i / 7; return p; });

  /* ---------- How it moves ---------- */

  const legs = {}; for (const [n, s] of [['L', -1], ['R', 1]]) { legs[`F${n}`] = makeLeg(beast, [`Arm${n}`, `Fore${n}`, `Paw${n}`], [s * 0.36, 0, 0.62], -1); legs[`B${n}`] = makeLeg(beast, [`Thigh${n}`, `Shin${n}`, `Hock${n}`], [s * 0.31, 0, -0.68], 1); }
  const snout = v3(0, -0.36, 0.72); const now = { low: 0, charge: 0, roar: 0, run: 0 }; const ends = [v3(), v3()]; let last = 0;
  const update = (t, { jaw = 0, hit = 0, how = {} } = {}) => {
    const { pull: drawn = 0, blow: struck = 0, which = 0, big = false, go = 0, stride = 0, roar = 0, wind = 0, charge = 0, air = false, vy = 0, stun = 0, face: way = 1, still = false } = how || {}; const pull = wind ? 0 : drawn; const blow = charge ? 0 : struck; const beat = still ? 0 : t; const dt = clamp(t - last, 0, 0.1); last = t; const soon = (k, want, fast) => { now[k] += (want - now[k]) * (still ? 1 : 1 - Math.exp(-dt * fast)); return now[k]; };
    flash(hit); const low = soon('low', wind, 22); const rush = soon('charge', charge ? 1 : 0, 30); const bell = soon('roar', roar, 14); const run = soon('run', air ? 0 : charge ? 1 : go * (1 - blow), 18); const up = Math.max(big ? pull * (1 - blow) : 0, bell * 0.85); const down = big ? blow : 0; const hook = big ? 0 : blow; const sgn = (which < 0 ? -1 : 1) * way;
    const breathe = Math.sin(beat * 1.7); const gait = stride * (charge ? 1.15 : 1); const bound = Math.sin(gait + 0.7) * run; const nose = air ? clamp(vy * 0.045, -0.25, 0.32) : 0; const drop = Math.min(1, low * 0.85 + rush); // head down, points first
    bones.Body.position.set(Math.sin(beat * 0.8) * 0.02 * (1 - run), home.Body.y - low * 0.17 - rush * 0.06 + up * 0.3 - down * 0.16 - hook * 0.06 + Math.abs(bound) * 0.08 + breathe * 0.012, home.Body.z - low * 0.16 - pull * 0.16 * (1 - blow) + hook * 0.42 + down * 0.62 + rush * 0.24);
    bones.Body.rotation.set(low * 0.13 + rush * 0.13 - up * 0.6 + down * 0.2 + hook * 0.06 + nose + bound * 0.1 - stun * 0.2, sgn * (hook * -0.14 + pull * (big ? 0 : 0.12) * (1 - blow)), 0); bones.Chest.rotation.set(-bound * 0.09 + breathe * 0.006 + bell * 0.1, 0, 0); bones.Hips.rotation.set(bound * 0.2 + rush * 0.06 - bell * 0.1, 0, 0);
    bones.Neck.rotation.set(drop * 0.4 + up * 0.32 + down * 0.34 + hook * 0.26 - pull * (big ? 0.1 : 0.16) * (1 - blow) - nose * 0.5 + breathe * 0.02 + stun * 0.25 - bell * 0.1, sgn * (pull * 0.4 * (1 - blow) - hook * 0.5) * (big ? 0 : 1) + Math.sin(beat * 0.6) * 0.07 * (1 - drop) * (1 - blow), 0);
    bones.Head.rotation.set(-drop * 0.14 + down * 0.06 + hook * 0.04 - pull * 0.12 * (1 - blow) + up * 0.1 - bell * 0.2 + breathe * 0.012, -sgn * hook * 0.12 + stun * 0.3, sgn * (hook * 0.34 - pull * 0.2 * (1 - blow)) * (big ? 0 : 1) + Math.sin(beat * 0.5) * 0.03 * (1 - drop) + stun * 0.22);
    bones.Jaw.rotation.x = 0.03 + jaw * 0.36 + bell * 0.24; bones.Bell.rotation.x = Math.sin(beat * 2.1) * 0.12 - drop * 0.75 - blow * 0.6 + bound * 0.3; bones.Tail1.rotation.set(-0.2 * run, Math.sin(beat * 2.6) * 0.3, 0); bristle.value = 0.012 + breathe * 0.006 + bell * 0.12 + drop * 0.05 + pull * 0.03;
    for (const a of antlers) { const s = a.userData.s; const fore = Math.max(drop, blow); a.rotation.set(-0.12 + fore * 0.86, s * (0.34 + fore * 0.1), -s * (1.0 - fore * 0.3)); }
    den.updateMatrixWorld(true); if (!air) keepUp(beast, snout, 0.5);
    for (const [name, leg] of Object.entries(legs)) {
      const front = name[0] === 'F'; const s = name[1] === 'L' ? -1 : 1; const [x0, , z0] = leg.toe; let [px, y, z, p] = [x0 * (1 + bell * 0.1 + low * 0.08), 0, z0 + (front ? hook * 0.18 : low * 0.06 + hook * 0.2 + down * 0.4), front ? 0 : down * 0.5 + rush * 0.1];
      if (run > 0.01) { const [fz, fy, fp] = footfall(gait / (PI * 2) + (front ? 0.5 : 0) + (s > 0 ? 0.14 : 0), front ? 0.5 : 0.5, front ? 0.34 : 0.26); z = mix(z, z0 + fz + rush * (front ? 0.24 : 0.04), run); y = mix(y, fy, run); p = mix(p, fp, run); }
      if (front && low > 0.01 && !rush && s === way * -1) { const c = Math.max(0, Math.sin(beat * 17)); y += c * 0.2 * low; z -= (1 - c) * 0.24 * low; p += c * 0.6 * low; } // it paws the ground
      if (air && !blow) { y = front ? 0.4 : 0.28; z = z0 + (front ? 0.1 : -0.1); p = 0.7; }
      if (front && up > 0.01) { const c = Math.sin(beat * 13 + s) * 0.12 * bell; px = mix(px, s * 0.34, up); y = mix(y, 1.25 + (s > 0 ? 0.16 : 0) + c, up); z = mix(z, 0.98 + c, up); p = mix(p, 1.2, up); } if (front && down > 0.01) { y = mix(y, 0, down); z = mix(z, 1.5, down); p = mix(p, 0, down); }
      leg.place(px, y, z, p);
    }
    const lit = Math.max(low, rush, blow, bell); for (const g of glares) { g.material.opacity = 0.36 + breathe * 0.05 + lit * 0.5; g.scale.setScalar(0.42 + lit * 0.42); }
    for (const p of breath) { const k = ((still ? 0.3 : t * (rush ? 1.3 : 0.6)) + p.userData.lag) % 1; const s = p.userData.lag * 7 % 2 < 1 ? -1 : 1; p.position.set(s * (0.1 + k * 0.2), -0.23 - k * 0.04 + k * k * 0.22, 0.88 + k * (0.55 + lit * 0.5)); p.scale.setScalar(0.12 + out(k) * (0.42 + lit * 0.34)); p.material.opacity = (1 - k) * (0.16 + lit * 0.26) * Math.min(1, k * 6); }
    root.updateMatrixWorld(true); const a = antlers[sgn < 0 ? 0 : 1]; ends[0].set(0, 1.6, 0.1).applyMatrix4(a.matrixWorld); ends[1].set(0, 0.6, 0).applyMatrix4(a.matrixWorld);
  };
  return { root, bones: {}, mats: [], look: { update, tip: (a, b) => { a.copy(ends[0]); b.copy(ends[1]); } } };
}

// A maple leaf: what the Moose leaves in the air behind it.
export function mapleLeaf() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const g = c.getContext('2d'); g.translate(64, 66); g.scale(0.027, 0.027);
  const leaf = new Path2D('m-90 2030 45-863a95 95 0 0 0-111-98l-859 151 116-320a65 65 0 0 0-20-73l-941-762 212-99a65 65 0 0 0 34-79l-186-572 542 115a65 65 0 0 0 73-38l105-247 423 454a65 65 0 0 0 111-57l-204-1052 327 189a65 65 0 0 0 91-27l332-652 332 652a65 65 0 0 0 91 27l327-189-204 1052a65 65 0 0 0 111 57l423-454 105 247a65 65 0 0 0 73 38l542-115-186 572a65 65 0 0 0 34 79l212 99-941 762a65 65 0 0 0-20 73l116 320-859-151a95 95 0 0 0-111 98l45 863z');
  g.lineWidth = 190; g.lineJoin = 'round'; g.strokeStyle = '#16090b'; g.stroke(leaf); g.fillStyle = '#c8202c'; g.fill(leaf); g.strokeStyle = 'rgba(90,8,16,.75)'; g.lineWidth = 60; g.beginPath(); for (const [x, y] of [[0, -1500], [-1300, -500], [1300, -500], [-700, 700], [700, 700]]) { g.moveTo(0, 1000); g.lineTo(x, y); } g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
