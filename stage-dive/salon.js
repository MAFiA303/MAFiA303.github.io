// Jassmin's side of the crowd: the nail salon, bottles in the air, and the street cats who moved into their boxes.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { chili, chiliLook } from './jassmin.js?v=1';

const PI = Math.PI; const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
const weld = (...l) => mergeGeometries(l.flat().map(plain)); const egg = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 12, 9).scale(a, b, c).translate(x, y, z); const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

export function createJassminFans({ steps, face, head, sign }) {
  const mat = (color, more = {}) => new THREE.MeshToonMaterial({ color, gradientMap: steps, ...more }); const [card, shade, black, red, skin, towel, gown] = [0xa87c4a, 0x6b4a2a, 0x17151b, 0xc4122c, 0xefc3a4, 0xf2e6e2, 0x2a2430].map((c) => mat(c)); const wet = new THREE.MeshPhongMaterial({ color: 0xd00e2c, emissive: 0xd00e2c, emissiveIntensity: 0.35, specular: 0xffffff, shininess: 60 }); const eyes = new THREE.MeshBasicMaterial({ color: 0xcfe95a });
  const furs = [0x201c24, 0x6d6a70, 0xb4682c, 0x3a332f].map((c) => mat(c)); const hairs = [0x1c110d, 0x5a1c18, 0xb98a4a, 0x2a1a30].map((c) => mat(c));
  const cat = { box: weld(box(0.5, 0.3, 0.02, 0, 0.13, 0.19), box(0.5, 0.3, 0.02, 0, 0.13, -0.19), box(0.02, 0.3, 0.38, 0.25, 0.13, 0), box(0.02, 0.3, 0.38, -0.25, 0.13, 0)), flap: weld(box(0.46, 0.015, 0.16, 0, 0, 0.08).rotateX(0.7).translate(0, 0.28, 0.2), box(0.15, 0.015, 0.34, -0.075, 0, 0).rotateZ(0.6).translate(-0.25, 0.28, 0)), body: egg(0, 0.18, 0, 0.17, 0.26, 0.15), head: weld(egg(0, 0, 0, 0.2, 0.17, 0.165), egg(0, -0.05, 0.12, 0.09, 0.06, 0.07), new THREE.ConeGeometry(0.075, 0.17, 4).translate(-0.12, 0.19, 0), new THREE.ConeGeometry(0.075, 0.1, 4).rotateZ(-0.3).translate(0.12, 0.15, 0)), eyes: weld(egg(-0.075, 0.025, 0.148, 0.034, 0.03, 0.014), egg(0.075, 0.025, 0.148, 0.034, 0.012, 0.014)), nose: egg(0, -0.03, 0.185, 0.02, 0.014, 0.012), arm: weld(new THREE.CapsuleGeometry(0.048, 0.16, 3, 8), egg(0, 0.11, 0.01, 0.06, 0.05, 0.06)) };
  const lady = { body: new THREE.CylinderGeometry(0.13, 0.24, 0.46, 14), arm: new THREE.CapsuleGeometry(0.05, 0.22, 3, 8), hand: egg(0, 0, 0, 0.058, 0.066, 0.05), nails: weld([-0.034, 0, 0.034].map((x) => egg(x, 0.075, 0.02, 0.013, 0.03, 0.012))), hair: weld(new THREE.SphereGeometry(0.297, 14, 9, 0, PI * 2, 0, PI * 0.5).rotateX(-0.34).translate(0, 0.03, -0.02), egg(-0.25, -0.13, -0.03, 0.085, 0.27, 0.1), egg(0.25, -0.13, -0.03, 0.085, 0.27, 0.1), egg(0, -0.12, -0.18, 0.22, 0.28, 0.1)), towel: weld(new THREE.SphereGeometry(0.31, 14, 9, 0, PI * 2, 0, PI * 0.5).rotateX(-0.34).translate(0, 0.03, -0.02), egg(0, 0.3, -0.04, 0.17, 0.17, 0.15), new THREE.TorusGeometry(0.27, 0.05, 8, 20).rotateX(PI / 2 - 0.3).translate(0, 0.09, 0)) };
  const bottle = [weld(egg(0, 0, 0, 0.11, 0.115, 0.1), new THREE.CylinderGeometry(0.05, 0.08, 0.07, 10).translate(0, 0.1, 0)), new THREE.CylinderGeometry(0.036, 0.052, 0.25, 10).translate(0, 0.25, 0)]; const peppers = chili().map((g) => g.scale(0.34, 0.4, 0.4).rotateZ(1.3)); const hot = chiliLook();
  const signs = [sign('JASSMIN', '♥'), sign('TOO', 'HOT'), sign('PAINT', 'ME')]; const M = (g, m) => new THREE.Mesh(g, m);
  return (idx, col) => {
    const g = new THREE.Group(); const headGrp = new THREE.Group(); const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.21, 0.34, 0); return p; });
    if (idx % 3 === 1) { // lives in a box
      const fur = furs[(idx >> 1) % 4]; headGrp.position.set(0, 0.5, 0.03); headGrp.add(M(cat.head, fur), M(cat.eyes, eyes), M(cat.nose, red)); g.add(M(cat.box, card), M(cat.flap, shade), M(cat.body, fur)); arms.forEach((p, i) => { p.position.set((i ? 1 : -1) * 0.13, 0.32, 0.08); p.add(M(cat.arm, fur)); }); g.scale.setScalar(1.1);
    } else {
      headGrp.position.y = 0.62; const wrapped = idx % 5 === 0; headGrp.add(M(head, face), M(wrapped ? lady.towel : lady.hair, wrapped ? towel : hairs[(idx >> 1) % 4])); const b = M(lady.body, [gown, red, black][idx % 3]); b.position.y = 0.18; g.add(b);
      arms.forEach((p, i) => { const s = i ? 1 : -1; const a = M(lady.arm, skin); a.position.set(s * 0.05, 0.15, 0.05); a.rotation.z = -s * 0.3; const h = M(lady.hand, skin); const n = M(lady.nails, wet); h.position.set(s * 0.1, 0.32, 0.06); n.position.copy(h.position); p.add(a, h, n); });
      const hold = new THREE.Group(); hold.position.set(0.13, 0.46, 0.08); if (idx % 4 < 2) hold.add(M(bottle[0], wet), M(bottle[1], black)); else hold.add(M(peppers[0], hot[0]), M(peppers[1], hot[1])); arms[1].add(hold);
      if (col % 6 === 2) { const s = M(new THREE.PlaneGeometry(0.62, 0.34), signs[Math.floor(col / 6) % 3]); s.position.set(0, 1.14, 0.18); g.add(s); g.userData.signMesh = s; }
    }
    g.add(headGrp, ...arms); Object.assign(g.userData, { headGrp, armLPivot: arms[0], armRPivot: arms[1] }); return g;
  };
}
