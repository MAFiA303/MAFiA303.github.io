// How a boss looks. Every boss is the fighter's own symbol grown huge, in its own colours:
// Saad's is the mafium logo come alive, Adam's belongs to the black cats, Clem's is the painting, Adi's is the Moose (moose.js).
// They frighten by size, darkness, movement and staging, like a metal show. Nothing is bolted on to them.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

// The light each one brings, and the light behind it.
export const GLOW = { saad: 0xdf2b68, sharkas: 0xffa622, clem: 0xd8103c, bursheh: 0xf0873a, hazza3: 0xff7a1e, adi: 0x8fcaf5, jassmin: 0xff5a38 };
export const BEHIND = { saad: 0x5c3ab8, sharkas: 0xf0a830, clem: 0x7a0a1e, bursheh: 0x7a2c10, hazza3: 0x8a3606, adi: 0x2a5f96, jassmin: 0x8c2a14 };

// A soft round light, worked out point by point. stops: [how far from the middle, [red, green, blue, how solid]]. Safari sprinkles
// noise over everything that is drawn on a canvas (so that nobody can be tracked by it), and in something this faint the noise shows as specks.
export function softDisc(stops, size = 64) {
  const d = new Uint8Array(size * size * 4); const half = size / 2;
  for (let i = 0; i < size * size; i += 1) { const k = Math.min(1, Math.hypot(i % size + 0.5 - half, Math.floor(i / size) + 0.5 - half) / half); let n = 1; while (n < stops.length - 1 && stops[n][0] < k) n += 1; const [[k0, a], [k1, b]] = [stops[n - 1], stops[n]]; const t = Math.max(0, (k - k0) / (k1 - k0)); for (let c = 0; c < 4; c += 1) d[i * 4 + c] = Math.round(a[c] + (b[c] - a[c]) * t); }
  const tex = new THREE.DataTexture(d, size, size); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true; return tex;
}

const clock = { value: 0 };
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- The satin of the logo ---------- */

