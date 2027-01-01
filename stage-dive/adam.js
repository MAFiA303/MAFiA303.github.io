// Adam, where his body file is not like him. His beard is short: it ends at the chin and is painted on his face, so the piece that hung
// over his collar is gone. His coat begins further down, and below the beard come his neck, a white collar and a white shirt.

import * as THREE from './lib/three.module.js';
import { strand, weld } from './jassmin.js?v=2';
import { outline } from './ink.js?v=1';

const PI = Math.PI; const v3 = (x, y, z) => new THREE.Vector3(x, y, z); const mix = (a, b, k) => a + (b - a) * k;
const ease = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
const along = (list, x) => { let i = 0; while (i < list.length - 2 && x > list[i + 1][0]) i += 1; const [[x0, a], [x1, b]] = [list[i], list[i + 1]]; return mix(a, b, Math.max(0, Math.min(1, (x - x0) / (x1 - x0)))); };
function grid(rows, cols, at) { const pos = []; const ix = []; for (let i = 0; i <= rows; i += 1) for (let k = 0; k <= cols; k += 1) pos.push(...at(i / rows, k / cols)); for (let i = 0; i < rows; i += 1) for (let k = 0; k < cols; k += 1) { const a = i * (cols + 1) + k; ix.push(a, a + 1, a + cols + 1, a + 1, a + cols + 2, a + cols + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }

// His chest: how high, half as wide, how far forward. The top of it is pushed down, so that there is room for a neck.
const lower = (y) => y - ease(0.95, 1.06, y) * 0.058;
const CHEST = [[0.69, 0.169, 0.12], [0.74, 0.171, 0.121], [0.79, 0.181, 0.127], [0.84, 0.194, 0.135], [0.889, 0.208, 0.141], [0.935, 0.217, 0.142], [0.974, 0.217, 0.137], [1.007, 0.202, 0.127], [1.034, 0.167, 0.112], [1.052, 0.121, 0.09], [1.06, 0.083, 0.064]].map(([y, a, b]) => [lower(y), a, b]);
const SIDE = CHEST.map(([y, a]) => [y, a]); const FRONT = CHEST.map(([y, , b]) => [y, b]); const front = (x, y, lift = 0) => [x, y, along(FRONT, y) * Math.sqrt(Math.max(0.04, 1 - (x / along(SIDE, y)) ** 2)) + lift];

function shirt() { // what the coat leaves free, and a collar that stands up and is open in front
  const open = [[0.825, 0.004], [0.86, 0.03], [0.9, 0.054], [0.95, 0.074], [0.978, 0.084], [0.996, 0.08]]; const list = [grid(14, 10, (s, k) => { const y = mix(0.825, 0.996, s); return front((k - 0.5) * 2 * along(open, y), y, 0.005); })];
  const rim = (r0, back) => grid(4, 44, (s, k) => { const f = mix(0.46, PI * 2 - 0.46, back ? 1 - k : k); const end = Math.min(k, 1 - k) * 44; const high = mix(0.978, 1.036 - 0.02 * (1 - ease(0, 4, end)), s); const r = r0 + s * 0.01; return [Math.sin(f) * r * 1.03, high, Math.cos(f) * r - 0.003]; }); list.push(rim(0.097, false), rim(0.0925, true), grid(3, 16, (s, k) => { const f = (k - 0.5) * 1.5; const r = mix(0.1, 0.056, s); return [Math.sin(f) * r, mix(0.99, 1.012, ease(0, 0.6, s)), Math.cos(f) * r - 0.003]; })); // up to the neck
  return weld(list);
}
const edges = () => weld([-1, 1].map((s) => strand([[s * 0.104, 1.0, -0.005], [s * 0.112, 0.995, 0.05], front(s * 0.102, 0.98, 0.008), front(s * 0.09, 0.955, 0.008), front(s * 0.07, 0.905, 0.008), front(s * 0.042, 0.855, 0.008), front(s * 0.014, 0.805, 0.008), front(s * 0.004, 0.775, 0.006)], [0.012, 0.017, 0.019, 0.02, 0.019, 0.017, 0.014, 0.008], [0.006, 0.007, 0.008, 0.008, 0.008, 0.008, 0.007, 0.005], { n: 8, steps: 26, face: (c) => v3(c.x * 0.9, c.y > 0.985 ? 0.12 : 0.02, c.z).normalize() })));
const buttons = () => weld([0.962, 0.926, 0.89, 0.854].map((y) => new THREE.SphereGeometry(0.0072, 10, 6).scale(1, 1, 0.6).translate(...front(0, y, 0.008))));

// Short hair, from the hat down to the neck, over the ears and behind them. f: round the head, 0 the face.
const WIDE = [[1.06, 0.127], [1.1, 0.157], [1.14, 0.175], [1.18, 0.182], [1.22, 0.184], [1.26, 0.181], [1.34, 0.16]]; const BACK = [[1.06, 0.105], [1.1, 0.132], [1.14, 0.149], [1.18, 0.157], [1.22, 0.16], [1.26, 0.161], [1.34, 0.148]];
const NAPE = [[1.4, 1.27], [1.68, 1.264], [1.86, 1.2], [2.02, 1.142], [2.4, 1.106], [PI, 1.094]];
const hair = () => grid(8, 68, (s, k) => { const f = mix(1.4, PI * 2 - 1.4, k); const y = mix(along(NAPE, f > PI ? PI * 2 - f : f), 1.325, s); const r = s ? 1.032 : 0.975; return [Math.sin(f) * along(WIDE, y) * r, y, Math.cos(f) * along(BACK, y) * r]; });

// Takes his body as it was loaded, before the card picture is made. face: his calm face.
export function groomAdam(root, face) {
  const gone = []; const bones = {}; let chest = null; let silver = null; root.traverse((o) => { if (o.isMesh && /Beard|Lapel|WhiteCollar|VNeck|Btn/.test(o.name)) gone.push(o); if (o.isBone) bones[o.name] = o; if (/Torso/.test(o.name)) chest = o; if (/GazyrCap/.test(o.name)) silver = o.material; }); for (const o of gone) o.removeFromParent();
  root.traverse((o) => { if (o.isMesh && /Head$/.test(o.name)) { o.material = o.material.clone(); o.material.map = face || null; } });
  const body = chest.geometry = chest.geometry.clone(); const p = body.attributes.position; for (let i = 0; i < p.count; i += 1) p.setY(i, lower(p.getY(i))); body.computeVertexNormals();

  // Everything new is of the same kind as what he already wears, so that a phone has nothing more to get ready. What lies on his chest
  // bends with it, which goes by the height alone. His hair goes with his head.
  const bone = (k) => chest.skeleton.bones.indexOf(bones[k]); const [spine, top, skull] = [bone('Spine'), bone('Chest'), bone('Head')]; const share = [[0.84, 0], [0.889, 0.49], [0.935, 0.95], [0.974, 1]];
  const wear = (name, g, look, line) => {
    const q = g.attributes.position; const ix = []; const w = []; for (let i = 0; i < q.count; i += 1) { const k = name === 'Hair' ? 1 : along(share, q.getY(i)); ix.push(spine, name === 'Hair' ? skull : top, 0, 0); w.push(1 - k, k, 0, 0); }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(ix, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(w, 4)); let m = look; if (!look.isMaterial) { m = new THREE.MeshStandardMaterial({ color: look, roughness: 0.85 }); m.name = `Adam_Trim_${name}`; }
    for (const s of line ? [m, outline(line)] : [m]) { const o = new THREE.SkinnedMesh(g, s); o.name = `Adam_Trim_${name}`; o.frustumCulled = false; o.userData.isOutline = s !== m; o.bind(chest.skeleton, chest.bindMatrix); chest.parent.add(o); }
  };
  wear('Shirt', shirt(), 0xf4f1ea, '0.0048'); wear('Coat', edges(), 0x2b2c34, '0.0048'); wear('Buttons', buttons(), silver || 0xdfe4ea); wear('Hair', hair(), 0x1d1614, '0.006');
  return root;
}
