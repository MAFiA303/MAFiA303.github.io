// Expressive Stylized Cartoon 3D skeletal combat animation controller for Stage Dive.
// Features:
//  - Nintendo / Brawl Stars 3-band Cel/Toon Shading (MeshToonMaterial) + SkinnedMesh inverted-hull comic ink outline
//  - Live dynamic cartoon face expression swapping (idle / attack / hurt) synchronized with combat states
//  - Analytical 2-Bone Inverse Kinematics (solveArmIK) locking both chunky articulated 5-finger hands directly
//    onto the 3D guitar neck/body sockets or expressive combat/cast/rock-horns targets
//  - Studio-posed stylized 3D cartoon portraits rendered live from the loaded GLB rigs
//  - Volumetric additive 3D crescent weapon trails & dynamic aura lighting.

import * as THREE from './lib/three.module.js';
import { GLTFLoader } from './lib/GLTFLoader.js';
import { clone as cloneSkinned } from './lib/SkeletonUtils.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { outline } from './ink.js?v=1';
import { dressBoss, GLOW } from './bosses.js?v=11';
import { buildAdi, adiPose } from './adi.js?v=3';
import { makeMoose } from './moose.js?v=6';
import { buildJassmin, jassminPose } from './jassmin.js?v=2';
import { makeStreetCat } from './streetcat.js?v=5';
import { groomAdam } from './adam.js?v=1';
import { buildBursheh, burshehPose } from './bursheh.js?v=4';
import { buildHazza3, hazzaPose } from './hazza3.js?v=2';
import { makeBrute } from './brute.js?v=3';
import { makeVampire } from './vampire.js?v=5';
import { W, FLOOR, FULL, CAST, JAB, JAB2, BIG, LIFT, AIR, SMASH, RUSH, FIRE, SLIDE, MOVES, MEAL, STAMPEDE_WIND, POUNCE_WIND, BITE_WIND, FLIGHT, SLAM_WIND } from './sim.js?v=21';

export const TINT = { saad: '#35e0c0', sharkas: '#ff9234', clem: '#e64878', bursheh: '#6ca6ff', hazza3: '#bd93ff', adi: '#d4e83a', jassmin: '#ff6f5e' };
const TINT_HEX = { saad: 0x35e0c0, sharkas: 0xff9234, clem: 0xe64878, bursheh: 0x6ca6ff, hazza3: 0xbd93ff, adi: 0xd4e83a, jassmin: 0xff6f5e };
const STUDIO = { saad: 0x0d2124, sharkas: 0x24160e, clem: 0x240c16, bursheh: 0x24374f, hazza3: 0x33265a, adi: 0x122038, jassmin: 0x2b1110 }; // the wall behind each portrait
const OWN_POSES = { adi: adiPose, jassmin: jassminPose, bursheh: burshehPose, hazza3: hazzaPose }; // these do not hold a guitar the way the others do

// 1 sim pixel = 0.032 Three.js meters; hero scale 1.18x gives bold Smash/Brawl-Stars fighter presence while feet stay at y=0
export const PX = 0.032;
const HERO_SCALE = 1.30;
export const toWorldX = (x) => (x - W * 0.5) * PX;
export const toWorldY = (y) => (FLOOR - y) * PX;

const PI = Math.PI;
const mix = (a, b, k) => a + (b - a) * k;
const out = (k) => 1 - (1 - k) ** 3;
const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));

const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const _qWorld = new THREE.Quaternion();
const _qLocal = new THREE.Quaternion();
const _qTarget = new THREE.Quaternion();
const _axis = new THREE.Vector3();
const _chainV = new THREE.Vector3();

// Exact root-local Y coordinate of a bone by walking only its local ancestor chain (4 bones)
// instead of running a full-subtree rig.root.updateMatrixWorld(true) + worldToLocal inversion!
export function boneLocalY(bone, stopRoot) {
  _chainV.set(0, 0, 0);
  let cur = bone;
  while (cur && cur !== stopRoot) {
    cur.updateMatrix();
    _chainV.applyMatrix4(cur.matrix);
    cur = cur.parent;
  }
  return _chainV.y;
}

// Guitar-local grip sockets (Lefty Saad: headstock -X, body +X; Righty Adam & Clem: mirrored in X so body is -X, neck +X!)
const SOCK_NECK = new THREE.Vector3(-0.08, 0.0, -0.02);
const SOCK_HEEL = new THREE.Vector3( 0.14, 0.0, -0.02);
const SOCK_BODY = new THREE.Vector3( 0.34, 0.0,  0.06);
const SOCK_NECK_R = new THREE.Vector3( 0.08, 0.0, -0.02);
const SOCK_HEEL_R = new THREE.Vector3(-0.14, 0.0, -0.02);
const SOCK_BODY_R = new THREE.Vector3(-0.34, 0.0,  0.06);
const DYE_COLOR = new THREE.Color(0x10a868); const HOT_COLOR = new THREE.Color(0xe0200e);

// Cleanly mirror a fighter's weapon geometry across X (flipping triangle winding & normals)
// so ONLY Saad Mafia is left-handed while Adam & Clem wield their guitar/brush right-handed!
function mirrorWeaponX(root) {
  const seen = new Set();
  root.traverse((o) => {
    if (!o.isMesh || o.userData.isOutline) return;
    if (!/Guitar|Gtr|Brush/.test(o.name)) return;
    if (seen.has(o.geometry)) return;
    o.geometry = o.geometry.clone();
    seen.add(o.geometry);
    const pos = o.geometry.attributes.position;
    if (pos) {
      for (let i = 0; i < pos.count; i += 1) pos.setX(i, -pos.getX(i));
      pos.needsUpdate = true;
    }
    const norm = o.geometry.attributes.normal;
    if (norm) {
      for (let i = 0; i < norm.count; i += 1) norm.setX(i, -norm.getX(i));
      norm.needsUpdate = true;
    }
    if (o.geometry.index) {
      const idx = o.geometry.index;
      for (let i = 0; i < idx.count; i += 3) {
        const b = idx.getX(i + 1);
        idx.setX(i + 1, idx.getX(i + 2));
        idx.setX(i + 2, b);
      }
      idx.needsUpdate = true;
    } else if (pos) {
      for (let i = 0; i < pos.count; i += 3) {
        const x1 = pos.getX(i + 1); const y1 = pos.getY(i + 1); const z1 = pos.getZ(i + 1);
        pos.setXYZ(i + 1, pos.getX(i + 2), pos.getY(i + 2), pos.getZ(i + 2));
        pos.setXYZ(i + 2, x1, y1, z1);
        if (norm) {
          const nx1 = norm.getX(i + 1); const ny1 = norm.getY(i + 1); const nz1 = norm.getZ(i + 1);
          norm.setXYZ(i + 1, norm.getX(i + 2), norm.getY(i + 2), norm.getZ(i + 2));
          norm.setXYZ(i + 2, nx1, ny1, nz1);
        }
      }
    }
    o.geometry.computeBoundingBox();
    o.geometry.computeBoundingSphere();
  });
}

// Soft-banded Nintendo / Brawl Stars cel-shading gradient map (keeps shadows warm & clean, zero grey face mud!)
function makeToonGradient() {
  const bands = [152, 158, 198, 206, 238, 244, 255, 255];
  const data = new Uint8Array(bands.length * 4);
  for (let i = 0; i < bands.length; i += 1) {
    data[i * 4] = bands[i];
    data[i * 4 + 1] = bands[i];
    data[i * 4 + 2] = bands[i];
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, bands.length, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

export const TOON_GRADIENT = makeToonGradient();

// The inverted hull that gives skinned bodies their ink line
const OUTLINE_MAT = outline(0.0115);

function driveBone(bone, rx, ry, rz, blend) {
  if (!bone || !bone.userData.restQ) return;
  const { restQ, worldRestQ, invWorldRestQ } = bone.userData;
  _e.set(rx, ry, rz, 'YXZ');
  _qWorld.setFromEuler(_e);
  _qLocal.copy(invWorldRestQ).multiply(_qWorld).multiply(worldRestQ);
  _qTarget.copy(restQ).multiply(_qLocal);
  if (blend >= 0.999) bone.quaternion.copy(_qTarget);
  else bone.quaternion.slerp(_qTarget, blend);
}

function driveBoneAxis(bone, ax, ay, az, angle, blend) {
  if (!bone || !bone.userData.restQ) return;
  const { restQ, worldRestQ, invWorldRestQ } = bone.userData;
  _axis.set(ax, ay, az).normalize();
  _qWorld.setFromAxisAngle(_axis, angle);
  _qLocal.copy(invWorldRestQ).multiply(_qWorld).multiply(worldRestQ);
  _qTarget.copy(restQ).multiply(_qLocal);
  if (blend >= 0.999) bone.quaternion.copy(_qTarget);
  else bone.quaternion.slerp(_qTarget, blend);
}

// Expressive 5-finger cartoon hand pose presets using exact inward curl axes
function driveHand(bones, side, poseName, blend) {
  const tag = side < 0 ? 'L' : 'R';
  const PRESETS = {
    relaxed: [0.22, 0.20, 0.35, 0.32, 0.45, 0.42, 0.55, 0.48],
    fist:    [0.95, 1.05, 1.48, 1.42, 1.54, 1.48, 1.56, 1.48],
    grip:    [0.75, 0.85, 1.18, 1.15, 1.28, 1.22, 1.32, 1.24],
    open:    [-0.16, -0.05, -0.15, -0.08, -0.18, -0.08, -0.20, -0.10],
    point:   [0.80, 0.72, -0.06, -0.04, 1.50, 1.42, 1.52, 1.44],
    horns:   [0.88, 0.90, -0.10, -0.05, 1.54, 1.48, -0.14, -0.08], // rock horns \m/
    pick:    [0.70, 0.65, 0.98, 1.05, 0.42, 0.35, 0.30, 0.25],
  };
  const c = PRESETS[poseName] || PRESETS.relaxed;
  const ax = -0.47;
  const ay = -side * 0.88;
  driveBoneAxis(bones[`Thumb1${tag}`],   0.35, -side * 0.92, side * 0.18, c[0], blend);
  driveBoneAxis(bones[`Thumb2${tag}`],   0.30, -side * 0.94, side * 0.12, c[1], blend);
  driveBoneAxis(bones[`Index1${tag}`],   ax, ay, 0, c[2], blend);
  driveBoneAxis(bones[`Index2${tag}`],   ax, ay, 0, c[3], blend);
  driveBoneAxis(bones[`Fingers1${tag}`], ax, ay, 0, c[4], blend);
  driveBoneAxis(bones[`Fingers2${tag}`], ax, ay, 0, c[5], blend);
  driveBoneAxis(bones[`Pinky1${tag}`],   ax, ay, 0, c[6], blend);
  driveBoneAxis(bones[`Pinky2${tag}`],   ax, ay, 0, c[7], blend);
}

// Reusable temp math objects for zero-GC 2-Bone Analytical Arm IK
const _invRootM = new THREE.Matrix4();
const _invRootQ = new THREE.Quaternion();
const _parentWQ = new THREE.Quaternion();
const _parentCharQ = new THREE.Quaternion();
const _invParentQ = new THREE.Quaternion();
const _S = new THREE.Vector3();
const _D = new THREE.Vector3();
const _dHat = new THREE.Vector3();
const _pOrtho = new THREE.Vector3();
const _E = new THREE.Vector3();
const _dir1 = new THREE.Vector3();
const _dir2 = new THREE.Vector3();
const _tDirLocal = new THREE.Vector3();
const _rDirLocal = new THREE.Vector3();
const _deltaQ = new THREE.Quaternion();
const _finalQ = new THREE.Quaternion();

function solveArmIK(rig, side, targetChar, poleChar, handPose, blend, wristRoll = 0) {
  const tag = side < 0 ? 'L' : 'R';
  const { root, bones, ik } = rig;
  const ua = bones[`UpperArm${tag}`];
  const fa = bones[`Forearm${tag}`];
  const hd = bones[`Hand${tag}`];
  const meta = ik?.[tag];
  if (!ua || !fa || !hd || !meta) return;

  root.updateMatrixWorld(true);
  _invRootM.copy(root.matrixWorld).invert();
  root.getWorldQuaternion(_invRootQ).invert();
  ua.getWorldPosition(_S).applyMatrix4(_invRootM);

  const L1 = meta.len1;
  const L2 = meta.len2;
  _D.subVectors(targetChar, _S);
  const rawD = _D.length();
  const d = clamp(rawD, 0.06, (L1 + L2) * 0.992);
  if (rawD > 1e-5) _dHat.copy(_D).divideScalar(rawD);
  else _dHat.set(side * 0.5, -0.8, 0.2).normalize();

  const cosA = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));

  _pOrtho.copy(poleChar).addScaledVector(_dHat, -poleChar.dot(_dHat));
  if (_pOrtho.lengthSq() < 1e-4) _pOrtho.set(side * 0.5, -1, -0.5).addScaledVector(_dHat, -(-_dHat.y));
  _pOrtho.normalize();

  _E.copy(_S).addScaledVector(_dHat, L1 * cosA).addScaledVector(_pOrtho, L1 * sinA);
  _dir1.subVectors(_E, _S).normalize();
  _dir2.subVectors(targetChar, _E).normalize();

  ua.parent.getWorldQuaternion(_parentWQ);
  _parentCharQ.copy(_invRootQ).multiply(_parentWQ);
  _invParentQ.copy(_parentCharQ).invert();
  _tDirLocal.copy(_dir1).applyQuaternion(_invParentQ).normalize();
  _rDirLocal.copy(meta.uaLocalAxis).applyQuaternion(ua.userData.restQ).normalize();
  _deltaQ.setFromUnitVectors(_rDirLocal, _tDirLocal);
  _finalQ.copy(_deltaQ).multiply(ua.userData.restQ);
  if (blend >= 0.99) ua.quaternion.copy(_finalQ);
  else ua.quaternion.slerp(_finalQ, blend);
  ua.updateMatrixWorld(true);

  ua.getWorldQuaternion(_parentWQ);
  _parentCharQ.copy(_invRootQ).multiply(_parentWQ);
  _invParentQ.copy(_parentCharQ).invert();
  _tDirLocal.copy(_dir2).applyQuaternion(_invParentQ).normalize();
  _rDirLocal.copy(meta.faLocalAxis).applyQuaternion(fa.userData.restQ).normalize();
  _deltaQ.setFromUnitVectors(_rDirLocal, _tDirLocal);
  _finalQ.copy(_deltaQ).multiply(fa.userData.restQ);
  if (blend >= 0.99) fa.quaternion.copy(_finalQ);
  else fa.quaternion.slerp(_finalQ, blend);
  fa.updateMatrixWorld(true);

  if (wristRoll !== 0) {
    _deltaQ.setFromAxisAngle(meta.faLocalAxis, wristRoll);
    _finalQ.copy(hd.userData.restQ).multiply(_deltaQ);
    hd.quaternion.slerp(_finalQ, 0.45);
  } else {
    hd.quaternion.slerp(hd.userData.restQ, 0.35);
  }
  driveHand(bones, side, handPose, 0.44);
}

