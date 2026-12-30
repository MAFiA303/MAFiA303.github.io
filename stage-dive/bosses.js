// How a boss looks. Every boss is the fighter's own symbol grown huge, in its own colours:
// Saad's is the mafium logo come alive, Adam's belongs to the black cats, Clem's is the painting, Adi's is the Moose (moose.js).
// They frighten by size, darkness, movement and staging, like a metal show. Nothing is bolted on to them.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';

// The light each one brings, and the light behind it.
export const GLOW = { saad: 0xdf2b68, sharkas: 0xffa622, clem: 0xd8103c, adi: 0x8fcaf5 };
export const BEHIND = { saad: 0x5c3ab8, sharkas: 0xf0a830, clem: 0x7a0a1e, adi: 0x2a5f96 };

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
        float shade = clamp(matcapColor.r * 1.02 + float(${lift.toFixed(2)}), 0.0, 1.0);
        float side = smoothstep(-0.12, 0.62, vAcross);
        // Measured on the logo itself: shade, body and shine of its left and its right side
        vec3 low = mix(lin(vec3(0.20, 0.03, 0.12)), lin(vec3(0.10, 0.02, 0.19)), side);
        vec3 mid = mix(lin(vec3(0.76, 0.10, 0.30)), lin(vec3(0.38, 0.09, 0.69)), side);
        vec3 high = mix(lin(vec3(0.97, 0.38, 0.60)), lin(vec3(0.66, 0.46, 1.0)), side);
        outgoingLight = shade < 0.5 ? mix(low, mid, smoothstep(0.04, 0.5, shade)) : mix(mid, high, smoothstep(0.5, 1.0, shade));
        ${face ? `vec4 art = texture2D(uLogo, vec2(0.4895 + vRest.x * 0.452, 0.605 + (vRest.y - 1.2) * (vRest.y > 1.2 ? 0.5 : 0.6)));
        float front = smoothstep(0.12, 0.42, vFront) * smoothstep(0.78, 0.9, vRest.y); float hole = front * (1.0 - smoothstep(0.38, 0.44, abs(vRest.x))) * (1.0 - smoothstep(1.30, 1.36, vRest.y)); // the logo is open at the eyes and the nose: there it is black
        outgoingLight = mix(mix(outgoingLight, vec3(0.0004), hole * (1.0 - art.a)), art.rgb / max(art.a, 0.001), front * art.a);` : ''}
        outgoingLight = mix(outgoingLight, vec3(0.95), uHurt * 0.7);
      #include <opaque_fragment>`);
  };
  m.toneMapped = false; m.customProgramCacheKey = () => `mafium ${lift} ${face}`; return m;
}

/* ---------- Each boss in its own colours ---------- */

