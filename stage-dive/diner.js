// Hazza3's side of the crowd: the cooks of a pizza oven, in paper hats and with big moustaches, and the boxes of fries that came alive.

import * as THREE from './lib/three.module.js';
import { weld, egg } from './jassmin.js?v=2';
import { rod, box, tube } from './bursheh.js?v=4';

const PI = Math.PI;

export function createHazzaFans({ steps, face, head, sign }) {
  const mat = (color, more = {}) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...more }); const [white, red, skin, steel, wood, potato, carton, crust] = [0xf3efe6, 0xc8322a, 0xe3b18c, 0xaab2ba, 0xc08a4a, 0xf3c24c, 0xd23a2a, 0xd8923c].map((c) => mat(c)); const hairs = [0x17110f, 0x5a3019, 0x8a8682, 0x2c1d16].map((c) => mat(c)); const glass = new THREE.MeshBasicMaterial({ color: 0xffffff }); const pupil = new THREE.MeshBasicMaterial({ color: 0x101216 });
  const check = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#f3efe6'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#c8322a'; for (let i = 0; i < 4; i += 1) for (let k = 0; k < 4; k += 1) if ((i + k) % 2) g.fillRect(i * 16, k * 16, 16, 16); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshToonMaterial({ map: t, gradientMap: steps, side: THREE.DoubleSide }); })();
  const puff = weld(rod(0.205, 0.15, 18, 0.215).translate(0, 0.27, -0.01), egg(0, 0.4, -0.01, 0.26, 0.13, 0.25), ...[0, 1.26, 2.51, 3.77, 5.03].map((a) => egg(Math.cos(a) * 0.15, 0.4, Math.sin(a) * 0.15 - 0.01, 0.13, 0.115, 0.13)));
  const cook = { body: new THREE.CapsuleGeometry(0.205, 0.28, 6, 12), apron: new THREE.CylinderGeometry(0.222, 0.245, 0.36, 14, 1, true, -0.9, 1.8).translate(0, 0.14, 0), arms: [-1, 1].map((s) => weld(new THREE.CapsuleGeometry(0.062, 0.24, 3, 8).rotateZ(-s * 0.3).translate(s * 0.05, 0.15, 0.05))), hands: [-1, 1].map((s) => egg(s * 0.1, 0.33, 0.06, 0.064, 0.07, 0.056)), hat: puff, hair: weld(new THREE.SphereGeometry(0.292, 14, 9, 0, PI * 2, 0, PI * 0.5).rotateX(-0.5).translate(0, 0.01, -0.02)), stache: weld(...[-1, 1].flatMap((s) => [egg(s * 0.062, -0.075, 0.272, 0.078, 0.034, 0.032), egg(s * 0.145, -0.058, 0.243, 0.05, 0.026, 0.028), egg(s * 0.19, -0.03, 0.215, 0.024, 0.03, 0.022)])), scarf: new THREE.TorusGeometry(0.16, 0.05, 7, 16).rotateX(PI / 2).translate(0, 0.42, 0), pan: weld(rod(0.15, 0.03, 18).rotateX(PI / 2), new THREE.TorusGeometry(0.15, 0.018, 6, 18), box(0.032, 0.2, 0.024, 0, -0.24, 0)), slice: new THREE.ShapeGeometry(new THREE.Shape([[0, -0.17], [0.11, 0.1], [-0.11, 0.1]].map(([x, y]) => new THREE.Vector2(x, y)))), rim: tube([[-0.12, 0.1, 0], [0, 0.13, 0], [0.12, 0.1, 0]], 0.026, 8), meat: weld(...[[0, 0.03], [-0.045, 0.07], [0.04, -0.05]].map(([x, y]) => rod(0.026, 0.02, 10).rotateX(PI / 2).translate(x, y, 0))) };
  const sticks = Array.from({ length: 13 }, (_, i) => { const a = i * 2.4; const r = Math.sqrt(i / 13) * 0.17; return box(0.056, 0.3 + (i % 4) * 0.05, 0.056).rotateZ(-Math.cos(a) * r * 1.1).rotateX(Math.sin(a) * r).translate(Math.cos(a) * r, 0.5 + (i % 3) * 0.03, Math.sin(a) * r * 0.6); });
  const fries = { pack: new THREE.CylinderGeometry(0.27, 0.2, 0.5, 4, 1).rotateY(PI / 4).scale(1, 1, 0.66).translate(0, 0.14, 0), band: new THREE.CylinderGeometry(0.276, 0.262, 0.07, 4, 1).rotateY(PI / 4).scale(1, 1, 0.66).translate(0, 0.35, 0), chips: weld(...sticks), feet: weld(egg(-0.1, -0.13, 0.05, 0.07, 0.045, 0.1), egg(0.1, -0.13, 0.05, 0.07, 0.045, 0.1)), eyes: weld(egg(-0.075, 0.2, 0.135, 0.056, 0.068, 0.03), egg(0.075, 0.2, 0.135, 0.056, 0.068, 0.03)), dots: weld(egg(-0.066, 0.195, 0.162, 0.024, 0.03, 0.01), egg(0.066, 0.195, 0.162, 0.024, 0.03, 0.01)), grin: new THREE.TorusGeometry(0.062, 0.013, 6, 14, PI).rotateZ(PI).translate(0, 0.09, 0.145), arm: box(0.05, 0.3, 0.05, 0.05, 0.15, 0.02).rotateZ(-0.35) };
  const signs = [sign('ONE', 'SLICE?'), sign('EXTRA', 'CHEESE'), sign('WE ARE', 'HUNGRY')]; const M = (g, m) => new THREE.Mesh(g, m);
  return (idx, col) => {
    const g = new THREE.Group(); const headGrp = new THREE.Group(); const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.22, 0.34, 0.02); return p; });
    if (idx % 3 === 1) { // fries with a face. What nods is the fries
      headGrp.add(M(fries.chips, potato)); g.add(M(fries.pack, carton), M(fries.band, white), M(fries.eyes, glass), M(fries.dots, pupil), M(fries.grin, pupil), M(fries.feet, crust)); arms.forEach((p, i) => { p.position.set((i ? 1 : -1) * 0.2, 0.2, 0.04); const w = M(fries.arm, potato); if (!i) w.scale.x = -1; p.add(w); }); g.scale.setScalar(1.12);
    } else {
      const hair = hairs[(idx >> 1) % 4]; headGrp.position.y = 0.62; headGrp.add(M(head, face), M(cook.hair, hair), M(cook.hat, white)); if (idx % 4 !== 2) headGrp.add(M(cook.stache, hair)); const b = M(cook.body, white); b.position.y = 0.17; g.add(b, M(cook.apron, idx % 2 ? check : red), M(cook.scarf, idx % 2 ? red : check));
      arms.forEach((p, i) => p.add(M(cook.arms[i], white), M(cook.hands[i], skin))); const hold = new THREE.Group(); hold.position.set(0.11, 0.5, 0.1); if (idx % 5 === 0) hold.add(M(cook.pan, steel)); else { hold.position.y = 0.46; hold.add(M(cook.slice, potato), M(cook.rim, crust), M(cook.meat, red)); } arms[1].add(hold);
      if (col % 6 === 2) { const s = M(new THREE.PlaneGeometry(0.62, 0.34), signs[Math.floor(col / 6) % 3]); s.position.set(0, 1.36, 0.18); g.add(s); g.userData.signMesh = s; }
    }
    g.add(headGrp, ...arms); Object.assign(g.userData, { headGrp, armLPivot: arms[0], armRPivot: arms[1] }); return g;
  };
}
