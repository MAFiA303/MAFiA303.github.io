// The Orange Brute, Hazza3's boss: immense, explosive, barely contained burnt-orange powerhouse with an integrated
// bony skull face (deep black sockets, blazing amber eyes, individually sculpted skull teeth, roaring articulated jaw),
// stretched black ribbed knitted beanie, long layered straw-blond hair, high-contrast black-and-gold zigzag kufiyeh
// scarf with cream tassels, torn dark charcoal shorts with belted silver buckle, bulky diamond-quilted black puffer
// cuffs bursting with white feathers, and a ground-shattering two-fisted Floor Smash with splintered stage boards,
// molten radial floor cracks, billowing impact dust, and flying feathers.

import * as THREE from './lib/three.module.js';
import { mergeGeometries } from './lib/BufferGeometryUtils.js';
import { knit } from './adi.js?v=3';
import { shiny, grid } from './bursheh.js?v=4';
import { sheet, tassel } from './hazza3.js?v=2';
import { fetchBeast, makeLeg, footfall, glowDot, mix, clamp, ease } from './beast.js?v=5';

const PI = Math.PI;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const out = (k) => 1 - (1 - k) ** 3;
const plain = (g) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  return n;
};
const weld = (...l) => mergeGeometries(l.flat().map(plain));
const [TOOTH, WOOL, DOWN, LEATHER, STEEL, WOOD, WOOD_IN] = [0xeee2c4, 0x242630, 0xf2efe8, 0x161418, 0xd8dee6, 0x86562e, 0xc48b52];

// High-contrast black-and-gold zigzag kufiyeh texture matching concept art (readable from gameplay distance!)
let bruteCloth = null;
function bruteWeave() {
  if (bruteCloth) return bruteCloth;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#0e0e13';
  x.fillRect(0, 0, 256, 512);
  // Crisp golden-cream zigzag / chevron weave across the scarf length + solid border stripes
  x.strokeStyle = '#e5be68';
  x.fillStyle = '#e5be68';
  x.lineCap = 'round';
  x.lineJoin = 'round';
  x.fillRect(0, 28, 256, 12);
  x.fillRect(0, 52, 256, 6);
  x.fillRect(0, 454, 256, 6);
  x.fillRect(0, 472, 256, 12);
  x.lineWidth = 10;
  for (let row = 0; row < 5; row += 1) {
    const y0 = 106 + row * 74;
    x.beginPath();
    for (let i = 0; i <= 8; i += 1) {
      const px = i * 32;
      const py = y0 + (i % 2 ? 26 : -26);
      if (i === 0) x.moveTo(px, py);
      else x.lineTo(px, py);
    }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  t.flipY = false;
  return (bruteCloth = t);
}

// Molten glowing orange radial floor crack decal drawn procedurally (alpha crisp, no faint noise specks)
let crackTex = null;
function makeCrackTex() {
  if (crackTex) return crackTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  g.translate(128, 128);
  // Central molten flare
  const grad = g.createRadialGradient(0, 0, 6, 0, 0, 96);
  grad.addColorStop(0, 'rgba(255, 245, 195, 1)');
  grad.addColorStop(0.28, 'rgba(255, 164, 42, 0.92)');
  grad.addColorStop(0.65, 'rgba(210, 68, 10, 0.35)');
  grad.addColorStop(1, 'rgba(60, 12, 0, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(0, 0, 96, 0, PI * 2);
  g.fill();
  // Jagged dark-edged glowing fracture rays radiating outward
  const rays = [0.1, 0.72, 1.35, 1.98, 2.55, 3.22, 3.88, 4.52, 5.18, 5.78];
  for (const [col, w] of [['rgba(20, 8, 4, 0.92)', 11], ['#ff9624', 6], ['#fff6c6', 2.4]]) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let i = 0; i < rays.length; i += 1) {
      const a = rays[i];
      const far = 88 + (i % 3) * 16;
      const mid = far * 0.52;
      const bend = a + (i % 2 ? 0.16 : -0.16);
      g.beginPath();
      g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12);
      g.lineTo(Math.cos(bend) * mid, Math.sin(bend) * mid);
      g.lineTo(Math.cos(a - (i % 2 ? 0.08 : -0.08)) * far, Math.sin(a - (i % 2 ? 0.08 : -0.08)) * far);
      g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return (crackTex = t);
}

// Sculpted curved feather blade geometry (tapered vane + subtle arch)
function featherGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.075, 0);
  s.quadraticCurveTo(-0.02, 0.032, 0.05, 0.022);
  s.quadraticCurveTo(0.085, 0.008, 0.095, 0);
  s.quadraticCurveTo(0.085, -0.008, 0.05, -0.022);
  s.quadraticCurveTo(-0.02, -0.032, -0.075, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false, curveSegments: 8 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    p.setZ(i, p.getZ(i) + x * x * 1.4);
  }
  g.computeVertexNormals();
  return plain(g);
}