function weaponSocket(rig, sockLocal, outVec) {
  const { root, bones } = rig;
  if (!bones.Weapon) return outVec.set(0, 0.88, 0.35);
  root.updateMatrixWorld(true);
  _invRootM.copy(root.matrixWorld).invert();
  return outVec.copy(sockLocal).applyMatrix4(bones.Weapon.matrixWorld).applyMatrix4(_invRootM);
}

function createTrailMesh(colorHex) {
  const SEG = 14;
  const geom = new THREE.BufferGeometry();
  const pos = new Float32Array((SEG + 1) * 2 * 3);
  const col = new Float32Array((SEG + 1) * 2 * 3);
  const idx = [];
  for (let i = 0; i < SEG; i += 1) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geom.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  const baseC = new THREE.Color(colorHex);
  const whiteC = new THREE.Color(0xffffff);
  const tips = [];

  return {
    mesh,
    push(tipWorld, nearWorld) {
      tips.push([tipWorld.clone(), nearWorld.clone()]);
      if (tips.length > SEG + 1) tips.shift();
      this.sync();
    },
    decay() {
      if (tips.length) { tips.shift(); this.sync(); }
    },
    clear() { tips.length = 0; mesh.visible = false; },
    sync() {
      if (tips.length < 2) { mesh.visible = false; return; }
      mesh.visible = true;
      const pAttr = geom.attributes.position;
      const cAttr = geom.attributes.color;
      const n = tips.length;
      for (let i = 0; i <= SEG; i += 1) {
        const src = tips[Math.min(n - 1, Math.floor((i / SEG) * (n - 1)))];
        const fade = Math.pow(i / SEG, 1.5);
        pAttr.setXYZ(i * 2, src[0].x, src[0].y, src[0].z);
        pAttr.setXYZ(i * 2 + 1, src[1].x, src[1].y, src[1].z);
        const r = mix(baseC.r, whiteC.r, 0.55) * fade;
        const g = mix(baseC.g, whiteC.g, 0.55) * fade;
        const b = mix(baseC.b, whiteC.b, 0.55) * fade;
        cAttr.setXYZ(i * 2, r, g, b);
        cAttr.setXYZ(i * 2 + 1, baseC.r * fade * 0.25, baseC.g * fade * 0.25, baseC.b * fade * 0.25);
      }
      pAttr.needsUpdate = true;
      cAttr.needsUpdate = true;
    },
  };
}

// Half of Saad's hair is green: the left half as the crowd sees it, the same green as in Kvlt Following.
// The split is made on the model at rest, so it stays in the middle of the head however the hair swings.
function halfGreenHair() {
  const mat = new THREE.MeshToonMaterial({ color: new THREE.Color(0.020, 0.015, 0.014), gradientMap: TOON_GRADIENT });
  mat.name = 'Saad_HairHalf'; mat.userData.green = { value: new THREE.Color('#10754e') };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.green = mat.userData.green; // the stage lights brighten it to Kvlt's #128a5c
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vSide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSide = position.x;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSide;\nuniform vec3 green;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nif (vSide < 0.0) diffuseColor.rgb = green;');
  };
  return mat;
}

// Convert character materials to crisp Brawl-Stars / Wind-Waker MeshToonMaterial + attach SkinnedMesh comic outlines!
function stylizeRig(root, addOutlines = true, isBoss = false) {
  const toOutline = [];
  let headMat = null;
  let hair = null;
  const own = new Map();

  root.traverse((o) => {
    if (!o.isMesh || o.userData.isOutline || o.userData.bare) return;
    const isGuitar = o.name.includes('Guitar') || o.name.includes('Gtr');
    const isSmall = o.name.includes('Btn') || o.name.includes('Frog') || o.name.includes('Chain') || o.name.includes('Gazyr') || o.name.includes('Trim') || o.name.includes('Sparks');
    o.castShadow = !isSmall && !isGuitar;
    o.receiveShadow = true;

    if (isBoss) {
      // Keep Skull Octopus glossy neon lacquer & Cat-Megatron brushed silver metallic armor crisp & vivid!
      const fixBossMat = (m) => {
        if (!m) return m;
        if (m.name.includes('cat_face') || m.name.includes('black_fur')) {
          return new THREE.MeshToonMaterial({
            color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
            map: m.map || null,
            gradientMap: TOON_GRADIENT,
          });
        }
        if (m.metalness > 0.5) {
          // Calibrate brushed silver/gunmetal for dark stage arenas without reflection black-crush
          m.metalness = 0.48;
          m.roughness = Math.max(0.28, m.roughness);
        }
        return m;
      };
      o.material = Array.isArray(o.material) ? o.material.map(fixBossMat) : fixBossMat(o.material);
      if (addOutlines && o.isSkinnedMesh && !isSmall) toOutline.push(o);
    } else if (!isGuitar) {
      const swapToon = (m) => {
        if (!m || m.metalness > 0.45) return m; // Keep silver/gold hardware shiny metallic!
        if (m.userData.own) { if (!own.has(m)) { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; own.set(m, c); } return own.get(m); } // leather brings its own surface
        if (m.name.startsWith('Saad_Hair')) return hair ||= halfGreenHair();
        const tm = new THREE.MeshToonMaterial({
          color: m.color ? m.color.clone() : new THREE.Color(0xffffff),
          map: m.map || null,
          gradientMap: TOON_GRADIENT,
        });
        tm.name = m.name;
        if (m.name.includes('Face')) headMat = tm;
        return tm;
      };
      o.material = Array.isArray(o.material) ? o.material.map(swapToon) : swapToon(o.material);

      if (addOutlines && o.isSkinnedMesh && !isSmall) {
        toOutline.push(o);
      }
    }
  });

  // Add zero-overhead shared-skeleton inverted-hull comic ink outlines on key cartoon parts!
  for (const m of toOutline) {
    const om = new THREE.SkinnedMesh(m.geometry, OUTLINE_MAT);
    om.name = `${m.name}_Outline`;
    om.userData.isOutline = true;
    om.frustumCulled = false;
    om.castShadow = false;
    om.receiveShadow = false;
    om.bind(m.skeleton, m.bindMatrix);
    m.parent?.add(om);
  }
  return headMat;
}

// Nail polish + subtle colored concert Fresnel rim lighting separating dark outfits from arenas (0 extra draw calls!)
function takePolish(m, coats, rimCol, rimPow, rimMul = 1.0) {
  if (!m.isMeshToonMaterial || m.vertexColors) return; const before = m.onBeforeCompile; const half = m.name === 'Saad_HairHalf';
  const mulUniform = { value: rimMul };
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer);
    s.uniforms.uCoats = coats;
    s.uniforms.uRimCol = rimCol;
    s.uniforms.uRimPow = rimPow;
    s.uniforms.uRimMul = mulUniform;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aRest; varying vec3 vBody;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = aRest;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vBody; uniform float uCoats; uniform vec3 uRimCol; uniform float uRimPow; uniform float uRimMul;
      float stroke(vec3 mid, vec3 way, float wide, float along, float k) {
        float on = clamp(uCoats - k, 0.0, 1.0); if (on <= 0.0) return 0.0;
        float d = dot(vBody - mid, normalize(way)); float edge = 0.006 * sin(along * 95.0 + k) + 0.004 * sin(along * 231.0);
        float low = wide + edge + 0.075 * pow(max(0.0, sin(along * 33.0 + k * 2.1)), 12.0);
        return smoothstep(wide + edge, wide + edge - 0.006, d) * smoothstep(-low, 0.006 - low, d) * step(along, mix(-0.4, 0.4, on));
      }
      float polish() {
        float x = vBody.x; float y = vBody.y; float along = x + vBody.z * 0.6; float body = step(abs(x), 0.21); float m = 0.0;
        m = max(m, stroke(vec3(0.0, 0.86, 0.0), vec3(-0.36, 0.93, 0.0), 0.034, along, 0.0) * body);
        m = max(m, stroke(vec3(0.0, 1.165, 0.0), vec3(0.12, 0.99, 0.0), 0.019, along, 1.0) * step(1.05, y));
        m = max(m, stroke(vec3(-0.34, 0.875, 0.0), vec3(0.88, 0.46, 0.0), 0.05, vBody.z, 2.0) * step(x, -0.21));
        m = max(m, stroke(vec3(0.0, 0.43, 0.0), vec3(-0.3, 0.95, 0.0), 0.04, along, 3.0) * body);
        m = max(m, stroke(vec3(0.4, 0.845, 0.0), vec3(-0.88, 0.46, 0.0), 0.05, vBody.z, 4.0) * step(0.21, x));
        return max(m, stroke(vec3(0.0, 1.36, 0.0), vec3(0.4, 0.91, 0.0), 0.036, along, 5.0) * step(1.05, y));
      }`).replace('#include <color_fragment>', '#include <color_fragment>\nfloat wet = uCoats > 0.0 ? polish() : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.56, 0.004, 0.022), wet);')
      .replace('#include <opaque_fragment>', `outgoingLight += wet * (vec3(0.05, 0.0, 0.002) + 0.6 * pow(max(0.0, dot(normal, normalize(vec3(0.25, 0.6, 0.75)))), 36.0));
      float rimF = smoothstep(0.40, 0.90, 1.0 - max(0.0, dot(normal, geometryViewDir)));
      float rimUp = smoothstep(-0.35, 0.65, normal.y) * 0.55 + 0.45;
      outgoingLight += uRimCol * (rimF * rimF * uRimPow * uRimMul * rimUp);
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => (half ? 'polish-rim on half green hair' : m.userData.own ? `polish-rim on ${m.userData.own}` : 'polish-rim');
}