let satinBall = null;
function satin() { // how light falls on a satin ball: a wide soft shine up on the left, deep shade, a thin bright edge
  if (satinBall) return satinBall;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, 256, 256);
  const body = g.createRadialGradient(98, 80, 6, 118, 112, 146); for (const [k, v] of [[0, 212], [0.16, 176], [0.42, 122], [0.72, 62], [0.92, 26], [1, 22]]) body.addColorStop(k, `rgb(${v},${v},${v})`); g.fillStyle = body; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
  const edge = g.createRadialGradient(128, 128, 112, 128, 128, 128); edge.addColorStop(0, 'rgba(255,255,255,0)'); edge.addColorStop(0.72, 'rgba(255,255,255,.34)'); edge.addColorStop(1, 'rgba(255,255,255,.05)'); g.fillStyle = edge; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill();
  satinBall = new THREE.CanvasTexture(c); return satinBall;
}
// Vermilion on the left, violet on the right, always as seen on the screen: the logo is never mirrored, whichever way it turns.
let logoArt = null; const logo = () => { if (!logoArt) { logoArt = new THREE.TextureLoader().load('./assets/mafium-logo.webp?v=1'); logoArt.colorSpace = THREE.SRGBColorSpace; logoArt.anisotropy = 4; } return logoArt; };
// face: this is the skull, and its front carries the artwork of the logo itself, laid on from the front.
function logoSkin({ face = false, lift = 0 } = {}, hurt) {
  const m = new THREE.MeshMatcapMaterial({ matcap: satin() }); m.name = 'mafium_satin';
  m.onBeforeCompile = (s) => {
    s.uniforms.uHurt = hurt; if (face) s.uniforms.uLogo = { value: logo() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vAcross; varying vec3 vRest; varying float vFront;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position; vFront = normal.z;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 middle = viewMatrix * modelMatrix * vec4(0.0, 1.1, 0.0, 1.0); float wide = length((modelMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz); vAcross = (mvPosition.x - middle.x) / wide;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAcross; varying vec3 vRest; varying float vFront; uniform float uHurt; uniform sampler2D uLogo; vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }')
      .replace('#include <opaque_fragment>', `
        float shade = clamp(matcapColor.r * 0.96 + float(${lift.toFixed(2)}), 0.0, 1.0);
        float side = smoothstep(-0.14, 0.58, vAcross);
        // Measured on the logo itself: shade, body and shine of its left and its right side
        vec3 low = mix(lin(vec3(0.20, 0.03, 0.12)), lin(vec3(0.10, 0.02, 0.19)), side);
        vec3 mid = mix(lin(vec3(0.76, 0.10, 0.30)), lin(vec3(0.38, 0.09, 0.69)), side);
        vec3 high = mix(lin(vec3(0.97, 0.38, 0.60)), lin(vec3(0.66, 0.46, 1.0)), side);
        outgoingLight = shade < 0.5 ? mix(low, mid, smoothstep(0.04, 0.5, shade)) : mix(mid, high, smoothstep(0.5, 1.0, shade));
        ${face ? `vec4 art = texture2D(uLogo, vec2(0.4895 + vRest.x * 0.452, 0.605 + (vRest.y - 1.2) * (vRest.y > 1.2 ? 0.5 : 0.6)));
        // Blend the logo artwork cleanly off below the cheekbones so the lower skull melts seamlessly into the 3D satin tentacles
        float faceMask = smoothstep(0.97, 1.09, vRest.y);
        float front = smoothstep(0.14, 0.44, vFront) * faceMask;
        // Open black sockets strictly at the eyes and teardrop nose (never below the nose!)
        float hole = front * (1.0 - smoothstep(0.37, 0.43, abs(vRest.x))) * (1.0 - smoothstep(1.30, 1.36, vRest.y)) * smoothstep(0.99, 1.04, vRest.y);
        vec3 artCol = art.rgb / max(art.a, 0.001);
        outgoingLight = mix(mix(outgoingLight, vec3(0.0004), hole * (1.0 - art.a)), mix(outgoingLight, artCol, 0.88), front * art.a);
        // Tight fiery ember pinpoint deep inside each dark eye socket
        vec2 socket = vec2(abs(vRest.x) - 0.184, vRest.y - 1.18);
        float iris = length(socket * vec2(1.05, 1.32));
        float inSocket = hole * (1.0 - art.a);
        outgoingLight += inSocket * vec3(1.0, 0.06, 0.04) * (1.0 - smoothstep(0.008, 0.048, iris));
        outgoingLight += inSocket * vec3(1.0, 0.78, 0.52) * (1.0 - smoothstep(0.006, 0.016, iris));` : ''}
        outgoingLight = mix(outgoingLight, vec3(0.95), uHurt * 0.7);
      #include <opaque_fragment>`);
  };
  m.toneMapped = false; m.customProgramCacheKey = () => `mafium ${lift} ${face}`; return m;
}

/* ---------- Each boss in its own colours ---------- */

// The four sinuous curled arms of the Mafium logo, anchored seamlessly INSIDE the lower cheekbones and maxilla in 3D (x, y, z)!
const LINES = {
  UL: [[0.405, 0.455, 0.04], [0.335, 0.472, 0.05], [0.255, 0.466, 0.06], [0.185, 0.464, 0.05], [0.128, 0.482, 0.04], [0.088, 0.526, 0.05], [0.080, 0.578, 0.07], [0.102, 0.620, 0.09], [0.132, 0.626, 0.10]],
  LL: [[0.448, 0.456, 0.16], [0.436, 0.524, 0.14], [0.392, 0.600, 0.10], [0.318, 0.662, 0.07], [0.244, 0.716, 0.05], [0.194, 0.774, 0.06], [0.178, 0.834, 0.08], [0.198, 0.888, 0.10], [0.250, 0.916, 0.12], [0.294, 0.894, 0.13], [0.296, 0.858, 0.13]],
  LR: [[0.532, 0.456, 0.16], [0.544, 0.528, 0.14], [0.580, 0.614, 0.10], [0.638, 0.692, 0.07], [0.712, 0.742, 0.05], [0.790, 0.760, 0.06], [0.862, 0.788, 0.08], [0.904, 0.842, 0.10], [0.902, 0.900, 0.12], [0.856, 0.940, 0.13], [0.806, 0.934, 0.13]],
  UR: [[0.575, 0.455, 0.04], [0.650, 0.470, 0.05], [0.735, 0.464, 0.06], [0.800, 0.466, 0.05], [0.856, 0.486, 0.04], [0.886, 0.534, 0.05], [0.880, 0.584, 0.07], [0.846, 0.616, 0.09], [0.810, 0.606, 0.10]],
};
const [STEPS, ROUND, CUPS] = [34, 14, 11]; const UNIT = 1 / 0.452;
function logoArms(hurt) {
  const arms = Object.entries(LINES).map(([name, line]) => {
    const curve = new THREE.CatmullRomCurve3(line.map(([x, y, z = 0]) => v3((x - 0.4895) * UNIT, 1.2 - (y - 0.395) * UNIT, z)));
    const pts = curve.getSpacedPoints(STEPS);
    const long = curve.getLength() / STEPS;
    const turn = [];
    const zs = pts.map((p) => p.z);
    let last = null;
    for (let i = 0; i < STEPS; i += 1) {
      let a = Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x);
      if (last !== null) { while (a - last > Math.PI) a -= Math.PI * 2; while (a - last < -Math.PI) a += Math.PI * 2; }
      turn.push(a); last = a;
    }
    const low = name[0] === 'L';
    // Flared organic cheek root -> plush muscular curve -> crisp razor-tapered curling tip (closes smoothly at k=1)
    const thick = (k) => {
      if (k >= 0.999) return 0.002;
      const rootFlare = (1 - Math.min(1, k / 0.22)) ** 2 * (low ? 0.055 : 0.032);
      const belly = low
        ? 0.162 * (1 - k) ** 0.72 * (0.86 + 0.32 * Math.sin(Math.min(1, k * 2.4) * Math.PI * 0.5))
        : 0.110 * (1 - k) ** 0.74 * (0.90 + 0.22 * Math.sin(Math.min(1, k * 2.2) * Math.PI * 0.5));
      return belly + rootFlare + 0.004;
    };
    return { name, low, side: name[1] === 'L' ? -1 : 1, root: pts[0], zs, long, turn, lag: { UL: 0, LL: 0.1, UR: 0.22, LR: 0.3 }[name] * 6.283, thick };
  });
  const [ring, all] = [ROUND, arms.length * (STEPS + 1) * ROUND]; const [pos, nor] = [new Float32Array(all * 3), new Float32Array(all * 3)]; const ix = [];
  arms.forEach((_, a) => { for (let i = 0; i < STEPS; i += 1) for (let k = 0; k < ring; k += 1) { const p = a * (STEPS + 1) * ring + i * ring + k; const q = a * (STEPS + 1) * ring + i * ring + ((k + 1) % ring); ix.push(p, q, p + ring, q, q + ring, p + ring); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix); const skin = new THREE.Mesh(g, logoSkin({}, hurt)); skin.frustumCulled = false; skin.castShadow = true;
  const cups = new THREE.InstancedMesh(new THREE.TorusGeometry(0.7, 0.24, 8, 20), logoSkin({ lift: 0.14 }, hurt), arms.length * CUPS); const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.66, 20), new THREE.MeshBasicMaterial({ color: 0x050308 }), arms.length * CUPS); cups.frustumCulled = false; holes.frustumCulled = false;
  const group = new THREE.Group(); group.add(skin, cups, holes);
  const at = new THREE.Object3D(); const [d, up, n, b, c, z, ahead, tip, near] = Array.from({ length: 9 }, () => v3()); const path = Array.from({ length: STEPS + 1 }, () => v3()); const ends = [v3(), v3()];
  // pull, blow: how far into a strike, 0 to 1. which: 0 both sides, or only the side it looks to (1) or the other (-1). open: 0 rolled up, 1 the logo.
  const pose = (t, { pull = 0, blow = 0, which = 0, open = 1, go = 0, face = 1, still = false } = {}) => {
    ahead.set(face, 0, 0).transformDirection(group.matrixWorld.clone().invert()); const beat = still ? 0 : t * 2.33; let cup = 0;
    arms.forEach((m, a) => {
      const mine = which === 0 || m.side * face === which ? (m.low ? 1 : 0.35 * (which === 0)) : 0; const [w, h] = [pull * mine, blow * mine]; c.copy(m.root); let bend = 0;
      for (let i = 0; i <= STEPS; i += 1) {
        const k = i / STEPS; path[i].copy(c);
        // Preserve the smooth 3D cheek-to-arm Z curve so the tentacles grow organically out of the skull with zero step!
        path[i].z = m.zs[i] + (1 - k) * 0.02 + Math.sin(k * Math.PI) * 0.04 * (1 - h);
        if (i === STEPS) break;
        // Root lock (k < 0.14): keep the first segments anchored tightly along the cheek/maxilla line before the swimming wave kicks in!
        const flex = Math.min(1, k / 0.18);
        const wave = Math.sin(beat - m.lag - k * 2.1) * 0.5 + 0.5;
        const roll = (1 - wave * 0.34 * flex) * (1 + w * 0.65 * flex) * (1 + (1 - open) * 1.5);
        const step = i ? (m.turn[i] - m.turn[i - 1]) * roll : 0;
        bend += step;
        const angle = m.turn[0] + bend + m.side * (wave * 0.19 * flex + w * 1.35 * flex + (1 - open) * 0.85 * flex);
        d.set(Math.cos(angle), Math.sin(angle), 0);
        if (go) d.addScaledVector(ahead, -go * 0.48 * k);
        if (w) d.addScaledVector(ahead, -w * 0.48 * flex).addScaledVector(up.set(0, 1, 0), w * 0.46 * flex);
        if (h) { const reach = Math.min(1, h * flex * (0.45 + k * 2.3)); d.lerp(up.set(0, -0.10 + Math.sin(k * 5 - 1) * 0.09, 0).add(ahead), reach); }
        d.normalize(); c.addScaledVector(d, m.long * (1 + h * 0.66)); // an arm that strikes gets longer, as far as it really hits
      }
      n.set(0, 0, 1); for (let i = 0; i <= STEPS; i += 1) {
        const k = i / STEPS; d.copy(path[Math.min(STEPS, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize(); n.addScaledVector(d, -n.dot(d)).normalize(); b.crossVectors(d, n); const r = m.thick(k); const base = (a * (STEPS + 1) + i) * ring * 3;
        for (let q = 0; q < ring; q += 1) { const f = (q / ring) * Math.PI * 2; const [cf, sf] = [Math.cos(f), Math.sin(f)]; for (const [e, v] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const o = n[v] * cf + b[v] * sf; nor[base + q * 3 + e] = o; pos[base + q * 3 + e] = path[i][v] + o * r; } }
      }
      for (let q = 0; q < CUPS; q += 1) { // start cleanly past the smooth cheek seam (k = 0.24..0.88), tucked along the inner curl
        const k = 0.24 + (q / (CUPS - 1)) * 0.64; const i = Math.round(k * STEPS); d.copy(path[Math.min(STEPS, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize(); z.set(0, 0, 1); up.crossVectors(z, d).multiplyScalar(-m.side); up.multiplyScalar(0.82).addScaledVector(z, 0.58); up.addScaledVector(d, -up.dot(d)).normalize();
        const r = m.thick(i / STEPS); at.position.copy(path[i]).addScaledVector(up, r * 0.96); at.up.copy(d); at.lookAt(tip.copy(at.position).add(up)); at.scale.setScalar(r * 0.52); at.scale.y *= 1.15; at.updateMatrix(); cups.setMatrixAt(cup, at.matrix); at.position.addScaledVector(up, r * 0.05); at.updateMatrix(); holes.setMatrixAt(cup, at.matrix); cup += 1;
      }
      if (m.low && (which === 0 ? m.side === face : m.side * face === which)) { ends[0].copy(path[STEPS]); ends[1].copy(path[STEPS - 10]); }
    });
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; cups.instanceMatrix.needsUpdate = true; holes.instanceMatrix.needsUpdate = true;
  };
  return { group, pose, tip: (a, e) => { a.copy(ends[0]).applyMatrix4(group.matrixWorld); e.copy(ends[1]).applyMatrix4(group.matrixWorld); } };
}
const each = (root, f) => root.traverse((o) => { if (o.isMesh && !o.userData.isOutline) o.material = Array.isArray(o.material) ? o.material.map((m) => f(m, o) || m) : f(o.material, o) || o.material; });

// A light so bright that it turns white has no colour left. This keeps amber amber and crimson crimson.
const dim = (m) => { if (!/glow/.test(m.name) || !m.emissive) return; m.color.multiplyScalar(0.5); m.emissiveIntensity = /amber|eye/.test(m.name) ? 0.85 : 0.32; };

// Build the heavy plates in the rig's rest coordinates. Each rigid assembly follows
// its own bone. Merge parts with the same finish before the first render.
function siegeArmor(root, bones) {
  root.updateMatrixWorld(true);
  const iron = new THREE.MeshStandardMaterial({ color: 0x37344a, roughness: 0.5, metalness: 0.32, emissive: 0x110f1c });
  const edge = new THREE.MeshStandardMaterial({ color: 0x987246, roughness: 0.4, metalness: 0.48, emissive: 0x311908 });
  const ink = new THREE.MeshBasicMaterial({ color: 0x100e18 });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffb439, toneMapped: false });
  const core = new THREE.MeshBasicMaterial({ color: 0xff6826, toneMapped: false });
  const plate = (points, depth, z) => {
    const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(shape, { depth, bevelSize: 0.014, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, z);
  };
  function fit(bone, create) {
    const batch = new Map();
    const add = (mat, geo) => {
      if (!batch.has(mat)) batch.set(mat, []);
      batch.get(mat).push(geo.index ? geo.toNonIndexed() : geo);
    };
    create(add);
    const anchor = new THREE.Group();
    anchor.applyMatrix4(bone.matrixWorld.clone().invert().multiply(root.matrixWorld));
    bone.add(anchor);
    for (const [mat, pieces] of batch) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces), mat);
      mesh.castShadow = mat === iron;
      anchor.add(mesh);
    }
  }
  fit(bones.Head, (add) => {
    add(ink, plate([[-0.23, 1.78], [0.23, 1.78], [0.2, 1.57], [0, 1.48], [-0.2, 1.57]], 0.09, 0.17));
    for (const d of [-1, 1]) {
      add(amber, plate([[d * 0.033, 1.65], [d * 0.18, 1.7], [d * 0.14, 1.64], [d * 0.066, 1.626]], 0.012, 0.27));
      add(iron, plate([[0, 1.68], [d * 0.23, 1.75], [d * 0.23, 1.8], [0, 1.785]], 0.08, 0.24));
      add(edge, new THREE.ConeGeometry(0.052, 0.2, 5).rotateZ(Math.PI - d * 0.13).translate(d * 0.147, 1.51, 0.282));
    }
    add(iron, plate([[-0.075, 1.6], [0.075, 1.6], [0, 1.51]], 0.08, 0.246));
  });
  fit(bones.Chest, (add) => {
    for (const d of [-1, 1]) {
      const side = (points) => points.map(([x, y]) => [d * x, y]);
      add(iron, plate(side([[0.29, 1.36], [0.36, 1.5], [0.68, 1.46], [0.88, 1.29], [0.8, 1.13], [0.43, 1.18]]), 0.57, -0.305));
      add(edge, plate(side([[0.4, 1.23], [0.855, 1.31], [0.83, 1.26], [0.42, 1.19]]), 0.035, 0.27));
      add(iron, plate(side([[0.008, 1.28], [0.446, 1.4], [0.364, 1.075], [0.008, 0.98]]), 0.11, 0.25));
    }
    add(edge, new THREE.CylinderGeometry(0.112, 0.112, 0.032, 10).rotateX(Math.PI / 2).translate(0, 1.15, 0.388));
    add(ink, new THREE.CylinderGeometry(0.079, 0.079, 0.033, 10).rotateX(Math.PI / 2).translate(0, 1.15, 0.397));
    for (const d of [-1, 1]) {
      add(edge, plate([[d * 0.017, 1.153], [d * 0.056, 1.18], [d * 0.038, 1.14]], 0.014, 0.416));
    }
  });
  fit(bones.ForearmL, (add) => {
    add(iron, plate([[-0.98, 0.67], [-0.85, 0.93], [-0.54, 0.9], [-0.405, 0.58], [-0.55, 0.31], [-0.93, 0.34]], 0.44, -0.015));
    add(edge, plate([[-0.93, 0.74], [-0.48, 0.71], [-0.46, 0.65], [-0.96, 0.69]], 0.025, 0.43));
    for (let j = 0; j < 4; j += 1) {
      const x = -0.912 + j * 0.137;
      add(iron, new THREE.BoxGeometry(0.126, 0.24, 0.29).rotateX(-0.23).translate(x, 0.427, 0.4));
      add(edge, new THREE.ConeGeometry(0.069, 0.234, 5).rotateX(Math.PI - 0.4).translate(x, 0.256, 0.48));
    }
  });
  fit(bones.Cannon, (add) => {
    const barrel = (mat, r, z, h) => add(mat, new THREE.CylinderGeometry(r, r, h, 12).rotateX(Math.PI / 2).translate(0.78, 0.86, z));
    barrel(iron, 0.238, 0.51, 0.84);
    barrel(edge, 0.249, 0.27, 0.07);
    barrel(edge, 0.246, 0.918, 0.12);
    barrel(ink, 0.207, 0.978, 0.02);
    barrel(core, 0.159, 0.993, 0.018);
    barrel(amber, 0.094, 1.003, 0.014);
    for (let j = 0; j < 8; j += 1) {
      const a = j * Math.PI / 4;
      add(iron, new THREE.BoxGeometry(0.08, 0.08, 0.38).rotateZ(a).translate(0.78 + 0.227 * Math.cos(a), 0.86 + 0.227 * Math.sin(a), 0.59));
    }
  });
  return { jaw: (k) => core.color.setRGB(1, 0.075 + 0.62 * k, 0.006 + 0.18 * k) };
}

const DRESS = {
  saad(root, hurt, bones) {
    const skull = logoSkin({ face: true }, hurt);
    root.traverse((o) => {
      if (!o.isMesh) return; if (!/^SkullMesh/.test(o.name) || o.userData.isOutline) { o.visible = false; return; } // no ink line: the logo has a thin shine at its edge instead
      o.material = skull; if (o.geometry.userData.logo) return; o.geometry.userData.logo = 1; const p = o.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 1) {
        let x = p.getX(i); let y = p.getY(i); let z = p.getZ(i);
        // Sculpt the cranium dome higher like the Mafium logo, AND tuck the old hanging jaw/teeth smoothly
        // up into a clean cheek-and-nose saddle so the lower tentacles grow organically straight out of the skull!
        const topK = Math.max(0, Math.min(1, (y - 1.1) / 0.3));
        y += Math.max(0, y - 1.2) * 0.26;
        x *= 1 - 0.05 * topK;
        if (y < 1.05) {
          const lowK = Math.max(0, Math.min(1, (1.05 - y) / 0.26));
          const midK = 1 - Math.min(1, Math.abs(x) / 0.24);
          // Smoothly lift the jaw teeth up into the Mafium V-cleft directly beneath the nose
          y = y + lowK * (0.14 + midK * 0.06);
          // Taper Z smoothly into the tentacle root plane (+0.16) so there is zero step or ledge
          z = z * (1 - lowK * 0.34) + 0.10 * lowK * (z > 0 ? 1 : -0.4);
          // Slightly widen the cheekbone roots to hug the upper/lower arms smoothly
          x *= 1 + lowK * (1 - midK) * 0.14;
        }
        p.setXYZ(i, x, y, z);
      }
      p.needsUpdate = true; o.geometry.computeVertexNormals();
    });
    const arms = logoArms(hurt); root.updateMatrixWorld(true); arms.group.applyMatrix4(root.matrixWorld.clone().invert().multiply(bones.Skull.matrixWorld).invert()); bones.Skull.add(arms.group);
    return { move: (t, how) => arms.pose(t, how), tip: arms.tip };
  },
  sharkas(root, hurt, bones) {
    // The coat of Kvlt's black cats, and eyes that shine in the dark
    const coat = [[/silver/, 0x37345a, 0.5], [/gunmetal/, 0x1d1b30, 0.55], [/fur/, 0x16141f, 0.7], [/crimson/, 0x7d1422, 0.5], [/gold_trim/, 0xb98a34, 0.42]];
    each(root, (m) => {
      const c = coat.find(([name]) => name.test(m.name)); if (c) { m.color.setHex(c[1]); m.roughness = c[2]; m.metalness = 0.1; if ('clearcoat' in m) m.clearcoat = 0.25; if (/silver|gunmetal|fur/.test(m.name) && m.emissive) { m.emissive.setHex(0x2a2550); m.emissiveIntensity = 0.35; } } // stays violet black in the lantern's light
      if (/cat_face/.test(m.name) || (m.map && m.isMeshToonMaterial)) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.5; m.userData.own = true; }
      dim(m);
    });
    return siegeArmor(root, bones);
  },
  clem(root, hurt, bones) {
    for (const side of ['L', 'R']) {
      bones[`Arm${side}1`].position.y -= 0.26;
      bones[`Arm${side}2`].scale.set(0.78, 1.4, 0.78);
    }
    const out = { value: 0 };
    each(root, (m) => {
      if (!m.name.includes('canvas_oil')) { dim(m); return null; } // the face pushes through the cloth, and its mouth tears open
      const p = new THREE.MeshBasicMaterial({ map: m.map, side: THREE.DoubleSide }); p.name = 'pain_canvas_oil';
      p.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { uOut: out, uT: clock, uHurt: hurt });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uOut; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 d = (position.xy - vec2(0., 1.28)) / vec2(.36, .52); float hill = exp(-dot(d, d) * 1.7); float wrinkles = sin(atan(d.y, d.x) * 16.0) * hill * length(d); transformed.z += wrinkles * uOut * .085; transformed.z += hill * (.12 + uOut * .47 + .03 * sin(uT * 2.6)); transformed.xy += vec2(sin(uT * 3.1 + position.y * 7.), cos(uT * 2.7 + position.x * 8.)) * .012;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOut; uniform float uT; uniform float uHurt;').replace('#include <map_fragment>', 'vec2 at = vMapUv; float low = smoothstep(.56, .74, at.y); at.y -= low * uOut * .105; at.x = .5 + (at.x - .5) * (1. - low * uOut * .1); vec4 paint = texture2D(map, at); diffuseColor.rgb *= pow(paint.rgb, vec3(1.25)) * (.95 + .2 * sin(uT * 4.) + uOut * .9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95), uHurt * .7);');
      };
      return p;
    });
    return { jaw: (k) => { out.value = k; } };
  },
};

