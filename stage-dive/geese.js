// Adi's side of the crowd: Canada geese, and the running club with their glasses and headbands.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k); return n; };
const weld = (...l) => mergeGeometries(l.flat().map(plain)); const egg = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 12, 9).scale(a, b, c).translate(x, y, z);

export function createAdiFans({ steps, face, head, sign }) {
  const mat = (color) => new THREE.MeshToonMaterial({ color, gradientMap: steps }); const [brown, black, white, red, navy, ball, skin] = [0x7a6450, 0x17171b, 0xf0ebe0, 0xc8202c, 0x24344f, 0xd4e83a, 0xe8b088].map(mat);
  const goose = { body: egg(0, 0.2, -0.04, 0.25, 0.27, 0.3), neck: weld(new THREE.CylinderGeometry(0.062, 0.1, 0.5, 10).translate(0, 0.24, 0.02), egg(0, 0.52, 0.05, 0.125, 0.11, 0.14), new THREE.ConeGeometry(0.052, 0.2, 8).rotateX(Math.PI / 2).translate(0, 0.49, 0.25), new THREE.ConeGeometry(0.1, 0.2, 8).rotateX(-Math.PI / 2 - 0.5).translate(0, 0.02, -0.34)), white: weld([-1, 1].map((s) => egg(s * 0.082, 0.5, 0.07, 0.052, 0.062, 0.068))), breast: egg(0, 0.14, 0.15, 0.17, 0.2, 0.13), eyes: weld([-1, 1].map((s) => egg(s * 0.1, 0.56, 0.13, 0.02, 0.02, 0.02))), wing: egg(0, 0.17, 0, 0.055, 0.24, 0.13) };
  const runner = { head, hair: new THREE.SphereGeometry(0.292, 14, 9, 0, Math.PI * 2, 0, Math.PI * 0.46).rotateX(-0.28).translate(0, 0.02, -0.015), band: new THREE.CylinderGeometry(0.291, 0.291, 0.075, 20, 1, true).rotateX(-0.12).translate(0, 0.1, 0), glasses: weld([-1, 1].map((s) => new THREE.TorusGeometry(0.075, 0.014, 6, 16).translate(s * 0.1, -0.005, 0.272)), new THREE.BoxGeometry(0.05, 0.014, 0.014).translate(0, 0, 0.285)), body: new THREE.CapsuleGeometry(0.19, 0.3, 6, 10), arm: new THREE.CapsuleGeometry(0.06, 0.28, 4, 8) };
  const signs = [sign('RUN,', 'ADI'), sign('SORRY', '♥'), sign('404', 'FAST')];
  return (idx, col) => {
    const g = new THREE.Group(); const headGrp = new THREE.Group(); const arms = [-1, 1].map((s) => { const p = new THREE.Group(); p.position.set(s * 0.22, 0.34, 0); return p; });
    if (idx % 3) { // a goose
      headGrp.position.set(0, 0.34, 0.12); headGrp.add(new THREE.Mesh(goose.neck, black), new THREE.Mesh(goose.white, white), new THREE.Mesh(goose.eyes, white)); g.add(new THREE.Mesh(goose.body, brown), new THREE.Mesh(goose.breast, white));
      arms.forEach((p, i) => { p.position.set((i ? 1 : -1) * 0.21, 0.24, -0.04); const w = new THREE.Mesh(goose.wing, brown); w.rotation.z = (i ? -1 : 1) * 0.55; p.add(w); }); g.scale.setScalar(1.12);
    } else {
      headGrp.position.y = 0.62; const h = new THREE.Mesh(runner.head, face); headGrp.add(h, new THREE.Mesh(runner.hair, black), new THREE.Mesh(runner.band, red), new THREE.Mesh(runner.glasses, navy)); const b = new THREE.Mesh(runner.body, idx % 2 ? ball : navy); b.position.y = 0.16; g.add(b);
      arms.forEach((p, i) => { const a = new THREE.Mesh(runner.arm, skin); a.position.set((i ? 1 : -1) * 0.05, 0.15, 0.05); a.rotation.z = (i ? -1 : 1) * 0.3; p.add(a); }); if (idx % 2 === 0) { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.34), signs[(col >> 1) % 3]); s.position.set(0, 1.12, 0.16); g.add(s); }
    }
    g.add(headGrp, ...arms); g.userData = { headGrp, armLPivot: arms[0], armRPivot: arms[1] }; return g;
  };
}
