// What the Street Cat and the Moose have in common: a body from the sculpting table (scripts/stage-dive), a coat that can
// bristle, and legs that know where the floor is.

import * as THREE from './lib/three.module.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { softDisc } from './bosses.js?v=11';
import { outline } from './ink.js?v=1';

const files = new GLTFLoader(); const v3 = (x, y, z) => new THREE.Vector3(x, y, z); export const mix = (a, b, k) => a + (b - a) * k; export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)); export const ease = (k) => k * k * (3 - 2 * k);
export const ink = (thick, bristle = null) => outline(thick, { color: 0x07090b, bristle });

// Bands of light like everybody else on stage, optional chromatic shadow depth + per-vertex sheen (in color.a for non-bristling bosses),
// and a thin shine along the edge, so that dark coats stand out from a dark stage. Shared as one shader program across all beasts.
function coat(steps, shine, hurt, bristle, shade = null) {
  const m = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: steps }); m.name = 'beast_coat';
  const depth = shade?.depth ?? 0;
  const gloss = shade?.gloss ?? 0;
  const topBoost = shade?.top ?? 0;
  const rimPow = shade?.rimPow ?? 1;
  const shadeCol = new THREE.Color(shade?.color ?? 0x160a14);
  const specCol = new THREE.Color(shade?.spec ?? 0xffe4b8);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uShine: { value: new THREE.Color(shine) }, uHurt: hurt, uBristle: bristle,
      uShade: { value: depth }, uGloss: { value: gloss }, uTopBoost: { value: topBoost },
      uRimPow: { value: rimPow }, uShadeCol: { value: shadeCol }, uSpecCol: { value: specCol },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uBristle;\nvarying float vSheen;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvSheen = 1.0 - color.a;\nvColor = vec4(vColor.rgb * vColor.rgb, 1.0);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normal * (1.0 - color.a) * uBristle;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSheen;\nuniform vec3 uShine; uniform float uHurt;\nuniform float uShade; uniform float uGloss; uniform float uTopBoost; uniform float uRimPow;\nuniform vec3 uShadeCol; uniform vec3 uSpecCol;')
      .replace('#include <opaque_fragment>', `
        vec3 vDir = normalize(vViewPosition);
        if (uShade > 0.001) {
          vec3 kDir = normalize(vec3(0.38, 0.72, 0.58));
          float ndl = dot(normal, kDir);
          float wrap = smoothstep(-0.34, 0.62, ndl);
          outgoingLight *= mix(mix(vec3(1.0), uShadeCol, uShade), vec3(1.08), wrap);
          outgoingLight += diffuseColor.rgb * uTopBoost * smoothstep(0.24, 0.90, ndl) * saturate(normal.y * 0.55 + 0.45);
          if (uGloss > 0.001 && vSheen > 0.02) {
            vec3 hDir = normalize(kDir + vDir);
            float sp = pow(saturate(dot(normal, hDir)), mix(12.0, 44.0, vSheen));
            float velvet = pow(1.0 - saturate(dot(normal, vDir)), 2.2) * (1.0 - vSheen) * 0.24;
            outgoingLight += mix(diffuseColor.rgb * 1.45 + vec3(0.12), uSpecCol, smoothstep(0.35, 0.9, vSheen) * 0.62) * (sp * vSheen * uGloss) + diffuseColor.rgb * velvet * uGloss * 0.45;
          }
        }
        float edge = 1.0 - saturate(dot(normal, vDir));
        outgoingLight += uShine * smoothstep(0.48, 0.94, edge) * saturate(0.35 + 0.8 * normal.y) * uRimPow;
        outgoingLight = mix(outgoingLight, vec3(0.95), uHurt * 0.72);
        #include <opaque_fragment>
      `);
  };
  m.customProgramCacheKey = () => 'beast coat'; return m;
}

// Fetches a body. No bone is turned in the pose it was sculpted in, so every turn counts from nothing. den: what everything is measured in.
export async function fetchBeast(file, steps, { shine, line = 0.012, behind = 0, shade = null }) {
  const { scene: den } = await files.loadAsync(file); const bones = {}; const home = {}; let skin = null; den.traverse((o) => { if (o.isBone) bones[o.name] = o; if (o.isSkinnedMesh) skin = o; }); den.updateMatrixWorld(true); for (const n in bones) home[n] = bones[n].getWorldPosition(v3());
  const hurt = { value: 0 }; const bristle = { value: 0 }; skin.material = coat(steps, shine, hurt, bristle, shade); skin.castShadow = true; skin.frustumCulled = false; const edge = new THREE.SkinnedMesh(skin.geometry, ink(line, bristle)); edge.bind(skin.skeleton, skin.bindMatrix); edge.frustumCulled = false; edge.userData.isOutline = true; skin.parent.add(edge);
  const root = new THREE.Group(); root.add(den); den.position.z = -behind; const line2 = ink(line * 0.75);
  // Every other piece is drawn where it sits on the standing animal, then handed to the bone that carries it.
  const put = (bone, g, look, outline = true) => { g.translate(-home[bone].x, -home[bone].y, -home[bone].z); const m = new THREE.Mesh(g, look); m.frustumCulled = false; bones[bone].add(m); if (outline) { const o = new THREE.Mesh(g, line2); o.userData.isOutline = true; o.frustumCulled = false; bones[bone].add(o); } return m; };
  const paint = []; const toon = (hex, glow = 0.12) => { const m = new THREE.MeshToonMaterial({ color: hex, gradientMap: steps, emissive: hex, emissiveIntensity: glow }); paint.push([m, hex, glow]); return m; }; let was = 0;
  const flash = (hit) => { if (hit === was) return; was = hit; hurt.value = hit; for (const [m, hex, glow] of paint) { m.emissive.setHex(hit ? 0xffffff : hex); m.emissiveIntensity = hit ? 0.7 : glow; } }; // white for a moment when somebody has struck it
  return { root, den, bones, home, skin, bristle, put, toon, flash };
}