export async function makeBrute(steps) {
  const beast = await fetchBeast('./assets/brute.glb?v=2', steps, {
    shine: 0xf47620,
    line: 0.0094,
    shade: { depth: 0.62, color: 0x350802, top: 0.18, gloss: 0.62, spec: 0xffb866, rimPow: 1.15 },
  });
  const { root, den, bones, home, put, toon, flash } = beast;

  // Individually sculpted, chunky comic-skull ivory teeth (clear upper & lower rows standing proudly outside dark gums!)
  const toothRow = (many, yBase, height, upper) => Array.from({ length: many }, (_, i) => {
    const u = (i - (many - 1) / 2) / ((many - 1) / 2);
    const a = u * 0.90;
    const x = Math.sin(a) * 0.082;
    const z = (upper ? 0.422 : 0.432) + Math.cos(a) * 0.084;
    const isCanine = Math.abs(Math.abs(u) - 0.56) < 0.16;
    const isFront = Math.abs(u) < 0.28;
    const h = height * (isCanine ? 1.24 : isFront ? 1.04 : 0.88);
    const w = isFront ? 0.0112 : isCanine ? 0.0102 : 0.0092;
    const g = new THREE.BoxGeometry(w * 1.72, h, 0.014, 1, 2, 1);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k += 1) {
      const py = p.getY(k);
      const tip = upper ? py < -h * 0.15 : py > h * 0.15;
      if (tip) {
        p.setX(k, p.getX(k) * (isCanine ? 0.45 : 0.82));
        p.setZ(k, p.getZ(k) * 0.65);
      }
    }
    g.computeVertexNormals();
    return g
      .rotateY(a * 0.72)
      .rotateX(upper ? 0.10 : -0.06)
      .translate(x, yBase + (upper ? -h * 0.42 : h * 0.44), z);
  });
  const ivory = toon(TOOTH, 0.22);
  const mouthDark = new THREE.MeshBasicMaterial({ color: 0x160204 });
  put('Head', weld(toothRow(10, 1.590, 0.036, true)), ivory, false);
  put('Jaw', weld(toothRow(9, 1.498, 0.034, false)), ivory, false);
  put('Head', plain(new THREE.SphereGeometry(1, 12, 8).scale(0.074, 0.036, 0.074).translate(0, 1.568, 0.428)), mouthDark, false);
  put('Jaw', plain(new THREE.SphereGeometry(1, 10, 8).scale(0.068, 0.022, 0.068).translate(0, 1.500, 0.435)), mouthDark, false);

  // Fierce glowing fiery yellow-orange eyes set deep inside the cavernous pitch-black skull orbital sockets!
  const eyeOuter = new THREE.MeshBasicMaterial({ color: 0xff9a18, toneMapped: false });
  const eyeCore = new THREE.MeshBasicMaterial({ color: 0xfff8c8, toneMapped: false });
  put('Head', weld(...[-1, 1].map((s) => new THREE.SphereGeometry(1, 12, 8).scale(0.030, 0.017, 0.016).rotateZ(s * 0.30).translate(s * 0.068, 1.694, 0.468))), eyeOuter, false);
  put('Head', weld(...[-1, 1].map((s) => new THREE.SphereGeometry(1, 10, 8).scale(0.013, 0.010, 0.010).rotateZ(s * 0.30).translate(s * 0.066, 1.694, 0.482))), eyeCore, false);
  const glares = [-1, 1].map((s) => {
    const g = glowDot(0xff8418, 0.14);
    g.position.set(s * 0.068, 1.694, 0.498).sub(home.Head);
    bones.Head.add(g);
    return g;
  });
  const breath = Array.from({ length: 6 }, (_, i) => {
    const p = glowDot(0xffd2a8, 0.14);
    bones.Head.add(p);
    p.userData.lag = i / 6;
    return p;
  });

  // Tightly stretched ribbed black knitted beanie perched on his oversized orange skull (NO stray white mark!)
  const beanieMat = toon(WOOL, 0.14);
  put('Head', weld(
    knit([[0.158, 0], [0.175, 0.010], [0.180, 0.056], [0.166, 0.068]], 26, 0.0085),
    knit([[0.168, 0.058], [0.166, 0.102], [0.142, 0.156], [0.092, 0.194], [0.032, 0.210], [0.001, 0.212]], 26, 0.0065),
  ).rotateX(-0.18).rotateZ(0.04).translate(0, 1.825, 0.280), beanieMat);

  // MASSIVE chunky diamond-quilted black puffer-jacket cuffs strapped around BOTH wrists + silver snap rivets + bursting white feather tufts!
  const nylon = shiny(steps, 'brute_cuff', 0x16171e, 0.95);
  const fluff = toon(DOWN, 0.34);
  const steelMat = new THREE.MeshPhongMaterial({ color: STEEL, emissive: 0x303640, emissiveIntensity: 0.32, specular: 0xffffff, shininess: 95 });
  const fGeo = featherGeo();

  for (const [n, s] of [['L', -1], ['R', 1]]) {
    const [a, b] = [home[`Fore${n}`], home[`Paw${n}`]];
    const d = b.clone().sub(a);
    const u = v3().crossVectors(d, v3(0, 0, 1)).normalize();
    const w = v3().crossVectors(u, d).normalize();

    // Thick oversized quilted cuff with real 3D diamond puff cushions + rolled upper/lower leather borders!
    const cuff = grid(20, 36, (q, k) => {
      const f = k * PI * 2;
      // Diamond quilted puff pillows (2 rows × 8 diamonds around the cuff!)
      const d1 = Math.abs(Math.sin((k * 8 + q * 2.2) * PI));
      const d2 = Math.abs(Math.sin((k * 8 - q * 2.2) * PI));
      const quilt = Math.pow(d1 * d2, 0.42) * Math.sin(q * PI);
      const rim = q < 0.11 || q > 0.89 ? 0.014 : 0;
      const rBase = mix(0.182, 0.168, q);
      const rad = rBase + quilt * 0.042 + rim;
      return a.clone()
        .addScaledVector(d, mix(0.50, 1.04, q))
        .addScaledVector(u, Math.cos(f) * rad)
        .addScaledVector(w, -Math.sin(f) * rad);
    });
    put(`Fore${n}`, cuff, nylon);

    // Metallic silver studs/snaps around the outer quilted cuff rim
    const rivets = [];
    for (let i = 0; i < 6; i += 1) {
      const f = (i / 6) * PI * 2 + 0.35;
      const p = a.clone().addScaledVector(d, 0.78).addScaledVector(u, Math.cos(f) * 0.214).addScaledVector(w, -Math.sin(f) * 0.214);
      rivets.push(new THREE.SphereGeometry(0.022, 8, 6).translate(p.x, p.y, p.z));
    }
    put(`Fore${n}`, weld(rivets), steelMat, false);

    // Lush bursting tufts of sculpted snowy-white feathers poking organically out of the torn upper puffer seam!
    const tufts = [];
    for (let i = 0; i < 14; i += 1) {
      const f = (i / 14) * PI * 2 + s * 0.4;
      const lift = 0.46 + (i % 3) * 0.03;
      const p = a.clone().addScaledVector(d, lift).addScaledVector(u, Math.cos(f) * 0.185).addScaledVector(w, -Math.sin(f) * 0.185);
      const sc = 0.95 + (i % 4) * 0.24;
      const fg = fGeo.clone().scale(sc, sc * 1.1, sc).rotateY(f + (i % 2 ? 0.5 : -0.5)).rotateZ(s * 0.65 + (i % 3) * 0.22).translate(p.x, p.y, p.z);
      tufts.push(fg);
      if (i % 2 === 0) tufts.push(new THREE.SphereGeometry(0.030 + (i % 3) * 0.008, 7, 5).translate(p.x, p.y, p.z));
    }
    put(`Fore${n}`, weld(tufts), fluff, false);
  }

  // Heavy black leather belt with loops & prominent gleaming silver rectangular belt buckle on the torn charcoal shorts!
  const beltLoops = [-0.22, -0.10, 0.10, 0.22].map((x) => new THREE.BoxGeometry(0.034, 0.072, 0.034).translate(x, 0.985, 0.225 - x * x * 1.4));
  put('Body', weld(
    new THREE.CylinderGeometry(0.295, 0.305, 0.068, 32, 1, true).scale(1, 1, 0.80).translate(0, 0.985, 0.01),
    ...beltLoops,
  ), toon(LEATHER, 0.12));
  // Bold silver rectangular frame buckle + center pin right at front center
  put('Body', weld(
    new THREE.BoxGeometry(0.115, 0.020, 0.024).translate(0, 1.022, 0.252),
    new THREE.BoxGeometry(0.115, 0.020, 0.024).translate(0, 0.948, 0.252),
    new THREE.BoxGeometry(0.020, 0.094, 0.024).translate(-0.048, 0.985, 0.252),
    new THREE.BoxGeometry(0.020, 0.094, 0.024).translate(0.048, 0.985, 0.252),
    new THREE.BoxGeometry(0.014, 0.064, 0.022).translate(-0.005, 0.985, 0.256),
  ), steelMat, false);

  // High-contrast black-and-gold zigzag kufiyeh scarf draped CLEANLY outside his massive pecs (ZERO chest clipping!)
  const cloth = new THREE.MeshToonMaterial({ map: bruteWeave(), gradientMap: steps, side: THREE.DoubleSide });
  cloth.name = 'brute_scarf';
  const ownMesh = (g, parent, at) => {
    g.translate(-at.x, -at.y, -at.z);
    const m = new THREE.Mesh(g, cloth);
    m.frustumCulled = false;
    parent.add(m);
    return m;
  };
  // Neck wrap seated neatly around neck collar above the pectoral shelf
  ownMesh(sheet(8, 48, 6, (q, k) => {
    const a = k * PI * 2 + 0.35;
    const e = q * PI * 2;
    const rNeck = 0.228 + Math.cos(e) * 0.046 * (1 + 0.14 * Math.sin(a * 3 + e * 2));
    return v3(Math.sin(a) * rNeck * 1.08, 1.568 + Math.sin(e) * 0.046 - Math.cos(a) * 0.048, 0.13 + Math.cos(a) * rNeck * 0.94);
  }), bones.Chest, home.Chest);

  // Two wide flat draped kufiyeh tails arching cleanly OVER the outer-front chest pecs with 6 thick cream tassels each!
  const ends = [-1, 1].map((s) => {
    const at = v3(s * 0.165, 1.515, 0.34);
    const pivot = new THREE.Group();
    pivot.position.copy(at).sub(home.Chest);
    pivot.userData.rest = pivot.position.clone();
    bones.Chest.add(pivot);
    const place = (q, x) => {
      // Smooth arc clearing his massive chest shelf (z peaks at 0.435 over the pec crest, never penetrating the chest!)
      const y = mix(1.525, 0.94 + (s > 0 ? 0.03 : 0), q);
      const cx = s * (0.175 + Math.sin(q * PI * 0.72) * 0.055 + q * 0.025) + x * mix(0.068, 0.088, q);
      const pecBulge = Math.exp(-(((q - 0.26) / 0.28) ** 2)) * 0.065;
      const cz = mix(0.355, 0.395, ease(clamp(q * 2.4))) + pecBulge - q * 0.045 + Math.sin(x * 4.5 + q * 3 + s) * 0.010;
      return v3(cx, y, cz);
    };
    ownMesh(sheet(14, 8, 1.25, (q, k) => place(q, (0.5 - k) * 2)), pivot, at);
    const tassels = new THREE.Mesh(
      weld([-0.92, -0.55, -0.18, 0.18, 0.55, 0.92].map((x) => {
        const p = place(1, x);
        return tassel(p.x, p.y + 0.004, p.z, 0.082);
      })).translate(-at.x, -at.y, -at.z),
      fluff,
    );
    tassels.frustumCulled = false;
    pivot.add(tassels);
    return pivot;
  });

  /* ---------- Pre-allocated Zero-GC Floor Smash Impact VFX (Splinters, Molten Cracks, Dust & Flying Feathers!) ---------- */

  // 1. Sculpted floating white puffer feathers (burst on roar/transform AND every Smash!)
  const plumes = Array.from({ length: 18 }, (_, i) => {
    const m = new THREE.Mesh(fGeo, fluff);
    m.visible = false;
    m.frustumCulled = false;
    root.add(m);
    m.userData = { a: i * 2.39, r: 0.55 + ((i * 7) % 5) * 0.18, h: 0.85 + ((i * 3) % 7) * 0.18, spin: 2.2 + (i % 4) };
    return m;
  });

  // 2. Glowing molten-orange radial ground impact crack decal right under his slamming fists!
  const crackMat = new THREE.MeshBasicMaterial({ map: makeCrackTex(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.55).rotateX(-PI / 2), crackMat);
  crackMesh.position.set(0, 0.024, 0.62);
  crackMesh.visible = false;
  crackMesh.frustumCulled = false;
  root.add(crackMesh);

  // 3. 14 sculpted 3D splintered walnut stage-board shards exploding radially upward on Smash!
  const SPLINTERS = 14;
  const splinterGeo = weld(
    new THREE.BoxGeometry(0.095, 0.028, 0.34),
    new THREE.ConeGeometry(0.048, 0.16, 4).rotateX(PI / 2).translate(0, 0, 0.24),
  );
  const splinterMesh = new THREE.InstancedMesh(splinterGeo, toon(WOOD, 0.08), SPLINTERS);
  splinterMesh.frustumCulled = false;
  splinterMesh.visible = false;
  root.add(splinterMesh);
  const splinterSeeds = Array.from({ length: SPLINTERS }, (_, i) => {
    const a = (i / SPLINTERS) * PI * 2 + (i % 2 ? 0.18 : -0.18);
    return {
      vx: Math.cos(a) * (1.05 + (i % 4) * 0.36),
      vy: 2.0 + (i % 5) * 0.48,
      vz: Math.sin(a) * (0.58 + (i % 3) * 0.24),
      rx: (i % 3 - 1) * 6.5,
      ry: (i % 2 ? 1 : -1) * 5.2,
      rz: ((i * 3) % 5 - 2) * 4.2,
      sc: 0.62 + (i % 4) * 0.16,
    };
  });

  // 4. Ground-hugging matte warm-earth impact dust puffs (NormalBlending, clustered at floor contact & rear braced foot!)
  const dustPuffs = Array.from({ length: 10 }, (_, i) => {
    const g = glowDot(0x4c443c, 0.50);
    g.material.blending = THREE.NormalBlending;
    g.visible = false;
    root.add(g);
    g.userData = { a: (i / 10) * PI * 2, far: 0.42 + (i % 3) * 0.28, back: i < 4 };
    return g;
  });

  /* ---------- How he moves: heavy gorilla-brawler power idle & explosive fists-on-floor lunge Smash! ---------- */

  const legs = {};
  for (const [n, s] of [['L', -1], ['R', 1]]) {
    legs[n] = makeLeg(beast, [`Thigh${n}`, `Shin${n}`, `Hock${n}`], [s * 0.40, 0, 0.14], 1);
  }

  const now = { wind: 0, slam: 0, roar: 0, run: 0, guard: 0 };
  const dummy = new THREE.Object3D();
  let last = 0;
  let burst = 99;
  let smashFx = 99;
  let wasSlam = 0;

  const update = (t, { jaw = 0, hit = 0, how = {} } = {}) => {
    const {
      pull = 0, blow = 0, which = 0, big = false, go = 0, stride = 0,
      roar = 0, wind = 0, slam = 0, guard = 0, air = false, vy = 0, stun = 0, face: way = 1, still = false,
    } = how || {};
    const beat = still ? 0 : t;
    const dt = clamp(t - last, 0, 0.1);
    last = t;
    const soon = (k, want, fast) => {
      now[k] += (want - now[k]) * (still ? 1 : 1 - Math.exp(-dt * fast));
      return now[k];
    };

    // In the final frames of windup, drive BOTH colossal fists straight into the stage deck so they contact the floor at wave launch!
    const drop = ease(clamp((wind - 0.76) / 0.18));
    now.slam = Math.max(now.slam, drop);
    flash(hit);

    const up = Math.max(soon('wind', wind ? 1 : 0, 22), big ? pull * (1 - blow) : 0);
    const fall = Math.max(soon('slam', Math.max(slam, drop), 48), big ? blow : 0);
    const bell = soon('roar', roar, 15);
    const run = soon('run', air ? 0 : go * (1 - Math.max(blow, up, fall)), 16);
    const shut = soon('guard', guard ? 1 : 0, 20);
    const lift = up * (1 - fall);
    const hook = big ? 0 : blow;
    const back = big ? 0 : pull * (1 - blow);
    const sgn = (which < 0 ? -1 : 1) * way;
    const tremble = wind > 0.45 && !still ? Math.sin(t * 74) * 0.024 * wind : 0;
    const breathe = Math.sin(beat * 1.9);
    const gait = stride * 0.9;
    const [s1, c1] = [Math.sin(gait), Math.cos(gait)];

    // Trigger Smash floor VFX (splinters + radial cracks + dust + feathers!) the instant the fists hit the floor!
    if (fall > 0.65 && wasSlam <= 0.65) {
      smashFx = 0;
      burst = Math.min(burst, 0.25);
    } else if (still && fall > 0.65) {
      smashFx = 0.16;
    } else {
      smashFx += dt;
    }
    wasSlam = fall;

    // Heavy hunched gorilla-brawler base stance -> explosive dynamic forward lunge Smash (back leg extended off floor, BOTH fists flush on y=0!)
    bones.Body.position.set(
      Math.sin(beat * 0.85) * 0.012 * (1 - run) + tremble,
      home.Body.y - 0.06 - fall * 0.13 - shut * 0.10 + lift * 0.08 + Math.abs(c1) * 0.06 * run - bell * 0.04 + breathe * 0.010,
      home.Body.z - back * 0.10 + hook * 0.32 - lift * 0.14 + fall * 0.26,
    );
    bones.Body.rotation.set(
      0.14 + run * 0.12 + fall * 0.58 - lift * 0.14 + hook * 0.10 + shut * 0.14 - stun * 0.25 - bell * 0.06,
      sgn * (back * 0.28 - hook * 0.34) + s1 * 0.12 * run,
      c1 * 0.05 * run,
    );
    bones.Spine.rotation.set(0.08 + fall * 0.36 - lift * 0.24 + hook * 0.08 + shut * 0.14 - bell * 0.12, sgn * (back * 0.28 - hook * 0.38) - s1 * 0.10 * run, 0);
    bones.Chest.rotation.set(0.10 + fall * 0.24 - lift * 0.28 + hook * 0.06 - bell * 0.24 + breathe * 0.025 + shut * 0.10, sgn * (back * 0.34 - hook * 0.48) - s1 * 0.16 * run, 0);
    const chestScale = 1 + breathe * 0.018 + bell * 0.06 + lift * 0.04;
    bones.Chest.scale.set(chestScale, 1 + breathe * 0.008, chestScale);

    // Skull head pitches UP cleanly during hunched idle & low floor Smash so glowing fiery eyes & roaring jaws always lock forward!
    bones.Neck.rotation.set(-0.08 - fall * 0.64 - hook * 0.10 + lift * 0.10 - bell * 0.22 - run * 0.08 - shut * 0.10 + stun * 0.10, -sgn * (back * 0.45 - hook * 0.65) + Math.sin(beat * 0.62) * 0.12 * (1 - Math.max(blow, lift, fall, shut)), 0);
    bones.Head.rotation.set(-0.08 - fall * 0.46 + lift * 0.18 - bell * 0.24 + breathe * 0.014 + stun * 0.28, Math.sin(beat * 0.40) * 0.08 * (1 - Math.max(blow, lift, fall)), Math.sin(beat * 0.50) * 0.03 + stun * 0.18);
    bones.Jaw.rotation.x = 0.02 + jaw * 0.38 + bell * 0.44 + lift * 0.32 + fall * 0.54;

    // Massive arms: hang HEAVY and symmetrical close to the stage deck in idle, hoist high on windup, slam BOTH fists FLUSH ON THE FLOOR on Smash!
    for (const [n, s] of [['L', -1], ['R', 1]]) {
      const mine = !big && which ? (sgn > 0 ? n === 'L' : n === 'R') : 0;
      const swing = -s * s1 * 0.52 * run;
      const b = mine ? back : 0;
      const h = mine ? hook : 0;
      let x = -0.14 + swing + breathe * 0.022 + b * 0.72 - h * 1.48 + (air ? clamp(vy * 0.08, -0.5, 0.5) - 0.25 : 0);
      let z = s * (0.08 + Math.abs(breathe) * 0.012 + b * 0.46 - h * 0.32 + (air ? 0.30 : 0));
      let y = h * s * -0.28;
      let e = -0.22 - b * 1.05 - Math.max(0, swing) * 0.58 - (!mine && hook ? 0.45 * hook : 0);

      x = mix(x, -2.72 + tremble * 2, lift);
      z = mix(z, s * -0.18, lift);
      e = mix(e, -0.58, lift);
      // Peak Floor Smash: drive BOTH giant fists flush onto stage deck y=0 right ahead of his knees!
      x = mix(x, -0.74, fall);
      z = mix(z, s * -0.34, fall);
      e = mix(e, -0.02, fall);

      x = mix(x, -0.32, bell * (1 - fall));
      z = mix(z, s * 0.68, bell * (1 - fall));
      e = mix(e, -1.35, bell * (1 - fall));
      x = mix(x, -1.22, shut);
      z = mix(z, s * -0.48, shut);
      e = mix(e, -1.48, shut);
      x = mix(x, -0.88 + Math.sin(beat * 13 + s) * 0.18, stun);
      z = mix(z, s * 0.85, stun);

      bones[`Arm${n}`].rotation.set(x, y, z);
      bones[`Fore${n}`].rotation.set(e, 0, 0);
      bones[`Paw${n}`].rotation.set(0.08 + lift * 0.28 - fall * 0.18, 0, 0);
      const grow = 1 + (mine ? hook : fall) * 0.10;
      bones[`Paw${n}`].scale.setScalar(grow + bell * 0.05);

      bones[`Hair${n}`].rotation.set(0.04 * breathe - run * 0.12 + fall * 1.25 + lift * 0.32 + clamp(vy * 0.03, -0.3, 0.3), 0, s * (0.04 + run * 0.06 + bell * 0.24 + fall * 0.42));
      bones[`Hair${n}2`].rotation.set(Math.sin(beat * 2.1 + s) * 0.05 + fall * 0.62 + lift * 0.20, 0, s * (bell * 0.26 + fall * 0.22));
    }
    bones.HairB.rotation.set(0.06 + run * 0.32 + bell * 0.45 + lift * 0.42 + fall * 1.55, Math.sin(beat * 1.3) * 0.04, 0);
    bones.HairB2.rotation.set(Math.sin(beat * 2.4) * (0.05 + fall * 0.08) + run * 0.30 + fall * 0.56, 0, 0);

    // Zigzag kufiyeh scarf tails stay clear of his massive chest in idle, and STREAM HORIZONTALLY BACK OVER HIS SHOULDERS during Smash (matching concept bottom-right!)
    ends.forEach((p, i) => {
      const s = i ? 1 : -1;
      const whip = fall;
      const rest = p.userData.rest;
      // During Smash, Chest is pitched ~86deg forward (+X), so local -Z points UP above his back! Shift z by -0.54 so BOTH tails whip freely above his traps behind his head!
      p.position.set(rest.x + s * whip * 0.06, rest.y - whip * 0.04, rest.z - whip * 0.54);
      const idleHang = -0.05 - bones.Body.rotation.x * 0.72 - bones.Spine.rotation.x * 0.55 - Math.max(0, bones.Chest.rotation.x) * 0.35 + Math.sin(beat * 2.5 + s) * 0.04 - run * 0.16;
      p.rotation.set(
        mix(idleHang, 0.14 + (i ? 0.24 : -0.06), whip),
        s * whip * 0.24,
        s * (0.04 + Math.abs(s1) * 0.10 * run + bell * 0.24 + whip * 0.22),
      );
    });

    // Grounded 5-toe legs: wide heroic gorilla-brawler stance in idle -> explosive athletic lunge (front foot braced, rear leg extended straight far behind!)
    den.updateMatrixWorld(true);
    for (const [n, leg] of Object.entries(legs)) {
      const s = n === 'L' ? -1 : 1;
      const [x0, , z0] = leg.toe;
      const isFront = (s < 0 && way > 0) || (s > 0 && way < 0);
      let [x, y, z, p] = [
        x0 * (1.12 + bell * 0.16 + fall * 0.10 + shut * 0.12 + lift * 0.08),
        0,
        z0 + s * way * (0.06 + hook * 0.18 * (sgn > 0 ? -1 : 1)),
        0,
      ];
      if (fall > 0.01) {
        z = mix(z, isFront ? 0.30 : -1.08, fall);
        x = mix(x, s * (isFront ? 0.44 : 0.36), fall);
        p = mix(p, isFront ? 0.02 : 0.14, fall);
      }
      if (run > 0.01) {
        const [fz, fy, fp] = footfall(gait / (PI * 2) + (s > 0 ? 0.5 : 0), 0.36, 0.20);
        z = mix(z, z0 + fz, run);
        y = mix(y, fy, run);
        p = mix(p, fp, run);
      }
      if (air && !fall) {
        y = s > 0 ? 0.30 : 0.14;
        z = z0 + (s > 0 ? 0.16 : -0.16);
        p = 0.5;
      }
      leg.place(x, y, z, p);
    }

    // Fiery eye intensity & warm roaring breath mist
    const lit = Math.max(wind, fall, hook, bell);
    for (const g of glares) {
      g.material.opacity = 0.36 + breathe * 0.06 + lit * 0.36;
      g.scale.setScalar(0.12 + lit * 0.07);
    }
    for (const p of breath) {
      const k = ((still ? 0.3 : t * 0.62) + p.userData.lag) % 1;
      p.position.set((p.userData.lag - 0.5) * 0.06, -0.08 - k * 0.03 + k * k * 0.14, 0.28 + k * (0.34 + lit * 0.38));
      p.scale.setScalar(0.06 + out(k) * (0.20 + lit * 0.14));
      p.material.opacity = (1 - k) * (0.06 + lit * 0.10) * Math.min(1, k * 6);
    }

    // Sculpted white feathers drifting out of his burst puffer cuffs on transform & Smash!
    if (roar && burst > 3.6) burst = 0; else if (!roar || burst < 3.6) burst += dt;
    const showFeathers = burst < 3.2 || (smashFx < 0.9);
    for (let i = 0; i < plumes.length; i += 1) {
      const m = plumes[i];
      const q = m.userData;
      const u = smashFx < 0.9 ? smashFx / 0.9 : burst / 3.2;
      m.visible = Boolean(showFeathers && u < 1 && (!still || smashFx < 0.9));
      if (!m.visible) continue;
      const far = q.r * (0.85 + out(clamp(u * 2.1)) * 1.45);
      m.position.set(
        Math.cos(q.a + u * 0.9) * far,
        q.h + out(clamp(u * 1.8)) * 0.85 - u * u * 1.45 + Math.sin(u * 5 + q.a) * 0.08,
        Math.sin(q.a) * far * 0.55 + (smashFx < 0.9 ? 0.35 : 0.45),
      );
      m.rotation.set(u * q.spin * 1.6, q.a + u * 2.1, Math.sin(u * 4 + q.a) * 0.9);
      m.scale.setScalar(clamp((1 - u) * 3.5) * 1.35);
    }

    // Floor Smash Impact Rig: molten glowing floor crack + 14 exploding 3D wooden board splinters + billowing floor dust!
    const fxLife = 0.54;
    const fxActive = smashFx < fxLife;
    crackMesh.visible = Boolean(fxActive);
    splinterMesh.visible = Boolean(fxActive);
    if (fxActive) {
      const k = smashFx / fxLife;
      const pop = out(clamp(k * 4.5));
      const fade = clamp((1 - k) * 1.9);
      crackMesh.position.set(0, 0.025, 0.64);
      crackMesh.scale.setScalar(0.55 + pop * 0.78);
      crackMat.opacity = fade * 0.95;

      for (let i = 0; i < SPLINTERS; i += 1) {
        const sp = splinterSeeds[i];
        const age = smashFx;
        const px = sp.vx * age;
        const py = Math.max(0.03, 0.06 + sp.vy * age - 6.2 * age * age);
        const pz = 0.64 + sp.vz * age;
        dummy.position.set(px, py, pz);
        dummy.rotation.set(sp.rx * age + i, sp.ry * age, sp.rz * age + 0.4);
        dummy.scale.setScalar(sp.sc * clamp((1 - k) * 2.4));
        dummy.updateMatrix();
        splinterMesh.setMatrixAt(i, dummy.matrix);
      }
      splinterMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < dustPuffs.length; i += 1) {
        const dp = dustPuffs[i];
        const u = dp.userData;
        dp.visible = true;
        const spread = u.far * (0.35 + pop * 1.15);
        const zOff = u.back ? -0.92 : 0.64;
        dp.position.set(Math.cos(u.a) * spread, 0.08 + pop * 0.18 + (i % 3) * 0.04, zOff + Math.sin(u.a) * spread * 0.42);
        dp.scale.setScalar((0.36 + pop * 0.56) * (u.back ? 0.85 : 1.05));
        dp.material.opacity = fade * 0.28;
      }
    } else {
      for (const dp of dustPuffs) dp.visible = false;
    }
  };

  return { root, bones: {}, mats: [], look: { update } };
}
