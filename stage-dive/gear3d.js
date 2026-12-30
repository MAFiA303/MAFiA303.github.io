// The gear that comes down on parachutes. Each piece is a thing you know at a glance, about as big as the space in
// which it can be caught (40 steps of the stage wide), with the same ink line round it as the fighters.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
const weld = (...list) => mergeGeometries(list.flat().map(plain), false);
const ink = new THREE.MeshBasicMaterial({ color: 0x07090b, side: THREE.BackSide });
ink.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'transformed += normalize(normal) * 0.03;\n#include <project_vertex>'); };
let bands = null;
const paint = (color, glow = 0) => { if (!bands) { bands = new THREE.DataTexture(new Uint8Array([105, 170, 225]), 3, 1, THREE.RedFormat); bands.minFilter = THREE.NearestFilter; bands.magFilter = THREE.NearestFilter; bands.needsUpdate = true; } return new THREE.MeshToonMaterial({ color, gradientMap: bands, emissive: color, emissiveIntensity: glow }); };
const part = (geometry, color, glow = 0.05, line = true) => { const g = new THREE.Group(); const m = new THREE.Mesh(geometry, paint(color, glow)); m.castShadow = true; g.add(m); if (line) g.add(new THREE.Mesh(geometry, ink)); return g; };
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const can = (r, h, x, y, z, flat = true) => { const g = new THREE.CylinderGeometry(r, r, h, 14); if (flat) g.rotateX(Math.PI / 2); return g.translate(x, y, z); };
const cut = (points, depth, bevel = 0.03) => { const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }).translate(0, 0, -depth / 2); };
const print = (w, h, draw) => { const c = document.createElement('canvas'); c.width = 128; c.height = Math.round((128 * h) / w); draw(c.getContext('2d'), c.width, c.height); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true })); };

const MAKE = {
  // A fuzz box: heavy hits.
  pedal() {
    const name = print(0.74, 0.3, (g, w, h) => { g.fillStyle = '#f2ead6'; g.font = '900 38px "Lexend", "Avenir Next", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DOOM', w / 2, h / 2 + 2); }); name.position.set(0, 0.02, 0.24);
    return [part(box(0.92, 1.22, 0.42), 0x9c1420), part(weld([-0.27, 0, 0.27].map((x) => can(0.1, 0.14, x, 0.38, 0.27))), 0xc9bfa6), part(weld(can(0.17, 0.1, 0, -0.36, 0.25), can(0.1, 0.14, 0, -0.36, 0.33)), 0xb9c3cb), part(can(0.05, 0.06, 0.3, -0.16, 0.24), 0xff4a3a, 1.6, false), name];
  },
  // A set of strings, coiled as it comes out of the packet: three shots at once.
  string() {
    const card = print(0.98, 0.98, (g, w) => { g.fillStyle = '#14171b'; g.fillRect(0, 0, w, w); g.strokeStyle = '#c9a24a'; g.lineWidth = 5; g.strokeRect(7, 7, w - 14, w - 14); g.fillStyle = '#e8dcc0'; g.font = '900 25px "Lexend", "Avenir Next", sans-serif'; g.textAlign = 'center'; g.fillText('STRINGS', w / 2, w - 17); }); card.position.z = 0.085;
    const coil = [0.29, 0.245, 0.2, 0.155].map((r) => new THREE.TorusGeometry(r, 0.02, 6, 36).translate(0, 0.14, 0.16)); const wrap = [0.4, 2.5, 4.6].map((a) => new THREE.TorusGeometry(0.095, 0.018, 6, 12).rotateY(Math.PI / 2).rotateZ(a).translate(Math.cos(a) * 0.222, 0.14 + Math.sin(a) * 0.222, 0.16));
    return [part(box(1.02, 1.02, 0.12), 0x1b1f24), card, part(weld(coil), 0xe0a032, 0.35), part(weld(wrap), 0xc4ccd3)];
  },
  // Coffee: faster.
  coffee() {
    const cup = new THREE.CylinderGeometry(0.44, 0.36, 0.82, 20).translate(-0.08, -0.06, 0); const ear = new THREE.TorusGeometry(0.22, 0.075, 8, 18).translate(0.42, -0.04, 0); const steam = [-0.24, 0.02, 0.26].map((x, i) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, 0.5], [x + 0.09, 0.66], [x - 0.05, 0.82], [x + 0.05, 0.98 - (i % 2) * 0.1]].map(([a, b]) => new THREE.Vector3(a - 0.08, b, 0))), 12, 0.032, 6));
    const mark = print(0.5, 0.5, (g, w) => { g.fillStyle = '#14171b'; g.beginPath(); g.arc(w / 2, w * 0.42, w * 0.3, 0, 7); g.fill(); g.fillRect(w * 0.34, w * 0.6, w * 0.32, w * 0.24); g.fillStyle = '#f2ead6'; for (const x of [0.38, 0.62]) { g.beginPath(); g.arc(w * x, w * 0.42, w * 0.085, 0, 7); g.fill(); } for (const x of [0.42, 0.5, 0.58]) g.fillRect(w * x - 2, w * 0.7, 4, w * 0.14); }); mark.position.set(-0.08, -0.06, 0.43);
    return [part(weld(cup, ear), 0xd8cdb2), part(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 20).translate(-0.08, 0.35, 0), 0x4a2a16, 0.1, false), part(weld(steam), 0xe8eef2, 0.6, false), mark];
  },
  // A band shirt: new fans.
  merch(emblem) {
    const half = [[0.17, 0.52], [0.34, 0.5], [0.68, 0.22], [0.5, 0.0], [0.36, 0.12], [0.36, -0.6]]; const shirt = cut([...half, ...half.map(([x, y]) => [-x, y]).reverse(), [-0.1, 0.42], [0.1, 0.42]], 0.12); const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.52), new THREE.MeshBasicMaterial({ map: emblem, transparent: true })); logo.position.set(0, -0.06, 0.11);
    return [part(shirt, 0x1a1d22, 0.2), logo];
  },
  // The star fills the boss meter, so it burns.
  star() {
    const p = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 0.28 : 0.68; return [Math.cos(a) * r * -1, Math.sin(a) * r * -1]; }); return [part(cut(p, 0.16, 0.05), 0xf0a018, 0.35), part(new THREE.SphereGeometry(0.15, 12, 9).translate(0, 0, 0.16), 0xff5a1e, 1.4, false)];
  },
};
const GLINT = { pedal: 0xff6a5a, string: 0xffc860, coffee: 0xffe2b0, merch: 0xa8c4ff, star: 0xffa020 };