function prepRigData(root, addOutlines = true, isBoss = false) {
  root.updateMatrixWorld(true);
  const headMat = stylizeRig(root, addOutlines, isBoss);
  const coats = { value: 0 };
  const rimCol = { value: new THREE.Color(0xffffff) };
  const rimPow = { value: 0.48 };
  if (!isBoss) {
    const home = root.matrixWorld.clone().invert(); const place = new THREE.Matrix4(); // where every point sits on the standing body
    root.traverse((o) => { if (!o.isMesh || o.userData.isOutline || o.geometry.attributes.aRest) return; o.geometry.setAttribute('aRest', o.isSkinnedMesh ? o.geometry.attributes.position : o.geometry.attributes.position.clone().applyMatrix4(place.multiplyMatrices(home, o.matrixWorld))); });
  }
  const bones = {};
  const mats = [];
  root.traverse((o) => {
    if (o.isBone) {
      bones[o.name] = o;
      o.userData.restQ = o.quaternion.clone();
      o.userData.restP = o.position.clone();
      const wq = new THREE.Quaternion();
      o.getWorldQuaternion(wq);
      o.userData.worldRestQ = wq;
      o.userData.invWorldRestQ = wq.clone().invert();
    }
    if (o.isMesh && !o.userData.isOutline) {
      const mList = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mList) {
        if (m && !mats.includes(m)) {
          if (m.color && !m.userData.origColor) m.userData.origColor = m.color.clone();
          if (!isBoss) takePolish(m, coats, rimCol, rimPow, m === headMat ? 0.28 : 1.0);
          mats.push(m);
        }
      }
    }
  });

  const ik = {};
  const pS = new THREE.Vector3();
  const pE = new THREE.Vector3();
  const pW = new THREE.Vector3();
  for (const tag of ['L', 'R']) {
    const ua = bones[`UpperArm${tag}`];
    const fa = bones[`Forearm${tag}`];
    const hd = bones[`Hand${tag}`];
    if (ua && fa && hd) {
      ua.getWorldPosition(pS);
      fa.getWorldPosition(pE);
      hd.getWorldPosition(pW);
      ik[tag] = {
        len1: pS.distanceTo(pE),
        len2: pE.distanceTo(pW),
        uaLocalAxis: fa.position.clone().normalize(),
        faLocalAxis: hd.position.clone().normalize(),
      };
    }
  }
  // Record resting foot bone height relative to root so grounded crouches/guards stay anchored cleanly on the stage floor!
  let footRestY = 0;
  if (bones.FootL && bones.FootR) {
    const fL = new THREE.Vector3(); const fR = new THREE.Vector3();
    bones.FootL.getWorldPosition(fL); bones.FootR.getWorldPosition(fR);
    root.worldToLocal(fL); root.worldToLocal(fR);
    footRestY = Math.min(fL.y, fR.y);
  }
  return { root, bones, mats, ik, headMat, coats, rimCol, rimPow, curExpr: 'idle', footRestY };
}

// What shows when somebody is electrocuted: their bones, drawn over everything. They hang on the same joints as the body.
const RAY = [0xf4fbff, 0x0b1330].map((color) => new THREE.MeshBasicMaterial({ color, depthTest: false, depthWrite: false, transparent: true, toneMapped: false })); const NIGHT = new THREE.Color(0x05081a);
function inside(root, bones) {
  const back = root.matrixWorld.clone().invert(); const at = (n) => new THREE.Vector3().setFromMatrixPosition(bones[n].matrixWorld).applyMatrix4(back); const list = []; const egg = (x, y, z, a, b, c) => new THREE.SphereGeometry(1, 12, 9).scale(a, b, c).translate(x, y, z);
  const put = (bone, parts, dark = 0) => { const g = mergeGeometries(parts.map((q) => { const n = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(n.attributes)) if (k !== 'position') n.deleteAttribute(k); return n; })); g.applyMatrix4(back.clone().multiply(bones[bone].matrixWorld).invert()); const m = new THREE.Mesh(g, RAY[dark]); m.renderOrder = 60 + dark; m.visible = false; m.frustumCulled = false; bones[bone].add(m); list.push(m); };
  const long = (a, b, r) => { const d = b.clone().sub(a); const l = d.length(); const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); const mid = a.clone().lerp(b, 0.5); const g = [new THREE.CylinderGeometry(r, r, l * 0.84, 8), ...[-1, 1].flatMap((e) => [-1, 1].map((s) => new THREE.SphereGeometry(r * 1.5, 8, 6).translate(s * r, e * l * 0.43, 0)))]; for (const q of g) q.applyQuaternion(turn).translate(mid.x, mid.y, mid.z); return g; }; // with two knobs at either end
  put('Head', [egg(0, 1.285, -0.005, 0.145, 0.138, 0.15), egg(0, 1.165, 0.035, 0.085, 0.06, 0.09)]); put('Head', [egg(-0.058, 1.262, 0.13, 0.038, 0.042, 0.02), egg(0.058, 1.262, 0.13, 0.038, 0.042, 0.02), egg(0, 1.205, 0.145, 0.014, 0.022, 0.012), ...[-0.045, -0.022, 0, 0.022, 0.045].map((x) => new THREE.BoxGeometry(0.006, 0.042, 0.01).translate(x, 1.152, 0.125)), new THREE.BoxGeometry(0.12, 0.006, 0.01).translate(0, 1.152, 0.126)], 1);
  const ribs = [[0.99, 0.1], [0.935, 0.122], [0.88, 0.126], [0.826, 0.112]].map(([y, r]) => new THREE.TorusGeometry(r, 0.0135, 6, 20).rotateX(Math.PI / 2).scale(1, 1, 0.72).translate(0, y, 0.01)); const back2 = (list2) => list2.map((y) => egg(0, y, -0.075, 0.026, 0.019, 0.026)); put('Chest', [...ribs, egg(0, 0.91, 0.096, 0.018, 0.085, 0.012), ...back2([1.06, 1.015, 0.965, 0.915]), ...[-1, 1].map((s) => egg(s * 0.1, 1.012, 0.03, 0.085, 0.013, 0.014))]); put('Spine', back2([0.86, 0.81, 0.76])); put('Pelvis', [...back2([0.71, 0.665]), ...[-1, 1].map((s) => egg(s * 0.066, 0.612, -0.01, 0.07, 0.05, 0.05))]);
  for (const n of ['L', 'R']) { const [a, b, c, f, t, k, s] = ['UpperArm', 'Forearm', 'Hand', 'Fingers1', 'Thigh', 'Shin', 'Foot'].map((q) => at(q + n)); put(`UpperArm${n}`, long(a, b, 0.019)); put(`Forearm${n}`, long(b, c, 0.0165)); const way = f.clone().sub(c).normalize(); put(`Hand${n}`, [-0.035, -0.012, 0.012, 0.035].flatMap((z) => long(c.clone().addScaledVector(way, 0.02).add(new THREE.Vector3(0, 0, z)), c.clone().addScaledVector(way, 0.135).add(new THREE.Vector3(0, 0, z * 1.5)), 0.0075))); put(`Thigh${n}`, long(t, k, 0.024)); put(`Shin${n}`, long(k, s, 0.02)); put(`Foot${n}`, [egg(s.x, 0.05, 0.05, 0.036, 0.022, 0.085)]); }
  return list;
}
const dressed = (root) => { const rig = prepRigData(root, true, false); rig.ray = inside(root, rig.bones); return rig; };

// Offscreen 3D cartoon studio portrait snapshot cache (rendered live from the cartoon GLBs!)
const portraitCache = {};
const portraitCallbacks = [];
export function onPortraitsReady(fn) {
  if (Object.keys(TINT).every((id) => portraitCache[id])) fn();
  else portraitCallbacks.push(fn);
}
export function getPortrait3D(id) { return portraitCache[id] || null; }

// Remove the awkward side hip palette + single dab meshes from clem.glb so her black outfit stays sleek
function cleanClem(root) {
  const drop = [];
  root.traverse((o) => {
    if (o.isMesh && /HipPalette|HipDab/.test(o.name)) drop.push(o);
  });
  for (const o of drop) o.removeFromParent();
}

let studio = null; let leaving = 0;
function photoStudio() { // one for everybody: a new one for each card made a phone get the same surfaces ready over and over
  if (studio && !studio.getContext().isContextLost()) return studio;
  studio = new THREE.WebGLRenderer({ antialias: true });
  studio.setSize(160, 160, false);
  studio.toneMapping = THREE.ACESFilmicToneMapping;
  studio.toneMappingExposure = 1.15;
  studio.outputColorSpace = THREE.SRGBColorSpace;
  return studio;
}

function renderPortraitSnapshot(id, model) {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 160;
  const renderer = photoStudio();

  const sc = new THREE.Scene();
  sc.background = new THREE.Color(STUDIO[id]);

  const clone = cloneSkinned(model);
  if (id === 'clem') cleanClem(clone);
  if (id === 'sharkas' || id === 'clem') mirrorWeaponX(clone);
  sc.add(clone);
  const pRig = prepRigData(clone, true);
  const isSaad = id === 'saad';

  // Confident Brawl-Stars / Smash Bros character-select bust pose (ONLY Saad holds his guitar left-handed!)
  driveBone(pRig.bones.Spine, 0.04, isSaad ? 0.14 : -0.14, 0, 1);
  driveBone(pRig.bones.Chest, 0.04, isSaad ? 0.14 : -0.14, 0, 1);
  driveBone(pRig.bones.Head, isSaad ? -0.04 : 0.02, isSaad ? -0.16 : 0.16, isSaad ? 0.05 : -0.04, 1);
  if (pRig.bones.Weapon) {
    pRig.bones.Weapon.position.set(isSaad ? -0.16 : 0.16, 0.72, 0.28);
    driveBone(pRig.bones.Weapon, 0.06, isSaad ? -0.15 : 0.15, isSaad ? -0.80 : 0.80, 1);
  }
  const poleL = new THREE.Vector3(-0.75, -0.55, -0.45);
  const poleR = new THREE.Vector3( 0.75, -0.55, -0.45);
  solveArmIK(pRig, -1, new THREE.Vector3(-0.22, 0.72, 0.18), poleL, 'grip', 1);
  solveArmIK(pRig,  1, new THREE.Vector3( 0.22, 0.72, 0.18), poleR, 'grip', 1);

  clone.rotation.y = isSaad ? 0.18 : -0.18;

  sc.add(new THREE.HemisphereLight(0xb8dce6, 0x261a14, 0.90));
  const key = new THREE.DirectionalLight(0xfff2e0, 2.0);
  key.position.set(isSaad ? 1.6 : -1.6, 2.0, 2.6);
  sc.add(key);
  const rim = new THREE.DirectionalLight({ bursheh: 0xffdcb8, hazza3: 0xffe2b0, adi: 0x9cc4ff, jassmin: 0xffb8a0 }[id] || TINT_HEX[id], 2.8);
  rim.position.set(isSaad ? -1.8 : 1.8, 1.8, -1.6);
  sc.add(rim);

  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
  const focusY = id === 'sharkas' ? 1.25 : 1.21;
  cam.position.set(0, focusY + 0.03, id === 'clem' ? 1.60 : 1.54);
  cam.lookAt(0, focusY, 0);
  renderer.render(sc, cam);
  c.getContext('2d').drawImage(renderer.domElement, 0, 0);
  portraitCache[id] = c;
  clearTimeout(leaving); leaving = setTimeout(() => { renderer.dispose(); renderer.forceContextLoss(); if (studio === renderer) studio = null; }, 10000); // nobody else came
}

// A phone on the move loses a file now and then. It is asked for again, after a pause that grows, before anybody gives up on it.
export const insist = (ask, { tries = 3, pause = 1500, later = setTimeout } = {}) => new Promise((ok, no) => {
  const go = (left, wait) => ask().then(ok, (err) => { if (left > 1) later(() => go(left - 1, wait * 2), wait); else no(err); }); go(tries, pause);
});