export function dressBoss(id, root, bones) {
  const hurt = { value: 0 }; const look = DRESS[id]?.(root, hurt, bones) || {}; const plain = []; root.traverse((o) => { if (o.isMesh && !o.userData.isOutline) for (const m of [].concat(o.material)) if (m.emissive && !m.userData.own && !plain.some((q) => q.m === m)) plain.push({ m, hex: m.emissive.getHex(), k: m.emissiveIntensity }); });
  let was = 0;
  return {
    tip: look.tip,
    // how: what the arms are doing, for a boss that has its own. jaw: 0 shut to 1 wide open. hit: somebody has just struck it.
    update(t, { jaw = 0, hit = 0, how = null } = {}) {
      clock.value = t; hurt.value = hit; look.jaw?.(jaw); look.move?.(t, how || {});
      if (hit !== was) { was = hit; for (const q of plain) { q.m.emissive.setHex(hit ? 0xffffff : q.hex); q.m.emissiveIntensity = hit ? 0.8 : q.k; } }
    },
  };
}

/* ---------- What a boss leaves behind, and what comes out of the floor ---------- */

// Flat pictures hanging in the air: small mafium marks for Saad, small paintings for Clem.
export function pictures(url, most = 48) { // a file, or a picture already made
  const map = typeof url === 'string' ? new THREE.TextureLoader().load(url) : url; map.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), most); m.frustumCulled = false; m.count = 0; return m;
}
// A black cat's paw, as big as a person, with its claws out.
export function catPaw() {
  const plain = (g) => { const n = g.index ? g.toNonIndexed() : g; n.deleteAttribute('uv'); return n; }; const weld = (l) => mergeGeometries(l.map(plain)); const toes = [-0.3, -0.1, 0.1, 0.3];
  const fur = weld([new THREE.CylinderGeometry(0.27, 0.36, 1.2, 14).translate(0, 0.25, -0.05), new THREE.SphereGeometry(0.42, 16, 12).scale(1.08, 0.8, 0.85).translate(0, 0.98, 0.06), ...toes.map((x) => new THREE.SphereGeometry(0.17, 12, 9).scale(0.95, 1.15, 1).translate(x * 1.15, 1.28 - Math.abs(x) * 0.35, 0.14))]);
  const pads = weld([new THREE.SphereGeometry(0.2, 12, 8).scale(1.25, 0.85, 0.5).translate(0, 0.94, 0.36), ...toes.map((x) => new THREE.SphereGeometry(0.085, 10, 7).scale(0.9, 1.1, 0.5).translate(x * 1.15, 1.25 - Math.abs(x) * 0.35, 0.29))]);
  const claws = weld(toes.map((x) => new THREE.ConeGeometry(0.05, 0.3, 7).rotateX(0.75).translate(x * 1.15, 1.47 - Math.abs(x) * 0.35, 0.3)));
  const g = new THREE.Group(); for (const [geo, color] of [[fur, 0x2b2735], [pads, 0x8a5a68], [claws, 0xf2ead6]]) { const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial({ color, emissive: color, emissiveIntensity: 0.12 })); m.castShadow = true; g.add(m); }
  const ink = new THREE.Mesh(fur, new THREE.MeshBasicMaterial({ color: 0x07090b, side: THREE.BackSide })); ink.scale.setScalar(1.05); ink.position.y = -0.04; g.add(ink); return g;
}