const [_m, _n] = [new THREE.Matrix4(), new THREE.Matrix4()]; const [_t, _f, _a, _b] = [v3(), v3(), v3(), v3()]; const [_q, _r] = [new THREE.Quaternion(), new THREE.Quaternion()]; const ACROSS = v3(1, 0, 0);
// A leg that puts its toes where it is told, however the body leans. names: its three bones from the top. toe: where the toes
// stand in the sculpted pose. bend: 1 when the middle joint points forward like a knee, -1 when it points back like an elbow.
export function makeLeg({ bones, home, den }, names, toe, bend) {
  const [top, mid, end] = names.map((n) => bones[n]); const [a, b, c] = names.map((n) => home[n]); const [l1, l2] = [Math.hypot(b.y - a.y, b.z - a.z), Math.hypot(c.y - b.y, c.z - b.z)]; const way = (p, q) => Math.atan2(q.z - p.z, p.y - q.y); const [r1, r2] = [way(a, b), way(b, c)]; const own = top.position.clone(); const [fy, fz] = [c.y - toe[1], c.z - toe[2]];
  return { toe, place(x, y, z, pitch = 0) { // pitch: how far the heel is up
    const [s, k] = [Math.sin(pitch), Math.cos(pitch)]; _t.set(x + (c.x - toe[0]), y + fy * k - fz * s, z + fy * s + fz * k);
    top.parent.updateWorldMatrix(true, false); _m.copy(top.parent.matrixWorld).invert().multiply(den.matrixWorld); _t.applyMatrix4(_m).sub(own); const far = clamp(_t.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.995);
    _b.copy(_t).normalize(); _a.set(0, _t.y, _t.z); if (_a.lengthSq() < 1e-4) _a.set(0, -1, 0); _a.normalize(); _q.setFromUnitVectors(_a, _b); // first as if it were straight ahead of its hip, then swung over to where it really is
    const at = Math.atan2(_a.z, -_a.y); const open = Math.acos(clamp((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), -1, 1)); const t1 = at + bend * open; const [ky, kz] = [-Math.cos(t1) * l1, Math.sin(t1) * l1]; const t2 = Math.atan2(Math.sin(at) * far - kz, Math.cos(at) * far + ky);
    const p1 = r1 - t1; const p2 = r2 - t2 - p1; _n.copy(den.matrixWorld).invert().multiply(top.parent.matrixWorld); _f.set(0, 0, 1).transformDirection(_n); const lean = Math.atan2(-_f.y, Math.hypot(_f.x, _f.z)); top.quaternion.copy(_q).multiply(_r.setFromAxisAngle(ACROSS, p1)); mid.rotation.x = p2; end.rotation.x = pitch - lean - p1 - p2;
  } };
}
// No snout goes through the boards: if it would, the neck comes up. low: how far above the floor it stays. snout: where it is, seen from the head.
export function keepUp({ bones, den }, snout, low) { _t.copy(snout).applyMatrix4(bones.Head.matrixWorld).applyMatrix4(_m.copy(den.matrixWorld).invert()); if (_t.y >= low) return; bones.Neck.rotation.x -= Math.min(0.9, (low - _t.y) / 0.9); bones.Neck.updateMatrixWorld(true); }
// Where the toes are while it runs. u: how far through its stride this leg is, 0 to 1. half: half the way a planted foot goes back.
export function footfall(u, half, high, planted = 0.5) { const q = ((u % 1) + 1) % 1; if (q < planted) { const k = q / planted; return [half * (1 - 2 * k), 0, Math.max(0, k - 0.6) * 1.6]; } const k = (q - planted) / (1 - planted); return [mix(-half, half, ease(k)), Math.sin(k * Math.PI) * high, Math.sin(k * Math.PI) * 0.9 + (1 - k) * 0.5]; }
// A soft light. It is a flat disc, so it counts as a little nearer than it is: otherwise a cheek that bulges through it stays dark in the middle.
let disc = null; export function glowDot(color, size) {
  disc ||= softDisc([[0, [255, 255, 255, 255]], [0.28, [255, 255, 255, 107]], [1, [255, 255, 255, 0]]]); const m = new THREE.SpriteMaterial({ map: disc, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); m.onBeforeCompile = (q) => { q.vertexShader = q.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', 'gl_Position = projectionMatrix * mvPosition; vec4 closer = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + 0.4, 1.0); gl_Position.z = closer.z / closer.w * gl_Position.w;'); }; m.customProgramCacheKey = () => 'beast glow'; const s = new THREE.Sprite(m); s.scale.setScalar(size); return s;
}