// Two pieces at most are in the air, so every kind is built once for each of the two and then only moved.
export function createGear(scene, { glow, emblem }) {
  const sets = [{}, {}];
  const build = (kind) => {
    const all = new THREE.Group(); const thing = new THREE.Group(); thing.add(...MAKE[kind](emblem)); thing.scale.setScalar(0.8);
    const light = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color: GLINT[kind], transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })); light.scale.setScalar(2.4); light.position.z = -0.4;
    const chute = new THREE.Group(); const [bone, black] = [0, 1].map((odd) => Array.from({ length: 5 }, (_, i) => new THREE.SphereGeometry(0.98, 5, 7, ((i * 2 + odd) / 10) * Math.PI * 2, Math.PI / 5, 0, Math.PI * 0.44))); const dome = (list, color) => { const m = new THREE.Mesh(weld(list), paint(color, 0.22)); m.material.side = THREE.DoubleSide; m.castShadow = true; return m; };
    chute.add(dome(bone, 0xece4d0), dome(black, 0xa31c28)); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.965, 0.022, 5, 40).rotateX(Math.PI / 2).translate(0, 0.18, 0), new THREE.MeshBasicMaterial({ color: 0x07090b })); chute.add(rim); chute.scale.set(0.88, 0.74, 0.88); chute.position.y = 1.28;
    const cords = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([0, 1, 2, 3, 4, 5].flatMap((i) => { const a = (i / 6) * Math.PI * 2 + 0.3; return [new THREE.Vector3(Math.cos(a) * 0.84, 1.41, Math.sin(a) * 0.84), new THREE.Vector3(Math.cos(a) * 0.1, 0.45, 0)]; })), new THREE.LineBasicMaterial({ color: 0xd9d2bd }));
    all.add(light, thing, chute, cords); all.visible = false; scene.add(all); return { all, thing, chute, cords, light };
  };
  return (list, kinds, t, toX, toY) => {
    for (const set of sets) for (const k in set) set[k].all.visible = false;
    list.slice(0, 2).forEach((o, i) => {
      if (o.left < 120 && o.left % 16 < 7) return; // about to go
      const kind = kinds[o.kind]; const g = (sets[i][kind] ||= build(kind)); const sway = o.down ? 0 : Math.sin(t * 1.9 + o.x) * 0.13;
      g.all.visible = true; g.chute.visible = !o.down; g.cords.visible = !o.down; g.all.position.set(toX(o.x), toY(o.y) + 0.66 + (o.down ? Math.sin(t * 3) * 0.06 : 0), 0.35); g.all.rotation.z = sway; g.thing.rotation.y = Math.sin(t * 1.6 + o.x) * 0.5; g.light.material.opacity = 0.45 + Math.sin(t * 4) * 0.12;
    });
  };
}