// The four arms of the logo, along the same lines as in its animation on the home page (js/logo-swim.js): across and down, 0 to 1.
const LINES = {
  UL: [[0.390, 0.470], [0.325, 0.478], [0.255, 0.470], [0.190, 0.464], [0.130, 0.478], [0.088, 0.520], [0.078, 0.574], [0.098, 0.618], [0.126, 0.628]],
  LL: [[0.455, 0.505], [0.432, 0.568], [0.382, 0.628], [0.312, 0.676], [0.246, 0.720], [0.196, 0.774], [0.178, 0.832], [0.196, 0.888], [0.248, 0.916], [0.294, 0.896], [0.296, 0.860]],
  LR: [[0.525, 0.505], [0.542, 0.578], [0.575, 0.652], [0.628, 0.714], [0.698, 0.748], [0.778, 0.758], [0.855, 0.780], [0.902, 0.832], [0.904, 0.894], [0.860, 0.940], [0.808, 0.938]],
  UR: [[0.622, 0.470], [0.678, 0.474], [0.738, 0.466], [0.798, 0.464], [0.856, 0.484], [0.886, 0.532], [0.880, 0.582], [0.848, 0.614], [0.812, 0.606]],
};
const [STEPS, ROUND, CUPS] = [30, 12, 12]; const UNIT = 1 / 0.452;
function logoArms(hurt) {
  const arms = Object.entries(LINES).map(([name, line]) => {
    const curve = new THREE.CatmullRomCurve3(line.map(([x, y]) => v3((x - 0.4895) * UNIT, 1.2 - (y - 0.395) * UNIT, 0))); const pts = curve.getSpacedPoints(STEPS); const long = curve.getLength() / STEPS; const turn = []; let last = null;
    for (let i = 0; i < STEPS; i += 1) { let a = Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x); if (last !== null) { while (a - last > Math.PI) a -= Math.PI * 2; while (a - last < -Math.PI) a += Math.PI * 2; } turn.push(a); last = a; }
    const low = name[0] === 'L'; return { name, low, side: name[1] === 'L' ? -1 : 1, root: pts[0], long, turn, lag: { UL: 0, LL: 0.1, UR: 0.22, LR: 0.3 }[name] * 6.283, thick: (k) => (low ? 0.15 * (1 - k) ** 0.62 * (0.82 + 0.4 * Math.sin(Math.min(1, k * 2.2) * Math.PI * 0.5)) : 0.098 * (1 - k) ** 0.6) + 0.007 };
  });
  const [ring, all] = [ROUND, arms.length * (STEPS + 1) * ROUND]; const [pos, nor] = [new Float32Array(all * 3), new Float32Array(all * 3)]; const ix = [];
  arms.forEach((_, a) => { for (let i = 0; i < STEPS; i += 1) for (let k = 0; k < ring; k += 1) { const p = a * (STEPS + 1) * ring + i * ring + k; const q = a * (STEPS + 1) * ring + i * ring + ((k + 1) % ring); ix.push(p, q, p + ring, q, q + ring, p + ring); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix); const skin = new THREE.Mesh(g, logoSkin({}, hurt)); skin.frustumCulled = false; skin.castShadow = true;
  const cups = new THREE.InstancedMesh(new THREE.TorusGeometry(0.7, 0.24, 8, 20), logoSkin({ lift: 0.16 }, hurt), arms.length * CUPS); const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.66, 20), new THREE.MeshBasicMaterial({ color: 0x050308 }), arms.length * CUPS); cups.frustumCulled = false; holes.frustumCulled = false;
  const group = new THREE.Group(); group.add(skin, cups, holes);
  const at = new THREE.Object3D(); const [d, up, n, b, c, z, ahead, tip, near] = Array.from({ length: 9 }, () => v3()); const path = Array.from({ length: STEPS + 1 }, () => v3()); const ends = [v3(), v3()];
  // pull, blow: how far into a strike, 0 to 1. which: 0 both sides, or only the side it looks to (1) or the other (-1). open: 0 rolled up, 1 the logo.
  const pose = (t, { pull = 0, blow = 0, which = 0, open = 1, go = 0, face = 1, still = false } = {}) => {
    ahead.set(face, 0, 0).transformDirection(group.matrixWorld.clone().invert()); const beat = still ? 0 : t * 2.33; let cup = 0;
    arms.forEach((m, a) => {
      const mine = which === 0 || m.side * face === which ? (m.low ? 1 : 0.35 * (which === 0)) : 0; const [w, h] = [pull * mine, blow * mine]; c.copy(m.root); let bend = 0;
      for (let i = 0; i <= STEPS; i += 1) {
        const k = i / STEPS; path[i].copy(c); if (i === STEPS) break;
        // Each arm uncurls upward from the root to the tip, then sweeps slowly back: the tip follows last.
        const wave = Math.sin(beat - m.lag - k * 2.1) * 0.5 + 0.5; const roll = (1 - wave * 0.42) * (1 + w * 0.7) * (1 + (1 - open) * 1.6); const step = i ? (m.turn[i] - m.turn[i - 1]) * roll : 0; bend += step;
        const angle = m.turn[0] + bend + m.side * (wave * 0.24 + w * 1.5 + (1 - open) * 0.9); d.set(Math.cos(angle), Math.sin(angle), 0.1 * Math.sin(k * 3));
        if (go) d.addScaledVector(ahead, -go * 0.55 * k); if (w) d.addScaledVector(ahead, -w * 0.5).addScaledVector(up.set(0, 1, 0), w * 0.5);
        if (h) { const reach = Math.min(1, h * (0.35 + k * 2.4)); d.lerp(up.set(0, -0.12 + Math.sin(k * 5 - 1) * 0.1, 0).add(ahead), reach); } d.normalize(); c.addScaledVector(d, m.long * (1 + h * 0.12));
      }
      n.set(0, 0, 1); for (let i = 0; i <= STEPS; i += 1) {
        const k = i / STEPS; d.copy(path[Math.min(STEPS, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize(); n.addScaledVector(d, -n.dot(d)).normalize(); b.crossVectors(d, n); const r = m.thick(k); const base = (a * (STEPS + 1) + i) * ring * 3;
        for (let q = 0; q < ring; q += 1) { const f = (q / ring) * Math.PI * 2; const [cf, sf] = [Math.cos(f), Math.sin(f)]; for (const [e, v] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const o = n[v] * cf + b[v] * sf; nor[base + q * 3 + e] = o; pos[base + q * 3 + e] = path[i][v] + o * r; } }
      }
      for (let q = 0; q < CUPS; q += 1) { // on the inside of the curl, turned a little to the crowd
        const k = 0.13 + (q / (CUPS - 1)) * 0.78; const i = Math.round(k * STEPS); d.copy(path[Math.min(STEPS, i + 1)]).sub(path[Math.max(0, i - 1)]).normalize(); z.set(0, 0, 1); up.crossVectors(z, d).multiplyScalar(-m.side); up.multiplyScalar(0.8).addScaledVector(z, 0.62); up.addScaledVector(d, -up.dot(d)).normalize();
        const r = m.thick(i / STEPS); at.position.copy(path[i]).addScaledVector(up, r * 0.99); at.up.copy(d); at.lookAt(tip.copy(at.position).add(up)); at.scale.setScalar(r * 0.56); at.scale.y *= 1.18; at.updateMatrix(); cups.setMatrixAt(cup, at.matrix); at.position.addScaledVector(up, r * 0.05); at.updateMatrix(); holes.setMatrixAt(cup, at.matrix); cup += 1;
      }
      if (m.low && (which === 0 ? m.side === face : m.side * face === which)) { ends[0].copy(path[STEPS]); ends[1].copy(path[STEPS - 9]); }
    });
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true; cups.instanceMatrix.needsUpdate = true; holes.instanceMatrix.needsUpdate = true;
  };
  return { group, pose, tip: (a, e) => { a.copy(ends[0]).applyMatrix4(group.matrixWorld); e.copy(ends[1]).applyMatrix4(group.matrixWorld); } };
}
const each = (root, f) => root.traverse((o) => { if (o.isMesh && !o.userData.isOutline) o.material = Array.isArray(o.material) ? o.material.map((m) => f(m, o) || m) : f(o.material, o) || o.material; });

// A light so bright that it turns white has no colour left. This keeps amber amber and crimson crimson.
const dim = (m) => { if (!/glow/.test(m.name) || !m.emissive) return; m.color.multiplyScalar(0.5); m.emissiveIntensity = /amber|eye/.test(m.name) ? 0.85 : 0.32; };

const DRESS = {
  saad(root, hurt, bones) {
    const skull = logoSkin({ face: true }, hurt);
    root.traverse((o) => {
      if (!o.isMesh) return; if (!/^SkullMesh/.test(o.name) || o.userData.isOutline) { o.visible = false; return; } // no ink line: the logo has a thin shine at its edge instead
      o.material = skull; if (o.geometry.userData.logo) return; o.geometry.userData.logo = 1; const p = o.geometry.attributes.position; // the logo's dome is higher and narrower than the model's
      for (let i = 0; i < p.count; i += 1) { const y = p.getY(i); const k = Math.max(0, Math.min(1, (y - 1.1) / 0.3)); p.setY(i, y + Math.max(0, y - 1.2) * 0.26); p.setX(i, p.getX(i) * (1 - 0.05 * k)); } p.needsUpdate = true; o.geometry.computeVertexNormals();
    });
    const arms = logoArms(hurt); root.updateMatrixWorld(true); arms.group.applyMatrix4(root.matrixWorld.clone().invert().multiply(bones.Skull.matrixWorld).invert()); bones.Skull.add(arms.group);
    return { move: (t, how) => arms.pose(t, how), tip: arms.tip };
  },
  sharkas(root) {
    // The coat of Kvlt's black cats, and eyes that shine in the dark
    const coat = [[/silver/, 0x37345a, 0.5], [/gunmetal/, 0x1d1b30, 0.55], [/fur/, 0x16141f, 0.7], [/crimson/, 0x7d1422, 0.5], [/gold_trim/, 0xb98a34, 0.42]];
    each(root, (m) => {
      const c = coat.find(([name]) => name.test(m.name)); if (c) { m.color.setHex(c[1]); m.roughness = c[2]; m.metalness = 0.1; if ('clearcoat' in m) m.clearcoat = 0.25; if (/silver|gunmetal|fur/.test(m.name) && m.emissive) { m.emissive.setHex(0x2a2550); m.emissiveIntensity = 0.35; } } // stays violet black in the lantern's light
      if (/cat_face/.test(m.name) || (m.map && m.isMeshToonMaterial)) { m.emissive = new THREE.Color(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = 0.75; m.userData.own = true; }
      dim(m);
    });
    return {};
  },
  clem(root, hurt) {
    const out = { value: 0 };
    each(root, (m) => {
      if (!m.name.includes('canvas_oil')) { dim(m); return null; } // the face pushes through the cloth, and its mouth tears open
      const p = new THREE.MeshBasicMaterial({ map: m.map, side: THREE.DoubleSide }); p.name = 'pain_canvas_oil';
      p.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { uOut: out, uT: clock, uHurt: hurt });
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uOut; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec2 d = (position.xy - vec2(0., 1.28)) / vec2(.36, .52); float hill = exp(-dot(d, d) * 1.5); transformed.z += hill * (.12 + uOut * .34 + .03 * sin(uT * 2.6)); transformed.xy += vec2(sin(uT * 3.1 + position.y * 7.), cos(uT * 2.7 + position.x * 8.)) * .012;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOut; uniform float uT; uniform float uHurt;').replace('#include <map_fragment>', 'vec2 at = vMapUv; float low = smoothstep(.56, .74, at.y); at.y -= low * uOut * .07; at.x = .5 + (at.x - .5) * (1. - low * uOut * .1); vec4 paint = texture2D(map, at); diffuseColor.rgb *= pow(paint.rgb, vec3(1.25)) * (.95 + .2 * sin(uT * 4.) + uOut * .9); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95), uHurt * .7);');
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