export function createFighters3D(scene, warm = () => {}, fetchModel = null) { // warm: gets somebody's looks ready on the graphics chip before they are first seen. fetchModel: for tests
  const loader = new GLTFLoader(); const model = fetchModel || ((file) => insist(() => loader.loadAsync(file)));
  const texLoader = new THREE.TextureLoader();
  const templates = {};
  const bossTemplates = {};
  const exprMaps = { saad: {}, sharkas: {}, clem: {}, bursheh: {}, hazza3: {}, adi: {}, jassmin: {} };
  const rigs = [null, null];
  const trails = [null, null];
  const auraLights = [0, 1].map(() => { const light = new THREE.PointLight(0xffffff, 0, 7.5, 1.4); scene.add(light); return light; }); // both from the start: one light more or less changes every surface on the stage
  const each = [0, 1].map(() => ({
    id: '', t: 0, way: 0, yaw: 0, spin: 0, flip: 0, idle: 0, squash: 0, white: 0, dyed: 0,
    hairSpring: 0, coatSpring: 0, hitRecoil: 0, wasSolo: false, morphPop: 0, rush: 0, rise: 1, jaw: 0,
  }));

  const PUBLIC_FIGHTERS = ['saad', 'sharkas', 'clem', 'bursheh', 'adi', 'hazza3'];
  const progressListeners = new Set();
  const notifyProgress = () => { for (const fn of progressListeners) fn(); };
  const decodeMs = {};
  const nowMs = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());

  // Preload dynamic cartoon expression textures including joyful victory ^ ^ eyes!
  // Cache one shared promise per (id, expr) so fighter builders reuse the exact same request & texture.
  const FACE_SPECS = [
    ['saad', 'saad_face_%.png', 9],
    ['sharkas', 'adam_face_%.png', 10],
    ['clem', 'clem_face_%.png', 13],
    ['bursheh', 'bursheh_face_%.webp', 2],
    ['hazza3', 'hazza3_face_%.webp', 2],
    ['adi', 'adi_face_%.png', 2],
  ];
  const facePromises = {};
  const loadFaceExpr = (id, file, ver, expr) => {
    const key = `${id}:${expr}`;
    if (facePromises[key]) return facePromises[key];
    const url = `./assets/${file.replace('%', expr)}?v=${ver}`;
    facePromises[key] = insist(() => texLoader.loadAsync(url)).then((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.flipY = false;
      exprMaps[id][expr] = tex;
      return tex;
    }).catch((err) => {
      delete facePromises[key];
      throw err;
    });
    return facePromises[key];
  };
  for (const [id, file, ver] of FACE_SPECS) {
    for (const expr of ['idle', 'attack', 'hurt', 'win']) {
      loadFaceExpr(id, file, ver, expr).catch(() => {});
    }
  }

  function attachBossToRig(rig) {
    if (!rig || rig.boss || !bossTemplates[rig.id]) return;
    const bossInst = bossTemplates[rig.id];
    bossInst.root.visible = false;
    rig.group.add(bossInst.root);
    rig.boss = bossInst; if (!bossInst.warm) { bossInst.warm = true; warm(bossInst.root); } // so that the first transformation does not stutter
  }

  function mountSlot(i, id) {
    if (!templates[id]) return;
    if (rigs[i]) {
      if (rigs[i].boss) rigs[i].group.remove(rigs[i].boss.root);
      scene.remove(rigs[i].group);
      if (trails[i]) {
        scene.remove(trails[i].mesh);
        trails[i].mesh.geometry.dispose();
        trails[i].mesh.material.dispose();
      }
    }
    const inst = templates[id];
    inst.root.visible = true;
    const group = new THREE.Group();
    group.add(inst.root);
    scene.add(group);

    const tr = createTrailMesh(id === 'jassmin' ? 0xe8102e : TINT_HEX[id]); // her brush leaves polish in the air
    scene.add(tr.mesh);
    trails[i] = tr;

    rigs[i] = { id, group, boss: null, ...inst };
    attachBossToRig(rigs[i]);
    each[i].id = id;
    each[i].yaw = i === 0 ? PI * 0.36 : -PI * 0.36;
    each[i].wasSolo = false;
    each[i].morphPop = 0;
    each[i].dyed = 0;
  }

  const ROSTER_FILES = [
    ['saad', './assets/saad.glb?v=9', './assets/skull_octopus.glb?v=11'],
    ['sharkas', './assets/adam.glb?v=9', './assets/cat_megatron.glb?v=11'],
    ['clem', './assets/clem.glb?v=13', './assets/pain_canvas.glb?v=13'],
  ];
  const baseScenes = {};
  const requested = new Set(); let slim = null; let secret = false; let wanted = false;
  const gone = new Set(); const bossGone = new Set(); const simpleBosses = new Set();
  const STANDS_ON = { saad: ['saad', 'adi', 'hazza3'], sharkas: ['sharkas', 'bursheh'], clem: ['clem', 'jassmin'] }; // whose body never came: four of them stand on somebody else's

  function loadBase(id, file) {
    const t0 = nowMs();
    model(file).then((gltf) => {
      decodeMs[`base:${id}`] = Math.round(nowMs() - t0);
      baseScenes[id] = gltf.scene;
      for (const who of STANDS_ON[id]) gone.delete(who);
      if (id === 'saad') { makeAdi(cloneSkinned(gltf.scene)); makeHazza3(cloneSkinned(gltf.scene)); } // before this one is dressed
      if (id === 'sharkas') { makeBursheh(cloneSkinned(gltf.scene)); makeAdam(gltf.scene); return; }
      if (id === 'clem') { slim = cloneSkinned(gltf.scene); cleanClem(gltf.scene); if (wanted) makeJassmin(); } // before this one is dressed, too
      try { renderPortraitSnapshot(id, gltf.scene); } catch (e) { console.warn('Portrait snapshot:', e); }
      if (id === 'clem') mirrorWeaponX(gltf.scene); // ONLY Saad Mafia is lefty!
      templates[id] = dressed(gltf.scene);
      for (const fn of portraitCallbacks) fn();
      notifyProgress();
    }).catch((err) => {
      for (const who of STANDS_ON[id]) if (!templates[who]) gone.add(who);
      console.error(`Failed to load ${file}:`, err);
      notifyProgress();
    });
  }
  for (const [id, file] of ROSTER_FILES) loadBase(id, file);

  function loadBoss(id) {
    if (requested.has(id) || bossTemplates[id]) return;
    requested.add(id);
    bossGone.delete(id);
    const t0 = nowMs();
    const build = { adi: makeMoose, jassmin: makeStreetCat, bursheh: makeVampire, hazza3: makeBrute }[id];
    if (build) {
      insist(() => build(TOON_GRADIENT)).then((made) => {
        decodeMs[`boss:${id}`] = Math.round(nowMs() - t0);
        bossTemplates[id] = made;
        bossGone.delete(id);
        for (const r of rigs) if (r?.id === id) attachBossToRig(r);
        notifyProgress();
      }).catch((err) => {
        bossGone.add(id);
        requested.delete(id);
        console.error(`Failed to build the boss of ${id}:`, err);
        notifyProgress();
      });
      return;
    }
    const bossFile = ROSTER_FILES.find((f) => f[0] === id)?.[2];
    if (!bossFile) return;
    model(bossFile).then((gltf) => {
      decodeMs[`boss:${id}`] = Math.round(nowMs() - t0);
      const rig = prepRigData(gltf.scene, true, true); rig.look = dressBoss(id, rig.root, rig.bones); bossTemplates[id] = rig;
      bossGone.delete(id);
      for (const r of rigs) if (r && r.id === id) attachBossToRig(r);
      notifyProgress();
    }).catch((err) => {
      bossGone.add(id);
      requested.delete(id);
      console.error(`Failed to load ${bossFile}:`, err);
      notifyProgress();
    });
  }
  // In the real browser runtime, start preloading all 6 public bosses immediately at startup so
  // transformations are already decoded & warmed before the first fight! (Skip when fetchModel test stub is injected.)
  if (!fetchModel) {
    for (const id of PUBLIC_FIGHTERS) loadBoss(id);
  }

  // Adi stands on the same skeleton, with a face and everything else of his own.
  function makeAdi(body) {
    const t0 = nowMs();
    loadFaceExpr('adi', 'adi_face_%.png', 2, 'idle').then((tex) => {
      const scene3 = buildAdi(body); scene3.traverse((o) => { if (o.isMesh && /Head$/.test(o.name)) { o.material = o.material.clone(); o.material.map = tex; } });
      try { renderPortraitSnapshot('adi', scene3); } catch (e) { console.warn('Portrait snapshot:', e); }
      templates.adi = dressed(scene3); gone.delete('adi'); decodeMs['build:adi'] = Math.round(nowMs() - t0);
      for (const fn of portraitCallbacks) fn();
      notifyProgress();
    }).catch((err) => { gone.add('adi'); console.error('Failed to load Adi:', err); notifyProgress(); });
  }

  // Adam's own body, groomed. His card is made with the same face that he fights with.
  function makeAdam(body) {
    const t0 = nowMs();
    loadFaceExpr('sharkas', 'adam_face_%.png', 10, 'idle').then((tex) => {
      groomAdam(body, tex);
      try { renderPortraitSnapshot('sharkas', body); } catch (e) { console.warn('Portrait snapshot:', e); }
      mirrorWeaponX(body); templates.sharkas = dressed(body); gone.delete('sharkas'); decodeMs['build:sharkas'] = Math.round(nowMs() - t0);
      for (const fn of portraitCallbacks) fn();
      notifyProgress();
    }).catch((err) => { gone.add('sharkas'); console.error('Failed to load Adam:', err); notifyProgress(); });
  }

  // Bursheh stands on Adam's, because both are broad.
  function makeBursheh(body) {
    const t0 = nowMs();
    loadFaceExpr('bursheh', 'bursheh_face_%.webp', 2, 'idle').then((tex) => {
      const made = buildBursheh(body, TOON_GRADIENT, tex);
      try { renderPortraitSnapshot('bursheh', made); } catch (e) { console.warn('Portrait snapshot:', e); }
      templates.bursheh = Object.assign(dressed(made), { held: ['cable', 'ears', 'battery'].map((k) => made.getObjectByName(`Bursheh_Held_${k}`)) });
      gone.delete('bursheh'); decodeMs['build:bursheh'] = Math.round(nowMs() - t0);
      for (const fn of portraitCallbacks) fn();
      notifyProgress();
    }).catch((err) => { gone.add('bursheh'); console.error('Failed to load Bursheh:', err); notifyProgress(); });
  }

  // Hazza3 stands on Saad's body like Adi, because both are slim. He only gets slimmer.
  function makeHazza3(body) {
    const t0 = nowMs();
    loadFaceExpr('hazza3', 'hazza3_face_%.webp', 2, 'idle').then((tex) => {
      const made = buildHazza3(body, TOON_GRADIENT, tex);
      try { renderPortraitSnapshot('hazza3', made); } catch (e) { console.warn('Portrait snapshot:', e); }
      templates.hazza3 = Object.assign(dressed(made), { held: ['pizza', 'burger'].map((k) => made.getObjectByName(`Hazza_Held_${k}`)) });
      gone.delete('hazza3'); decodeMs['build:hazza3'] = Math.round(nowMs() - t0);
      for (const fn of portraitCallbacks) fn();
      notifyProgress();
    }).catch((err) => { gone.add('hazza3'); console.error('Failed to load Hazza3:', err); notifyProgress(); });
  }

  // Jassmin is only loaded once somebody has found her, or plays against somebody who has.
  function makeJassmin() {
    wanted = true; if (secret || !slim) return; secret = true;
    const faces = ['idle', 'attack', 'hurt', 'win']; let left = faces.length;
    for (const k of faces) texLoader.load(`./assets/jassmin_face_${k}.webp?v=1`, (tex) => { tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; exprMaps.jassmin[k] = tex; ready(); }, undefined, ready); // one that fails must not keep her off the stage
    function ready() {
      left -= 1; if (left) return;
      const body = buildJassmin(slim, TOON_GRADIENT, exprMaps.jassmin.idle);
      try { renderPortraitSnapshot('jassmin', body); } catch (e) { console.warn('Portrait snapshot:', e); }
      templates.jassmin = Object.assign(dressed(body), { pepper: body.getObjectByName('Jassmin_Pepper') }); for (const fn of portraitCallbacks) fn();
      warm(body);
      if (!fetchModel) loadBoss('jassmin');
      notifyProgress();
    }
  }

  const _tipV = new THREE.Vector3();
  const _nearV = new THREE.Vector3();
  const _wGoal = new THREE.Vector3();
  const _tL = new THREE.Vector3();
  const _tR = new THREE.Vector3();
  const _pL = new THREE.Vector3();
  const _pR = new THREE.Vector3();
  const _fL = new THREE.Vector3();
  const _fR = new THREE.Vector3();

  function poseFighter(rig, s, i, dt, still) {
    const p = s.p[i];
    const id = s.who[i];
    const isSaad = id === 'saad';
    const me = each[i];
    const { bones, group, mats } = rig;
    const live = s.stop ? 0 : dt;

    me.t += live;
    me.way += Math.abs(p.vx) * live * 60 * 0.14;
    me.flip = Math.max(0, me.flip - live * 2.9);
    me.idle = Math.abs(p.vx) < 0.3 && !p.move ? me.idle + dt : 0;
    me.squash *= Math.exp(-dt * 12);
    me.white = Math.max(0, me.white - dt);
    me.dyed = Math.max(0, me.dyed - dt);
    me.hitRecoil *= Math.exp(-dt * 14);
    me.hairSpring += ((p.buzz ? 1.25 : clamp(-p.vy * 0.12, -0.5, 0.7)) - me.hairSpring) * Math.min(1, dt * (p.buzz ? 30 : 12)); // under current it stands on end
    me.coatSpring += (clamp(-p.vx * 0.14, -0.75, 0.75) - me.coatSpring) * Math.min(1, dt * 10);
    if (p.stun && !p.ground && !p.buzz) {
      me.spin -= live * (4.5 + Math.min(9, Math.hypot(p.vx, p.vy)) * 0.85) * Math.sign(p.vx * p.face || -1);
    }

    // Live cute cartoon expression swap (idle / attack / hurt / happy ^ ^ win)!
    const isWin = (s.phase === 'over' || s.phase === 'point') && s.won === i;
    const wantExpr = (p.stun || p.carried || p.root) ? 'hurt' : (isWin || p.eat ? 'win' : ((p.move || p.solo || p.heavy) ? 'attack' : 'idle'));
    if (rig.headMat && rig.curExpr !== wantExpr && exprMaps[id][wantExpr]) {
      rig.headMat.map = exprMaps[id][wantExpr];
      rig.headMat.needsUpdate = true;
      rig.curExpr = wantExpr;
    }

    // Detect Solo Boss Transformation toggle (Saad -> Skull Octopus, Adam -> Megatron of Cats!)
    const isBossForm = p.solo > 0 && !!rig.boss;
    if (isBossForm !== me.wasSolo) {
      me.wasSolo = isBossForm;
      if (isBossForm) me.rise = 0; else { me.morphPop = 1.0; me.squash = -0.35; }
      trails[i]?.clear();
    }
    me.morphPop = Math.max(0, me.morphPop - dt * 3.4);
    rig.root.visible = !isBossForm;
    if (rig.boss) rig.boss.root.visible = isBossForm;

    // Heroic 3/4 Smash yaw angle (shows off crisp cartoon face, outfit, IK hands & guitar — or towering boss!)
    const shakeX = s.stop && p.stun ? (s.stop % 2 ? 0.07 : -0.07) : p.buzz && !still ? (p.buzz % 2 ? 0.045 : -0.045) : 0;
    const ray = Boolean(p.buzz > 0 && !isBossForm && (still || p.buzz % 7 > 2)); if (rig.ray) for (const b of rig.ray) b.visible = ray; // about eight times a second, and only as big as the figure
    // A boss first faces the crowd, then stands so that you see its face, and turns to the other fighter to strike.
    const turn = !p.solo ? 0.34 : me.rise < 1 ? 0 : id === 'clem' ? (p.move ? 0.2 : 0.105) : id === 'sharkas' ? (p.cast || p.fx ? 0.39 : p.move ? 0.24 : 0.115) : id === 'adi' || id === 'jassmin' ? (p.cast || p.rush || p.leap || p.rake ? 0.44 : p.move ? 0.3 : 0.18) : id === 'bursheh' ? (p.sip ? 0.42 : p.move ? 0.27 : 0.15) : p.move ? 0.28 : 0.13;
    const targetYaw = p.carried ? 0 : p.face * PI * turn;
    me.yaw += (targetYaw - me.yaw) * Math.min(1, dt * 16);

    const wx = toWorldX(p.x) + shakeX;
    const wy = toWorldY(p.y) + (p.carried ? -0.18 : 0.0);
    // Dedicated foreground combat lane (z = +0.44, bosses at +0.82) cleanly ahead of amps, trusses & spotlight cones!
    group.position.set(wx, wy, 0.44);
    group.rotation.set(0, me.yaw, 0);

    // A boss climbs out of the floor, a little too big at first, while everybody else stands still.
    me.rise = Math.min(1, me.rise + dt / 0.62);
    // Explicit visual boss fallback if a boss model ever fails to load: enlarge fighter with glowing boss aura so boss rules are visibly clear!
    const fallbackBoss = p.solo > 0 && !isBossForm;
    const bossScaleMul = isBossForm ? ({ saad: 1.38, clem: 1.26, sharkas: 1.35, bursheh: 1.3, hazza3: 1.28, adi: 1.22, jassmin: 1.36 }[id] || 1.24) : (fallbackBoss ? 1.52 : 1.0);
    const guardDip = isBossForm && p.guard ? 0.88 : 1.0;
    const popBounce = me.morphPop > 0 ? 1 + Math.sin(me.morphPop * PI) * 0.28 : 1.0;
    const sy = HERO_SCALE * bossScaleMul * popBounce * (1 - me.squash * 0.45) * guardDip;
    const sxz = HERO_SCALE * bossScaleMul * popBounce * (1 + me.squash * 0.28) * (isBossForm && p.guard ? 1.06 : 1.0);
    me.rush += ((p.dash ? 1 : 0) - me.rush) * Math.min(1, dt * 22);
    const tall = isBossForm ? 1 : { adi: 1.05, jassmin: 1.05, hazza3: 1.03 }[id] || 1; const girth = isBossForm ? 1 : { adi: 1.02, jassmin: 0.94, hazza3: 0.97 }[id] || 1; // Adi and Jassmin are equally tall, and she is slim
    group.scale.set(sxz * girth, sy * tall * (1 - me.rush * 0.07), sxz * girth * (1 + me.rush * 0.20)); // stretched the way it flies

    const activeMats = isBossForm ? rig.boss.mats : mats;
    const dyeBlend = Math.min(1, Math.max(me.dyed * 0.85, p.sticky > 0 ? Math.min(1, p.sticky / 60) : 0));
    const heat = p.hot > 0 ? Math.min(1, p.hot / 24) * (0.86 + Math.sin(me.t * 21) * 0.14) : 0; // red all over, flickering
    if (rig.coats) rig.coats.value = p.paint > rig.coats.value ? Math.min(p.paint, rig.coats.value + dt * 7) : p.paint; // brushed on, not switched on
    if (rig.rimCol && rig.rimPow) {
      rig.rimCol.value.setHex(TINT_HEX[id] || 0xffffff);
      rig.rimPow.value = ray ? 1.6 : (p.charge >= FULL || p.heavy) ? 0.72 : 0.50; if (ray) rig.rimCol.value.setHex(0x7fb4ff);
    }
    const bleedGlow = p.bleed > 0 ? 0.18 + Math.sin(me.t * 16) * 0.08 : 0;
    const bruiseGlow = p.bruise > 0 ? 0.16 + Math.sin(me.t * 12) * 0.06 : 0;
    for (const m of activeMats) {
      if (isBossForm) break;
      if (m.color && m.userData.origColor) {
        m.color.copy(m.userData.origColor);
        if (dyeBlend > 0.01) m.color.lerp(DYE_COLOR, dyeBlend * (m === rig.headMat ? 0.28 : 0.64));
        if (heat > 0.01) m.color.lerp(HOT_COLOR, heat * (m === rig.headMat ? 0.62 : 0.74));
        if (ray) m.color.lerp(NIGHT, 0.95);
        if (m.userData.green) { m.userData.green.value.set('#10754e').lerp(HOT_COLOR, heat * 0.9); if (ray) m.userData.green.value.lerp(NIGHT, 0.95); } // green hair burns red too
      }
      if (!m.emissive) continue;
      if (ray) {
        m.emissive.setHex(0x0a1c52);
        m.emissiveIntensity = 0.5;
      } else if (me.white > 0 || me.morphPop > 0.65) {
        m.emissive.setHex(0xffffff);
        m.emissiveIntensity = me.morphPop > 0.65 ? 0.70 : 0.80;
      } else if (fallbackBoss) {
        m.emissive.setHex(GLOW[id]);
        m.emissiveIntensity = 0.36 + Math.sin(me.t * 10) * 0.12;
      } else if (heat > 0.01) {
        m.emissive.setHex(0xff2408);
        m.emissiveIntensity = 0.34 * heat;
      } else if (dyeBlend > 0.01) {
        m.emissive.setHex(0x0c8a56);
        m.emissiveIntensity = 0.24 * dyeBlend;
      } else if (bleedGlow > 0) {
        m.emissive.setHex(0xc8182e);
        m.emissiveIntensity = bleedGlow;
      } else if (bruiseGlow > 0) {
        m.emissive.setHex(0x7c4dff);
        m.emissiveIntensity = bruiseGlow;
      } else if (p.heavy) {
        m.emissive.setHex(0xff3b28);
        m.emissiveIntensity = 0.20 + Math.sin(me.t * 14) * 0.06;
      } else {
        m.emissive.setHex(0x000000);
        m.emissiveIntensity = 0;
      }
    }
    const al = auraLights[i];
    al.position.set(wx, wy + (isBossForm ? 0.7 : 1.0), isBossForm ? 2.2 : 1.2);
    if (p.solo) { al.color.setHex(GLOW[id]); al.intensity = id === 'jassmin' || id === 'adi' || id === 'hazza3' ? 1.4 + me.jaw * 1.6 : id === 'bursheh' ? (p.bats ? 0 : 2.4 + Math.sin(me.t * 13) * 0.25 + me.jaw * 2) : (id === 'sharkas' ? 5 : 15) + Math.sin(me.t * 7) * 2 + me.jaw * 6; }
    else if (p.heavy) { al.color.setHex(0xff422a); al.intensity = 5.5; }
    else { al.intensity = 0; }

    // ---------- BOSSES: slow and heavy until they strike ----------
    if (isBossForm) {
      const bb = rig.boss.bones; const t = me.t; const go = p.ground ? clamp(Math.abs(p.vx) / 2.6) : 0; const stride = me.way * 0.55; const breath = Math.sin(t * 1.9);
      const m = p.move ? MOVES[p.move] : null; const pace = CAST[id].pace * (p.quick ? 0.8 : 1); const w = m ? Math.max(1, Math.round(m.wind * pace)) : 1; const shot = p.move === FIRE;
      const pull = p.coil ? 0.8 : p.cast ? 0.48 : m && p.mt <= w ? out(clamp((p.mt + 1) / w)) : 0; // drawn back
      const hit = m && p.mt > w ? out(clamp((p.mt - w) / 2)) * (1 - clamp((p.mt - w - m.open) / Math.max(5, m.rest * pace * 0.8))) : 0; // thrown forward
      const blow = p.rush ? 1 : p.fx ? Math.min(1, p.fx / 5) : shot ? 0 : hit; const coming = me.rise < 1 ? 1 - me.rise : 0; const roar = me.rise < 1 ? 1 : 0; const b = p.move ? 0.62 : Math.min(1, dt * 9); const flinch = p.stun ? 0.35 : 0; const reach = 1 + blow * 0.75;
      const climb = out(me.rise); group.position.y += (climb - 1) * 3.4; group.position.z = 0.82; // cleanly in front of stage props and fighters
      group.position.x += p.face * (blow * (id === 'adi' || id === 'jassmin' || id === 'bursheh' || id === 'hazza3' ? 0.05 : 0.6) - pull * 0.18) + (coming && !still ? Math.sin(t * 90) * 0.05 * coming : 0);
      group.scale.multiplyScalar(0.55 + climb * 0.45 + Math.sin(climb * PI) * 0.14);
      const jaw = Math.max(roar, hit, p.rush ? 1 : p.fx ? 1 : p.cast ? 0.76 : pull * 0.6, 0.12 + breath * 0.08); me.jaw += (jaw - me.jaw) * Math.min(1, dt * 26);

      let how = null; group.updateMatrixWorld(true);
      if (id === 'saad') {
        // The logo's own slow swim: each arm uncurls upward, then sweeps back, the tip last. Then it lashes out.
        const swell = Math.sin(t * 2.33 - 0.9); how = { pull, blow, which: p.coil || p.fx ? 1 : p.move === JAB ? 1 : p.move === JAB2 ? -1 : 0, open: climb, go, face: p.face, still };
        if (bb.Skull) { const r = bb.Skull.userData.restP; bb.Skull.position.set(r.x, r.y + 0.045 - swell * 0.028 + pull * 0.24 - blow * 0.06, r.z + blow * 0.2 - pull * 0.12); driveBone(bb.Skull, go * 0.12 - pull * 0.4 + blow * 0.3 - flinch, Math.sin(t * 0.7) * 0.07, Math.sin(t * 1.1) * 0.035, b); }
      } else if (id === 'adi') { // moose.js moves all of it
        how = { pull, blow, which: p.move === JAB ? 1 : p.move === JAB2 ? -1 : 0, big: p.move > 2 && !shot, go: p.rush ? 1 : go, stride: me.way * 0.7, roar, wind: p.cast ? 1 - p.cast / STAMPEDE_WIND : 0, charge: p.rush ? 1 : 0, air: !p.ground, vy: p.vy, stun: p.stun ? 1 : 0, face: p.face, still };
      } else if (id === 'jassmin') { // streetcat.js moves all of it
        how = { pull, blow, which: p.move === JAB ? 1 : p.move === JAB2 ? -1 : 0, big: p.move > 2 && !shot, go, stride: me.way * 0.7, roar, wind: p.cast ? 1 - p.cast / POUNCE_WIND : 0, leap: p.leap > 0, rake: p.rake, air: !p.ground, vy: p.vy, stun: p.stun ? 1 : 0, face: p.face, still };
      } else if (id === 'hazza3') { // brute.js moves all of it
        how = { pull: p.cast ? 0 : pull, blow: p.fx ? 0 : blow, which: p.move === JAB ? 1 : p.move === JAB2 ? -1 : 0, big: p.move > 2 && !shot, go, stride: me.way * 0.7, roar, wind: p.cast ? 1 - p.cast / SLAM_WIND : 0, slam: p.fx && !p.move ? Math.min(1, p.fx / 6) : 0, guard: p.guard, air: !p.ground, vy: p.vy, stun: p.stun ? 1 : 0, face: p.face, still };
      } else if (id === 'bursheh') { // vampire.js moves all of it
        how = { pull, blow, which: p.move === JAB ? 1 : p.move === JAB2 ? -1 : 0, big: p.move > 2 && !shot, go, rise: me.rise, wind: p.cast ? 1 - p.cast / BITE_WIND : 0, sip: p.sip, guard: p.guard, air: !p.ground, vy: p.vy, stun: p.stun ? 1 : 0, face: p.face, still, flight: p.bats ? { k: 1 - p.bats / FLIGHT, from: [toWorldX(p.origin), toWorldY(p.level)], to: [toWorldX(p.end), toWorldY(p.level2)], arc: 30 * PX, z: 0.82 } : null };
      } else if (id === 'clem') {
        // It hangs in the air, dead still, and then everything in it wants out at once.
        if (bb.Frame) { const r = bb.Frame.userData.restP; bb.Frame.position.set(r.x, r.y + 0.2 + Math.sin(t * 1.3) * 0.06 + pull * 0.12 - blow * 0.16, r.z); driveBone(bb.Frame, go * 0.12 - pull * 0.42 + blow * 0.44 - roar * 0.22 - flinch, Math.sin(t * 0.7) * 0.1, Math.sin(t * 1.1) * 0.05 + (roar && !still ? Math.sin(t * 40) * 0.03 : 0), b); }
        for (const [n, side] of [['L', -1], ['R', 1]]) {
          const lag = Math.sin(t * 1.6 + side) * 0.1; driveBone(bb[`Arm${n}1`], lag - pull * 0.82 - blow * 0.24 - roar * 0.7, side * (pull * 0.55 - blow * 0.28 + roar * 0.7) + p.face * blow * 0.43, side * lag, b); driveBone(bb[`Arm${n}2`], lag * 1.4 - pull * 0.6 + blow * 0.2 - roar * 0.5, -side * blow * 0.2, 0, b); bb[`Arm${n}1`]?.scale.set(0.79, 1 + blow * (p.move === BIG ? 0.62 : 0.3), 0.79); // as long as the blow reaches
        }
        driveBone(bb.Crown, 0, 0, Math.sin(t * 1.1) * 0.03, b); ['L', 'C', 'R'].forEach((n, k) => driveBone(bb[`Drip${n}`], Math.sin(t * 2.2 + k * 1.4) * 0.16 + go * 0.4, 0, Math.cos(t * 1.8 + k) * 0.12, b));
      } else {
        // Every step lands. The claw arm for the quick blows, both arms overhead for the big ones.
        const [s1, c1] = [Math.sin(stride), Math.cos(stride)]; const both = p.move > 2 && !shot; const left = p.move === JAB || both ? 1 : 0; const right = p.move === JAB2 || both ? 1 : 0; const kick = p.fx ? blow : shot ? hit : 0;
        if (bb.Pelvis) { bb.Pelvis.position.y = bb.Pelvis.userData.restP.y - 0.045 + Math.abs(c1) * 0.1 * go - blow * 0.03 + breath * 0.012; driveBone(bb.Pelvis, go * 0.12 + blow * 0.18 - flinch * 0.5, s1 * 0.2 * go, c1 * 0.06 * go, b); }
        bb.Chest?.scale.set(1.15, 1, 1.05);
        driveBone(bb.Chest, 0.14 + go * 0.08 - pull * 0.34 + blow * 0.46 - kick * 0.24 - roar * 0.3, -s1 * 0.22 * go + (right - left) * (pull * 0.5 - blow * 0.75), 0, b); driveBone(bb.Head, -0.08 - roar * 0.45 - pull * 0.1 + breath * 0.02, Math.sin(t * 0.9) * 0.14, 0, b);
        driveBone(bb.CatTurretL, roar * -0.4 - kick * 0.2, Math.sin(t * 1.1) * 0.35, 0, b); driveBone(bb.CatTurretR, roar * -0.4 - kick * 0.2, -Math.sin(t * 1.3) * 0.35, 0, b);
        driveBone(bb.UpperArmR, -0.08 - s1 * 0.2 * go - kick * 0.5 - right * (pull * 2.1 + blow * 0.95) - roar * 0.6, 0.12 + roar * 0.4, 0.15 + roar * 0.7, b); driveBone(bb.ForearmR, -0.10 + right * blow * 0.4, 0, 0, b); driveBone(bb.Cannon, 0.16 - kick * 0.24, 0, 0, b);
        driveBone(bb.UpperArmL, s1 * 0.5 * go - left * (pull * 2.3 + blow * 1.75) - roar * 0.6, -0.12 - roar * 0.4, -0.18 - roar * 0.7, b); driveBone(bb.ForearmL, -0.08 + left * blow * 0.4 - roar * 0.5, 0, 0, b);
        bb.UpperArmR?.scale.setScalar(1 + right * blow * 0.1); bb.UpperArmL?.scale.setScalar(1 + left * blow * 0.12); // no longer than it reaches
        for (const [n, s2, c2, side] of [['L', s1, c1, -1], ['R', -s1, -c1, 1]]) { driveBone(bb[`Thigh${n}`], p.ground ? -s2 * 0.66 * go - 0.08 - blow * 0.2 : side < 0 ? -0.6 : -0.2, 0, side * 0.05, b); driveBone(bb[`Shin${n}`], p.ground ? Math.max(0.05, (c2 * 0.6 + 0.4) * go) + blow * 0.3 : 0.75, 0, 0, b); }
      }
      rig.boss.look.update(t, { jaw: me.jaw, hit: me.white > 0 ? 1 : 0, how });
      trails[i]?.decay(); // what was left of his weapon's light. A boss has none: his arms are so big and so fast that only splinters of it were seen
      return;
    }
    me.jaw = 0;

    // ---------- POSE & 2-BONE IK TARGET SYNTHESIS (Calibrated to v5 Cute Chibi 1.45m Rig!) ----------
    const fast = Math.abs(p.vx);
    const t = me.t;
    const bRate = p.move ? 0.62 : Math.min(1, dt * (p.dash ? 34 : 18)); // a dash is over in a fifth of a second

    let pelY = 0; let pelPitch = 0.05; let pelYaw = 0; let pelRoll = 0;
    let spinePitch = 0.05; let chestYaw = 0.14; let chestPitch = 0.04;
    let headPitch = -0.04; let headYaw = -0.14; let headRoll = 0;
    let thL = [-0.20, 0.08, -0.09]; let shL = [0.34, 0, 0]; let ftL = [-0.14, 0, 0];
    let thR = [ 0.16, -0.08, 0.09]; let shR = [0.20, 0, 0]; let ftR = [-0.12, 0, 0];

    // The models hold the neck to the left, seen from the crowd, and a little up. Saad is left-handed, so
    // that is right as it is: turning the guitar round makes a right-hander with the neck at the floor.
    const readyZ = -0.54;
    let wPos = [0.04, 0.72, 0.34];
    let wRot = [0.08, 0.12, readyZ];

    let modeL = 'neck';
    let modeR = 'body';
    let handL = 'grip';
    let handR = 'pick';
    _pL.set(-0.78, -0.55, -0.45);
    _pR.set( 0.78, -0.55, -0.45);
    let smear = false;

    const foe = s.p[1 - i];
    const dyFoe = clamp((p.y - foe.y) / 140, -0.35, 0.35);

    if (isWin && p.ground) {
      // Adorable bouncy chibi victory dance with happy ^ ^ eyes and rock horns \m/!
      const bounce = Math.abs(Math.sin(t * 7.5)) * 0.10;
      pelY = bounce; chestPitch = -0.10; headPitch = -0.12; headRoll = Math.sin(t * 7.5) * 0.14;
      wPos = [0.22, 1.24 + bounce, 0.18];
      wRot = [0.05, 0.25 + Math.sin(t * 7.5) * 0.2, 1.48];
      modeR = 'neck'; handR = 'grip';
      modeL = [-0.32, 1.28 + bounce, 0.24]; handL = 'horns';
      _pL.set(-0.85, -0.3, -0.35); _pR.set(0.85, -0.3, -0.35);
    } else if (p.carried) {
      pelY = -0.18; pelPitch = -1.45; pelRoll = Math.sin(t * 14) * 0.24;
      thL = [-0.3 + Math.sin(t * 18) * 0.45, 0, -0.15]; shL = [0.6, 0, 0];
      thR = [-0.3 - Math.sin(t * 18) * 0.45, 0,  0.15]; shR = [0.6, 0, 0];
      wPos = [0.10, 0.66, 0.40]; wRot = [-0.7, 0.3, readyZ];
      modeL = [-0.38, 1.06 + Math.sin(t * 16) * 0.14, 0.32]; handL = 'open';
      modeR = 'neck'; handR = 'grip';
    } else if (p.stun) {
      pelPitch = p.ground ? -0.35 : me.spin;
      spinePitch = -0.22; headPitch = -0.26;
      thL = [-0.55 + Math.sin(t * 20) * 0.25, 0, -0.2]; shL = [0.95, 0, 0];
      thR = [-0.35 - Math.sin(t * 20) * 0.25, 0,  0.2]; shR = [0.85, 0, 0];
      wPos = [0.30, 0.94, 0.16]; wRot = [0.3, 0.6, 1.4];
      modeL = [-0.38, 1.06, 0.18]; handL = 'open';
      modeR = 'neck'; handR = 'grip';
    } else if (p.root) {
      pelY = -0.12; spinePitch = 0.24; chestYaw = Math.sin(t * 30) * 0.30;
      thL = [-0.45, 0, -0.15]; shL = [0.75, 0, 0];
      thR = [-0.45, 0,  0.15]; shR = [0.75, 0, 0];
      wPos = [0.06, 0.64, 0.36]; wRot = [0.15, Math.sin(t * 24) * 0.3, readyZ];
      modeL = 'neck'; modeR = 'body'; handL = 'grip'; handR = 'grip';
    } else if (p.move) {
      const m = MOVES[p.move];
      const k = CAST[id].pace * (p.quick ? 0.8 : 1);
      const w = Math.max(1, Math.round(m.wind * k));
      const wind = clamp(p.mt / w);
      const open = clamp((p.mt - w) / Math.min(m.open, 7));
      const rest = clamp((p.mt - w - m.open) / Math.max(1, Math.round(m.rest * k)));
      const back = rest > 0.45 ? out((rest - 0.45) / 0.55) : 0;
      const pull = p.mt <= w ? out(wind) : 0;
      const hit = p.mt > w ? out(open) * (1 - back) : 0;

      if (p.ground) {
        pelY = -0.06 - hit * 0.04;
        thL = [-0.44 - hit * 0.20, 0, -0.10]; shL = [0.60, 0, 0];
        thR = [ 0.32 + hit * 0.22, 0,  0.10]; shR = [0.38, 0, 0];
      } else {
        thL = [-0.50, 0, -0.12]; shL = [0.88, 0, 0];
        thR = [-0.22, 0,  0.12]; shR = [0.60, 0, 0];
      }

      if (p.move === JAB) {
        pelYaw = -0.42 * pull + 0.62 * hit;
        chestYaw = -0.52 * pull + 0.78 * hit;
        spinePitch = 0.14 + hit * 0.18;
        wPos = [mix(0.30, -0.12, hit) + pull * 0.10, 0.78, 0.22 + hit * 0.34];
        wRot = [0.12, mix(-0.85, 1.35, hit) - pull * 0.55, 0.06];
        modeR = 'neck'; handR = 'grip';
        modeL = [-0.26, 0.76, 0.16 - hit * 0.20]; handL = 'fist';
        smear = open < 1 && p.mt > w;
      } else if (p.move === JAB2) {
        pelYaw = 0.50 * (1 - hit) - 0.60 * hit;
        chestYaw = 0.62 * (1 - hit) - 0.74 * hit;
        spinePitch = 0.14;
        wPos = [mix(-0.12, 0.30, hit), 0.74 + hit * 0.24, 0.30 + hit * 0.22];
        wRot = [-0.15, mix(1.25, -0.95, hit), -0.35 + hit * 0.95];
        modeR = 'neck'; handR = 'grip';
        modeL = [-0.28, 0.78, 0.20]; handL = 'fist';
        smear = open < 1 && p.mt > w;
      } else if (p.move === BIG) {
        pelYaw = -0.55 * pull + 0.75 * hit;
        chestYaw = -0.60 * pull + 0.80 * hit;
        spinePitch = -0.28 * pull + 0.44 * hit;
        const wyG = 1.18 * pull + (0.78 - hit * 0.30) * (1 - pull);
        const wzG = 0.08 * pull + (0.28 + hit * 0.32) * (1 - pull);
        wPos = [0.06 + hit * 0.12, wyG, wzG];
        wRot = [0.10, -0.55 * pull + 0.75 * hit, 1.45 * pull - 0.65 * hit];
        modeR = 'neck'; modeL = 'heel'; handR = 'grip'; handL = 'grip';
        _pL.set(-0.75, 0.35 * pull - 0.4, -0.4); _pR.set(0.75, 0.35 * pull - 0.4, -0.4);
        smear = open < 1 && p.mt > w;
      } else if (p.move === LIFT) {
        pelY = -0.14 * pull + 0.08 * hit;
        spinePitch = 0.28 * (1 - hit) - 0.22 * hit;
        chestYaw = -0.35 * pull + 0.50 * hit;
        wPos = [0.14, 0.54 * pull + (1.14 * hit + 0.68 * (1 - hit)) * (1 - pull), 0.36];
        wRot = [0.0, 0.45, -1.0 * pull + 1.35 * hit];
        modeR = 'neck'; handR = 'grip';
        modeL = [-0.26, 0.78, 0.20]; handL = 'fist';
        smear = open < 1 && p.mt > w;
      } else if (p.move === AIR) {
        pelPitch = hit * 0.36;
        chestYaw = -0.55 * pull + 0.80 * hit;
        wPos = [0.16, 0.92 - hit * 0.22, 0.38];
        wRot = [0.18, -0.75 * pull + 1.15 * hit, 1.15 * pull - 0.65 * hit];
        modeR = 'neck'; handR = 'grip';
        modeL = [-0.30, 0.90, 0.16]; handL = 'open';
        smear = open < 1 && p.mt > w;
      } else if (p.move === SMASH) {
        const slam = p.mt > w;
        spinePitch = slam ? (p.ground ? 0.52 : 0.30) : -0.26;
        wPos = [0.04, slam ? (p.ground ? 0.38 : 0.58) : 1.22, slam ? 0.44 : 0.14];
        wRot = [0, 0.18, slam ? -1.25 : 1.48];
        modeR = 'neck'; modeL = 'heel'; handR = 'grip'; handL = 'grip';
        smear = slam && !p.ground;
      } else if (p.move === RUSH) {
        spinePitch = 0.42; chestYaw = 0.64; pelY = -0.14;
        wPos = [0.12, 0.74, 0.50]; wRot = [0, 1.42, 0.0];
        modeR = 'neck'; handR = 'grip';
        modeL = [-0.30, 0.76, 0.10]; handL = 'open';
        smear = open < 1 && p.mt > w;
      } else if (p.move === SLIDE) {
        // Low ankle-sweeping baseball slide kick! Front leg extended forward, back knee bent, leaning low under shots!
        pelY = -0.38; pelPitch = -0.68; spinePitch = 0.28; headPitch = 0.36; chestYaw = 0.22;
        thL = [-1.42, 0, -0.06]; shL = [0.18, 0, 0]; ftL = [0.35, 0, 0];
        thR = [-0.72, 0,  0.14]; shR = [1.55, 0, 0]; ftR = [-0.3, 0, 0];
        wPos = [0.22, 0.48, -0.12]; wRot = [0.15, -0.85, -0.35];
        modeR = 'neck'; handR = 'grip';
        modeL = [-0.30, 0.46, 0.24]; handL = 'open';
        smear = open < 1 && p.mt > w;
      } else if (p.move === FIRE) {
        const cast = p.mt > w ? out(clamp((p.mt - w) / 6)) * (1 - rest) : 0;
        chestYaw = -0.45 * pull + 0.65 * cast;
        spinePitch = -0.12 * pull + 0.18 * cast;
        modeL = [-0.08 + cast * 0.06, 0.86, 0.14 + cast * 0.42];
        handL = isSaad ? 'point' : 'open';
        _pL.set(-0.75, -0.55, -0.30);
        wPos = [0.26, 0.68, 0.04]; wRot = [0.15, -0.55, -0.82];
        modeR = 'neck'; handR = 'grip';
      }
    } else if (p.roll) {
      const k = 1 - p.roll / 21;
      pelY = -0.26; pelPitch = k * PI * 2;
      spinePitch = 0.52;
      thL = [-1.0, 0, 0]; shL = [1.7, 0, 0]; thR = [-1.0, 0, 0]; shR = [1.7, 0, 0];
      wPos = [0.0, 0.80, -0.20]; wRot = [0, 0, readyZ];
      modeL = [-0.20, 0.72, 0.24]; handL = 'fist';
      modeR = [ 0.20, 0.72, 0.24]; handR = 'grip';
    } else if (p.low) {
      // Crouch-Guard / Block stance: weapon held diagonally across chest like a shield!
      pelY = -0.28; spinePitch = 0.32; headPitch = -0.24; chestYaw = 0.32;
      thL = [-0.95, 0, -0.14]; shL = [1.42, 0, 0]; ftL = [-0.38, 0, 0];
      thR = [-0.82, 0,  0.14]; shR = [1.32, 0, 0]; ftR = [-0.38, 0, 0];
      wPos = [0.02, 0.58, 0.42]; wRot = [0.08, 0.42, -1.05];
      modeL = 'neck'; modeR = 'body'; handL = 'grip'; handR = 'grip';
    } else if (p.dash) {
      // Shot forward like a sprinter: low, one leg reaching, the other stretched out behind, arms swept back.
      pelY = -0.20; pelPitch = 0.52; spinePitch = 0.30; headPitch = -0.62; chestYaw = 0.10;
      thL = [-1.25, 0, -0.06]; shL = [1.05, 0, 0]; thR = [0.62, 0, 0.06]; shR = [0.22, 0, 0]; ftR = [0.5, 0, 0];
      wPos = [0.26, 0.74, -0.20]; wRot = [0.25, -1.15, -0.30];
      modeR = 'neck'; handR = 'grip';
      modeL = [-0.36, 0.70, -0.30]; handL = 'fist';
    } else if (!p.ground) {
      if (p.hang) {
        const slideVib = p.hang > 26 ? Math.sin(t * 28) * 0.03 : 0;
        spinePitch = -0.06; headPitch = -0.12;
        thL = [-0.82, 0, -0.1]; shL = [1.40, 0, 0];
        thR = [-0.34, 0,  0.1]; shR = [0.82, 0, 0];
        wPos = [0.0, 0.86, -0.24]; wRot = [0.08, 0, 0.88];
        modeL = [-0.22, 1.18 + slideVib, 0.30]; handL = 'grip';
        modeR = [ 0.22, 1.14 - slideVib, 0.30]; handR = 'grip';
        _pL.set(-0.8, -0.5, -0.3); _pR.set(0.8, -0.5, -0.3);
      } else if (me.flip > 0) {
        pelPitch = (1 - me.flip) * PI * 2;
        thL = [-0.92, 0, 0]; shL = [1.50, 0, 0]; thR = [-0.92, 0, 0]; shR = [1.50, 0, 0];
        wPos = [0.04, 0.72, 0.34]; wRot = [0.08, 0, readyZ];
      } else {
        const v = clamp((p.vy + 5) / 10);
        spinePitch = 0.12 + (0.5 - v) * 0.15;
        thL = [mix(-0.72, -0.24, v), 0, -0.12]; shL = [mix(1.30, 0.44, v), 0, 0];
        thR = [mix(-0.18, -0.62, v), 0,  0.12]; shR = [mix(0.44, 1.12, v), 0, 0];
        wPos = [0.04, 0.76, 0.34]; wRot = [0.08, 0, readyZ + (v - 0.5) * 0.25];
      }
    } else if ((p.solo && fast < 0.6) || (me.idle > 1.6 && s.phase !== 'fight')) {
      const shred = p.solo ? 1 : 0;
      const strum = Math.sin(t * (shred ? 28 : 13)) * 0.07;
      pelY = -0.04 + Math.abs(Math.sin(t * (shred ? 14 : 6))) * 0.05;
      spinePitch = 0.12; headPitch = Math.sin(t * (shred ? 14 : 6)) * (shred ? 0.26 : 0.12);
      headRoll = Math.sin(t * (shred ? 7 : 3)) * 0.10;
      thL = [-0.22, 0.10, -0.16]; shL = [0.38, 0, 0];
      thR = [-0.18, -0.10, 0.16]; shR = [0.34, 0, 0];
      wPos = [0.02, 0.72, 0.34];
      wRot = [0.06, 0, -0.48];
      modeL = 'neck'; handL = 'grip';
      modeR = [0.22, 0.66 + strum, 0.36]; handR = 'pick';
    } else if (fast > 0.5) {
      // Bouncy jaunty chibi sprint!
      const a = me.way;
      const go = clamp(fast / 3.2);
      const turning = p.vx * p.face < -0.4;
      if (turning) {
        spinePitch = -0.20; pelY = -0.09;
        thL = [-0.52, 0, -0.1]; shL = [0.72, 0, 0]; thR = [0.42, 0, 0.1]; shR = [0.34, 0, 0];
        wPos = [0.04, 0.72, 0.32]; wRot = [0.08, 0, readyZ];
      } else {
        const sA = Math.sin(a);
        const cA = Math.cos(a);
        pelY = -0.06 + Math.abs(cA) * 0.09 * go;
        pelYaw = sA * 0.24 * go;
        chestYaw = -sA * 0.30 * go;
        spinePitch = 0.16 + go * 0.14;
        headPitch = -0.10;
        headRoll = sA * 0.08 * go;
        thL = [-sA * 0.85 * go - 0.14, 0, -0.06];
        shL = [Math.max(0.08, (cA * 0.7 + 0.6) * go), 0, 0];
        ftL = [-0.15, 0, 0];
        thR = [ sA * 0.85 * go - 0.14, 0,  0.06];
        shR = [Math.max(0.08, (-cA * 0.7 + 0.6) * go), 0, 0];
        ftR = [-0.15, 0, 0];
        wPos = [0.20, 0.70 + Math.abs(cA) * 0.06, 0.24 - sA * 0.08];
        wRot = [0.14, -0.45 + sA * 0.14, -0.62];
        modeR = 'neck'; handR = 'grip';
        modeL = [-0.24, 0.72 + Math.abs(cA) * 0.06, 0.18 + sA * 0.24 * go]; handL = 'fist';
      }
    } else {
      // Cute bouncy rock-beat idle bob + expressive head tilt!
      const br = Math.sin(t * 4.4);
      pelY = Math.abs(br) * 0.036;
      spinePitch = 0.05 + br * 0.025;
      chestYaw = 0.15 + Math.sin(t * 2.2) * 0.05;
      headYaw = -0.13;
      headPitch = dyFoe * 0.45 - 0.02 + br * 0.03;
      headRoll = Math.sin(t * 2.2) * 0.05;
      wPos = [0.04, 0.72 + Math.abs(br) * 0.030, 0.34];
      wRot = [0.08, 0.10, readyZ + br * 0.035];
    }

    const rightyWeapon = !isSaad && !OWN_POSES[id]; // ONLY Saad Mafia is left-handed! Adam, Clem, Adi & Jassmin are right-handed.
    if (rightyWeapon) {
      pelYaw = -pelYaw; pelRoll = -pelRoll; chestYaw = -chestYaw; headYaw = -headYaw; headRoll = -headRoll;
      wPos = [-wPos[0], wPos[1], wPos[2]];
      wRot = [wRot[0], -wRot[1], -wRot[2]];
      const flipTarget = (m) => (Array.isArray(m) ? [-m[0], m[1], m[2]] : m);
      [modeL, modeR] = [flipTarget(modeR), flipTarget(modeL)];
      [handL, handR] = [handR, handL];
      const lx = _pL.x; const ly = _pL.y; const lz = _pL.z;
      _pL.set(-_pR.x, _pR.y, _pR.z);
      _pR.set(-lx, ly, lz);
    }

    if (rig.pepper) rig.pepper.visible = Boolean(p.eat > 12 || (p.ammo > 0 && !p.carried && !p.stun && !(p.move === FIRE && p.mt > 4)));
    if (OWN_POSES[id]) {
      const o = OWN_POSES[id](p, { way: me.way, t, fast, win: isWin && p.ground, waits: s.phase === 'ready', M: MOVES, cast: CAST[id], meal: MEAL });
      if (o) ({ pelY = pelY, pelPitch = pelPitch, pelYaw = pelYaw, spinePitch = spinePitch, chestYaw = chestYaw, chestPitch = chestPitch, headPitch = headPitch, headYaw = headYaw, headRoll = headRoll, pelRoll = pelRoll, thL = thL, shL = shL, ftL = ftL, thR = thR, shR = shR, ftR = ftR, wPos = wPos, wRot = wRot, modeL = modeL, modeR = modeR, handL = handL, handR = handR, smear = smear } = o);
    }
    if (p.buzz && p.stun) { // every muscle pulls at once
      const j = still ? 0 : Math.sin(t * 95); pelY = -0.01; pelPitch = j * 0.05; pelRoll = j * 0.05; spinePitch = -0.18; chestPitch = -0.1; headPitch = -0.3 + j * 0.08; headRoll = j * 0.12; thL = [-0.14, 0, -0.34 + j * 0.06]; shL = [0.14, 0, 0]; thR = [0.08, 0, 0.34 + j * 0.06]; shR = [0.14, 0, 0]; ftL = [0.1, 0, 0]; ftR = [0.1, 0, 0];
    }
    // What Bursheh throws next is in his left hand, unless that hand is on the bass or has just let go
    if (rig.held) { const free = !(modeR.length === 4 && typeof modeR !== 'string') && handR !== 'horns' && handR !== 'fist'; rig.held.forEach((h, k) => { h.visible = Boolean(free && p.ammo > 0 && !p.carried && !p.stun && !(p.move === FIRE && p.mt > 4) && (p.triple ? k === 1 : k === p.kit)); }); }

    if (bones.Pelvis) {
      // Blend Pelvis Y smoothly at the same rate as the legs so entering crouch/guard never snaps the shoes into the floor!
      const wantPelY = bones.Pelvis.userData.restP.y + pelY;
      bones.Pelvis.position.y += (wantPelY - bones.Pelvis.position.y) * bRate;
      driveBone(bones.Pelvis, pelPitch, pelYaw, pelRoll, bRate);
    }
    driveBone(bones.Spine, spinePitch, chestYaw * 0.45, 0, bRate);
    driveBone(bones.Chest, chestPitch, chestYaw * 0.55, 0, bRate);
    driveBone(bones.Neck, headPitch * 0.35, headYaw * 0.4, headRoll * 0.35, bRate);
    driveBone(bones.Head, headPitch * 0.65 + dyFoe * 0.25, headYaw * 0.6, headRoll * 0.65, bRate);

    if (bones.HairL) driveBone(bones.HairL, me.hairSpring * 0.45, 0, -Math.abs(me.hairSpring) * 0.28, 0.25);
    if (bones.HairR) driveBone(bones.HairR, me.hairSpring * 0.45, 0,  Math.abs(me.hairSpring) * 0.28, 0.25);
    if (bones.Beard) { const ahead = clamp(p.vx * p.face * 0.05, -0.2, 0.34); driveBone(bones.Beard, Math.min(0.1, ahead * 0.3) - me.hairSpring * 0.5 - headPitch * 0.35 + Math.sin(me.t * 3.7) * 0.03, 0, Math.sin(me.way) * clamp(fast / 3) * 0.1 - chestYaw * 0.12, 0.25); } // a beard has a life of its own
    if (bones.Mane) { // Hazza3: long hair and both ends of the scarf blow back when he runs, and fly up when he falls
      const ahead = clamp(p.vx * p.face * 0.06, -0.3, 0.42); const calm = Math.sin(me.t * 3.9) * 0.022; driveBone(bones.Mane, Math.max(0, ahead) * 1.5 + me.hairSpring * 0.6 - Math.min(0, headPitch) * 0.5 + calm, 0, Math.sin(me.way) * clamp(fast / 3) * 0.08, 0.2);
      for (const [n, s] of [['L', -1], ['R', 1]]) { driveBone(bones[`Locks${n}`], -me.hairSpring * 0.42 - headPitch * 0.6 - Math.max(0, ahead) * 0.3 + calm * 0.7, 0, s * (Math.abs(me.hairSpring) * 0.22 + Math.max(0, ahead) * 0.3), 0.22); driveBone(bones[`Scarf${n}`], -Math.abs(me.hairSpring) * 0.5 - Math.max(0, ahead) * 0.25 + Math.sin(me.t * 4.3 + s) * 0.025 - Math.max(0, spinePitch) * 0.8, 0, s * Math.max(0, ahead) * 0.22 + me.coatSpring * 0.3, 0.25); }
    }
    if (bones.Pendant) driveBone(bones.Pendant, -Math.abs(me.coatSpring) * 0.35, 0, me.coatSpring * 0.55, 0.25);
    if (bones.CoatFL) driveBone(bones.CoatFL, Math.min(0, thL[0]) * 0.60 - 0.06, 0, -0.05 + me.coatSpring * 0.22, 0.3);
    if (bones.CoatFR) driveBone(bones.CoatFR, Math.min(0, thR[0]) * 0.60 - 0.06, 0,  0.05 + me.coatSpring * 0.22, 0.3);
    if (bones.CoatB)  driveBone(bones.CoatB,  Math.max(0.06, Math.abs(me.coatSpring) * 0.50 + Math.max(0, -me.hairSpring) * 0.35), 0, 0, 0.25);

    driveBone(bones.ThighL, ...thL, bRate);
    driveBone(bones.ShinL,  ...shL, bRate);
    driveBone(bones.FootL,  ...ftL, bRate);
    driveBone(bones.ThighR, ...thR, bRate);
    driveBone(bones.ShinR,  ...shR, bRate);
    driveBone(bones.FootR,  ...ftR, bRate);

    // Anchor grounded soles to the stage floor across all 5 fighters (walking only the 4-bone leg chain!)
    if (p.ground && !p.roll && p.move !== SLIDE && !p.carried && !p.stun && bones.Pelvis && bones.FootL && bones.FootR && rig.footRestY !== undefined) {
      const minFootY = Math.min(boneLocalY(bones.FootL, rig.root), boneLocalY(bones.FootR, rig.root));
      if (minFootY < rig.footRestY) {
        bones.Pelvis.position.y += Math.min(0.42, rig.footRestY - minFootY);
      }
    }

    if (bones.Weapon) {
      _wGoal.set(wPos[0], wPos[1], wPos[2]);
      bones.Weapon.position.lerp(_wGoal, bRate);
      driveBone(bones.Weapon, wRot[0], wRot[1], wRot[2], bRate);
    }

    const resolveTarget = (mode, outV) => {
      if (mode.length === 4 && typeof mode !== 'string') return weaponSocket(rig, outV.set(mode[0], mode[1], mode[2]), outV); // a place on what he holds
      if (mode === 'neck') return weaponSocket(rig, rightyWeapon ? SOCK_NECK_R : SOCK_NECK, outV);
      if (mode === 'heel') return weaponSocket(rig, rightyWeapon ? SOCK_HEEL_R : SOCK_HEEL, outV);
      if (mode === 'body') return weaponSocket(rig, rightyWeapon ? SOCK_BODY_R : SOCK_BODY, outV);
      return outV.set(mode[0], mode[1], mode[2]);
    };
    resolveTarget(modeL, _tL);
    resolveTarget(modeR, _tR);
    const onIt = (mode) => typeof mode === 'string' || mode.length === 4;
    const ikBlendL = onIt(modeL) ? 1.0 : Math.min(1, bRate * 1.4);
    const ikBlendR = onIt(modeR) ? 1.0 : Math.min(1, bRate * 1.4);
    solveArmIK(rig, -1, _tL, _pL, handL, ikBlendL);
    solveArmIK(rig,  1, _tR, _pR, handR, ikBlendR);

    if (rig.held) for (const h of rig.held) if (h.visible) { h.parent.getWorldQuaternion(_qWorld); h.quaternion.copy(_qWorld.invert()).multiply(_qLocal.setFromEuler(_e.set(h.userData.lean ?? 0.1, p.face * 0.35, Math.sin(t * 2.4) * 0.14, 'YXZ'))); } // turned to the crowd, so that everybody sees what comes next
    if (bones.Weapon) {
      if (smear && !still) {
        group.updateMatrixWorld(true);
        const tipSign = rightyWeapon ? -1 : 1;
        _tipV.set(0.64 * tipSign, 0, 0).applyMatrix4(bones.Weapon.matrixWorld);
        _nearV.set(0.18 * tipSign, 0, 0).applyMatrix4(bones.Weapon.matrixWorld);
        trails[i].push(_tipV, _nearV);
      } else {
        trails[i].decay();
      }
    }
  }

  return {
    event(what, i, k) {
      if (what === 'dye') { if (each[k]) each[k].dyed = 4.8; return; }
      const me = each[i];
      if (!me) return;
      if (what === 'flip') me.flip = 1;
      if (what === 'jump' || what === 'throw') { me.squash = -0.22; me.flip = what === 'throw' ? 1 : 0; }
      if (what === 'land') { me.squash = 0.14 + k * 0.07; me.hairSpring = 0.65; }
      if (what === 'hurt') { me.white = 0.08; me.squash = 0.20; me.spin = 0; me.hitRecoil = 1; }
      if (what === 'grab') me.white = 0.06;
    },
    meet: makeJassmin,
    preloadBoss: loadBoss,
    ready: (who) => who.every((id) => !!templates[id]), // can they go on stage?
    bossReady: (who) => who.every((id) => !!bossTemplates[id] || simpleBosses.has(id)),
    lost: (who) => who.some((id) => gone.has(id) && !templates[id]), // or will one of them never come?
    bossLost: (who) => who.some((id) => bossGone.has(id) && !bossTemplates[id] && !simpleBosses.has(id)),
    loadStatus() {
      const readyFighters = PUBLIC_FIGHTERS.filter((id) => !!templates[id]);
      const readyBosses = PUBLIC_FIGHTERS.filter((id) => !!bossTemplates[id] || simpleBosses.has(id));
      const fightersFailed = PUBLIC_FIGHTERS.filter((id) => gone.has(id) && !templates[id]);
      const bossesFailed = PUBLIC_FIGHTERS.filter((id) => bossGone.has(id) && !bossTemplates[id] && !simpleBosses.has(id));
      return {
        fightersDone: readyFighters.length,
        fightersTotal: PUBLIC_FIGHTERS.length,
        bossesDone: readyBosses.length,
        bossesTotal: PUBLIC_FIGHTERS.length,
        readyFighters,
        readyBosses,
        fightersFailed,
        bossesFailed,
        simpleBosses: [...simpleBosses],
        decodeMs: { ...decodeMs },
      };
    },
    onProgress(cb) {
      progressListeners.add(cb);
      return () => progressListeners.delete(cb);
    },
    retryFailed() {
      for (const [id, file] of ROSTER_FILES) {
        if (!baseScenes[id] && STANDS_ON[id].some((who) => gone.has(who) && !templates[who])) {
          for (const who of STANDS_ON[id]) gone.delete(who);
          loadBase(id, file);
        } else if (baseScenes[id]) {
          if (id === 'saad' && !templates.adi) { gone.delete('adi'); makeAdi(cloneSkinned(baseScenes.saad)); }
          if (id === 'saad' && !templates.hazza3) { gone.delete('hazza3'); makeHazza3(cloneSkinned(baseScenes.saad)); }
          if (id === 'sharkas' && !templates.bursheh) { gone.delete('bursheh'); makeBursheh(cloneSkinned(baseScenes.sharkas)); }
          if (id === 'sharkas' && !templates.sharkas) { gone.delete('sharkas'); makeAdam(cloneSkinned(baseScenes.sharkas)); }
        }
      }
      for (const id of PUBLIC_FIGHTERS) {
        if (!bossTemplates[id] && !simpleBosses.has(id)) {
          requested.delete(id);
          bossGone.delete(id);
          loadBoss(id);
        }
      }
      notifyProgress();
    },
    allowSimpleBosses(ids = PUBLIC_FIGHTERS) {
      for (const id of ids) {
        if (!bossTemplates[id]) { simpleBosses.add(id); bossGone.delete(id); }
      }
      notifyProgress();
    },
    getWarmTargets(ids = PUBLIC_FIGHTERS) {
      const roots = [];
      const bossRoots = [];
      const textures = [];
      for (const id of ids) {
        if (templates[id]?.root) roots.push(templates[id].root);
        if (bossTemplates[id]?.root) {
          bossRoots.push({ id, inst: bossTemplates[id] });
          bossTemplates[id].warm = true;
        }
        if (exprMaps[id]) {
          for (const tex of Object.values(exprMaps[id])) if (tex) textures.push(tex);
        }
      }
      return { roots, bossRoots, textures };
    },
    clear() {
      for (let i = 0; i < 2; i += 1) {
        Object.assign(each[i], { flip: 0, squash: 0, white: 0, dyed: 0, hairSpring: 0, coatSpring: 0, hitRecoil: 0, wasSolo: false, morphPop: 0, rise: 1, jaw: 0 });
        trails[i]?.clear();
      }
    },
    update(s, dt, still) {
      for (let i = 0; i < 2; i += 1) {
        const id = s.who[i];
        if (id === 'jassmin' && !templates.jassmin) makeJassmin();
        if (templates[id]) loadBoss(id);
        if (!rigs[i] || rigs[i].id !== id) mountSlot(i, id);
        if (!rigs[i]) continue; const right = rigs[i].id === id; rigs[i].group.visible = right; // nobody stands in for a figure that is still on its way
        if (right) poseFighter(rigs[i], s, i, dt, still);
      }
    },
  };
}
